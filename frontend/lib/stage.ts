import type { Stage } from "./types";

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

// Tailwind classes per stage — mirrors the tone system in the design (slate / violet / blue / amber / teal / green).
export const STAGE_STYLES: Record<Stage, string> = {
  LONGLIST: "bg-slate-100 text-slate-700 border-slate-200",
  SHORTLIST: "bg-violet-50 text-violet-700 border-violet-200",
  INTERVIEW: "bg-blue-50 text-blue-700 border-blue-200",
  CV_SENT: "bg-amber-50 text-amber-800 border-amber-200",
  SUBMITTED_TO_CLIENT: "bg-orange-50 text-orange-800 border-orange-200",
  OFFER: "bg-teal-50 text-teal-700 border-teal-200",
  PLACED: "bg-green-50 text-green-700 border-green-200",
};
