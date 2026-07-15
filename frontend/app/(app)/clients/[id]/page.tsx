"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { Card } from "@/components/ui/Card";
import { MissionStatusPill } from "@/components/ui/Badge";
import { ResourceError } from "@/components/ui/ResourceError";
import { formatMoney } from "@/lib/format";
import type { Client, Mission } from "@/lib/types";

type ClientDetail = Client & { missions: (Mission & { owner: { id: string; name: string } })[] };

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: client, error, loading, refresh } = useResource(
    () => api.get<{ client: ClientDetail }>(`/api/clients/${id}`).then((res) => res.client),
    [id]
  );

  if (loading) return <div className="text-sm text-text-3">Loading client…</div>;
  if (error || !client) {
    return <ResourceError error={error ?? new Error("Not found")} backHref="/clients" backLabel="Clients" onRetry={refresh} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/clients" className="w-fit text-sm text-text-3 hover:text-text">
        ← Clients
      </Link>

      <Card>
        <h1 className="text-lg font-semibold text-text">{client.name}</h1>
        <p className="text-sm text-text-2">{client.country}</p>
        <p className="mt-1 text-xs text-text-3">
          Primary contact: {client.contactName} · {client.contactEmail}
        </p>
      </Card>

      <div>
        <h2 className="mb-2 text-sm font-semibold text-text-2">Missions</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {client.missions.map((m) => (
            <Link key={m.id} href={`/missions/${m.id}`}>
              <Card className="flex h-full flex-col gap-2 transition-shadow hover:shadow-card-lg">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium text-text">{m.title}</h3>
                  <MissionStatusPill status={m.status} />
                </div>
                <p className="text-xs text-text-3">{m.location}</p>
                <p className="mt-auto border-t border-border pt-3 text-xs text-text-3">
                  Fee {formatMoney(m.feeAmount, m.feeCurrency)} · Owner {m.owner.name}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
