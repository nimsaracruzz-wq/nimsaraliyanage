import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Mail, MessageCircle, MessageSquare, Search, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { OrderChatPanel } from "@/components/OrderChatPanel";
import { formatMoney, statusPillClass, type AdminOrder } from "./types";

const PAYMENT_OPTIONS = ["PENDING", "PAID", "FAILED", "CANCELLED", "REFUNDED", "PARTIALLY_REFUNDED"];
const SERVICE_OPTIONS = ["PENDING", "PROCESSING", "IN_PROGRESS", "COMPLETED", "CANCELLED", "REFUND_REQUESTED", "REFUNDED"];

export function OrdersTab({
  orders,
  selectedOrder,
  initialDrawerTab = "details",
  unreadOnly = false,
  onUnreadOnlyChange,
  onSelectOrder,
  onMarkOrderRead,
  onOrderUpdated,
  onOrderMessagesUpdated,
  onOpenEmailComposer,
}: {
  orders: AdminOrder[];
  selectedOrder: AdminOrder | null;
  initialDrawerTab?: "details" | "chat";
  unreadOnly?: boolean;
  onUnreadOnlyChange?: (next: boolean) => void;
  onSelectOrder: (o: AdminOrder | null) => void;
  onMarkOrderRead?: (orderId: string) => void;
  onOrderUpdated: (updated: AdminOrder) => void;
  onOrderMessagesUpdated?: (orderId: string, messages: NonNullable<AdminOrder["messages"]>) => void;
  onOpenEmailComposer: (opts: { to: string; subject: string; message: string; orderId: string }) => void;
}) {
  const [query, setQuery] = useState("");
  const [payFilter, setPayFilter] = useState("ALL");
  const [svcFilter, setSvcFilter] = useState("ALL");
  const [localUnreadOnly, setLocalUnreadOnly] = useState(unreadOnly);

  const [paymentStatus, setPaymentStatus] = useState("");
  const [serviceStatus, setServiceStatus] = useState("");
  const [reason, setReason] = useState("");
  const [txRef, setTxRef] = useState("");
  const [saving, setSaving] = useState(false);
  const [noteBody, setNoteBody] = useState("");
  const [feedback, setFeedback] = useState<string>();
  const [drawerTab, setDrawerTab] = useState<"details" | "chat">(initialDrawerTab);

  useEffect(() => {
    setLocalUnreadOnly(unreadOnly);
  }, [unreadOnly]);

  useEffect(() => {
    if (selectedOrder) {
      setDrawerTab(initialDrawerTab);
      if (initialDrawerTab === "chat" && (selectedOrder.unreadClientMessages ?? 0) > 0) {
        onMarkOrderRead?.(selectedOrder.id);
      }
    }
  }, [selectedOrder?.id, initialDrawerTab]);

  const unreadOrderCount = useMemo(
    () => orders.filter((o) => (o.unreadClientMessages ?? 0) > 0).length,
    [orders],
  );

  function toggleUnreadFilter() {
    const next = !localUnreadOnly;
    setLocalUnreadOnly(next);
    onUnreadOnlyChange?.(next);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (localUnreadOnly && (o.unreadClientMessages ?? 0) === 0) return false;
      if (payFilter !== "ALL" && o.paymentStatus !== payFilter) return false;
      if (svcFilter !== "ALL" && o.serviceStatus !== svcFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        `${o.firstName} ${o.lastName}`.toLowerCase().includes(q) ||
        (o.items[0]?.serviceName ?? "").toLowerCase().includes(q)
      );
    });
  }, [orders, query, payFilter, svcFilter, localUnreadOnly]);

  function openDrawer(order: AdminOrder, initialTab: "details" | "chat" = "details") {
    onSelectOrder(order);
    setDrawerTab(initialTab);
    if (initialTab === "chat" && (order.unreadClientMessages ?? 0) > 0) {
      onMarkOrderRead?.(order.id);
    }
    setPaymentStatus(order.paymentStatus);
    setServiceStatus(order.serviceStatus);
    setTxRef(order.payments[0]?.transactionRef ?? "");
    setReason("");
    setFeedback(undefined);
  }

  async function saveOrderStatus(e: FormEvent) {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    setFeedback(undefined);
    const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        paymentStatus: paymentStatus || selectedOrder.paymentStatus,
        serviceStatus: serviceStatus || selectedOrder.serviceStatus,
        reason: reason || undefined,
        transactionRef: txRef || undefined,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setFeedback(body.error ?? "Failed to update order.");
      return;
    }
    onOrderUpdated(body.order);
    openDrawer(body.order);
    setFeedback("Order status updated.");
  }

  async function acceptBankPayment(order: AdminOrder) {
    setSaving(true);
    setFeedback(undefined);
    const res = await fetch(`/api/admin/orders/${order.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        paymentStatus: "PAID",
        serviceStatus: order.serviceStatus === "PENDING" ? "PROCESSING" : order.serviceStatus,
        reason: "Bank deposit verified & accepted by admin",
      }),
    });
    const body = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setFeedback(body.error ?? "Failed to accept payment.");
      return;
    }
    onOrderUpdated(body.order);
    if (selectedOrder?.id === order.id) {
      openDrawer(body.order);
      setFeedback("Bank payment accepted & order marked PAID.");
    }
  }

  async function addNote(e: FormEvent) {
    e.preventDefault();
    if (!selectedOrder || !noteBody.trim()) return;
    const res = await fetch(`/api/admin/orders/${selectedOrder.id}/notes`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ body: noteBody.trim() }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.note) {
      const nextOrder: AdminOrder = {
        ...selectedOrder,
        notes: [body.note, ...selectedOrder.notes],
      };
      onOrderUpdated(nextOrder);
      onSelectOrder(nextOrder);
      setNoteBody("");
    }
  }

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order #, client name, email, or service…"
            className="w-full rounded-xl border border-input bg-background py-2 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleUnreadFilter}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              localUnreadOnly
                ? "border-primary bg-primary text-primary-foreground"
                : unreadOrderCount > 0
                  ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                  : "border-input bg-background text-muted-foreground hover:text-foreground"
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Unread messages
            {unreadOrderCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  localUnreadOnly ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary text-primary-foreground"
                }`}
              >
                {unreadOrderCount}
              </span>
            )}
          </button>
          <select
            value={payFilter}
            onChange={(e) => setPayFilter(e.target.value)}
            className="rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium outline-none focus:border-primary"
          >
            <option value="ALL">All payments</option>
            {PAYMENT_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            value={svcFilter}
            onChange={(e) => setSvcFilter(e.target.value)}
            className="rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium outline-none focus:border-primary"
          >
            <option value="ALL">All service states</option>
            {SERVICE_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Responsive Table (Desktop) + Cards (Mobile) */}
      <div className="rounded-2xl border border-border bg-card">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-medium text-muted-foreground">
                <th className="px-5 py-3.5">Order #</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Service</th>
                <th className="px-4 py-3.5">Method</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5">Fulfillment</th>
                <th className="px-4 py-3.5 text-right">Total</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-muted-foreground">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-muted/35">
                    <td className="px-5 py-3.5 font-mono text-xs font-medium text-foreground">
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => openDrawer(o)} className="hover:text-primary hover:underline">
                          {o.orderNumber}
                        </button>
                        {o.billingJson?.risk && o.billingJson.risk.level !== "LOW" && (
                          <span
                            title={`Risk score ${o.billingJson.risk.score}/100: ${o.billingJson.risk.flags.join("; ")}`}
                            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                              o.billingJson.risk.level === "HIGH"
                                ? "bg-destructive/15 text-destructive"
                                : "bg-amber-500/15 text-amber-800"
                            }`}
                          >
                            <ShieldAlert className="h-2.5 w-2.5" />
                            {o.billingJson.risk.level}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-foreground">
                        {o.firstName} {o.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground">{o.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-foreground">
                      {o.items[0]?.serviceName ?? "—"}
                      {o.billingJson?.coupon && (
                        <span className="ml-1.5 rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                          {o.billingJson.coupon.code}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                      <p>{o.payments[0]?.provider ?? "payhere"}</p>
                      {o.payments[0]?.transactionRef && (
                        <p className="text-[10px] text-foreground">Ref: {o.payments[0].transactionRef}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${statusPillClass(o.paymentStatus)}`}>
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${statusPillClass(o.serviceStatus)}`}>
                        {o.serviceStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-medium text-foreground">
                      {formatMoney(o.total, o.currency)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {o.paymentStatus === "PENDING" && o.payments[0]?.provider !== "payhere" && (
                          <button
                            onClick={() => acceptBankPayment(o)}
                            disabled={saving}
                            title="Verify bank deposit & mark PAID"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Accept
                          </button>
                        )}
                        <button
                          onClick={() => openDrawer(o, "details")}
                          className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium hover:bg-muted"
                        >
                          Manage
                        </button>
                        <button
                          onClick={() => openDrawer(o, "chat")}
                          title="Open Order Chat with customer"
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs transition ${
                            (o.unreadClientMessages ?? 0) > 0
                              ? "border-primary bg-primary/10 font-semibold text-primary hover:bg-primary/15"
                              : "border-border bg-background text-foreground hover:border-primary hover:text-primary"
                          }`}
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-primary" />
                          <span className="font-mono text-[10px]">{o.messages?.length ?? 0}</span>
                          {(o.unreadClientMessages ?? 0) > 0 && (
                            <span className="rounded-full bg-primary px-1.5 py-0.5 font-mono text-[9px] text-primary-foreground">
                              {o.unreadClientMessages} new
                            </span>
                          )}
                        </button>
                        <button
                          onClick={() =>
                            onOpenEmailComposer({
                              to: o.email,
                              subject: `Update on your order ${o.orderNumber} (${o.items[0]?.serviceName ?? "Service"})`,
                              message: `Hi ${o.firstName},\n\nThank you for your order ${o.orderNumber} for ${o.items[0]?.serviceName ?? "our service"}.\n\nCurrent status: ${o.serviceStatus}\n\nBest regards,\nNimsara Liyanage`,
                              orderId: o.id,
                            })
                          }
                          title="Email customer via SMTP"
                          className="rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:border-primary hover:text-primary"
                        >
                          <Mail className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-border md:hidden">
          {filtered.map((o) => (
            <div key={o.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-semibold text-foreground">{o.orderNumber}</p>
                  <p className="text-sm font-medium text-foreground">
                    {o.firstName} {o.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">{o.items[0]?.serviceName ?? "—"}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-primary">{formatMoney(o.total, o.currency)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${statusPillClass(o.paymentStatus)}`}>
                  {o.paymentStatus}
                </span>
                <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${statusPillClass(o.serviceStatus)}`}>
                  {o.serviceStatus}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => openDrawer(o, "details")}
                  className="flex-1 rounded-xl border border-border bg-background py-2 text-xs font-medium"
                >
                  Manage Order
                </button>
                <button
                  onClick={() => openDrawer(o, "chat")}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium ${
                    (o.unreadClientMessages ?? 0) > 0
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background"
                  }`}
                >
                  <MessageCircle className="h-3.5 w-3.5 text-primary" />
                  Chat ({o.messages?.length ?? 0})
                  {(o.unreadClientMessages ?? 0) > 0 && (
                    <span className="rounded-full bg-primary px-1.5 py-0.5 font-mono text-[9px] text-primary-foreground">
                      {o.unreadClientMessages} new
                    </span>
                  )}
                </button>
                <button
                  onClick={() =>
                    onOpenEmailComposer({
                      to: o.email,
                      subject: `Update on your order ${o.orderNumber}`,
                      message: `Hi ${o.firstName},\n\nRegarding your order ${o.orderNumber}:\n\nBest,\nNimsara Liyanage`,
                      orderId: o.id,
                    })
                  }
                  className="rounded-xl bg-primary px-3 py-2 text-xs font-medium text-primary-foreground"
                >
                  SMTP Email
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Order Detail Slide-Over Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
          <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-border bg-card p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <p className="font-mono text-xs text-primary">{selectedOrder.orderNumber}</p>
                <h3 className="mt-1 font-display text-3xl text-foreground">
                  {selectedOrder.firstName} {selectedOrder.lastName}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {selectedOrder.email} · {selectedOrder.phoneE164}
                </p>
              </div>
              <button
                onClick={() => onSelectOrder(null)}
                className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drawer Tab Switcher: Details vs Order Chat */}
            <div className="mt-4 flex gap-1.5 rounded-full bg-muted p-1">
              <button
                type="button"
                onClick={() => setDrawerTab("details")}
                className={`flex-1 rounded-full py-1.5 text-xs font-medium transition-colors ${
                  drawerTab === "details"
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Details &amp; Status
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawerTab("chat");
                  if (selectedOrder && (selectedOrder.unreadClientMessages ?? 0) > 0) {
                    onMarkOrderRead?.(selectedOrder.id);
                  }
                }}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition-colors ${
                  drawerTab === "chat"
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <MessageCircle className="h-3.5 w-3.5 text-primary" />
                Client Chat ({selectedOrder.messages?.length ?? 0})
                {(selectedOrder.unreadClientMessages ?? 0) > 0 && (
                  <span className="rounded-full bg-primary px-1.5 py-0.5 font-mono text-[9px] text-primary-foreground">
                    {selectedOrder.unreadClientMessages} new
                  </span>
                )}
              </button>
            </div>

            {drawerTab === "chat" ? (
              <div className="mt-5 flex-1">
                <OrderChatPanel
                  orderNumber={selectedOrder.orderNumber}
                  viewerRole="ADMIN"
                  allowEmailNotify={true}
                  messages={selectedOrder.messages ?? []}
                  fetchUrl={`/api/admin/orders/${selectedOrder.id}/messages`}
                  postUrl={`/api/admin/orders/${selectedOrder.id}/messages`}
                  emptyHint={`Reply directly to ${selectedOrder.firstName} about order ${selectedOrder.orderNumber}. Messages appear in their My Account dashboard.`}
                  onMessagesChange={(nextMsgs) => {
                    if (onOrderMessagesUpdated) {
                      onOrderMessagesUpdated(selectedOrder.id, nextMsgs);
                    } else {
                      onOrderUpdated({ ...selectedOrder, messages: nextMsgs });
                    }
                  }}
                />
              </div>
            ) : (
              <>
            <div className="mt-5 flex flex-wrap gap-2">
              {selectedOrder.paymentStatus !== "PAID" && (
                <button
                  onClick={() => acceptBankPayment(selectedOrder)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Accept Payment (Mark PAID)
                </button>
              )}
              <button
                onClick={() =>
                  onOpenEmailComposer({
                    to: selectedOrder.email,
                    subject: `Order ${selectedOrder.orderNumber} — ${selectedOrder.items[0]?.serviceName ?? "Update"}`,
                    message: `Hi ${selectedOrder.firstName},\n\nThank you for choosing ${selectedOrder.items[0]?.serviceName ?? "our services"} (Order ${selectedOrder.orderNumber}).\n\nPayment status: ${selectedOrder.paymentStatus}\nService progress: ${selectedOrder.serviceStatus}\n\nLet me know if you have any questions!\n\nBest regards,\nNimsara Liyanage`,
                    orderId: selectedOrder.id,
                  })
                }
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
              >
                <Mail className="h-3.5 w-3.5" /> Email customer via SMTP
              </button>
              <a
                href={`https://wa.me/${selectedOrder.phoneE164.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${selectedOrder.firstName}, reaching out regarding your order ${selectedOrder.orderNumber}.`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-medium hover:bg-muted"
              >
                <MessageSquare className="h-3.5 w-3.5" /> WhatsApp client
              </a>
            </div>

            {/* Order Items & Billing */}
            <div className="mt-6 rounded-2xl border border-border bg-background p-4 text-xs">
              <div className="flex justify-between font-medium text-foreground">
                <span>{selectedOrder.items[0]?.serviceName ?? "Service"}</span>
                <span className="font-mono">{formatMoney(selectedOrder.total, selectedOrder.currency)}</span>
              </div>
              {selectedOrder.billingJson?.coupon && (
                <p className="mt-1 text-emerald-700">
                  Coupon {selectedOrder.billingJson.coupon.code} (-{formatMoney(selectedOrder.billingJson.coupon.discount, selectedOrder.currency)})
                </p>
              )}
              <p className="mt-2 text-muted-foreground">
                {[
                  selectedOrder.billingJson?.address1,
                  selectedOrder.billingJson?.address2,
                  selectedOrder.billingJson?.city,
                  selectedOrder.billingJson?.state,
                  selectedOrder.billingJson?.postalCode,
                  selectedOrder.billingJson?.country,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              {selectedOrder.billingJson?.risk && (
                <div
                  className={`mt-3 rounded-xl border p-3 ${
                    selectedOrder.billingJson.risk.level === "HIGH"
                      ? "border-destructive/30 bg-destructive/10 text-destructive"
                      : selectedOrder.billingJson.risk.level === "MEDIUM"
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-900"
                        : "border-emerald-500/20 bg-emerald-500/5 text-emerald-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      {selectedOrder.billingJson.risk.level === "LOW" ? (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5" />
                      )}
                      ANTI-FRAUD RISK: {selectedOrder.billingJson.risk.level} ({selectedOrder.billingJson.risk.score}/100)
                    </span>
                    {selectedOrder.billingJson.risk.clientIp && (
                      <span>IP: {selectedOrder.billingJson.risk.clientIp}</span>
                    )}
                  </div>
                  {selectedOrder.billingJson.risk.flags.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5 text-[11px]">
                      {selectedOrder.billingJson.risk.flags.map((f, idx) => (
                        <li key={idx}>• {f}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {selectedOrder.billingJson?.termsAcceptance ? (
                <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-emerald-900">
                  <p className="font-mono text-[10px] font-semibold tracking-wider">
                    TERMS ACCEPTED · VERSION {selectedOrder.billingJson.termsAcceptance.policyVersion}
                  </p>
                  <p className="mt-1 text-[11px]">
                    Recorded {new Date(selectedOrder.billingJson.termsAcceptance.acceptedAt).toLocaleString()}
                    {selectedOrder.billingJson.termsAcceptance.ipAddress
                      ? ` · IP ${selectedOrder.billingJson.termsAcceptance.ipAddress}`
                      : ""}
                  </p>
                  <details className="mt-2 text-[11px]">
                    <summary className="cursor-pointer font-medium underline underline-offset-2">
                      View consent evidence
                    </summary>
                    <div className="mt-2 space-y-1 break-all">
                      <p>{selectedOrder.billingJson.termsAcceptance.consentText}</p>
                      <p>Terms SHA-256: {selectedOrder.billingJson.termsAcceptance.termsPolicySha256}</p>
                      <p>Refund policy SHA-256: {selectedOrder.billingJson.termsAcceptance.refundPolicySha256}</p>
                      <p>User agent: {selectedOrder.billingJson.termsAcceptance.userAgent || "Not provided"}</p>
                    </div>
                  </details>
                </div>
              ) : (
                <p className="mt-3 rounded-xl border border-border bg-muted/40 p-3 text-[11px] text-muted-foreground">
                  No electronic terms acceptance record is available for this order.
                </p>
              )}
            </div>

            {/* Update Status Form */}
            <form onSubmit={saveOrderStatus} className="mt-6 space-y-4 rounded-2xl border border-border p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Update Fulfillment &amp; Payment
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-muted-foreground">
                  Payment Status
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground"
                  >
                    {PAYMENT_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-muted-foreground">
                  Service Progress
                  <select
                    value={serviceStatus}
                    onChange={(e) => setServiceStatus(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs font-medium text-foreground"
                  >
                    {SERVICE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-muted-foreground">
                  Transaction / Bank Ref
                  <input
                    value={txRef}
                    onChange={(e) => setTxRef(e.target.value)}
                    placeholder="Optional ref ID"
                    className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs text-foreground"
                  />
                </label>
                <label className="text-xs text-muted-foreground">
                  Reason / Audit Note
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Bank slip verified"
                    className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground"
                  />
                </label>
              </div>
              {feedback && <p className="text-xs text-primary">{feedback}</p>}
              <button
                disabled={saving}
                className="w-full rounded-full bg-secondary py-2.5 text-xs font-medium text-secondary-foreground hover:opacity-95 disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save status update"}
              </button>
            </form>

            {/* Status & Payment Events Timeline */}
            {selectedOrder.statusHistory.length > 0 && (
              <div className="mt-6 space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Payment &amp; Status Events
                </h4>
                <div className="space-y-2">
                  {selectedOrder.statusHistory.map((h) => (
                    <div key={h.id} className="rounded-xl border border-border bg-background p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-medium text-foreground">
                          {h.field}: {h.previous ?? "—"} → {h.next}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(h.createdAt).toLocaleString()}
                        </span>
                      </div>
                      {h.reason && <p className="mt-1 text-muted-foreground">{h.reason}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Internal Notes */}
            <div className="mt-6 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Internal Notes</h4>
              <form onSubmit={addNote} className="flex gap-2">
                <input
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Add an internal note…"
                  className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                />
                <button className="rounded-xl bg-primary px-4 py-2 text-xs font-medium text-primary-foreground">
                  Add
                </button>
              </form>
              <div className="space-y-2">
                {selectedOrder.notes.map((n) => (
                  <div key={n.id} className="rounded-xl border border-border bg-background p-3 text-xs">
                    <p className="text-foreground">{n.body}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {n.authorId} · {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
