import fastifyPlugin from "fastify-plugin";
import { readFileSync } from "fs";
import { join } from "path";
import { jwtVerify, createRemoteJWKSet, createLocalJWKSet, type JWTVerifyGetKey } from "jose";
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { prisma } from "../lib/prisma";

export type AuthedUser = {
  id: string;
  email: string;
  name: string;
  role: "RECRUITER" | "BU_MANAGER";
  locale: "en" | "fr";
};

export type Auth0Claims = {
  sub: string;
};

declare module "fastify" {
  interface FastifyInstance {
    // Verifies the bearer token and stashes the Auth0 claims. Does NOT
    // require a matching local user — used by /api/auth/me and
    // /api/auth/provision, which handle that lookup/creation themselves.
    verifyAuth0Token: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    // Verifies the token AND requires a provisioned local user. Used by
    // every other protected route.
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireRole: (...roles: Array<"RECRUITER" | "BU_MANAGER">) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface FastifyRequest {
    auth0: Auth0Claims;
    user: AuthedUser;
  }
}

let jwks: JWTVerifyGetKey | null = null;

function getJwks(): JWTVerifyGetKey {
  if (jwks) return jwks;

  // Explicit, opt-in escape hatch for e2e tests only: verifies tokens signed
  // with the fixed throwaway keypair in tests/fixtures/e2e-keypair.json
  // instead of a real Auth0 tenant. Requires setting this exact env var —
  // never activates from NODE_ENV alone, so it can't accidentally fire.
  if (process.env.E2E_TEST_MODE === "true") {
    const fixturePath = join(__dirname, "../../tests/fixtures/e2e-keypair.json");
    const { publicJwk } = JSON.parse(readFileSync(fixturePath, "utf-8"));
    jwks = createLocalJWKSet({ keys: [publicJwk] });
    return jwks;
  }

  const domain = process.env.AUTH0_DOMAIN;
  if (!domain) throw new Error("AUTH0_DOMAIN is not set");
  jwks = createRemoteJWKSet(new URL(`https://${domain}/.well-known/jwks.json`));
  return jwks;
}

// Test-only seam: lets the test suite verify locally-signed tokens instead of
// requiring a real Auth0 tenant in CI. Never called in production code paths.
export function setJwksForTesting(keySet: JWTVerifyGetKey) {
  jwks = keySet;
}

async function extractClaims(request: FastifyRequest): Promise<Auth0Claims> {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new Error("Missing bearer token");
  const token = header.slice(7);
  const { payload } = await jwtVerify(token, getJwks(), {
    issuer: `https://${process.env.AUTH0_DOMAIN}/`,
    audience: process.env.AUTH0_AUDIENCE,
  });
  if (!payload.sub) throw new Error("Token missing sub claim");
  return { sub: payload.sub };
}

const authPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.decorate("verifyAuth0Token", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      request.auth0 = await extractClaims(request);
    } catch {
      reply.code(401).send({ error: "Invalid or expired token" });
    }
  });

  fastify.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      request.auth0 = await extractClaims(request);
    } catch {
      return reply.code(401).send({ error: "Invalid or expired token" });
    }
    const user = await prisma.user.findUnique({ where: { auth0Sub: request.auth0.sub } });
    if (!user) {
      return reply.code(401).send({ error: "Account not provisioned. Call /api/auth/provision first." });
    }
    request.user = { id: user.id, email: user.email, name: user.name, role: user.role, locale: user.locale };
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
