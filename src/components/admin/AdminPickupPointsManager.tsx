"use client";

import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { NIGERIAN_STATES } from "@/lib/geo/nigeria";
import type { PickupPoint } from "@/lib/shipping/pickup-points";

const blank = (): PickupPoint => ({
  id: crypto.randomUUID(),
  name: "",
  state: "Abuja",
  city: "",
  address: "",
  phone: "",
  active: true,
});

/** Edit the courier drop locations shoppers can choose for pickup at checkout. */
export function AdminPickupPointsManager({ initialPoints }: { initialPoints: PickupPoint[] }) {
  const [points, setPoints] = useState<PickupPoint[]>(initialPoints);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  function update(id: string, patch: Partial<PickupPoint>) {
    setSaved(false);
    setPoints((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  async function save() {
    setError("");
    setSaved(false);
    const incomplete = points.find((p) => !p.name.trim() || !p.address.trim());
    if (incomplete) {
      setError("Every drop location needs a name and an address (or remove the empty one).");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pickup-points", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ points }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not save drop locations.");
      setPoints(data.points);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-kay-border bg-kay-surface p-5">
      <h2 className="font-serif text-[22px] text-kay-fg">Drop locations</h2>
      <p className="mt-1 text-[13px] text-kay-muted">
        Courier drop points shoppers can pick when they choose pickup at checkout. They see the
        ones in their state. If their state has none, pickup still works and you send them the
        address after the order.
      </p>

      <div className="mt-5 space-y-4">
        {points.length === 0 && (
          <p className="rounded-lg border border-dashed border-kay-border px-4 py-6 text-center text-[13px] text-kay-muted">
            No drop locations yet. Add the courier&apos;s first one below.
          </p>
        )}
        {points.map((point, i) => (
          <div key={point.id} className="rounded-lg border border-kay-border-light bg-kay-bg/40 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                id={`pp-name-${point.id}`}
                label="Name"
                placeholder="e.g. Wuse 2 drop point"
                value={point.name}
                onChange={(e) => update(point.id, { name: e.target.value })}
              />
              <label className="block">
                <span className="mb-1.5 block text-[11px] uppercase tracking-[0.12em] text-kay-subtle">
                  State
                </span>
                <select
                  value={point.state}
                  onChange={(e) => update(point.id, { state: e.target.value })}
                  className="h-11 w-full rounded-xl border border-kay-border bg-kay-input-bg px-3 text-[14px] text-kay-fg"
                >
                  {NIGERIAN_STATES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                id={`pp-city-${point.id}`}
                label="City / area"
                placeholder="e.g. Wuse"
                value={point.city}
                onChange={(e) => update(point.id, { city: e.target.value })}
              />
              <Input
                id={`pp-phone-${point.id}`}
                label="Phone (optional)"
                value={point.phone}
                onChange={(e) => update(point.id, { phone: e.target.value })}
              />
              <Input
                id={`pp-address-${point.id}`}
                label="Address"
                placeholder="Street address shoppers go to"
                className="sm:col-span-2"
                value={point.address}
                onChange={(e) => update(point.id, { address: e.target.value })}
              />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-[13px] text-kay-fg">
                <input
                  type="checkbox"
                  checked={point.active}
                  onChange={(e) => update(point.id, { active: e.target.checked })}
                />
                Show at checkout
              </label>
              <button
                type="button"
                onClick={() => {
                  setSaved(false);
                  setPoints((list) => list.filter((_, j) => j !== i));
                }}
                className="text-[12px] text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" onClick={() => setPoints((list) => [...list, blank()])}>
          Add drop location
        </Button>
        <Button size="sm" loading={saving} disabled={saving} onClick={save}>
          Save drop locations
        </Button>
        {saved && <span className="text-[12px] text-emerald-600">Saved.</span>}
        {error && <span className="text-[12px] text-red-600">{error}</span>}
      </div>
    </div>
  );
}
