export type Role = "RECRUITER" | "BU_MANAGER";
export type Locale = "en" | "fr";
export type MissionStatus = "ACTIVE" | "ON_HOLD" | "COMPLETED" | "CLOSED";
export type AttachmentStatus = "ACTIVE" | "REJECTED" | "WITHDRAWN";

export type Stage =
  | "LONGLIST"
  | "SHORTLIST"
  | "INTERVIEW"
  | "CV_SENT"
  | "SUBMITTED_TO_CLIENT"
  | "OFFER"
  | "PLACED";

export type AuthedUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  locale: Locale;
};

export type UserSummary = {
  id: string;
  name: string;
  email: string;
  role: Role;
  locale: Locale;
};

export type Client = {
  id: string;
  name: string;
  country: string;
  contactName: string;
  contactEmail: string;
  missionCount?: number;
  activeMissionCount?: number;
};

export type Mission = {
  id: string;
  title: string;
  client: { id: string; name: string; country: string };
  country: string;
  location: string;
  feeAmount: string;
  feeCurrency: string;
  openings: number;
  status: MissionStatus;
  owner: { id: string; name: string };
  placed: number;
  activeCandidates: number;
  createdAt: string;
};

export type Candidate = {
  id: string;
  fullName: string;
  email?: string;
  phone?: string | null;
  currentRole: string;
  country: string;
  location: string;
  visaStatus: string;
  expectedSalaryAmount: string | null;
  expectedSalaryCurrency: string | null;
  skills: string[];
  experienceSummary?: string | null;
  missionCount?: number;
};

export type Attachment = {
  id: string;
  missionId: string;
  candidateId: string;
  stage: Stage;
  status: AttachmentStatus;
  consentGiven: boolean;
  consentAt: string | null;
  cvApprovedById: string | null;
  cvApprovedAt: string | null;
  statusReason: string | null;
  statusChangedAt: string | null;
  statusChangedById: string | null;
  createdAt: string;
  updatedAt: string;
  candidate?: Candidate;
  mission?: Mission & { client?: Client };
  cvApprovedBy?: { id: string; name: string } | null;
  statusChangedBy?: { id: string; name: string } | null;
};

export type StageHistoryEntry = {
  id: string;
  fromStage: Stage | null;
  toStage: Stage;
  note: string | null;
  createdAt: string;
  changedBy: { id: string; name: string };
};
