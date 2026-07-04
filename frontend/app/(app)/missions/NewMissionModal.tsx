"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import type { Client } from "@/lib/types";

export function NewMissionModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: "",
    clientId: "",
    country: "",
    location: "",
    feeAmount: "",
    feeCurrency: "USD",
  });

  useEffect(() => {
    api.get<{ clients: Client[] }>("/api/clients").then((res) => {
      setClients(res.clients);
      if (res.clients[0]) setForm((f) => ({ ...f, clientId: res.clients[0].id, country: res.clients[0].country }));
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post("/api/missions", { ...form, feeAmount: Number(form.feeAmount) });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create mission");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="New mission" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Field label="Title">
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="input"
          />
        </Field>
        <Field label="Client">
          <select
            required
            value={form.clientId}
            onChange={(e) => {
              const c = clients.find((cl) => cl.id === e.target.value);
              setForm({ ...form, clientId: e.target.value, country: c?.country || form.country });
            }}
            className="input"
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Country">
            <input
              required
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              className="input"
            />
          </Field>
          <Field label="Location">
            <input
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="input"
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fee amount">
            <input
              required
              type="number"
              min="0"
              value={form.feeAmount}
              onChange={(e) => setForm({ ...form, feeAmount: e.target.value })}
              className="input"
            />
          </Field>
          <Field label="Currency">
            <select
              value={form.feeCurrency}
              onChange={(e) => setForm({ ...form, feeCurrency: e.target.value })}
              className="input"
            >
              {["USD", "EUR", "AED", "SAR"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating…" : "Create mission"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-text-2">{label}</span>
      {children}
    </label>
  );
}
