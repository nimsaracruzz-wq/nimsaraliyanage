import { useState, type FormEvent } from "react";
import { Megaphone, Plus, Tag, Trash2 } from "lucide-react";
import { formatMoney, type AdminCampaign, type AdminCoupon, type AdminService } from "./types";

export function CouponsCampaignsTab({
  coupons,
  campaigns,
  services,
  onRefresh,
}: {
  coupons: AdminCoupon[];
  campaigns: AdminCampaign[];
  services: AdminService[];
  onRefresh: () => void;
}) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED">("PERCENTAGE");
  const [amount, setAmount] = useState("15");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [couponError, setCouponError] = useState<string>();

  const [campName, setCampName] = useState("");
  const [campHeadline, setCampHeadline] = useState("");
  const [campBadge, setCampBadge] = useState("LIMITED");
  const [campCoupon, setCampCoupon] = useState("");
  const [campTarget, setCampTarget] = useState("all");
  const [campError, setCampError] = useState<string>();

  const inputClass =
    "mt-1 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary";

  async function createCoupon(e: FormEvent) {
    e.preventDefault();
    setCouponError(undefined);
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        code,
        discountType,
        amount: Number(amount),
        currency: discountType === "FIXED" ? "LKR" : null,
        maxRedemptions: maxRedemptions ? Number(maxRedemptions) : null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        isActive: true,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setCouponError(body.error ?? "Failed to create coupon.");
      return;
    }
    setCode("");
    setMaxRedemptions("");
    setExpiresAt("");
    onRefresh();
  }

  async function toggleCoupon(c: AdminCoupon) {
    await fetch(`/api/admin/coupons/${c.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    onRefresh();
  }

  async function deleteCoupon(c: AdminCoupon) {
    await fetch(`/api/admin/coupons/${c.id}`, { method: "DELETE" });
    onRefresh();
  }

  async function createCampaign(e: FormEvent) {
    e.preventDefault();
    setCampError(undefined);
    const res = await fetch("/api/admin/campaigns", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: campName,
        headline: campHeadline,
        badge: campBadge,
        couponCode: campCoupon,
        targetSlug: campTarget,
        isActive: true,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setCampError(body.error ?? "Failed to create campaign.");
      return;
    }
    setCampName("");
    setCampHeadline("");
    setCampCoupon("");
    onRefresh();
  }

  async function toggleCampaign(c: AdminCampaign) {
    await fetch(`/api/admin/campaigns/${c.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    onRefresh();
  }

  async function deleteCampaign(c: AdminCampaign) {
    await fetch(`/api/admin/campaigns/${c.id}`, { method: "DELETE" });
    onRefresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* COUPONS COLUMN */}
      <div className="space-y-4">
        <form onSubmit={createCoupon} className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-primary" />
            <h2 className="font-display text-2xl text-foreground">Promo Coupons</h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Create discount codes validated server-side during checkout.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-muted-foreground">
              Coupon Code
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="LAUNCH20"
                className={`${inputClass} font-mono uppercase`}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Discount Type
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "PERCENTAGE" | "FIXED")}
                className={inputClass}
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (LKR)</option>
              </select>
            </label>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-medium text-muted-foreground">
              {discountType === "PERCENTAGE" ? "Percent (%)" : "Amount (LKR)"}
              <input
                required
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Max Uses (opt)
              <input
                type="number"
                min={1}
                value={maxRedemptions}
                onChange={(e) => setMaxRedemptions(e.target.value)}
                placeholder="Unlimited"
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Expires On (opt)
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          {couponError && <p className="mt-3 text-xs text-rose-700">{couponError}</p>}

          <button className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-medium text-primary-foreground">
            <Plus className="h-3.5 w-3.5" /> Create coupon
          </button>
        </form>

        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {coupons.length === 0 ? (
            <p className="p-6 text-center text-xs text-muted-foreground">No coupons created yet.</p>
          ) : (
            coupons.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-secondary px-2.5 py-1 font-mono text-xs font-semibold text-secondary-foreground">
                      {c.code}
                    </span>
                    <span className="font-mono text-xs font-medium text-primary">
                      {c.discountType === "PERCENTAGE" ? `${c.amount}% OFF` : `${formatMoney(c.amount, c.currency ?? "LKR")} OFF`}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                        c.isActive ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {c.isActive ? "ACTIVE" : "PAUSED"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Used {c.redemptionCount}
                    {c.maxRedemptions ? ` / ${c.maxRedemptions}` : ""} times
                    {c.expiresAt ? ` · Expires ${new Date(c.expiresAt).toLocaleDateString()}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleCoupon(c)}
                    className="rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-muted"
                  >
                    {c.isActive ? "Pause" : "Activate"}
                  </button>
                  <button
                    onClick={() => deleteCoupon(c)}
                    className="rounded-lg border border-rose-500/20 p-1.5 text-rose-700 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* CAMPAIGNS COLUMN */}
      <div className="space-y-4">
        <form onSubmit={createCampaign} className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-primary" />
            <h2 className="font-display text-2xl text-foreground">Promotional Campaigns</h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Highlight offers on the public Services section and auto-attach coupon codes to checkout links.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-muted-foreground">
              Campaign Name
              <input
                required
                value={campName}
                onChange={(e) => setCampName(e.target.value)}
                placeholder="Year-End Brand Boost"
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Badge Text
              <input
                value={campBadge}
                onChange={(e) => setCampBadge(e.target.value.toUpperCase())}
                placeholder="20% OFF"
                className={`${inputClass} font-mono uppercase`}
              />
            </label>
          </div>

          <label className="mt-3 block text-xs font-medium text-muted-foreground">
            Storefront Headline
            <input
              required
              value={campHeadline}
              onChange={(e) => setCampHeadline(e.target.value)}
              placeholder="Save 20% on Digital Marketing packages this month"
              className={inputClass}
            />
          </label>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-muted-foreground">
              Linked Coupon Code (opt)
              <input
                value={campCoupon}
                onChange={(e) => setCampCoupon(e.target.value.toUpperCase())}
                placeholder="LAUNCH20"
                className={`${inputClass} font-mono uppercase`}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Target Service
              <select
                value={campTarget}
                onChange={(e) => setCampTarget(e.target.value)}
                className={inputClass}
              >
                <option value="all">Sitewide (All Checkout Services)</option>
                {services.map((s) => (
                  <option key={s.id} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {campError && <p className="mt-3 text-xs text-rose-700">{campError}</p>}

          <button className="mt-4 inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-2.5 text-xs font-medium text-secondary-foreground">
            <Plus className="h-3.5 w-3.5" /> Launch campaign
          </button>
        </form>

        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {campaigns.length === 0 ? (
            <p className="p-6 text-center text-xs text-muted-foreground">No campaigns configured yet.</p>
          ) : (
            campaigns.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground">
                      {c.badge}
                    </span>
                    <span className="text-sm font-medium text-foreground">{c.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                        c.isActive ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {c.isActive ? "LIVE" : "OFF"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{c.headline}</p>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                    Target: {c.targetSlug} {c.couponCode ? `· Coupon: ${c.couponCode}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleCampaign(c)}
                    className="rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-muted"
                  >
                    {c.isActive ? "Disable" : "Enable"}
                  </button>
                  <button
                    onClick={() => deleteCampaign(c)}
                    className="rounded-lg border border-rose-500/20 p-1.5 text-rose-700 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
