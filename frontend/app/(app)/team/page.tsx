"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ResourceError } from "@/components/ui/ResourceError";
import type { Role, UserSummary } from "@/lib/types";

const ROLE_LABELS: Record<Role, string> = { RECRUITER: "Recruiter", BU_MANAGER: "BU Manager" };

export default function TeamPage() {
  const { user: currentUser } = useAuth();
  const { data, error, loading, refresh } = useResource(
    () => api.get<{ users: UserSummary[] }>("/api/users").then((res) => res.users),
    []
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  if (currentUser && currentUser.role !== "BU_MANAGER") {
    return (
      <EmptyState
        title="Not authorized"
        description="Only BU Managers can manage team roles."
      />
    );
  }

  if (loading) return <div className="text-sm text-text-3">Loading team…</div>;
  if (error || !data) {
    return <ResourceError error={error ?? new Error("Not found")} backHref="/dashboard" backLabel="Dashboard" onRetry={refresh} />;
  }

  async function setRole(userId: string, role: Role) {
    setActionError(null);
    setBusyId(userId);
    try {
      await api.patch(`/api/users/${userId}/role`, { role });
      refresh();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not update role");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-text">Team</h1>
        <p className="text-sm text-text-3">Manage who has BU Manager access.</p>
      </div>

      {actionError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</div>
      )}

      <Card className="p-0">
        <div className="flex flex-col divide-y divide-border">
          {data.map((u) => {
            const isSelf = u.id === currentUser?.id;
            return (
              <div key={u.id} className="flex items-center justify-between gap-3 p-4" data-user-email={u.email}>
                <div className="flex items-center gap-3">
                  <Avatar name={u.name} size={36} />
                  <div>
                    <div className="text-sm font-medium text-text">
                      {u.name} {isSelf && <span className="text-text-3">(you)</span>}
                    </div>
                    <div className="text-xs text-text-3">{u.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-text-2">{ROLE_LABELS[u.role]}</span>
                  {!isSelf && (
                    <Button
                      variant="secondary"
                      className="!py-1 !text-xs"
                      disabled={busyId === u.id}
                      onClick={() => setRole(u.id, u.role === "BU_MANAGER" ? "RECRUITER" : "BU_MANAGER")}
                    >
                      {busyId === u.id
                        ? "…"
                        : u.role === "BU_MANAGER"
                          ? "Demote to Recruiter"
                          : "Promote to BU Manager"}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
