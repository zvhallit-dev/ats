"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { MissionStatusPill } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatMoney } from "@/lib/format";
import type { Mission, MissionStatus } from "@/lib/types";
import { NewMissionModal } from "./NewMissionModal";

const GROUPS: { status: MissionStatus; label: string }[] = [
  { status: "ACTIVE", label: "Active" },
  { status: "ON_HOLD", label: "On hold" },
  { status: "COMPLETED", label: "Completed" },
  { status: "CLOSED", label: "Closed" },
];

export default function MissionsPage() {
  const [missions, setMissions] = useState<Mission[] | null>(null);
  const [showNew, setShowNew] = useState(false);

  function refresh() {
    api.get<{ missions: Mission[] }>("/api/missions").then((res) => setMissions(res.missions));
  }

  useEffect(refresh, []);

  if (!missions) return <div className="text-sm text-text-3">Loading missions…</div>;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text">Missions</h1>
          <p className="text-sm text-text-3">All client mandates, grouped by status.</p>
        </div>
        <Button onClick={() => setShowNew(true)}>New mission</Button>
      </div>

      {missions.length === 0 ? (
        <EmptyState title="No missions yet" description="Create your first mission to start building a pipeline." />
      ) : (
        GROUPS.map((group) => {
          const items = missions.filter((m) => m.status === group.status);
          if (items.length === 0) return null;
          return (
            <div key={group.status}>
              <h2 className="mb-2 text-sm font-semibold text-text-2">
                {group.label} <span className="text-text-3">({items.length})</span>
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((m) => (
                  <Link key={m.id} href={`/missions/${m.id}`}>
                    <Card className="flex h-full flex-col gap-3 transition-shadow hover:shadow-card-lg">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-medium leading-tight text-text">{m.title}</h3>
                        <MissionStatusPill status={m.status} />
                      </div>
                      <div className="text-sm text-text-2">
                        {m.client.name} · {m.country}
                      </div>
                      <div className="text-xs text-text-3">{m.location}</div>
                      <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-xs text-text-3">
                        <span>Fee: {formatMoney(m.feeAmount, m.feeCurrency)}</span>
                        <span>
                          {m.placed}/{m.openings} placed · {m.activeCandidates} in pipeline
                        </span>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          );
        })
      )}

      {showNew && (
        <NewMissionModal
          onClose={() => setShowNew(false)}
          onCreated={() => {
            setShowNew(false);
            refresh();
          }}
        />
      )}
    </div>
  );
}
