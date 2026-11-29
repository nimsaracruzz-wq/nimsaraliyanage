import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, CreditCard, Landmark, Receipt } from "lucide-react";
import { formatMoney, statusPillClass, type PaymentMethodsData } from "./types";

export function PaymentMethodsTab({
  data,
  onRefresh,
}: {
  data: PaymentMethodsData;
  onRefresh: () => void;
}) {
  const [cfg, setCfg] = useState(data.config);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setCfg(data.config);
  }, [data.config]);

  const inputClass =
    "mt-1 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary";

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    const res = await fetch("/api/admin/payment-methods", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(cfg),
    });
    setSaving(false);
    if (res.ok) {
      setSavedNotice(true);
      onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="grid gap-5 lg:grid-cols-3">
        {/* PayHere Gateway */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <CreditCard className="h-4 w-4 text-primary" />
                PayHere Gateway
              </div>
              <input
                type="checkbox"
                checked={cfg.payhere.enabled}
                onChange={(e) => setCfg({ ...cfg, payhere: { ...cfg.payhere, enabled: e.target.checked } })}
                className="h-4 w-4 accent-primary"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px]">
              <span className={`rounded-full px-2 py-0.5 ${data.payhereConfigured ? "bg-emerald-500/10 text-emerald-700" : "bg-rose-500/10 text-rose-700"}`}>
                {data.payhereConfigured ? "ENV KEYS READY" : "MISSING ENV KEYS"}
              </span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
                {data.payhereSandbox ? "SANDBOX" : "LIVE"}
              </span>
            </div>
            <label className="mt-4 block text-xs text-muted-foreground">
              Checkout Label
              <input
                value={cfg.payhere.label}
                onChange={(e) => setCfg({ ...cfg, payhere: { ...cfg.payhere, label: e.target.value } })}
                className={inputClass}
              />
            </label>
            <label className="mt-3 block text-xs text-muted-foreground">
              Subtitle
              <input
                value={cfg.payhere.description}
                onChange={(e) => setCfg({ ...cfg, payhere: { ...cfg.payhere, description: e.target.value } })}
                className={inputClass}
              />
            </label>
          </div>
          <p className="mt-4 text-[11px] text-muted-foreground">
            Automatic via PayHere IPN (<code className="font-mono">/api/payhere/notify</code>). On localhost, whitelist{" "}
            <code className="font-mono">localhost</code> in PayHere Sandbox Domains (with its domain secret in{" "}
            <code className="font-mono">.env</code>) or open via your ngrok URL so IPN webhooks can reach your machine.
          </p>
        </div>

        {/* Direct Bank Transfer */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <Landmark className="h-4 w-4 text-primary" />
                Direct Bank Transfer
              </div>
              <input
                type="checkbox"
                checked={cfg.bankTransfer.enabled}
                onChange={(e) => setCfg({ ...cfg, bankTransfer: { ...cfg.bankTransfer, enabled: e.target.checked } })}
                className="h-4 w-4 accent-primary"
              />
            </div>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <label className="text-xs text-muted-foreground">
                Bank Name
                <input
                  value={cfg.bankTransfer.bankName}
                  onChange={(e) => setCfg({ ...cfg, bankTransfer: { ...cfg.bankTransfer, bankName: e.target.value } })}
                  className={inputClass}
                />
              </label>
              <label className="text-xs text-muted-foreground">
                Branch
                <input
                  value={cfg.bankTransfer.branch}
                  onChange={(e) => setCfg({ ...cfg, bankTransfer: { ...cfg.bankTransfer, branch: e.target.value } })}
                  className={inputClass}
                />
              </label>
            </div>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              <label className="text-xs text-muted-foreground">
                Account Name
                <input
                  value={cfg.bankTransfer.accountName}
                  onChange={(e) => setCfg({ ...cfg, bankTransfer: { ...cfg.bankTransfer, accountName: e.target.value } })}
                  className={inputClass}
                />
              </label>
              <label className="text-xs text-muted-foreground">
                Account Number
                <input
                  value={cfg.bankTransfer.accountNumber}
                  onChange={(e) => setCfg({ ...cfg, bankTransfer: { ...cfg.bankTransfer, accountNumber: e.target.value } })}
                  placeholder="1000-xxxx-xxxx"
                  className={`${inputClass} font-mono`}
                />
              </label>
            </div>
            <label className="mt-2.5 block text-xs text-muted-foreground">
              Transfer Instructions
              <input
                value={cfg.bankTransfer.instructions}
                onChange={(e) => setCfg({ ...cfg, bankTransfer: { ...cfg.bankTransfer, instructions: e.target.value } })}
                className={inputClass}
              />
            </label>
          </div>
        </div>

        {/* Consultation Invoice / Pay Later */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <Receipt className="h-4 w-4 text-primary" />
                Scope Call / Invoice
              </div>
              <input
                type="checkbox"
                checked={cfg.consultationInvoice.enabled}
                onChange={(e) =>
                  setCfg({ ...cfg, consultationInvoice: { ...cfg.consultationInvoice, enabled: e.target.checked } })
                }
                className="h-4 w-4 accent-primary"
              />
            </div>
            <label className="mt-4 block text-xs text-muted-foreground">
              Checkout Label
              <input
                value={cfg.consultationInvoice.label}
                onChange={(e) =>
                  setCfg({ ...cfg, consultationInvoice: { ...cfg.consultationInvoice, label: e.target.value } })
                }
                className={inputClass}
              />
            </label>
            <label className="mt-3 block text-xs text-muted-foreground">
              Client Instructions
              <textarea
                rows={3}
                value={cfg.consultationInvoice.instructions}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    consultationInvoice: { ...cfg.consultationInvoice, instructions: e.target.value },
                  })
                }
                className={inputClass}
              />
            </label>
          </div>

          <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-4">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Saved
              </span>
            ) : (
              <span className="text-[11px] text-muted-foreground">Reflects live on /checkout</span>
            )}
            <button
              disabled={saving}
              className="rounded-full bg-primary px-5 py-2 text-xs font-medium text-primary-foreground"
            >
              {saving ? "Saving…" : "Save methods"}
            </button>
          </div>
        </div>
      </form>

      {/* Payment Ledger */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h3 className="mb-4 font-display text-2xl text-foreground">Payment Transactions Ledger</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="pb-2.5">Order #</th>
                <th className="pb-2.5">Customer</th>
                <th className="pb-2.5">Method / Provider</th>
                <th className="pb-2.5">Transaction Ref</th>
                <th className="pb-2.5">Status</th>
                <th className="pb-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.payments.map((p) => (
                <tr key={p.id} className="hover:bg-muted/30">
                  <td className="py-3 font-mono font-medium text-foreground">{p.orderNumber}</td>
                  <td className="py-3">
                    <p className="font-medium text-foreground">{p.customerName}</p>
                    <p className="text-muted-foreground">{p.customerEmail}</p>
                  </td>
                  <td className="py-3 font-mono text-muted-foreground">{p.provider}</td>
                  <td className="py-3 font-mono text-muted-foreground">{p.transactionRef ?? "—"}</td>
                  <td className="py-3">
                    <span className={`inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] ${statusPillClass(p.status)}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono font-medium text-foreground">
                    {formatMoney(p.amount, p.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
