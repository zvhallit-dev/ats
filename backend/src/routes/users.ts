import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ForbiddenError, NotFoundError } from "../lib/errors";

const roleSchema = z.object({
  role: z.enum(["RECRUITER", "BU_MANAGER"]),
});

const usersRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/api/users", { preHandler: fastify.authenticate }, async () => {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, locale: true },
      orderBy: { name: "asc" },
    });
    return { users };
  });

  // BU Manager only — the sole way to promote/demote a teammate, since
  // Auth0 only controls who can log in at all, not what role they land in.
  fastify.patch<{ Params: { id: string } }>(
    "/api/users/:id/role",
    { preHandler: [fastify.authenticate, fastify.requireRole("BU_MANAGER")] },
    async (request, reply) => {
      const parsed = roleSchema.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });

      if (request.params.id === request.user.id) {
        throw new ForbiddenError("You can't change your own role.");
      }

      const target = await prisma.user.findUnique({ where: { id: request.params.id } });
      if (!target) throw new NotFoundError("User not found");

      const user = await prisma.user.update({
        where: { id: request.params.id },
        data: { role: parsed.data.role },
        select: { id: true, name: true, email: true, role: true, locale: true },
      });
      return reply.send({ user });
    }
  );
};

export default usersRoutes;
