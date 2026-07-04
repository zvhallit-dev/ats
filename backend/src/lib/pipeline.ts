import type { Stage } from "@prisma/client";

export const STAGE_ORDER: Stage[] = [
  "LONGLIST",
  "SHORTLIST",
  "INTERVIEW",
  "CV_SENT",
  "SUBMITTED_TO_CLIENT",
  "OFFER",
  "PLACED",
];

export const STAGE_LABELS: Record<Stage, string> = {
  LONGLIST: "Longlist",
  SHORTLIST: "Shortlist",
  INTERVIEW: "Interview",
  CV_SENT: "CV Sent",
  SUBMITTED_TO_CLIENT: "Submitted to Client",
  OFFER: "Offer",
  PLACED: "Placed",
};

type GateCheckInput = {
  toStage: Stage;
  consentGiven: boolean;
  cvApprovedAt: Date | null;
};

/**
 * Two mandatory compliance gates on the pipeline:
 *  - Consent gate: candidate consent (checkbox + timestamp) is required
 *    before an attachment can enter CV_SENT.
 *  - Two-stage CV submission: a BU Manager must approve the CV before the
 *    attachment can advance from CV_SENT into SUBMITTED_TO_CLIENT, which is
 *    when the full candidate report is released to the client.
 */
export function checkStageGate({ toStage, consentGiven, cvApprovedAt }: GateCheckInput): string | null {
  if (toStage === "CV_SENT" && !consentGiven) {
    return "Candidate consent is required before the CV can be sent.";
  }
  if (toStage === "SUBMITTED_TO_CLIENT" && !cvApprovedAt) {
    return "A BU Manager must approve the CV before it can be submitted to the client.";
  }
  return null;
}
