"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

const VISA_OPTIONS = ["GCC National", "Citizen", "Work permit: EU", "Visa: Sponsored", "Requires sponsorship"];

export function NewCandidateModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    currentRole: "",
    country: "",
    location: "",
    visaStatus: VISA_OPTIONS[0],
    expectedSalaryAmount: "",
    expectedSalaryCurrency: "USD",
    skills: "",
    experienceSummary: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post("/api/candidates", {
        ...form,
        expectedSalaryAmount: form.expectedSalaryAmount ? Number(form.expectedSalaryAmount) : undefined,
        skills: form.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create candidate");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="New candidate" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto pr-1">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Full name">
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input" />
          </Field>
          <Field label="Current role">
            <input required value={form.currentRole} onChange={(e) => setForm({ ...form, currentRole: e.target.value })} className="input" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Email">
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" />
          </Field>
          <Field label="Phone">
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Country">
            <input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="input" />
          </Field>
          <Field label="Location">
            <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input" />
          </Field>
        </div>
        <Field label="Visa / work authorization">
          <select value={form.visaStatus} onChange={(e) => setForm({ ...form, visaStatus: e.target.value })} className="input">
            {VISA_OPTIONS.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Expected salary">
            <input
              type="number"
              min="0"
              value={form.expectedSalaryAmount}
              onChange={(e) => setForm({ ...form, expectedSalaryAmount: e.target.value })}
              className="input"
            />
          </Field>
          <Field label="Currency">
            <select value={form.expectedSalaryCurrency} onChange={(e) => setForm({ ...form, expectedSalaryCurrency: e.target.value })} className="input">
              {["USD", "EUR", "AED", "SAR"].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Skills (comma separated)">
          <input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} className="input" />
        </Field>
        <Field label="Experience summary">
          <textarea
            rows={3}
            value={form.experienceSummary}
            onChange={(e) => setForm({ ...form, experienceSummary: e.target.value })}
            className="input"
          />
        </Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating…" : "Create candidate"}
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
