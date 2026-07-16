import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { resetDb, seedFixtures, buildTestApp, authHeader } from "./helpers";
import { prisma } from "../src/lib/prisma";

describe("role management", () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>;
  let fixtures: Awaited<ReturnType<typeof seedFixtures>>;

  beforeAll(async () => {
    app = await buildTestApp();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await resetDb();
    fixtures = await seedFixtures();
  });

  it("lets a BU Manager promote a Recruiter to BU Manager", async () => {
    const managerAuth = await authHeader(app, "manager@test.com");
    const res = await app.inject({
      method: "PATCH",
      url: `/api/users/${fixtures.recruiter.id}/role`,
      headers: { authorization: managerAuth },
      payload: { role: "BU_MANAGER" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().user.role).toBe("BU_MANAGER");

    const updated = await prisma.user.findUnique({ where: { id: fixtures.recruiter.id } });
    expect(updated?.role).toBe("BU_MANAGER");
  });

  it("lets a BU Manager demote another BU Manager back to Recruiter", async () => {
    const otherManager = await prisma.user.create({
      data: { email: "other-manager@test.com", name: "Other Manager", role: "BU_MANAGER" },
    });
    const managerAuth = await authHeader(app, "manager@test.com");
    const res = await app.inject({
      method: "PATCH",
      url: `/api/users/${otherManager.id}/role`,
      headers: { authorization: managerAuth },
      payload: { role: "RECRUITER" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().user.role).toBe("RECRUITER");
  });

  it("blocks a Recruiter from changing anyone's role", async () => {
    const recruiterAuth = await authHeader(app, "recruiter@test.com");
    const res = await app.inject({
      method: "PATCH",
      url: `/api/users/${fixtures.manager.id}/role`,
      headers: { authorization: recruiterAuth },
      payload: { role: "RECRUITER" },
    });
    expect(res.statusCode).toBe(403);
  });

  it("blocks a BU Manager from changing their own role", async () => {
    const managerAuth = await authHeader(app, "manager@test.com");
    const res = await app.inject({
      method: "PATCH",
      url: `/api/users/${fixtures.manager.id}/role`,
      headers: { authorization: managerAuth },
      payload: { role: "RECRUITER" },
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().error).toMatch(/own role/i);
  });

  it("404s for a nonexistent user", async () => {
    const managerAuth = await authHeader(app, "manager@test.com");
    const res = await app.inject({
      method: "PATCH",
      url: `/api/users/does-not-exist/role`,
      headers: { authorization: managerAuth },
      payload: { role: "RECRUITER" },
    });
    expect(res.statusCode).toBe(404);
  });

  it("rejects an invalid role value", async () => {
    const managerAuth = await authHeader(app, "manager@test.com");
    const res = await app.inject({
      method: "PATCH",
      url: `/api/users/${fixtures.recruiter.id}/role`,
      headers: { authorization: managerAuth },
      payload: { role: "SUPERADMIN" },
    });
    expect(res.statusCode).toBe(400);
  });
});
