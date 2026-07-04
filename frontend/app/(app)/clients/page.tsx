"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import type { Client } from "@/lib/types";

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[] | null>(null);

  useEffect(() => {
    api.get<{ clients: Client[] }>("/api/clients").then((res) => setClients(res.clients));
  }, []);

  if (!clients) return <div className="text-sm text-text-3">Loading clients…</div>;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-text">Clients</h1>
        <p className="text-sm text-text-3">Company records and their missions.</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {clients.map((c) => (
          <Link key={c.id} href={`/clients/${c.id}`}>
            <Card className="flex h-full flex-col gap-2 transition-shadow hover:shadow-card-lg">
              <h3 className="font-medium text-text">{c.name}</h3>
              <p className="text-sm text-text-2">{c.country}</p>
              <p className="text-xs text-text-3">
                {c.contactName} · {c.contactEmail}
              </p>
              <div className="mt-auto border-t border-border pt-3 text-xs text-text-3">
                {c.activeMissionCount} active · {c.missionCount} total missions
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
