import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { NotFoundError } from "../lib/errors";

const candidateSchema = z.object({
  fullName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  currentRole: z.string().min(1),
  country: z.string().min(1),
  location: z.string().min(1),
  visaStatus: z.string().min(1),
  expectedSalaryAmount: z.number().nonnegative().optional(),
  expectedSalaryCurrency: z.string().optional(),
  skills: z.array(z.string()).default([]),
  experienceSummary: z.string().optional(),
  cvUrl: z.string().optional(),
});

const candidatesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { q?: string; country?: string; visaStatus?: string; unassigned?: string } }>(
    "/api/candidates",
    { preHandler: fastify.authenticate },
    async (request) => {
      const { q, country, visaStatus, unassigned } = request.query;
      const candidates = await prisma.candidate.findMany({
        where: {
          ...(q
            ? {
                OR: [
                  { fullName: { contains: q, mode: "insensitive" } },
                  { currentRole: { contains: q, mode: "insensitive" } },
                  { skills: { has: q } },
                ],
              }
            : {}),
          ...(country ? { country } : {}),
          ...(visaStatus ? { visaStatus } : {}),
        },
        include: { attachments: { where: { status: "ACTIVE" }, select: { id: true, missionId: true, stage: true } } },
        orderBy: { createdAt: "desc" },
      });
      const filtered = unassigned === "true" ? candidates.filter((c) => c.attachments.length === 0) : candidates;
      return {
        candidates: filtered.map((c) => ({
          id: c.id,
          fullName: c.fullName,
          currentRole: c.currentRole,
          country: c.country,
          location: c.location,
          visaStatus: c.visaStatus,
          expectedSalaryAmount: c.expectedSalaryAmount,
          expectedSalaryCurrency: c.expectedSalaryCurrency,
          skills: c.skills,
          missionCount: c.attachments.length,
        })),
      };
    }
  );

  fastify.get<{ Params: { id: string } }>("/api/candidates/:id", { preHandler: fastify.authenticate }, async (request) => {
    const candidate = await prisma.candidate.findUnique({
      where: { id: request.params.id },
      include: {
        attachments: {
          include: { mission: { include: { client: true } } },
          orderBy: { updatedAt: "desc" },
        },
      },
    });
    if (!candidate) throw new NotFoundError("Candidate not found");
    return { candidate };
  });

  fastify.post("/api/candidates", { preHandler: fastify.authenticate }, async (request, reply) => {
    const parsed = candidateSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const candidate = await prisma.candidate.create({ data: parsed.data });
    return reply.code(201).send({ candidate });
  });

  fastify.patch<{ Params: { id: string } }>("/api/candidates/:id", { preHandler: fastify.authenticate }, async (request, reply) => {
    const parsed = candidateSchema.partial().safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const candidate = await prisma.candidate.update({ where: { id: request.params.id }, data: parsed.data });
    return reply.send({ candidate });
  });
};

export default candidatesRoutes;
