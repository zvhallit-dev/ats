"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { VisaPill, Tag } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { formatMoney } from "@/lib/format";
import type { Candidate } from "@/lib/types";
import { NewCandidateModal } from "./NewCandidateModal";

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [query, setQuery] = useState("");
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [showNew, setShowNew] = useState(false);

  function refresh() {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (unassignedOnly) params.set("unassigned", "true");
    api.get<{ candidates: Candidate[] }>(`/api/candidates?${params.toString()}`).then((res) => setCandidates(res.candidates));
  }

  useEffect(() => {
    const t = setTimeout(refresh, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, unassignedOnly]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text">Talent Pool</h1>
          <p className="text-sm text-text-3">Every candidate, independent of any mission.</p>
        </div>
        <Button onClick={() => setShowNew(true)}>New candidate</Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          placeholder="Search name, role, or skill…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="input w-72"
        />
        <label className="flex items-center gap-2 text-sm text-text-2">
          <input type="checkbox" checked={unassignedOnly} onChange={(e) => setUnassignedOnly(e.target.checked)} />
          Not on any mission
        </label>
      </div>

      {candidates === null ? (
        <div className="text-sm text-text-3">Loading candidates…</div>
      ) : candidates.length === 0 ? (
        <EmptyState title="No candidates match" description="Try clearing your search or filters." />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {candidates.map((c) => (
            <Link key={c.id} href={`/candidates/${c.id}`}>
              <Card className="flex h-full flex-col gap-2 transition-shadow hover:shadow-card-lg">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium text-text">{c.fullName}</h3>
                  <VisaPill status={c.visaStatus} />
                </div>
                <div className="text-sm text-text-2">{c.currentRole}</div>
                <div className="text-xs text-text-3">
                  {c.location}, {c.country}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {c.skills.slice(0, 3).map((s) => (
                    <Tag key={s}>{s}</Tag>
                  ))}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-xs text-text-3">
                  <span>{formatMoney(c.expectedSalaryAmount, c.expectedSalaryCurrency)}</span>
                  <span>{c.missionCount ? `${c.missionCount} mission(s)` : "Not on any mission"}</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {showNew && (
        <NewCandidateModal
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
