import { useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  LogOut,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import { OrderChatPanel, type OrderChatMessageItem } from "@/components/OrderChatPanel";

export type CustomerOrder = {
  id: string;
  orderNumber: string;
  statusToken: string;
  serviceName: string;
  serviceSlug: string;
  categoryName: string;
  subtotal: number;
  total: number;
  currency: string;
  paymentStatus: string;
  serviceStatus: string;
  provider: string;
  transactionRef: string | null;
  coupon: { code: string; discount: number } | null;
  billingAddress: {
    country: string;
    address1: string;
    address2: string;
    city: string;
    state: string;
    postalCode: string;
  };
  createdAt: string;
  updatedAt: string;
  statusHistory: Array<{
    id: string;
    field: string;
    previous: string | null;
    next: string;
    reason: string | null;
    createdAt: string;
  }>;
  messages: OrderChatMessageItem[];
  unreadAdminMessages?: number;
};

export type CustomerDashboardData = {
  customer: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phoneE164: string;
    role: string;
    createdAt: string;
  };
  profile: {
    countryCode: string;
    address1: string;
    address2: string;
    city: string;
    state: string;
    postalCode: string;
  };
  summary: {
    totalOrders: number;
    activeOrders: number;
    completedOrders: number;
    pendingPaymentOrders: number;
    paidByCurrency: Record<string, number>;
    unreadMessagesTotal?: number;
  };
  paymentMethods: {
    payhere: { enabled: boolean; label: string };
    bankTransfer: {
      enabled: boolean;
      label: string;
      bankName: string;
      accountName: string;
      accountNumber: string;
      branch: string;
      instructions: string;
    };
  };
  orders: CustomerOrder[];
};

import { ALL_COUNTRIES } from "@/lib/countries";

function statusBadgeStyle(status: string) {
  switch (status) {
    case "PAID":
    case "COMPLETED":
      return "bg-emerald-500/12 text-emerald-800 border-emerald-500/25";
    case "IN_PROGRESS":
    case "PROCESSING":
      return "bg-primary/12 text-primary border-primary/25";
    case "FAILED":
    case "CANCELLED":
    case "REFUNDED":
      return "bg-destructive/12 text-destructive border-destructive/25";
    default:
      return "bg-muted text-foreground/80 border-border";
  }
}

function formatMoney(amount: number, currency: string) {
  return `${currency} ${amount.toLocaleString("en-LK", { maximumFractionDigits: 2 })}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatStageStep(order: CustomerOrder) {
  if (order.serviceStatus === "COMPLETED") return 3;
  if (order.serviceStatus === "IN_PROGRESS" || order.serviceStatus === "PROCESSING") return 2;
  if (order.paymentStatus === "PAID") return 1;
  return 0;
}

export function CustomerDashboard({
  data,
  initialOrderNumber,
  onDataUpdated,
  onRefresh,
  onLogout,
  refreshing,
  loggingOut,
}: {
  data: CustomerDashboardData;
  initialOrderNumber?: string;
  onDataUpdated: (next: CustomerDashboardData) => void;
  onRefresh: () => void;
  onLogout: () => void;
  refreshing: boolean;
  loggingOut: boolean;
}) {
  const [tab, setTab] = useState<"orders" | "profile">("orders");
  const [filter, setFilter] = useState<"all" | "active" | "pending_payment" | "completed">("all");
  const initialSelected =
    (initialOrderNumber
      ? data.orders.find((o) => o.orderNumber.toLowerCase() === initialOrderNumber.toLowerCase())?.id
      : undefined) ??
    data.orders[0]?.id ??
    null;
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(initialSelected);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const chatSectionRef = useRef<HTMLDivElement>(null);

  const unreadOrders = data.orders.filter((o) => (o.unreadAdminMessages ?? 0) > 0);
  const totalUnreadAdminMessages = unreadOrders.reduce((sum, o) => sum + (o.unreadAdminMessages ?? 0), 0);

  function markOrderReadLocally(orderId: string) {
    const target = data.orders.find((o) => o.id === orderId);
    if (!target || !(target.unreadAdminMessages ?? 0)) return;
    const nextOrders = data.orders.map((o) =>
      o.id === orderId ? { ...o, unreadAdminMessages: 0 } : o,
    );
    const nextTotal = nextOrders.reduce((sum, o) => sum + (o.unreadAdminMessages ?? 0), 0);
    onDataUpdated({
      ...data,
      summary: { ...data.summary, unreadMessagesTotal: nextTotal },
      orders: nextOrders,
    });
  }

  function openUnreadOrderChat(order: CustomerOrder) {
    setTab("orders");
    setFilter("all");
    setSelectedOrderId(order.id);
    setBankNotice(null);
    markOrderReadLocally(order.id);
    setTimeout(() => {
      chatSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }

  const [bankRef, setBankRef] = useState("");
  const [bankNote, setBankNote] = useState("");
  const [bankSaving, setBankSaving] = useState(false);
  const [bankNotice, setBankNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [retryingPayHere, setRetryingPayHere] = useState(false);

  // Profile state
  const [firstName, setFirstName] = useState(data.customer.firstName);
  const [lastName, setLastName] = useState(data.customer.lastName);
  const [phone, setPhone] = useState(data.customer.phoneE164);
  const [countryCode, setCountryCode] = useState(data.profile.countryCode || "LK");
  const [address1, setAddress1] = useState(data.profile.address1);
  const [address2, setAddress2] = useState(data.profile.address2);
  const [city, setCity] = useState(data.profile.city);
  const [state, setState] = useState(data.profile.state);
  const [postalCode, setPostalCode] = useState(data.profile.postalCode);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const filteredOrders = data.orders.filter((o) => {
    if (filter === "active") return ["PENDING", "PROCESSING", "IN_PROGRESS"].includes(o.serviceStatus);
    if (filter === "pending_payment") return o.paymentStatus === "PENDING" || o.paymentStatus === "FAILED";
    if (filter === "completed") return o.serviceStatus === "COMPLETED";
    return true;
  });

  const selectedOrder =
    filteredOrders.find((o) => o.id === selectedOrderId) ??
    filteredOrders[0] ??
    data.orders[0] ??
    null;

  const paidSummary =
    Object.entries(data.summary.paidByCurrency)
      .map(([curr, amt]) => formatMoney(amt, curr))
      .join(" · ") || "LKR 0";

  function copyValue(key: string, value: string) {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  }

  async function submitBankRef(e: FormEvent, orderNumber: string) {
    e.preventDefault();
    if (!bankRef.trim()) return;
    setBankSaving(true);
    setBankNotice(null);
    const res = await fetch("/api/account/orders/bank-reference", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderNumber, reference: bankRef.trim(), note: bankNote.trim() }),
    });
    const body = await res.json().catch(() => ({}));
    setBankSaving(false);
    if (!res.ok) {
      setBankNotice({ type: "err", text: body.error ?? "Could not save deposit reference." });
      return;
    }
    onDataUpdated(body);
    setBankRef("");
    setBankNote("");
    setBankNotice({ type: "ok", text: "Bank deposit reference submitted for verification." });
  }

  async function launchHostedPayHereForOrder(orderNumber: string) {
    setRetryingPayHere(true);
    setBankNotice(null);
    const res = await fetch("/api/account/orders/payhere-retry", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderNumber }),
    });
    const body = await res.json().catch(() => ({}));
    setRetryingPayHere(false);
    if (!res.ok || !body.payment) {
      setBankNotice({ type: "err", text: body.error ?? "Could not start PayHere checkout." });
      return;
    }
    const payment = body.payment as Record<string, unknown>;
    const form = document.createElement("form");
    form.method = "POST";
    form.action = payment["sandbox"]
      ? "https://sandbox.payhere.lk/pay/checkout"
      : "https://www.payhere.lk/pay/checkout";
    const fieldKeys = [
      "merchant_id",
      "return_url",
      "cancel_url",
      "notify_url",
      "order_id",
      "items",
      "currency",
      "amount",
      "first_name",
      "last_name",
      "email",
      "phone",
      "address",
      "city",
      "country",
      "hash",
      "custom_1",
    ];
    for (const k of fieldKeys) {
      const inputEl = document.createElement("input");
      inputEl.type = "hidden";
      inputEl.name = k;
      inputEl.value = String(payment[k] ?? "");
      form.appendChild(inputEl);
    }
    document.body.appendChild(form);
    form.submit();
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileNotice(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        firstName,
        lastName,
        phone,
        countryCode,
        address1,
        address2,
        city,
        state,
        postalCode,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setProfileSaving(false);
    if (!res.ok) {
      setProfileNotice({ type: "err", text: body.error ?? "Could not update profile." });
      return;
    }
    onDataUpdated(body);
    setProfileNotice({ type: "ok", text: "Profile & billing details saved." });
  }

  const inputClass =
    "mt-2 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Editorial Charcoal Portal Header */}
      <div className="rounded-[2rem] bg-secondary p-7 text-secondary-foreground shadow-soft sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-primary">
              CLIENT PORTAL · {data.customer.email.toUpperCase()}
            </p>
            <h1 className="mt-3 font-display text-4xl leading-[0.95] sm:text-6xl">
              Welcome back, <span className="italic text-primary">{data.customer.firstName}.</span>
            </h1>
            <p className="mt-3 text-sm text-secondary-foreground/70">
              Signed in as {data.customer.firstName} {data.customer.lastName}
              {data.customer.phoneE164 ? ` · ${data.customer.phoneE164}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/#services"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-medium text-primary-foreground transition-transform hover:scale-[1.02]"
            >
              Book a service
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full border border-secondary-foreground/20 px-4 py-2.5 text-xs text-secondary-foreground/85 transition-colors hover:bg-secondary-foreground/10 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-secondary-foreground/20 bg-secondary-foreground/8 px-4 py-2.5 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary-foreground/15 disabled:opacity-60"
            >
              {loggingOut ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
              Log out
            </button>
          </div>
        </div>

        {/* Hairline Integrated Summary Metrics */}
        <div className="mt-8 grid grid-cols-2 gap-6 border-t border-secondary-foreground/15 pt-6 sm:grid-cols-4">
          <div>
            <p className="text-xs text-secondary-foreground/60">Total orders</p>
            <p className="mt-1 font-display text-3xl tabular-nums sm:text-4xl">{data.summary.totalOrders}</p>
          </div>
          <div>
            <p className="text-xs text-secondary-foreground/60">Active services</p>
            <p className="mt-1 font-display text-3xl tabular-nums text-primary sm:text-4xl">
              {data.summary.activeOrders}
            </p>
          </div>
          <div>
            <p className="text-xs text-secondary-foreground/60">Awaiting payment</p>
            <p className="mt-1 font-display text-3xl tabular-nums sm:text-4xl">
              {data.summary.pendingPaymentOrders}
            </p>
          </div>
          <div>
            <p className="text-xs text-secondary-foreground/60">Total paid</p>
            <p className="mt-1 font-display text-2xl tabular-nums sm:text-3xl">{paidSummary}</p>
          </div>
        </div>
      </div>

      {/* Unread Admin Messages Notification Bar */}
      {totalUnreadAdminMessages > 0 && (
        <div className="rounded-[1.5rem] border border-primary/30 bg-primary/10 px-5 py-4 shadow-soft">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 text-sm">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Bell className="h-4 w-4" />
              </span>
              <div>
                <p className="font-medium text-foreground">
                  You have{" "}
                  <span className="font-semibold text-primary">
                    {totalUnreadAdminMessages} unread {totalUnreadAdminMessages === 1 ? "message" : "messages"}
                  </span>{" "}
                  from Nimsara
                  {unreadOrders.length === 1 && unreadOrders[0]
                    ? ` on Order ${unreadOrders[0].orderNumber}.`
                    : ` across ${unreadOrders.length} orders.`}
                </p>
              </div>
            </div>
            {unreadOrders[0] && (
              <button
                type="button"
                onClick={() => openUnreadOrderChat(unreadOrders[0]!)}
                className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition hover:opacity-90"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Open {unreadOrders[0].orderNumber} Chat
              </button>
            )}
          </div>
        </div>
      )}

      {/* Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-full border border-border bg-card p-1 shadow-soft">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`rounded-full px-5 py-2 text-xs font-medium transition-colors sm:text-sm ${
              tab === "orders" ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Orders & Progress ({data.orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("profile")}
            className={`rounded-full px-5 py-2 text-xs font-medium transition-colors sm:text-sm ${
              tab === "profile" ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Profile & Billing
          </button>
        </div>

        {tab === "orders" && (
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", "All"],
                ["active", "Active"],
                ["pending_payment", "Pending Payment"],
                ["completed", "Completed"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                  filter === key
                    ? "border-secondary bg-secondary text-secondary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === "orders" ? (
        filteredOrders.length === 0 ? (
          <div className="rounded-[2rem] border border-border bg-card p-10 text-center shadow-soft sm:p-14">
            <p className="font-mono text-xs text-primary">NO MATCHING ORDERS</p>
            <h2 className="mt-2 font-display text-4xl">
              {data.orders.length === 0 ? "Ready when you are." : "No orders in this filter."}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
              {data.orders.length === 0
                ? "When you place an order or pay using your email address, it will automatically appear here with live progress."
                : "Try switching filters to view your other service orders."}
            </p>
            <a
              href="/#services"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-secondary px-6 py-3 text-sm text-secondary-foreground"
            >
              Explore services
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
            {/* Orders List */}
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const isSelected = selectedOrder?.id === order.id;
                const lastMsg = order.messages[order.messages.length - 1];
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => {
                      setSelectedOrderId(order.id);
                      setBankNotice(null);
                      markOrderReadLocally(order.id);
                    }}
                    className={`w-full rounded-[1.5rem] border p-5 text-left transition-all ${
                      isSelected
                        ? "border-primary/50 bg-card shadow-soft ring-1 ring-primary/20"
                        : "border-border bg-card/75 hover:bg-card"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground">
                        {order.orderNumber} · {formatDate(order.createdAt)}
                        {(order.unreadAdminMessages ?? 0) > 0 && (
                          <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground">
                            {order.unreadAdminMessages} new
                          </span>
                        )}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${statusBadgeStyle(
                            order.paymentStatus,
                          )}`}
                        >
                          {order.paymentStatus}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${statusBadgeStyle(
                            order.serviceStatus,
                          )}`}
                        >
                          {order.serviceStatus.replace("_", " ")}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between gap-4">
                      <div>
                        <p className="font-display text-2xl text-foreground">{order.serviceName}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {order.categoryName} ·{" "}
                          {order.provider === "bank_transfer"
                            ? "Direct Bank Transfer"
                            : order.provider === "consultation_invoice"
                              ? "Scope Invoice"
                              : "PayHere"}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-foreground">
                        {formatMoney(order.total, order.currency)}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs">
                      <span className="truncate text-muted-foreground">
                        {lastMsg ? (
                          <>
                            <strong className="font-medium text-foreground">
                              {lastMsg.senderRole === "CUSTOMER" ? "You" : lastMsg.senderName}:
                            </strong>{" "}
                            {lastMsg.body}
                          </>
                        ) : (
                          "Open order chat with Nimsara"
                        )}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-foreground">
                        <MessageCircle className="h-3 w-3 text-primary" />
                        {order.messages.length}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Order Inspector */}
            {selectedOrder && (
              <div className="rounded-[2rem] border border-border bg-card p-6 shadow-soft sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
                  <div>
                    <p className="font-mono text-xs text-primary">{selectedOrder.orderNumber}</p>
                    <h2 className="mt-1 font-display text-3xl sm:text-4xl">{selectedOrder.serviceName}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Placed on {formatDate(selectedOrder.createdAt)}
                      {selectedOrder.transactionRef && (
                        <>
                          {" · "}Ref <span className="font-mono text-foreground">{selectedOrder.transactionRef}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="font-mono text-lg font-semibold tabular-nums">
                      {formatMoney(selectedOrder.total, selectedOrder.currency)}
                    </p>
                  </div>
                </div>

                {/* 4-Stage Milestone Rail */}
                <div className="mt-6">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Delivery Progress
                  </p>
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {["Placed", "Paid", "Working", "Completed"].map((label, stepIdx) => {
                      const activeStep = formatStageStep(selectedOrder);
                      const reached = stepIdx <= activeStep && selectedOrder.serviceStatus !== "CANCELLED";
                      return (
                        <div key={label} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              reached ? "bg-primary" : "bg-muted"
                            }`}
                          />
                          <p
                            className={`text-[11px] ${
                              reached ? "font-medium text-foreground" : "text-muted-foreground"
                            }`}
                          >
                            {label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Unpaid Order Action Box */}
                {selectedOrder.paymentStatus !== "PAID" && selectedOrder.paymentStatus !== "REFUNDED" && (
                  <div className="mt-6 space-y-4 rounded-2xl border border-border bg-background p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {selectedOrder.provider === "bank_transfer" ? (
                          <Building2 className="h-4 w-4 text-primary" />
                        ) : (
                          <CreditCard className="h-4 w-4 text-primary" />
                        )}
                        <p className="text-sm font-medium">
                          {selectedOrder.provider === "bank_transfer"
                            ? "Direct Bank Deposit Details"
                            : "Payment Pending / Retry"}
                        </p>
                      </div>
                      {data.paymentMethods.payhere.enabled && (
                        <button
                          type="button"
                          disabled={retryingPayHere}
                          onClick={() => launchHostedPayHereForOrder(selectedOrder.orderNumber)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-4 py-1.5 text-xs font-medium text-secondary-foreground hover:opacity-90 disabled:opacity-60"
                        >
                          {retryingPayHere ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CreditCard className="h-3.5 w-3.5" />
                          )}
                          Pay online via PayHere
                        </button>
                      )}
                    </div>

                    {data.paymentMethods.bankTransfer.enabled && (
                      <>
                        <div className="grid gap-1.5 rounded-xl bg-muted/60 p-3.5 text-xs text-muted-foreground sm:grid-cols-2">
                          <p>
                            Bank:{" "}
                            <span className="font-medium text-foreground">
                              {data.paymentMethods.bankTransfer.bankName}
                            </span>
                          </p>
                          {data.paymentMethods.bankTransfer.branch && (
                            <p>
                              Branch:{" "}
                              <span className="font-medium text-foreground">
                                {data.paymentMethods.bankTransfer.branch}
                              </span>
                            </p>
                          )}
                          <p>
                            Account Name:{" "}
                            <span className="font-medium text-foreground">
                              {data.paymentMethods.bankTransfer.accountName}
                            </span>
                          </p>
                          {data.paymentMethods.bankTransfer.accountNumber && (
                            <div className="flex items-center gap-1.5">
                              <span>
                                Account No:{" "}
                                <span className="font-mono font-medium text-foreground">
                                  {data.paymentMethods.bankTransfer.accountNumber}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => copyValue("acc", data.paymentMethods.bankTransfer.accountNumber)}
                                className="rounded border border-border px-1.5 py-0.5 text-[10px] hover:bg-background"
                              >
                                {copiedKey === "acc" ? "Copied" : "Copy"}
                              </button>
                            </div>
                          )}
                          <div className="flex items-center gap-1.5 sm:col-span-2">
                            <span>
                              Deposit Reference:{" "}
                              <span className="font-mono font-semibold text-foreground">
                                {selectedOrder.orderNumber}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => copyValue("ord", selectedOrder.orderNumber)}
                              className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] hover:bg-background"
                            >
                              {copiedKey === "ord" ? <Check className="h-2.5 w-2.5" /> : <Copy className="h-2.5 w-2.5" />}
                              {copiedKey === "ord" ? "Copied" : "Copy"}
                            </button>
                          </div>
                        </div>

                        <form onSubmit={(e) => submitBankRef(e, selectedOrder.orderNumber)} className="space-y-2">
                          <p className="text-xs font-medium text-foreground">
                            Submitted your bank transfer? Enter your receipt / slip reference:
                          </p>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              required
                              value={bankRef}
                              onChange={(e) => setBankRef(e.target.value)}
                              placeholder="Bank slip / transfer ref"
                              className="flex-1 rounded-full border border-input bg-card px-4 py-2 text-xs outline-none focus:border-primary"
                            />
                            <input
                              value={bankNote}
                              onChange={(e) => setBankNote(e.target.value)}
                              placeholder="Bank / time (optional)"
                              className="flex-1 rounded-full border border-input bg-card px-4 py-2 text-xs outline-none focus:border-primary"
                            />
                            <button
                              type="submit"
                              disabled={bankSaving}
                              className="rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground disabled:opacity-60"
                            >
                              {bankSaving ? "Saving…" : "Submit Ref"}
                            </button>
                          </div>
                        </form>
                      </>
                    )}

                    {bankNotice && (
                      <p
                        className={`rounded-xl px-3.5 py-2 text-xs ${
                          bankNotice.type === "ok"
                            ? "bg-emerald-500/10 text-emerald-800"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {bankNotice.text}
                      </p>
                    )}
                  </div>
                )}

                {selectedOrder.paymentStatus === "PAID" && (
                  <div className="mt-6 flex items-center gap-3 rounded-2xl bg-emerald-500/10 px-4 py-3 text-xs text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                    <span>
                      Payment verified
                      {selectedOrder.coupon ? ` (Coupon ${selectedOrder.coupon.code} applied)` : ""}. Use the chat below
                      to share files/notes or get updates on this order.
                    </span>
                  </div>
                )}

                {/* Per-Order Dedicated Chat */}
                <div ref={chatSectionRef} className="mt-6">
                  <OrderChatPanel
                    orderNumber={selectedOrder.orderNumber}
                    viewerRole="CUSTOMER"
                    messages={selectedOrder.messages}
                    fetchUrl={`/api/account/orders/${encodeURIComponent(selectedOrder.orderNumber)}/messages`}
                    postUrl={`/api/account/orders/${encodeURIComponent(selectedOrder.orderNumber)}/messages`}
                    emptyHint={`Ask Nimsara anything about ${selectedOrder.serviceName} (${selectedOrder.orderNumber}) or share brief links here.`}
                    onMessagesChange={(nextMsgs) => {
                      const nextOrders = data.orders.map((o) =>
                        o.id === selectedOrder.id
                          ? { ...o, messages: nextMsgs, unreadAdminMessages: 0 }
                          : o,
                      );
                      const nextTotal = nextOrders.reduce((sum, o) => sum + (o.unreadAdminMessages ?? 0), 0);
                      onDataUpdated({
                        ...data,
                        summary: { ...data.summary, unreadMessagesTotal: nextTotal },
                        orders: nextOrders,
                      });
                    }}
                  />
                </div>

                {/* Billing & Timeline */}
                <div className="mt-6 grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      Billing Address
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {selectedOrder.billingAddress.address1 || "—"}
                      {selectedOrder.billingAddress.address2 ? `, ${selectedOrder.billingAddress.address2}` : ""}
                      <br />
                      {[selectedOrder.billingAddress.city, selectedOrder.billingAddress.state, selectedOrder.billingAddress.postalCode]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      Recent Activity
                    </p>
                    {selectedOrder.statusHistory.length === 0 ? (
                      <p className="mt-2 text-xs text-muted-foreground">Order created.</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {selectedOrder.statusHistory.slice(0, 4).map((ev) => (
                          <li key={ev.id} className="text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">{ev.next}</span>
                            {ev.reason ? ` — ${ev.reason}` : ""}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        /* Profile & Billing Tab */
        <form onSubmit={saveProfile} className="rounded-[2rem] border border-border bg-card p-6 shadow-soft sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
            <div>
              <p className="font-mono text-xs text-primary">ACCOUNT PROFILE</p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl">Personal & billing details</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Keep your contact and billing details up to date for faster checkout.
              </p>
            </div>
            <span className="rounded-full border border-border bg-background px-4 py-1.5 font-mono text-xs text-muted-foreground">
              {data.customer.email}
            </span>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              First name
              <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} />
            </label>
            <label className="text-sm">
              Last name
              <input required value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} />
            </label>
            <label className="text-sm">
              Country
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className={inputClass}
              >
                {ALL_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.dialCode})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Phone number
              <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
            </label>
            <label className="text-sm sm:col-span-2">
              Street address
              <input value={address1} onChange={(e) => setAddress1(e.target.value)} placeholder="123 Galle Road" className={inputClass} />
            </label>
            <label className="text-sm sm:col-span-2">
              Address line 2 (optional)
              <input value={address2} onChange={(e) => setAddress2(e.target.value)} placeholder="Apartment, suite, floor" className={inputClass} />
            </label>
            <label className="text-sm">
              City
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Negombo" className={inputClass} />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="text-sm">
                State / Province
                <input value={state} onChange={(e) => setState(e.target.value)} placeholder="Western" className={inputClass} />
              </label>
              <label className="text-sm">
                Postal code
                <input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="11500" className={inputClass} />
              </label>
            </div>
          </div>

          {profileNotice && (
            <p
              className={`mt-5 rounded-2xl px-4 py-3 text-sm ${
                profileNotice.type === "ok"
                  ? "bg-emerald-500/10 text-emerald-800"
                  : "bg-destructive/10 text-destructive"
              }`}
            >
              {profileNotice.text}
            </p>
          )}

          <div className="mt-7 flex justify-end">
            <button
              type="submit"
              disabled={profileSaving}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.01] disabled:opacity-60"
            >
              {profileSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {profileSaving ? "Saving profile…" : "Save changes"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
