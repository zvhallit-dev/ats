import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { checkStageGate } from "../lib/pipeline";
import { NotFoundError, ForbiddenError, ConflictError } from "../lib/errors";

const attachSchema = z.object({
  missionId: z.string().min(1),
  candidateId: z.string().min(1),
});

const stageSchema = z.object({
  toStage: z.enum(["LONGLIST", "SHORTLIST", "INTERVIEW", "CV_SENT", "SUBMITTED_TO_CLIENT", "OFFER", "PLACED"]),
  note: z.string().optional(),
});

const rejectSchema = z.object({
  status: z.enum(["REJECTED", "WITHDRAWN", "ACTIVE"]),
  note: z.string().optional(),
});

const pipelineRoutes: FastifyPluginAsync = async (fastify) => {
  // Attach a candidate to a mission (creates the pipeline entry at Longlist).
  fastify.post("/api/attachments", { preHandler: fastify.authenticate }, async (request, reply) => {
    const parsed = attachSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });

    const existing = await prisma.attachment.findUnique({
      where: { missionId_candidateId: parsed.data },
    });
    if (existing) throw new ConflictError("Candidate is already attached to this mission");

    const attachment = await prisma.attachment.create({
      data: { ...parsed.data, stage: "LONGLIST" },
      include: { candidate: true, mission: true },
    });
    await prisma.stageHistory.create({
      data: {
        attachmentId: attachment.id,
        fromStage: null,
        toStage: "LONGLIST",
        changedById: request.user.id,
        note: "Attached to mission",
      },
    });
    return reply.code(201).send({ attachment });
  });

  fastify.get<{ Params: { id: string } }>("/api/attachments/:id", { preHandler: fastify.authenticate }, async (request) => {
    const attachment = await prisma.attachment.findUnique({
      where: { id: request.params.id },
      include: {
        candidate: true,
        mission: { include: { client: true } },
        cvApprovedBy: { select: { id: true, name: true } },
        consentRecordedBy: { select: { id: true, name: true } },
        stageHistory: { include: { changedBy: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } },
      },
    });
    if (!attachment) throw new NotFoundError("Attachment not found");
    return { attachment };
  });

  // Record candidate consent (checkbox + timestamp). Required before CV_SENT.
  fastify.post<{ Params: { id: string } }>(
    "/api/attachments/:id/consent",
    { preHandler: fastify.authenticate },
    async (request, reply) => {
      const attachment = await prisma.attachment.findUnique({ where: { id: request.params.id } });
      if (!attachment) throw new NotFoundError("Attachment not found");

      const updated = await prisma.attachment.update({
        where: { id: request.params.id },
        data: {
          consentGiven: true,
          consentAt: new Date(),
          consentRecordedById: request.user.id,
        },
      });
      return reply.send({ attachment: updated });
    }
  );

  // BU Manager approves the CV before it's submitted to the client in full.
  fastify.post<{ Params: { id: string } }>(
    "/api/attachments/:id/approve-cv",
    { preHandler: [fastify.authenticate, fastify.requireRole("BU_MANAGER")] },
    async (request, reply) => {
      const attachment = await prisma.attachment.findUnique({ where: { id: request.params.id } });
      if (!attachment) throw new NotFoundError("Attachment not found");
      if (attachment.stage !== "CV_SENT") {
        throw new ConflictError("CV can only be approved once the candidate is at the CV Sent stage");
      }

      const updated = await prisma.attachment.update({
        where: { id: request.params.id },
        data: { cvApprovedById: request.user.id, cvApprovedAt: new Date() },
      });
      return reply.send({ attachment: updated });
    }
  );

  // Stage transition — enforces the consent gate and the BU Manager CV-approval gate.
  fastify.patch<{ Params: { id: string } }>(
    "/api/attachments/:id/stage",
    { preHandler: fastify.authenticate },
    async (request, reply) => {
      const parsed = stageSchema.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });

      const attachment = await prisma.attachment.findUnique({ where: { id: request.params.id } });
      if (!attachment) throw new NotFoundError("Attachment not found");

      const gateError = checkStageGate({
        toStage: parsed.data.toStage,
        consentGiven: attachment.consentGiven,
        cvApprovedAt: attachment.cvApprovedAt,
      });
      if (gateError) throw new ForbiddenError(gateError);

      const updated = await prisma.$transaction(async (tx) => {
        const att = await tx.attachment.update({
          where: { id: request.params.id },
          data: { stage: parsed.data.toStage },
        });
        await tx.stageHistory.create({
          data: {
            attachmentId: attachment.id,
            fromStage: attachment.stage,
            toStage: parsed.data.toStage,
            changedById: request.user.id,
            note: parsed.data.note,
          },
        });
        return att;
      });

      return reply.send({ attachment: updated });
    }
  );

  // Reject / withdraw / reactivate a candidate on a mission without deleting history.
  fastify.patch<{ Params: { id: string } }>(
    "/api/attachments/:id/status",
    { preHandler: fastify.authenticate },
    async (request, reply) => {
      const parsed = rejectSchema.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
      if ((parsed.data.status === "REJECTED" || parsed.data.status === "WITHDRAWN") && !parsed.data.note?.trim()) {
        throw new ForbiddenError("A reason is required to reject or withdraw a candidate.");
      }

      const attachment = await prisma.attachment.update({
        where: { id: request.params.id },
        data: {
          status: parsed.data.status,
          statusReason: parsed.data.status === "ACTIVE" ? null : parsed.data.note,
          statusChangedAt: new Date(),
          statusChangedById: request.user.id,
        },
      });
      return reply.send({ attachment });
    }
  );

  // Pending CV approvals across all missions — the BU Manager's review queue.
  fastify.get(
    "/api/pipeline/pending-approvals",
    { preHandler: [fastify.authenticate, fastify.requireRole("BU_MANAGER")] },
    async () => {
      const attachments = await prisma.attachment.findMany({
        where: { stage: "CV_SENT", cvApprovedAt: null, status: "ACTIVE" },
        include: { candidate: true, mission: { include: { client: true } } },
        orderBy: { updatedAt: "asc" },
      });
      return { attachments };
    }
  );
};

export default pipelineRoutes;
