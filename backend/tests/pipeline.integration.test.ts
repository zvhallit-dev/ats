import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { resetDb, seedFixtures, buildTestApp, loginCookie } from "./helpers";
import { prisma } from "../src/lib/prisma";

describe("pipeline compliance gates", () => {
  let app: Awaited<ReturnType<typeof buildTestApp>>;
  let fixtures: Awaited<ReturnType<typeof seedFixtures>>;
  let recruiterCookie: string;
  let managerCookie: string;
  let attachmentId: string;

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
    recruiterCookie = await loginCookie(app, "recruiter@test.com");
    managerCookie = await loginCookie(app, "manager@test.com");

    const attachRes = await app.inject({
      method: "POST",
      url: "/api/attachments",
      headers: { cookie: recruiterCookie },
      payload: { missionId: fixtures.mission.id, candidateId: fixtures.candidate.id },
    });
    attachmentId = attachRes.json().attachment.id;
  });

  it("creates a new attachment at Longlist", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/api/attachments/${attachmentId}`,
      headers: { cookie: recruiterCookie },
    });
    expect(res.json().attachment.stage).toBe("LONGLIST");
    expect(res.json().attachment.status).toBe("ACTIVE");
  });

  it("rejects attaching the same candidate to the same mission twice", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/attachments",
      headers: { cookie: recruiterCookie },
      payload: { missionId: fixtures.mission.id, candidateId: fixtures.candidate.id },
    });
    expect(res.statusCode).toBe(409);
  });

  it("blocks moving to CV_SENT without consent", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: `/api/attachments/${attachmentId}/stage`,
      headers: { cookie: recruiterCookie },
      payload: { toStage: "CV_SENT" },
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().error).toMatch(/consent/i);
  });

  it("allows moving to CV_SENT after consent is recorded, and stamps who/when", async () => {
    const consentRes = await app.inject({
      method: "POST",
      url: `/api/attachments/${attachmentId}/consent`,
      headers: { cookie: recruiterCookie },
    });
    expect(consentRes.json().attachment.consentGiven).toBe(true);
    expect(consentRes.json().attachment.consentAt).not.toBeNull();

    const stageRes = await app.inject({
      method: "PATCH",
      url: `/api/attachments/${attachmentId}/stage`,
      headers: { cookie: recruiterCookie },
      payload: { toStage: "CV_SENT" },
    });
    expect(stageRes.statusCode).toBe(200);
    expect(stageRes.json().attachment.stage).toBe("CV_SENT");
  });

  it("blocks a recruiter from approving a CV (role-gated)", async () => {
    await app.inject({ method: "POST", url: `/api/attachments/${attachmentId}/consent`, headers: { cookie: recruiterCookie } });
    await app.inject({
      method: "PATCH",
      url: `/api/attachments/${attachmentId}/stage`,
      headers: { cookie: recruiterCookie },
      payload: { toStage: "CV_SENT" },
    });

    const res = await app.inject({
      method: "POST",
      url: `/api/attachments/${attachmentId}/approve-cv`,
      headers: { cookie: recruiterCookie },
    });
    expect(res.statusCode).toBe(403);
  });

  it("blocks moving to SUBMITTED_TO_CLIENT without manager approval, then allows it once approved", async () => {
    await app.inject({ method: "POST", url: `/api/attachments/${attachmentId}/consent`, headers: { cookie: recruiterCookie } });
    await app.inject({
      method: "PATCH",
      url: `/api/attachments/${attachmentId}/stage`,
      headers: { cookie: recruiterCookie },
      payload: { toStage: "CV_SENT" },
    });

    const blocked = await app.inject({
      method: "PATCH",
      url: `/api/attachments/${attachmentId}/stage`,
      headers: { cookie: recruiterCookie },
      payload: { toStage: "SUBMITTED_TO_CLIENT" },
    });
    expect(blocked.statusCode).toBe(403);
    expect(blocked.json().error).toMatch(/BU Manager/i);

    const approve = await app.inject({
      method: "POST",
      url: `/api/attachments/${attachmentId}/approve-cv`,
      headers: { cookie: managerCookie },
    });
    expect(approve.statusCode).toBe(200);
    expect(approve.json().attachment.cvApprovedAt).not.toBeNull();

    const allowed = await app.inject({
      method: "PATCH",
      url: `/api/attachments/${attachmentId}/stage`,
      headers: { cookie: recruiterCookie },
      payload: { toStage: "SUBMITTED_TO_CLIENT" },
    });
    expect(allowed.statusCode).toBe(200);
    expect(allowed.json().attachment.stage).toBe("SUBMITTED_TO_CLIENT");
  });

  it("rejects CV approval attempts before the candidate reaches CV_SENT", async () => {
    const res = await app.inject({
      method: "POST",
      url: `/api/attachments/${attachmentId}/approve-cv`,
      headers: { cookie: managerCookie },
    });
    expect(res.statusCode).toBe(409);
  });

  it("records a stage-history entry for every transition", async () => {
    await app.inject({ method: "POST", url: `/api/attachments/${attachmentId}/consent`, headers: { cookie: recruiterCookie } });
    await app.inject({
      method: "PATCH",
      url: `/api/attachments/${attachmentId}/stage`,
      headers: { cookie: recruiterCookie },
      payload: { toStage: "SHORTLIST" },
    });
    const res = await app.inject({
      method: "GET",
      url: `/api/attachments/${attachmentId}`,
      headers: { cookie: recruiterCookie },
    });
    const history = res.json().attachment.stageHistory;
    expect(history.length).toBeGreaterThanOrEqual(2);
    expect(history[history.length - 1].toStage).toBe("SHORTLIST");
  });

  describe("reject / withdraw", () => {
    it("requires a reason to reject a candidate", async () => {
      const res = await app.inject({
        method: "PATCH",
        url: `/api/attachments/${attachmentId}/status`,
        headers: { cookie: recruiterCookie },
        payload: { status: "REJECTED" },
      });
      expect(res.statusCode).toBe(403);
    });

    it("rejects a candidate with a reason and stamps the audit fields", async () => {
      const res = await app.inject({
        method: "PATCH",
        url: `/api/attachments/${attachmentId}/status`,
        headers: { cookie: recruiterCookie },
        payload: { status: "REJECTED", note: "Not a fit" },
      });
      expect(res.statusCode).toBe(200);
      const att = res.json().attachment;
      expect(att.status).toBe("REJECTED");
      expect(att.statusReason).toBe("Not a fit");
      expect(att.statusChangedAt).not.toBeNull();
    });

    it("can be reactivated back to ACTIVE without a reason", async () => {
      await app.inject({
        method: "PATCH",
        url: `/api/attachments/${attachmentId}/status`,
        headers: { cookie: recruiterCookie },
        payload: { status: "WITHDRAWN", note: "Candidate withdrew" },
      });
      const res = await app.inject({
        method: "PATCH",
        url: `/api/attachments/${attachmentId}/status`,
        headers: { cookie: recruiterCookie },
        payload: { status: "ACTIVE" },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json().attachment.status).toBe("ACTIVE");
      expect(res.json().attachment.statusReason).toBeNull();
    });
  });

  it("excludes an approved-but-not-CV_SENT attachment from the pending-approvals queue", async () => {
    await app.inject({ method: "POST", url: `/api/attachments/${attachmentId}/consent`, headers: { cookie: recruiterCookie } });
    await app.inject({
      method: "PATCH",
      url: `/api/attachments/${attachmentId}/stage`,
      headers: { cookie: recruiterCookie },
      payload: { toStage: "CV_SENT" },
    });

    const before = await app.inject({ method: "GET", url: "/api/pipeline/pending-approvals", headers: { cookie: managerCookie } });
    expect(before.json().attachments.map((a: any) => a.id)).toContain(attachmentId);

    await app.inject({ method: "POST", url: `/api/attachments/${attachmentId}/approve-cv`, headers: { cookie: managerCookie } });

    const after = await app.inject({ method: "GET", url: "/api/pipeline/pending-approvals", headers: { cookie: managerCookie } });
    expect(after.json().attachments.map((a: any) => a.id)).not.toContain(attachmentId);
  });

  it("blocks a recruiter from reading the pending-approvals queue", async () => {
    const res = await app.inject({ method: "GET", url: "/api/pipeline/pending-approvals", headers: { cookie: recruiterCookie } });
    expect(res.statusCode).toBe(403);
  });
});
