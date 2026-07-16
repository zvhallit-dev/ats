import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";

const provisionSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
});

const authRoutes: FastifyPluginAsync = async (fastify) => {
  // Returns the local user record for the verified Auth0 identity, or 404 if
  // this is their first login and they haven't been provisioned yet.
  fastify.get("/api/auth/me", { preHandler: fastify.verifyAuth0Token }, async (request, reply) => {
    const user = await prisma.user.findUnique({ where: { auth0Sub: request.auth0.sub } });
    if (!user) {
      return reply.code(404).send({ error: "Not provisioned" });
    }
    return reply.send({
      user: { id: user.id, email: user.email, name: user.name, role: user.role, locale: user.locale },
    });
  });

  // Called once, right after a successful Auth0 login with no matching local
  // user. Links to a pre-seeded row by email if one exists (preserving its
  // role), otherwise creates a new user defaulted to RECRUITER. Auth0 itself
  // is the access boundary (who can log in at all); this is authorization
  // provisioning only, never a place a client can request a role.
  fastify.post("/api/auth/provision", { preHandler: fastify.verifyAuth0Token }, async (request, reply) => {
    const parsed = provisionSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: parsed.error.flatten() });

    const existingBySub = await prisma.user.findUnique({ where: { auth0Sub: request.auth0.sub } });
    if (existingBySub) {
      return reply.send({
        user: {
          id: existingBySub.id,
          email: existingBySub.email,
          name: existingBySub.name,
          role: existingBySub.role,
          locale: existingBySub.locale,
        },
      });
    }

    const existingByEmail = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    const user = existingByEmail
      ? await prisma.user.update({ where: { id: existingByEmail.id }, data: { auth0Sub: request.auth0.sub } })
      : await prisma.user.create({
          data: {
            email: parsed.data.email.toLowerCase(),
            name: parsed.data.name,
            role: "RECRUITER",
            auth0Sub: request.auth0.sub,
          },
        });

    return reply.code(existingByEmail ? 200 : 201).send({
      user: { id: user.id, email: user.email, name: user.name, role: user.role, locale: user.locale },
    });
  });
};

export default authRoutes;
