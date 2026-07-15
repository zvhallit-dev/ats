"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { Card } from "@/components/ui/Card";
import { VisaPill, Tag, StagePill } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ResourceError } from "@/components/ui/ResourceError";
import { formatMoney } from "@/lib/format";
import type { Candidate, Attachment, Mission, Client } from "@/lib/types";

type CandidateDetail = Candidate & {
  attachments: (Attachment & { mission: Mission & { client: Client } })[];
};

export default function CandidateProfilePage() {
  const { id } = useParams<{ id: string }>();

  const { data: candidate, error, loading, refresh } = useResource(
    () => api.get<{ candidate: CandidateDetail }>(`/api/candidates/${id}`).then((res) => res.candidate),
    [id]
  );

  if (loading) return <div className="text-sm text-text-3">Loading candidate…</div>;
  if (error || !candidate) {
    return <ResourceError error={error ?? new Error("Not found")} backHref="/candidates" backLabel="Talent Pool" onRetry={refresh} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/candidates" className="w-fit text-sm text-text-3 hover:text-text">
        ← Talent Pool
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-text">{candidate.fullName}</h1>
            <p className="text-sm text-text-2">{candidate.currentRole}</p>
            <p className="mt-1 text-xs text-text-3">
              {candidate.location}, {candidate.country} · {candidate.email} · {candidate.phone || "—"}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <VisaPill status={candidate.visaStatus} />
            <span className="text-sm font-medium text-text">
              {formatMoney(candidate.expectedSalaryAmount, candidate.expectedSalaryCurrency)}
            </span>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <h2 className="mb-3 text-sm font-semibold text-text">Experience</h2>
            <p className="text-sm text-text-2">{candidate.experienceSummary || "No summary on file."}</p>
          </Card>

          <Card>
            <h2 className="mb-3 text-sm font-semibold text-text">Skills</h2>
            <div className="flex flex-wrap gap-1.5">
              {candidate.skills.length ? candidate.skills.map((s) => <Tag key={s}>{s}</Tag>) : <p className="text-sm text-text-3">No skills recorded.</p>}
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="mb-3 text-sm font-semibold text-text">Attached missions</h2>
            {candidate.attachments.length === 0 ? (
              <EmptyState title="Not attached to any mission yet" description="Attach this candidate from a mission's pipeline board." />
            ) : (
              <div className="flex flex-col gap-2">
                {candidate.attachments.map((a) => (
                  <Link
                    key={a.id}
                    href={`/missions/${a.missionId}`}
                    className="flex flex-col gap-1 rounded-lg border border-border p-2.5 hover:bg-surface-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-text">{a.mission.title}</span>
                      <StagePill stage={a.stage} />
                    </div>
                    <span className="text-xs text-text-3">
                      {a.mission.client.name}
                      {a.status !== "ACTIVE" && (
                        <span className="ml-2 font-medium text-red-600">
                          {a.status === "REJECTED" ? "Rejected" : "Withdrawn"}
                        </span>
                      )}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
