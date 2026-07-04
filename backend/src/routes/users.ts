import type { FastifyPluginAsync } from "fastify";
import { prisma } from "../lib/prisma";

const usersRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/api/users", { preHandler: fastify.authenticate }, async () => {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, locale: true },
      orderBy: { name: "asc" },
    });
    return { users };
  });
};

export default usersRoutes;
