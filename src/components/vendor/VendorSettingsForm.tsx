"use client";

import { useRefresh } from "@/hooks/useRefresh";
import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { StateSelect } from "@/components/ui/StateSelect";
import type { Vendor } from "@/types/dashboard";
import type { AddressDetails } from "@/types/order";

type Props = { vendor: Vendor };

const emptyAddress: AddressDetails = {
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "Nigeria",
};

export function VendorSettingsForm({ vendor }: Props) {
  const { refresh, refreshing } = useRefresh();
  const [businessName, setBusinessName] = useState(vendor.businessName);
  const [contactName, setContactName] = useState(vendor.contactName);
  const [contactPhone, setContactPhone] = useState(vendor.contactPhone);
  const [catalogDescription, setCatalogDescription] = useState(
    vendor.catalogDescription,
  );
  const [bankName, setBankName] = useState(vendor.bankName ?? "");
  const [accountNumber, setAccountNumber] = useState(vendor.accountNumber ?? "");
  const [accountName, setAccountName] = useState(vendor.accountName ?? "");
  const [pickupAddress, setPickupAddress] = useState<AddressDetails>(
    vendor.pickupAddress ?? emptyAddress,
  );
  const [returnAddress, setReturnAddress] = useState<AddressDetails>(
    vendor.returnAddress ?? vendor.pickupAddress ?? emptyAddress,
  );
  const [error, setError] = useState<string | null>(null);
  const [loadingRequest, setLoading] = useState(false);
  const loading = loadingRequest || refreshing;
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/vendor/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          contactName,
          contactPhone,
          catalogDescription,
          bankName,
          accountNumber,
          accountName,
          pickupAddress,
          returnAddress,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setSaved(true);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-kay-border-light bg-kay-surface-elevated p-6 shadow-[var(--kay-card-shadow)] sm:p-8"
    >
      <Input
        label="Business name"
        value={businessName}
        onChange={(e) => setBusinessName(e.target.value)}
        required
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label="Contact name"
          value={contactName}
          onChange={(e) => setContactName(e.target.value)}
          required
        />
        <Input
          label="Phone"
          type="tel"
          value={contactPhone}
          onChange={(e) => setContactPhone(e.target.value)}
          required
          hint="Kay's hub team calls this number about your parcels."
        />
      </div>
      <Textarea
        label="Catalog description"
        value={catalogDescription}
        onChange={(e) => setCatalogDescription(e.target.value)}
        rows={3}
      />

      <div className="border-t border-kay-border-light pt-6">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-kay-gold">
          Pickup & return address
        </p>
        <p className="mb-4 text-[12px] text-kay-muted">
          Stored so we can suggest the nearest hubs for you to send parcels to. Kay still runs last-mile after hub QC.
        </p>
        <div className="space-y-4">
          <Input
            label="Pickup street address"
            value={pickupAddress.line1}
            onChange={(e) =>
              setPickupAddress({ ...pickupAddress, line1: e.target.value })
            }
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="City"
              value={pickupAddress.city}
              onChange={(e) =>
                setPickupAddress({ ...pickupAddress, city: e.target.value })
              }
              required
            />
            <StateSelect
              value={pickupAddress.state}
              onChange={(state) =>
                setPickupAddress({ ...pickupAddress, state, country: "Nigeria" })
              }
              required
              hint="Used to pick the Kay hubs closest to you."
            />
            <Input
              label="Postal code (optional)"
              value={pickupAddress.postalCode ?? ""}
              onChange={(e) =>
                setPickupAddress({
                  ...pickupAddress,
                  postalCode: e.target.value,
                })
              }
            />
          </div>
          <Input
            label="Return street address"
            value={returnAddress.line1}
            onChange={(e) =>
              setReturnAddress({ ...returnAddress, line1: e.target.value })
            }
            hint="Defaults can match pickup if returns go back to the same location."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Return city"
              value={returnAddress.city}
              onChange={(e) =>
                setReturnAddress({ ...returnAddress, city: e.target.value })
              }
            />
            <StateSelect
              label="Return state"
              value={returnAddress.state}
              onChange={(state) =>
                setReturnAddress({ ...returnAddress, state, country: "Nigeria" })
              }
            />
          </div>
        </div>
      </div>

      <div className="border-t border-kay-border-light pt-6">
        <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-kay-gold">
          Payout bank details
        </p>
        <div className="space-y-5">
          <Input
            label="Bank name"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
          />
          <Input
            label="Account number"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
          />
          <Input
            label="Account name"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
          />
        </div>
      </div>

      {vendor.canListAfterDark && (
        <p className="rounded-lg border border-ad-amber/30 bg-ad-amber/10 px-4 py-3 text-[13px] text-kay-fg">
          Trusted vendor — you may list After Dark products.
        </p>
      )}

      {vendor.canListTable && (
        <p className="rounded-lg border border-[#6b3f2a]/30 bg-[#6b3f2a]/10 px-4 py-3 text-[13px] text-kay-fg">
          Kay Kitchen vendor — you may list edible gifts (cakes, chocolates, hampers) and respond to custom cake requests.
        </p>
      )}

      {error && <p className="text-[13px] text-red-600">{error}</p>}
      {saved && <p className="text-[13px] text-emerald-700">Settings saved.</p>}

      <Button type="submit" disabled={loading}>
        {loading ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}
