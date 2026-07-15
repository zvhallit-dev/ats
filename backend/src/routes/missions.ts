import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { NotFoundError } from "../lib/errors";

const missionSchema = z.object({
  title: z.string().min(1),
  clientId: z.string().min(1),
  country: z.string().min(1),
  location: z.string().min(1),
  feeAmount: z.number().nonnegative(),
  feeCurrency: z.string().min(1),
  openings: z.number().int().positive().default(1),
  status: z.enum(["ACTIVE", "ON_HOLD", "COMPLETED", "CLOSED"]).optional(),
  ownerId: z.string().min(1).optional(),
});

const missionsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { status?: string; ownerId?: string } }>(
    "/api/missions",
    { preHandler: fastify.authenticate },
    async (request) => {
      const { status, ownerId } = request.query;
      const missions = await prisma.mission.findMany({
        where: {
          ...(status ? { status: status as any } : {}),
          ...(ownerId ? { ownerId } : {}),
        },
        include: {
          client: { select: { id: true, name: true, country: true } },
          owner: { select: { id: true, name: true } },
          attachments: { select: { id: true, stage: true, status: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      return {
        missions: missions.map((m) => ({
          id: m.id,
          title: m.title,
          client: m.client,
          country: m.country,
          location: m.location,
          feeAmount: m.feeAmount,
          feeCurrency: m.feeCurrency,
          openings: m.openings,
          status: m.status,
          owner: m.owner,
          placed: m.attachments.filter((a) => a.stage === "PLACED" && a.status === "ACTIVE").length,
          activeCandidates: m.attachments.filter((a) => a.status === "ACTIVE").length,
          createdAt: m.createdAt,
        })),
      };
    }
  );

  fastify.get<{ Params: { id: string } }>("/api/missions/:id", { preHandler: fastify.authenticate }, async (request) => {
    const mission = await prisma.mission.findUnique({
      where: { id: request.params.id },
      include: {
        client: true,
        owner: { select: { id: true, name: true, email: true } },
        attachments: {
          include: {
            candidate: true,
            cvApprovedBy: { select: { id: true, name: true } },
            statusChangedBy: { select: { id: true, name: true } },
          },
          orderBy: { updatedAt: "desc" },
        },
      },
    });
    if (!mission) throw new NotFoundError("Mission not found");
    return { mission };
  });

  fastify.post("/api/missions", { preHandler: fastify.authenticate }, async (request, reply) => {
    const parsed = missionSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const { ownerId, ...rest } = parsed.data;
    const mission = await prisma.mission.create({
      data: { ...rest, ownerId: ownerId || request.user.id },
    });
    return reply.code(201).send({ mission });
  });

  fastify.patch<{ Params: { id: string } }>("/api/missions/:id", { preHandler: fastify.authenticate }, async (request, reply) => {
    const parsed = missionSchema.partial().safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const mission = await prisma.mission.update({ where: { id: request.params.id }, data: parsed.data });
    return reply.send({ mission });
  });
};

export default missionsRoutes;
