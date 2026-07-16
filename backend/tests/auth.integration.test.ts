import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { resetDb, seedFixtures, buildTestApp, authHeader, signTestToken, subFor } from "./helpers";
import { prisma } from "../src/lib/prisma";

describe("auth (Auth0)", () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>;

  beforeAll(async () => {
    app = await buildTestApp();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await resetDb();
    await seedFixtures();
  });

  it("rejects any protected route without a token", async () => {
    const res = await app.inject({ method: "GET", url: "/api/missions" });
    expect(res.statusCode).toBe(401);
  });

  it("rejects a malformed bearer token", async () => {
    const res = await app.inject({ method: "GET", url: "/api/auth/me", headers: { authorization: "Bearer not-a-real-jwt" } });
    expect(res.statusCode).toBe(401);
  });

  it("rejects a token with the wrong audience", async () => {
    const token = await signTestToken(subFor("recruiter@test.com"), { audience: "some-other-api" });
    const res = await app.inject({ method: "GET", url: "/api/auth/me", headers: { authorization: `Bearer ${token}` } });
    expect(res.statusCode).toBe(401);
  });

  it("rejects a token with the wrong issuer", async () => {
    const token = await signTestToken(subFor("recruiter@test.com"), { issuer: "https://not-our-tenant.example/" });
    const res = await app.inject({ method: "GET", url: "/api/auth/me", headers: { authorization: `Bearer ${token}` } });
    expect(res.statusCode).toBe(401);
  });

  it("rejects an expired token", async () => {
    const token = await signTestToken(subFor("recruiter@test.com"), { expired: true });
    const res = await app.inject({ method: "GET", url: "/api/auth/me", headers: { authorization: `Bearer ${token}` } });
    expect(res.statusCode).toBe(401);
  });

  it("returns 404 from /api/auth/me for a valid token with no provisioned user yet", async () => {
    const token = await signTestToken(subFor("brand-new@test.com"));
    const res = await app.inject({ method: "GET", url: "/api/auth/me", headers: { authorization: `Bearer ${token}` } });
    expect(res.statusCode).toBe(404);
  });

  it("provisioning a brand-new email creates a RECRUITER by default", async () => {
    const token = await signTestToken(subFor("brand-new@test.com"));
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/provision",
      headers: { authorization: `Bearer ${token}` },
      payload: { email: "brand-new@test.com", name: "Brand New" },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().user.role).toBe("RECRUITER");
  });

  it("provisioning links a pre-seeded row by email and preserves its role (BU_MANAGER)", async () => {
    const token = await signTestToken(subFor("manager@test.com"));
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/provision",
      headers: { authorization: `Bearer ${token}` },
      payload: { email: "manager@test.com", name: "Sami Tabet" },
    });
    expect(res.statusCode).toBe(200); // linked, not created
    expect(res.json().user.role).toBe("BU_MANAGER");

    const updated = await prisma.user.findUnique({ where: { email: "manager@test.com" } });
    expect(updated?.auth0Sub).toBe(subFor("manager@test.com"));
  });

  it("provisioning is idempotent for the same Auth0 identity", async () => {
    const header = await authHeader(app, "manager@test.com");
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/provision",
      headers: { authorization: header },
      payload: { email: "manager@test.com", name: "Sami Tabet" },
    });
    expect(res.statusCode).toBe(200);
  });

  it("returns the linked user from /api/auth/me after provisioning", async () => {
    const header = await authHeader(app, "recruiter@test.com");
    const res = await app.inject({ method: "GET", url: "/api/auth/me", headers: { authorization: header } });
    expect(res.statusCode).toBe(200);
    expect(res.json().user.role).toBe("RECRUITER");
  });

  it("allows a provisioned user to access protected routes", async () => {
    const header = await authHeader(app, "recruiter@test.com");
    const res = await app.inject({ method: "GET", url: "/api/missions", headers: { authorization: header } });
    expect(res.statusCode).toBe(200);
  });

  it("does not allow a client to self-assign a role via provision", async () => {
    const token = await signTestToken(subFor("sneaky@test.com"));
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/provision",
      headers: { authorization: `Bearer ${token}` },
      // role is not part of the accepted schema — even if sent, it's ignored.
      payload: { email: "sneaky@test.com", name: "Sneaky", role: "BU_MANAGER" },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().user.role).toBe("RECRUITER");
  });
});
