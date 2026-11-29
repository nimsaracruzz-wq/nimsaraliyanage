import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowUpRight } from "lucide-react";
import { formatMoney, statusPillClass, type AdminOrder, type OverviewData } from "./types";

export function OverviewIncomeTab({
  data,
  onSelectOrder,
  onNavigate,
}: {
  data: OverviewData;
  onSelectOrder: (order: AdminOrder) => void;
  onNavigate: (tab: "orders" | "services" | "coupons" | "smtp" | "payments") => void;
}) {
  const { kpis, revenueSeries, serviceBreakdown, providerBreakdown, recentOrders } = data;

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Confirmed Revenue</span>
            <span className="font-mono text-[11px] text-emerald-700">PAID</span>
          </div>
          <p className="mt-3 font-display text-4xl tracking-tight text-foreground">
            {formatMoney(kpis.paidRevenue)}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {kpis.paidOrdersCount} settled order{kpis.paidOrdersCount === 1 ? "" : "s"} · {kpis.conversionRate}% paid rate
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Pending Pipeline</span>
            <span className="font-mono text-[11px] text-amber-700">OPEN</span>
          </div>
          <p className="mt-3 font-display text-4xl tracking-tight text-foreground">
            {formatMoney(kpis.pendingRevenue)}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Avg order value {formatMoney(kpis.averageOrderValue)} across {kpis.totalOrders} orders
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Clients &amp; Catalog</span>
            <span className="font-mono text-[11px] text-primary">LIVE</span>
          </div>
          <p className="mt-3 font-display text-4xl tracking-tight text-foreground">
            {kpis.uniqueCustomers} <span className="font-sans text-base font-normal text-muted-foreground">clients</span>
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {kpis.activeServices} active services · {kpis.activeCoupons} active coupons
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-secondary p-5 text-secondary-foreground">
          <div className="flex items-center justify-between text-xs font-medium text-secondary-foreground/70">
            <span>Active Campaigns</span>
            <span className="font-mono text-[11px] text-primary">PROMO</span>
          </div>
          <p className="mt-3 font-display text-4xl tracking-tight">
            {kpis.activeCampaigns}
          </p>
          <button
            onClick={() => onNavigate("coupons")}
            className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline"
          >
            Manage coupons &amp; campaigns <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Chart + Service Breakdown */}
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl text-foreground">Income &amp; Order Flow</h2>
              <p className="text-xs text-muted-foreground">
                Confirmed paid income vs pending checkout volume by day
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary" /> Paid
              </span>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-secondary/40" /> Pending
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {revenueSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
                No order activity recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="paidFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="pendingFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--secondary)" stopOpacity={0.14} />
                      <stop offset="95%" stopColor="var(--secondary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#757068" }} tickLine={false} axisLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#757068" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                    formatter={(val: number) => formatMoney(val)}
                  />
                  <Area type="monotone" dataKey="pending" name="Pending" stroke="#7c776e" strokeWidth={1.5} fill="url(#pendingFill)" />
                  <Area type="monotone" dataKey="paid" name="Paid" stroke="var(--primary)" strokeWidth={2} fill="url(#paidFill)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-foreground">By Service</h2>
              <button onClick={() => onNavigate("services")} className="text-xs text-primary hover:underline">
                Edit catalog
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {serviceBreakdown.length === 0 ? (
                <p className="text-sm text-muted-foreground">No service orders yet.</p>
              ) : (
                serviceBreakdown.map((item) => (
                  <div key={item.name} className="flex items-center justify-between border-b border-border/60 pb-2.5 last:border-none last:pb-0">
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.count} order{item.count === 1 ? "" : "s"}</p>
                    </div>
                    <div className="text-right font-mono text-xs">
                      <p className="text-foreground">{formatMoney(item.paid + item.pending)}</p>
                      {item.paid > 0 && <p className="text-emerald-700">{formatMoney(item.paid)} paid</p>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Payment Channels</span>
              <button onClick={() => onNavigate("payments")} className="text-xs text-primary hover:underline">
                Configure
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {providerBreakdown.map((p) => (
                <span key={p.provider} className="rounded-lg border border-border bg-background px-2.5 py-1 font-mono text-xs">
                  {p.provider}: {p.count}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl text-foreground">Recent Orders</h2>
            <p className="text-xs text-muted-foreground">Click any order to update fulfillment or email the client</p>
          </div>
          <button onClick={() => onNavigate("orders")} className="text-xs font-medium text-primary hover:underline">
            View all orders →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-medium text-muted-foreground">
                <th className="pb-2.5">Order</th>
                <th className="pb-2.5">Customer</th>
                <th className="pb-2.5">Service</th>
                <th className="pb-2.5">Payment</th>
                <th className="pb-2.5">Progress</th>
                <th className="pb-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {recentOrders.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => onSelectOrder(o)}
                  className="cursor-pointer transition-colors hover:bg-muted/40"
                >
                  <td className="py-3 font-mono text-xs text-foreground">{o.orderNumber}</td>
                  <td className="py-3">
                    <p className="font-medium text-foreground">
                      {o.firstName} {o.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">{o.email}</p>
                  </td>
                  <td className="py-3 text-xs text-foreground">{o.items[0]?.serviceName ?? "—"}</td>
                  <td className="py-3">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${statusPillClass(o.paymentStatus)}`}>
                      {o.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${statusPillClass(o.serviceStatus)}`}>
                      {o.serviceStatus}
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono text-xs font-medium text-foreground">
                    {formatMoney(o.total, o.currency)}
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
