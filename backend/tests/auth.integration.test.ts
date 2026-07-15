import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { resetDb, seedFixtures, buildTestApp, loginCookie } from "./helpers";
import { prisma } from "../src/lib/prisma";

describe("auth", () => {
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

  it("rejects an unknown email", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "nobody@test.com", password: "password123" },
    });
    expect(res.statusCode).toBe(401);
  });

  it("rejects a wrong password", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "recruiter@test.com", password: "wrong-password" },
    });
    expect(res.statusCode).toBe(401);
  });

  it("logs in with correct credentials and sets a session cookie", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "recruiter@test.com", password: "password123" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.headers["set-cookie"]).toBeDefined();
    expect(res.json().user.email).toBe("recruiter@test.com");
  });

  it("rejects /api/auth/me without a session cookie", async () => {
    const res = await app.inject({ method: "GET", url: "/api/auth/me" });
    expect(res.statusCode).toBe(401);
  });

  it("returns the current user with a valid session cookie", async () => {
    const cookie = await loginCookie(app, "recruiter@test.com");
    const res = await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } });
    expect(res.statusCode).toBe(200);
    expect(res.json().user.role).toBe("RECRUITER");
  });

  it("rejects any protected route without auth", async () => {
    const res = await app.inject({ method: "GET", url: "/api/missions" });
    expect(res.statusCode).toBe(401);
  });
});
