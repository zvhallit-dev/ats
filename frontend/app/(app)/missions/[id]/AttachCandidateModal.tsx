"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { VisaPill } from "@/components/ui/Badge";
import type { Candidate } from "@/lib/types";

export function AttachCandidateModal({
  missionId,
  existingCandidateIds,
  onClose,
  onAttached,
}: {
  missionId: string;
  existingCandidateIds: string[];
  onClose: () => void;
  onAttached: () => void;
}) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.get<{ candidates: Candidate[] }>(`/api/candidates${query ? `?q=${encodeURIComponent(query)}` : ""}`).then((res) => {
      if (!cancelled) setCandidates(res.candidates);
    });
    return () => {
      cancelled = true;
    };
    // existingCandidateIds is applied at render time below, not refetched on — it
    // shouldn't trigger a new request (and a new array identity every render would).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const results = candidates.filter((c) => !existingCandidateIds.includes(c.id));

  async function attach(candidateId: string) {
    setError(null);
    setBusyId(candidateId);
    try {
      await api.post("/api/attachments", { missionId, candidateId });
      onAttached();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not attach candidate");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Modal title="Attach a candidate" onClose={onClose}>
      <input
        autoFocus
        placeholder="Search the talent pool…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="input mb-3 w-full"
      />
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {results.length === 0 && <p className="text-sm text-text-3">No matching candidates in the pool.</p>}
        {results.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5">
            <div>
              <div className="text-sm font-medium text-text">{c.fullName}</div>
              <div className="text-xs text-text-3">{c.currentRole}</div>
            </div>
            <div className="flex items-center gap-2">
              <VisaPill status={c.visaStatus} />
              <Button className="!py-1 !text-xs" onClick={() => attach(c.id)} disabled={busyId === c.id}>
                Attach
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
