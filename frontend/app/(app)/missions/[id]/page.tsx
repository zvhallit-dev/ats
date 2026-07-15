"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { Card } from "@/components/ui/Card";
import { MissionStatusPill } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ResourceError } from "@/components/ui/ResourceError";
import { formatMoney } from "@/lib/format";
import type { Mission, Attachment, Client } from "@/lib/types";
import { PipelineBoard } from "./PipelineBoard";
import { AttachCandidateModal } from "./AttachCandidateModal";

type MissionDetail = Mission & { client: Client; attachments: Attachment[] };

export default function MissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [showAttach, setShowAttach] = useState(false);

  const { data: mission, error, loading, refresh } = useResource(
    () => api.get<{ mission: MissionDetail }>(`/api/missions/${id}`).then((res) => res.mission),
    [id]
  );

  if (loading) return <div className="text-sm text-text-3">Loading mission…</div>;
  if (error || !mission) {
    return <ResourceError error={error ?? new Error("Not found")} backHref="/missions" backLabel="All missions" onRetry={refresh} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/missions" className="w-fit text-sm text-text-3 hover:text-text">
        ← All missions
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <h1 className="text-lg font-semibold text-text">{mission.title}</h1>
              <MissionStatusPill status={mission.status} />
            </div>
            <p className="text-sm text-text-2">
              {mission.client.name} · {mission.location}, {mission.country}
            </p>
            <p className="mt-1 text-xs text-text-3">
              Fee {formatMoney(mission.feeAmount, mission.feeCurrency)} · Owner {mission.owner.name} · {mission.openings}{" "}
              opening{mission.openings > 1 ? "s" : ""}
            </p>
          </div>
          <Button onClick={() => setShowAttach(true)}>Attach candidate</Button>
        </div>
      </Card>

      <PipelineBoard mission={mission} onChange={refresh} />

      {showAttach && (
        <AttachCandidateModal
          missionId={mission.id}
          existingCandidateIds={mission.attachments.map((a) => a.candidateId)}
          onClose={() => setShowAttach(false)}
          onAttached={() => {
            setShowAttach(false);
            refresh();
          }}
        />
      )}
    </div>
  );
}
