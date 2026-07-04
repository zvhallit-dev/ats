"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { StagePill, VisaPill } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { STAGE_ORDER, STAGE_LABELS } from "@/lib/stage";
import { formatDateTime } from "@/lib/format";
import type { Attachment, Mission, Client, Stage } from "@/lib/types";

type MissionDetail = Mission & { client: Client; attachments: Attachment[] };

export function PipelineBoard({ mission, onChange }: { mission: MissionDetail; onChange: () => void }) {
  const { user } = useAuth();
  const [consentTarget, setConsentTarget] = useState<Attachment | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function moveStage(attachment: Attachment, toStage: Stage) {
    setError(null);
    setBusyId(attachment.id);
    try {
      await api.patch(`/api/attachments/${attachment.id}/stage`, { toStage });
      onChange();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not move candidate");
    } finally {
      setBusyId(null);
    }
  }

  async function approveCv(attachment: Attachment) {
    setError(null);
    setBusyId(attachment.id);
    try {
      await api.post(`/api/attachments/${attachment.id}/approve-cv`);
      onChange();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not approve CV");
    } finally {
      setBusyId(null);
    }
  }

  function handleAdvance(attachment: Attachment) {
    const idx = STAGE_ORDER.indexOf(attachment.stage);
    const next = STAGE_ORDER[idx + 1];
    if (!next) return;
    if (next === "CV_SENT" && !attachment.consentGiven) {
      setConsentTarget(attachment);
      return;
    }
    moveStage(attachment, next);
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
      )}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {STAGE_ORDER.map((stage) => {
          const items = mission.attachments.filter((a) => a.stage === stage);
          return (
            <div key={stage} className="flex w-[260px] shrink-0 flex-col gap-2 rounded-2xl bg-surface-2 p-3">
              <div className="flex items-center justify-between px-1">
                <StagePill stage={stage} />
                <span className="text-xs text-text-3">{items.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {items.map((a) => (
                  <PipelineCard
                    key={a.id}
                    attachment={a}
                    busy={busyId === a.id}
                    canApprove={user?.role === "BU_MANAGER" && a.stage === "CV_SENT" && !a.cvApprovedAt}
                    onAdvance={() => handleAdvance(a)}
                    onApprove={() => approveCv(a)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {consentTarget && (
        <ConsentModal
          attachment={consentTarget}
          onClose={() => setConsentTarget(null)}
          onConfirmed={async () => {
            await api.post(`/api/attachments/${consentTarget.id}/consent`);
            await moveStage({ ...consentTarget, consentGiven: true }, "CV_SENT");
            setConsentTarget(null);
          }}
        />
      )}
    </div>
  );
}

function PipelineCard({
  attachment,
  busy,
  canApprove,
  onAdvance,
  onApprove,
}: {
  attachment: Attachment;
  busy: boolean;
  canApprove: boolean;
  onAdvance: () => void;
  onApprove: () => void;
}) {
  const isLast = attachment.stage === "PLACED";
  const candidate = attachment.candidate!;

  return (
    <Card className="flex flex-col gap-2 p-3" data-candidate-id={candidate.id}>
      <Link href={`/candidates/${candidate.id}`} className="font-medium text-text hover:text-brand-deep">
        {candidate.fullName}
      </Link>
      <div className="text-xs text-text-2">{candidate.currentRole}</div>
      <VisaPill status={candidate.visaStatus} />
      {attachment.stage === "CV_SENT" && (
        <div className="text-[11px] text-text-3">
          {attachment.cvApprovedAt ? `Approved by manager` : "Awaiting manager approval"}
        </div>
      )}
      <div className="mt-1 flex gap-2">
        {canApprove && (
          <Button variant="secondary" className="flex-1 !py-1 !text-xs" onClick={onApprove} disabled={busy}>
            Approve CV
          </Button>
        )}
        {!isLast && (
          <Button className="flex-1 !py-1 !text-xs" onClick={onAdvance} disabled={busy}>
            {busy ? "…" : "Advance"}
          </Button>
        )}
      </div>
    </Card>
  );
}

function ConsentModal({
  attachment,
  onClose,
  onConfirmed,
}: {
  attachment: Attachment;
  onClose: () => void;
  onConfirmed: () => void;
}) {
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  return (
    <Modal title="Candidate consent required" onClose={onClose}>
      <p className="mb-3 text-sm text-text-2">
        Before <strong>{attachment.candidate?.fullName}</strong>&apos;s CV can be sent to the client for{" "}
        <strong>{STAGE_LABELS.CV_SENT}</strong>, the candidate&apos;s consent to share their profile must be recorded.
      </p>
      <label className="mb-4 flex items-start gap-2 rounded-lg border border-border bg-surface-2 p-3 text-sm">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5" />
        <span>
          I confirm the candidate has given explicit consent to share their CV and profile with the client for this
          mission. This will be timestamped ({formatDateTime(new Date().toISOString())}).
        </span>
      </label>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!checked || submitting}
          onClick={async () => {
            setSubmitting(true);
            await onConfirmed();
            setSubmitting(false);
          }}
        >
          {submitting ? "Confirming…" : "Confirm consent & send CV"}
        </Button>
      </div>
    </Modal>
  );
}
