import { useState, type FormEvent } from "react";
import { Edit3, Plus, Trash2, X } from "lucide-react";
import { formatMoney, type AdminService } from "./types";

type ServiceDraft = {
  id?: string;
  name: string;
  categoryName: string;
  shortDescription: string;
  fullDescription: string;
  price: string;
  currency: "LKR" | "USD";
  deliveryEstimate: string;
  isActive: boolean;
  buttonMode: "CHECKOUT" | "CONTACT_FIRST" | "BOTH";
  primaryLabel: string;
  secondaryLabel: string;
  contactNote: string;
  tagsText: string;
  dark: boolean;
  sortOrder: string;
};

const EMPTY_DRAFT: ServiceDraft = {
  name: "",
  categoryName: "Digital Services",
  shortDescription: "",
  fullDescription: "",
  price: "25000",
  currency: "LKR",
  deliveryEstimate: "Confirmed after consultation",
  isActive: true,
  buttonMode: "BOTH",
  primaryLabel: "Select service",
  secondaryLabel: "Inquire",
  contactNote: "",
  tagsText: "Strategy, Growth",
  dark: false,
  sortOrder: "10",
};

export function ServicesTab({
  services,
  onRefresh,
}: {
  services: AdminService[];
  onRefresh: () => void;
}) {
  const [draft, setDraft] = useState<ServiceDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string>();

  const inputClass =
    "mt-1 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary";

  function openNew() {
    setNotice(undefined);
    setDraft({ ...EMPTY_DRAFT, sortOrder: String(services.length + 1) });
  }

  function openEdit(s: AdminService) {
    setNotice(undefined);
    setDraft({
      id: s.id,
      name: s.name,
      categoryName: s.categoryName,
      shortDescription: s.shortDescription,
      fullDescription: s.fullDescription,
      price: String(s.price),
      currency: (s.currency === "USD" ? "USD" : "LKR"),
      deliveryEstimate: s.deliveryEstimate,
      isActive: s.isActive,
      buttonMode: s.buttonMode,
      primaryLabel: s.primaryLabel,
      secondaryLabel: s.secondaryLabel,
      contactNote: s.contactNote,
      tagsText: s.tags.join(", "),
      dark: s.dark,
      sortOrder: String(s.sortOrder),
    });
  }

  async function saveDraft(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setNotice(undefined);
    const payload = {
      name: draft.name,
      categoryName: draft.categoryName,
      shortDescription: draft.shortDescription,
      fullDescription: draft.fullDescription || draft.shortDescription,
      price: Number(draft.price) || 0,
      currency: draft.currency,
      deliveryEstimate: draft.deliveryEstimate,
      isActive: draft.isActive,
      buttonMode: draft.buttonMode,
      primaryLabel: draft.primaryLabel,
      secondaryLabel: draft.secondaryLabel,
      contactNote: draft.contactNote,
      tags: draft.tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      dark: draft.dark,
      sortOrder: Number(draft.sortOrder) || 1,
    };

    const url = draft.id ? `/api/admin/services/${draft.id}` : "/api/admin/services";
    const method = draft.id ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setNotice(body.error ?? "Could not save service.");
      return;
    }
    setDraft(null);
    onRefresh();
  }

  async function quickUpdateButtonMode(s: AdminService, buttonMode: "CHECKOUT" | "CONTACT_FIRST" | "BOTH") {
    const primaryLabel =
      buttonMode === "CONTACT_FIRST"
        ? "Contact before placing"
        : s.primaryLabel === "Contact before placing"
          ? "Select service"
          : s.primaryLabel;
    await fetch(`/api/admin/services/${s.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ buttonMode, primaryLabel }),
    });
    onRefresh();
  }

  async function toggleActive(s: AdminService) {
    await fetch(`/api/admin/services/${s.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isActive: !s.isActive }),
    });
    onRefresh();
  }

  async function deleteService(s: AdminService) {
    if (!window.confirm(`Delete "${s.name}"? Services with past orders will be archived safely.`)) return;
    const res = await fetch(`/api/admin/services/${s.id}`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    if (body.message) setNotice(body.message);
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
        <div>
          <h2 className="font-display text-2xl text-foreground">Service Catalog &amp; Button Rules</h2>
          <p className="text-xs text-muted-foreground">
            Add, edit, or delete services and control whether clients checkout directly or must contact you first (e.g. Web &amp; App Development).
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-medium text-primary-foreground transition hover:opacity-95"
        >
          <Plus className="h-4 w-4" /> Add new service
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-border bg-card px-4 py-3 text-xs text-foreground">
          {notice}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {services.map((s) => (
          <div key={s.id} className={`flex flex-col justify-between rounded-2xl border border-border bg-card p-5 ${!s.isActive ? "opacity-65" : ""}`}>
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-muted-foreground">#{s.sortOrder} · {s.categoryName}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                        s.isActive ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {s.isActive ? "ACTIVE" : "HIDDEN"}
                    </span>
                    {s.dark && (
                      <span className="rounded-full bg-secondary px-2 py-0.5 font-mono text-[10px] text-secondary-foreground">
                        DARK CARD
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 font-display text-2xl text-foreground">{s.name}</h3>
                </div>
                <p className="font-mono text-sm font-semibold text-primary">{formatMoney(s.price, s.currency)}</p>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{s.shortDescription}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {s.tags.map((t) => (
                  <span key={t} className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-muted-foreground">Button behavior on site:</span>
                <div className="inline-flex rounded-xl border border-border bg-background p-0.5 text-[11px]">
                  {(
                    [
                      ["CHECKOUT", "Direct Pay"],
                      ["BOTH", "Pay + Inquire"],
                      ["CONTACT_FIRST", "Contact First"],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      onClick={() => quickUpdateButtonMode(s, mode)}
                      className={`rounded-lg px-2.5 py-1 font-medium transition ${
                        s.buttonMode === mode
                          ? "bg-secondary text-secondary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">
                  CTA: <strong className="text-foreground">{s.primaryLabel}</strong> · {s.orderCount} order{s.orderCount === 1 ? "" : "s"}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleActive(s)}
                    className="rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-muted"
                  >
                    {s.isActive ? "Hide" : "Show"}
                  </button>
                  <button
                    onClick={() => openEdit(s)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:bg-muted"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                  <button
                    onClick={() => deleteService(s)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/20 px-2.5 py-1 text-xs text-rose-700 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Service Modal */}
      {draft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={saveDraft}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="font-display text-3xl text-foreground">
                {draft.id ? "Edit service" : "Add new service"}
              </h3>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-muted-foreground">
                Service Name
                <input
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                Category
                <input
                  required
                  value={draft.categoryName}
                  onChange={(e) => setDraft({ ...draft, categoryName: e.target.value })}
                  className={inputClass}
                />
              </label>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <label className="text-xs font-medium text-muted-foreground">
                Price
                <input
                  required
                  type="number"
                  min={0}
                  step="1"
                  value={draft.price}
                  onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                Currency
                <select
                  value={draft.currency}
                  onChange={(e) => setDraft({ ...draft, currency: e.target.value as "LKR" | "USD" })}
                  className={inputClass}
                >
                  <option value="LKR">LKR</option>
                  <option value="USD">USD</option>
                </select>
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                Display Order
                <input
                  type="number"
                  min={1}
                  value={draft.sortOrder}
                  onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })}
                  className={inputClass}
                />
              </label>
            </div>

            <label className="mt-4 block text-xs font-medium text-muted-foreground">
              Short Description (shown on homepage card)
              <textarea
                required
                rows={2}
                value={draft.shortDescription}
                onChange={(e) => setDraft({ ...draft, shortDescription: e.target.value })}
                className={inputClass}
              />
            </label>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-muted-foreground">
                Tags (comma separated)
                <input
                  value={draft.tagsText}
                  onChange={(e) => setDraft({ ...draft, tagsText: e.target.value })}
                  placeholder="Websites, Web apps, Mobile"
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                Button Mode
                <select
                  value={draft.buttonMode}
                  onChange={(e) => {
                    const mode = e.target.value as ServiceDraft["buttonMode"];
                    setDraft({
                      ...draft,
                      buttonMode: mode,
                      primaryLabel:
                        mode === "CONTACT_FIRST" ? "Contact before placing" : "Select service",
                    });
                  }}
                  className={inputClass}
                >
                  <option value="BOTH">Checkout + Inquire buttons</option>
                  <option value="CHECKOUT">Direct Checkout only</option>
                  <option value="CONTACT_FIRST">Contact Me Before Placing (blocks instant checkout)</option>
                </select>
              </label>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-muted-foreground">
                Primary Button Label
                <input
                  value={draft.primaryLabel}
                  onChange={(e) => setDraft({ ...draft, primaryLabel: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                Secondary Button Label
                <input
                  value={draft.secondaryLabel}
                  onChange={(e) => setDraft({ ...draft, secondaryLabel: e.target.value })}
                  className={inputClass}
                />
              </label>
            </div>

            {draft.buttonMode === "CONTACT_FIRST" && (
              <label className="mt-4 block text-xs font-medium text-muted-foreground">
                Consultation Notice (shown when client opens checkout link directly)
                <input
                  value={draft.contactNote}
                  onChange={(e) => setDraft({ ...draft, contactNote: e.target.value })}
                  placeholder="Custom scope & timeline — please contact Nimsara before placing an order."
                  className={inputClass}
                />
              </label>
            )}

            <div className="mt-4 flex flex-wrap gap-6 text-xs">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.isActive}
                  onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })}
                  className="accent-primary"
                />
                Visible on storefront
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.dark}
                  onChange={(e) => setDraft({ ...draft, dark: e.target.checked })}
                  className="accent-primary"
                />
                Featured dark card style
              </label>
            </div>

            {notice && <p className="mt-4 text-xs text-rose-700">{notice}</p>}

            <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-full border border-border px-5 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="rounded-full bg-primary px-6 py-2 text-xs font-medium text-primary-foreground"
              >
                {saving ? "Saving…" : draft.id ? "Save changes" : "Create service"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
