"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { MissionStatusPill } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatMoney } from "@/lib/format";
import type { Mission, Attachment, Client } from "@/lib/types";
import { PipelineBoard } from "./PipelineBoard";
import { AttachCandidateModal } from "./AttachCandidateModal";

type MissionDetail = Mission & { client: Client; attachments: Attachment[] };

export default function MissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [mission, setMission] = useState<MissionDetail | null>(null);
  const [showAttach, setShowAttach] = useState(false);

  const refresh = useCallback(() => {
    api.get<{ mission: MissionDetail }>(`/api/missions/${id}`).then((res) => setMission(res.mission));
  }, [id]);

  useEffect(refresh, [refresh]);

  if (!mission) return <div className="text-sm text-text-3">Loading mission…</div>;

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
