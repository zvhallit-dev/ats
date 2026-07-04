import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { NotFoundError } from "../lib/errors";

const clientSchema = z.object({
  name: z.string().min(1),
  country: z.string().min(1),
  contactName: z.string().min(1),
  contactEmail: z.string().email(),
});

const clientsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/api/clients", { preHandler: fastify.authenticate }, async () => {
    const clients = await prisma.client.findMany({
      include: { missions: { select: { id: true, status: true } } },
      orderBy: { name: "asc" },
    });
    return {
      clients: clients.map((c) => ({
        id: c.id,
        name: c.name,
        country: c.country,
        contactName: c.contactName,
        contactEmail: c.contactEmail,
        missionCount: c.missions.length,
        activeMissionCount: c.missions.filter((m) => m.status === "ACTIVE").length,
      })),
    };
  });

  fastify.get<{ Params: { id: string } }>("/api/clients/:id", { preHandler: fastify.authenticate }, async (request) => {
    const client = await prisma.client.findUnique({
      where: { id: request.params.id },
      include: {
        missions: {
          include: { owner: { select: { id: true, name: true } }, attachments: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!client) throw new NotFoundError("Client not found");
    return { client };
  });

  fastify.post("/api/clients", { preHandler: fastify.authenticate }, async (request, reply) => {
    const parsed = clientSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const client = await prisma.client.create({ data: parsed.data });
    return reply.code(201).send({ client });
  });

  fastify.patch<{ Params: { id: string } }>("/api/clients/:id", { preHandler: fastify.authenticate }, async (request, reply) => {
    const parsed = clientSchema.partial().safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });
    const client = await prisma.client.update({ where: { id: request.params.id }, data: parsed.data });
    return reply.send({ client });
  });
};

export default clientsRoutes;
