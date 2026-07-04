import fastifyPlugin from "fastify-plugin";
import fastifyJwt from "@fastify/jwt";
import fastifyCookie from "@fastify/cookie";
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";

export type AuthedUser = {
  id: string;
  email: string;
  name: string;
  role: "RECRUITER" | "BU_MANAGER";
  locale: "en" | "fr";
};

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireRole: (...roles: Array<"RECRUITER" | "BU_MANAGER">) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface FastifyRequest {
    user: AuthedUser;
  }
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: AuthedUser;
    user: AuthedUser;
  }
}

const authPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(fastifyCookie);
  await fastify.register(fastifyJwt, {
    secret: process.env.JWT_SECRET || "dev-only-secret-change-me",
    cookie: { cookieName: "xperts4_session", signed: false },
  });

  fastify.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify({ onlyCookie: true });
    } catch (err) {
      reply.code(401).send({ error: "Not authenticated" });
    }
  });

  fastify.decorate("requireRole", (...roles: Array<"RECRUITER" | "BU_MANAGER">) => {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      if (!roles.includes(request.user.role)) {
        reply.code(403).send({ error: "Insufficient permissions" });
      }
    };
  });
};

export default fastifyPlugin(authPlugin);
