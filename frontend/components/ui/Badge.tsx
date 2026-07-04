import type { Stage, MissionStatus } from "@/lib/types";
import { STAGE_LABELS, STAGE_STYLES } from "@/lib/stage";

export function StagePill({ stage }: { stage: Stage }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${STAGE_STYLES[stage]}`}
    >
      {STAGE_LABELS[stage]}
    </span>
  );
}

const VISA_STYLES: Record<string, string> = {
  "GCC National": "bg-green-50 text-green-700 border-green-200",
  Citizen: "bg-green-50 text-green-700 border-green-200",
  "Work permit: EU": "bg-blue-50 text-blue-700 border-blue-200",
  "Visa: Sponsored": "bg-amber-50 text-amber-800 border-amber-200",
  "Requires sponsorship": "bg-red-50 text-red-700 border-red-200",
};

export function VisaPill({ status }: { status: string }) {
  const style = VISA_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${style}`}>
      {status}
    </span>
  );
}

const MISSION_STATUS_STYLES: Record<MissionStatus, string> = {
  ACTIVE: "bg-green-50 text-green-700 border-green-200",
  ON_HOLD: "bg-amber-50 text-amber-800 border-amber-200",
  COMPLETED: "bg-blue-50 text-blue-700 border-blue-200",
  CLOSED: "bg-slate-100 text-slate-600 border-slate-200",
};

const MISSION_STATUS_LABELS: Record<MissionStatus, string> = {
  ACTIVE: "Active",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
  CLOSED: "Closed",
};

export function MissionStatusPill({ status }: { status: MissionStatus }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${MISSION_STATUS_STYLES[status]}`}
    >
      {MISSION_STATUS_LABELS[status]}
    </span>
  );
}

export function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-border bg-surface-2 px-2.5 py-1 text-xs font-medium text-text-2">
      {children}
    </span>
  );
}
