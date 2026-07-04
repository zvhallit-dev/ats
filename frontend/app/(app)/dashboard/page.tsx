"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { StagePill } from "@/components/ui/Badge";
import { STAGE_ORDER } from "@/lib/stage";
import type { Stage, Attachment } from "@/lib/types";

type Summary = {
  missionCounts: { active: number; onHold: number; completed: number; closed: number };
  totalMissions: number;
  totalCandidates: number;
  stageDistribution: Record<Stage, number>;
  pendingApprovals: number;
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [pending, setPending] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const isManager = user.role === "BU_MANAGER";
    const query = isManager ? "" : `?ownerId=${user.id}`;
    Promise.all([
      api.get<Summary>(`/api/dashboard/summary${query}`),
      isManager ? api.get<{ attachments: Attachment[] }>("/api/pipeline/pending-approvals") : Promise.resolve({ attachments: [] }),
    ])
      .then(([s, p]) => {
        setSummary(s);
        setPending(p.attachments);
      })
      .finally(() => setLoading(false));
  }, [user]);

  if (loading || !summary) {
    return <div className="text-sm text-text-3">Loading dashboard…</div>;
  }

  const isManager = user?.role === "BU_MANAGER";
  const maxStage = Math.max(1, ...STAGE_ORDER.map((s) => summary.stageDistribution[s]));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-text">
          {isManager ? "Team overview" : `Welcome back, ${user?.name.split(" ")[0]}`}
        </h1>
        <p className="text-sm text-text-3">
          {isManager ? "All missions and pipeline activity across the desk." : "Your missions and pipeline activity."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Active missions" value={summary.missionCounts.active} />
        <StatCard label="On hold" value={summary.missionCounts.onHold} />
        <StatCard label="Completed" value={summary.missionCounts.completed} />
        <StatCard label="Candidates in pool" value={summary.totalCandidates} />
      </div>

      {isManager && (
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">Pending your approval</h2>
            <StagePill stage="CV_SENT" />
          </div>
          {pending.length === 0 ? (
            <p className="text-sm text-text-3">No CVs waiting on your approval right now.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {pending.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/missions/${a.missionId}`}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm hover:bg-surface-3"
                  >
                    <span className="font-medium text-text">{a.candidate?.fullName}</span>
                    <span className="text-text-3">{a.mission?.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card>
        <h2 className="mb-4 text-sm font-semibold text-text">Pipeline by stage</h2>
        <div className="flex items-end gap-4">
          {STAGE_ORDER.map((stage) => {
            const count = summary.stageDistribution[stage];
            return (
              <div key={stage} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-sm font-semibold text-text">{count}</span>
                <div className="flex h-28 w-full items-end rounded-md bg-surface-3">
                  <div
                    className="w-full rounded-md bg-brand transition-all"
                    style={{ height: `${(count / maxStage) * 100}%`, minHeight: count > 0 ? 6 : 0 }}
                  />
                </div>
                <span className="text-center text-[11px] leading-tight text-text-3">
                  <StagePill stage={stage} />
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-4">
      <div className="text-2xl font-semibold text-text">{value}</div>
      <div className="text-xs text-text-3">{label}</div>
    </Card>
  );
}
