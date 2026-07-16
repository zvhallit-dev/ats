import { generateKeyPair, SignJWT, exportJWK, createLocalJWKSet, type JWK } from "jose";
import { prisma } from "../src/lib/prisma";
import { buildApp } from "../src/app";
import { setJwksForTesting } from "../src/plugins/auth";

const ISSUER = `https://${process.env.AUTH0_DOMAIN}/`;
const AUDIENCE = process.env.AUTH0_AUDIENCE!;
const KID = "test-key";

let ready: Promise<CryptoKey> | null = null;

// Generates a throwaway RSA keypair once per test run, publishes the public
// half as a local JWKS the auth plugin will verify against (via the
// setJwksForTesting test seam), and returns the private key for signing
// test tokens. This means the test suite never talks to a real Auth0
// tenant — it exercises the exact same jose verify() code path with a
// stand-in key.
function getSigningKey(): Promise<CryptoKey> {
  if (!ready) {
    ready = (async () => {
      const { publicKey, privateKey } = await generateKeyPair("RS256");
      const jwk: JWK = await exportJWK(publicKey);
      jwk.kid = KID;
      jwk.alg = "RS256";
      jwk.use = "sig";
      setJwksForTesting(createLocalJWKSet({ keys: [jwk] }));
      return privateKey;
    })();
  }
  return ready;
}

export async function signTestToken(sub: string, overrides: { audience?: string; issuer?: string; expired?: boolean } = {}) {
  const privateKey = await getSigningKey();
  return new SignJWT({})
    .setProtectedHeader({ alg: "RS256", kid: KID })
    .setSubject(sub)
    .setIssuer(overrides.issuer ?? ISSUER)
    .setAudience(overrides.audience ?? AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(overrides.expired ? "-1h" : "1h")
    .sign(privateKey);
}

export function subFor(email: string) {
  return `auth0|test-${email}`;
}

export async function resetDb() {
  await prisma.stageHistory.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.mission.deleteMany();
  await prisma.candidate.deleteMany();
  await prisma.client.deleteMany();
  await prisma.user.deleteMany();
}

export async function seedFixtures() {
  const recruiter = await prisma.user.create({
    data: { email: "recruiter@test.com", name: "Test Recruiter", role: "RECRUITER" },
  });
  const manager = await prisma.user.create({
    data: { email: "manager@test.com", name: "Test Manager", role: "BU_MANAGER" },
  });
  const client = await prisma.client.create({
    data: { name: "Test Client", country: "France", contactName: "Contact", contactEmail: "contact@test.com" },
  });
  const mission = await prisma.mission.create({
    data: {
      title: "Test Mission",
      clientId: client.id,
      country: "France",
      location: "Paris",
      feeAmount: 10000,
      feeCurrency: "EUR",
      ownerId: recruiter.id,
    },
  });
  const candidate = await prisma.candidate.create({
    data: {
      fullName: "Test Candidate",
      email: "candidate@test.com",
      currentRole: "Engineer",
      country: "France",
      location: "Paris",
      visaStatus: "Citizen",
      skills: ["Testing"],
    },
  });

  return { recruiter, manager, client, mission, candidate };
}

export async function buildTestApp() {
  await getSigningKey();
  const app = buildApp();
  await app.ready();
  return app;
}

// Simulates the real first-login flow: sign a token for this email, then
// call /api/auth/provision (which links a pre-seeded row by email if one
// exists, preserving its role — exactly like a real Auth0 login would).
// Returns the bearer header value to use on subsequent requests.
export async function authHeader(app: Awaited<ReturnType<typeof buildTestApp>>, email: string, name = "Test User") {
  const token = await signTestToken(subFor(email));
  const res = await app.inject({
    method: "POST",
    url: "/api/auth/provision",
    headers: { authorization: `Bearer ${token}` },
    payload: { email, name },
  });
  if (res.statusCode >= 400) {
    throw new Error(`Failed to provision test user ${email}: ${res.statusCode} ${res.body}`);
  }
  return `Bearer ${token}`;
}
