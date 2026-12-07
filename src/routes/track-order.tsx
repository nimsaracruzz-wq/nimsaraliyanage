import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, CheckCircle2, Clock, Loader2, Package, ShieldCheck, XCircle } from "lucide-react";
import { Footer, Nav, EMAIL } from "@/components/site";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/track-order")({
  head: () =>
    createSeoHead({
      title: "Track an Order | Nimsara Liyanage",
      description: "Check the live payment and service status of an existing order.",
      noIndex: true,
    }),
  component: TrackOrder,
});

type TrackedOrder = {
  orderNumber: string;
  customerFirstName: string;
  serviceName: string;
  categoryName: string;
  total: number;
  currency: string;
  paymentStatus: string;
  serviceStatus: string;
  provider: string;
  transactionRef: string | null;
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
};

const SERVICE_STEPS = [
  { key: "PENDING", label: "Received" },
  { key: "PROCESSING", label: "Processing" },
  { key: "IN_PROGRESS", label: "In Progress" },
  { key: "COMPLETED", label: "Completed" },
] as const;

function formatStatusLabel(value: string) {
  return value.replace(/_/g, " ");
}

function formatMoney(currency: string, amount: number) {
  return `${currency} ${amount.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-LK", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function paymentBadgeClass(status: string) {
  if (status === "PAID") return "bg-emerald-500/15 text-emerald-700 border-emerald-500/30";
  if (status === "FAILED" || status === "CANCELLED") return "bg-rose-500/15 text-rose-700 border-rose-500/30";
  if (status === "REFUNDED" || status === "PARTIALLY_REFUNDED") return "bg-amber-500/15 text-amber-800 border-amber-500/30";
  return "bg-muted text-foreground border-border";
}

function TrackOrder() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const input =
    "mt-2 w-full rounded-2xl border border-input bg-background px-5 py-3.5 text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  async function lookupOrder(num: string, mail: string) {
    const cleanOrder = num.trim().toUpperCase();
    const cleanEmail = mail.trim().toLowerCase();
    if (!cleanOrder || !cleanEmail) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderNumber: cleanOrder, email: cleanEmail }),
      });
      const body = (await res.json().catch(() => ({}))) as { order?: TrackedOrder; error?: string };
      if (!res.ok || !body.order) {
        setOrder(null);
        setError(body.error ?? "Unable to locate this order. Please double-check your details.");
        return;
      }
      setOrder(body.order);
    } catch {
      setOrder(null);
      setError("Network error while checking order status. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qOrder = params.get("order")?.trim() ?? "";
    const qEmail = params.get("email")?.trim() ?? "";
    if (qOrder) setOrderNumber(qOrder.toUpperCase());
    if (qEmail) setEmail(qEmail);
    if (qOrder && qEmail) {
      lookupOrder(qOrder, qEmail);
    }
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    lookupOrder(orderNumber, email);
  }

  const activeStepIdx = order
    ? SERVICE_STEPS.findIndex((s) => s.key === order.serviceStatus)
    : -1;
  const isTerminated =
    order?.serviceStatus === "CANCELLED" ||
    order?.serviceStatus === "REFUNDED" ||
    order?.serviceStatus === "REFUND_REQUESTED";

  return (
    <main className="min-h-screen overflow-x-clip bg-background text-foreground">
      <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
      <Nav />
      <section className="relative z-10 px-4 pb-20 pt-32 sm:px-6">
        <div className="mx-auto max-w-7xl space-y-8">
          <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
            <div className="flex flex-col justify-between rounded-[2rem] bg-secondary p-8 text-secondary-foreground shadow-soft sm:p-12">
              <div>
                <p className="font-mono text-sm text-primary">ORDER TRACKING</p>
                <h1 className="mt-4 font-display text-5xl leading-[0.9] sm:text-7xl">
                  Your work,
                  <br />
                  <span className="italic text-primary">in view.</span>
                </h1>
                <p className="mt-7 max-w-md text-secondary-foreground/75">
                  Enter the order number from your confirmation email and the email address used at
                  checkout to view your live payment and service progress.
                </p>
              </div>
              <div className="mt-10 flex items-center gap-3 border-t border-secondary-foreground/15 pt-6 text-xs text-secondary-foreground/70">
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                <span>
                  Need to submit a bank slip or chat directly? Sign in to your{" "}
                  <a href="/account" className="text-secondary-foreground underline underline-offset-4">
                    Client Portal
                  </a>
                  .
                </span>
              </div>
            </div>

            <form onSubmit={submit} className="rounded-[2rem] bg-card p-8 shadow-soft sm:p-12">
              <h2 className="font-display text-4xl">Find your order</h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Your order number looks like <span className="font-mono text-foreground">NL482910</span>.
              </p>

              <label className="mt-8 block text-sm">
                Order number<span className="ml-1 text-primary">*</span>
                <input
                  required
                  name="orderNumber"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                  placeholder="NL482910"
                  className={`${input} font-mono uppercase`}
                />
              </label>

              <label className="mt-5 block text-sm">
                Checkout email<span className="ml-1 text-primary">*</span>
                <input
                  required
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={input}
                />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Checking order status...
                  </>
                ) : (
                  "Track order"
                )}
              </button>

              {error && (
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-4 text-sm text-rose-700">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p>{error}</p>
                    <p className="mt-1 text-xs text-rose-700/80">
                      Need help? Contact{" "}
                      <a className="underline" href={`mailto:${EMAIL}`}>
                        {EMAIL}
                      </a>
                      .
                    </p>
                  </div>
                </div>
              )}
            </form>
          </div>

          {order && (
            <div className="rounded-[2rem] border border-border bg-card p-6 shadow-soft sm:p-10">
              <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-mono text-xs tracking-[0.16em] text-muted-foreground">
                    LIVE ORDER STATUS
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <h3 className="font-display text-3xl sm:text-4xl">{order.orderNumber}</h3>
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${paymentBadgeClass(order.paymentStatus)}`}
                    >
                      Payment: {formatStatusLabel(order.paymentStatus)}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
                      Service: {formatStatusLabel(order.serviceStatus)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {order.serviceName}
                    {order.categoryName ? ` · ${order.categoryName}` : ""}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                    Order Total
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-foreground">
                    {formatMoney(order.currency, order.total)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Placed {formatDateTime(order.createdAt)}
                  </p>
                </div>
              </div>

              {/* Service Progress Stepper */}
              <div className="mt-7">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
                  Service Progress
                </p>
                {isTerminated ? (
                  <div className="mt-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900">
                    Current order status:{" "}
                    <strong className="font-mono uppercase">{formatStatusLabel(order.serviceStatus)}</strong>.
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {SERVICE_STEPS.map((step, idx) => {
                      const reached = activeStepIdx >= idx;
                      return (
                        <div
                          key={step.key}
                          className={`rounded-2xl border p-4 transition ${
                            reached
                              ? "border-primary/40 bg-primary/5 text-foreground"
                              : "border-border bg-background/60 text-muted-foreground"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[11px] uppercase tracking-wider">
                              0{idx + 1}
                            </span>
                            {reached ? (
                              <CheckCircle2 className="h-4 w-4 text-primary" />
                            ) : (
                              <Clock className="h-4 w-4 opacity-40" />
                            )}
                          </div>
                          <p className="mt-2 text-sm font-medium">{step.label}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Payment & Reference Summary */}
              <div className="mt-7 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-border bg-background/70 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Payment Method
                  </p>
                  <p className="mt-1.5 text-sm font-medium capitalize text-foreground">
                    {formatStatusLabel(order.provider)}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-background/70 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Transaction / Deposit Ref
                  </p>
                  <p className="mt-1.5 font-mono text-sm text-foreground break-all">
                    {order.transactionRef || "Not submitted yet"}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-background/70 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Last Updated
                  </p>
                  <p className="mt-1.5 text-sm text-foreground">{formatDateTime(order.updatedAt)}</p>
                </div>
              </div>

              {/* Status Timeline */}
              {order.statusHistory.length > 0 && (
                <div className="mt-8">
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    Recent Updates
                  </p>
                  <div className="mt-3 space-y-2.5">
                    {order.statusHistory.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col gap-1 rounded-2xl border border-border bg-background/70 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-2.5">
                          <Package className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                          <div>
                            <p className="font-medium text-foreground">
                              {item.field === "paymentStatus" ? "Payment" : "Service"} →{" "}
                              <span className="font-mono text-xs uppercase">
                                {formatStatusLabel(item.next)}
                              </span>
                            </p>
                            {item.reason && (
                              <p className="mt-0.5 text-xs text-muted-foreground">{item.reason}</p>
                            )}
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
                <p className="text-xs text-muted-foreground">
                  Want to message directly about this order or upload a bank slip reference?
                </p>
                <a
                  href={`/account?order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(email.trim().toLowerCase())}`}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-medium text-primary-foreground transition hover:opacity-90"
                >
                  Open in Client Portal <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </section>
      <Footer />
    </main>
  );
}
