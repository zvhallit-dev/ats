import { describe, it, expect } from "vitest";
import { checkStageGate, STAGE_ORDER } from "../src/lib/pipeline";

describe("checkStageGate", () => {
  it("blocks entering CV_SENT without consent", () => {
    const err = checkStageGate({ toStage: "CV_SENT", consentGiven: false, cvApprovedAt: null });
    expect(err).toMatch(/consent/i);
  });

  it("allows entering CV_SENT with consent", () => {
    const err = checkStageGate({ toStage: "CV_SENT", consentGiven: true, cvApprovedAt: null });
    expect(err).toBeNull();
  });

  it("blocks entering SUBMITTED_TO_CLIENT without a CV approval", () => {
    const err = checkStageGate({ toStage: "SUBMITTED_TO_CLIENT", consentGiven: true, cvApprovedAt: null });
    expect(err).toMatch(/BU Manager/i);
  });

  it("allows entering SUBMITTED_TO_CLIENT once the CV is approved", () => {
    const err = checkStageGate({ toStage: "SUBMITTED_TO_CLIENT", consentGiven: true, cvApprovedAt: new Date() });
    expect(err).toBeNull();
  });

  it("has no gate on the other five stages regardless of consent/approval", () => {
    const ungated = STAGE_ORDER.filter((s) => s !== "CV_SENT" && s !== "SUBMITTED_TO_CLIENT");
    for (const stage of ungated) {
      const err = checkStageGate({ toStage: stage, consentGiven: false, cvApprovedAt: null });
      expect(err).toBeNull();
    }
  });

  it("defines the pipeline in the correct order", () => {
    expect(STAGE_ORDER).toEqual([
      "LONGLIST",
      "SHORTLIST",
      "INTERVIEW",
      "CV_SENT",
      "SUBMITTED_TO_CLIENT",
      "OFFER",
      "PLACED",
    ]);
  });
});
