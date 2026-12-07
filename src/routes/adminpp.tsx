import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Bell,
  Briefcase,
  CheckCheck,
  CreditCard,
  ExternalLink,
  FileText,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Package,
  RefreshCw,
  Tag,
  X,
} from "lucide-react";
import { AdminAuthScreen } from "@/components/admin/AdminAuthScreen";
import { OverviewIncomeTab } from "@/components/admin/OverviewIncomeTab";
import { OrdersTab } from "@/components/admin/OrdersTab";
import { ServicesTab } from "@/components/admin/ServicesTab";
import { CouponsCampaignsTab } from "@/components/admin/CouponsCampaignsTab";
import { CustomersSmtpTab } from "@/components/admin/CustomersSmtpTab";
import { PaymentMethodsTab } from "@/components/admin/PaymentMethodsTab";
import { BlogSeoTab, type AdminBlogPostItem } from "@/components/admin/BlogSeoTab";
import { DEFAULT_SITE_SEO, type SiteSeoConfig } from "@/lib/posts";
import { createSeoHead } from "@/lib/seo";
import type {
  AdminCampaign,
  AdminCoupon,
  AdminCustomer,
  AdminOrder,
  AdminService,
  AdminUser,
  EmailLogItem,
  OverviewData,
  PaymentMethodsData,
  SmtpConfigMasked,
} from "@/components/admin/types";

export const Route = createFileRoute("/adminpp")({
  head: () =>
    createSeoHead({
      title: "Admin Workspace | Nimsara Liyanage",
      description: "Private administration workspace.",
      noIndex: true,
    }),
  component: AdminPanel,
});

type TabId = "overview" | "orders" | "services" | "blog" | "coupons" | "smtp" | "payments";

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof BarChart3 }> = [
  { id: "overview", label: "Overview & Income", icon: BarChart3 },
  { id: "orders", label: "Orders", icon: Package },
  { id: "services", label: "Services & Buttons", icon: Briefcase },
  { id: "blog", label: "Blog & SEO Tool", icon: FileText },
  { id: "coupons", label: "Coupons & Campaigns", icon: Tag },
  { id: "smtp", label: "Customers & SMTP", icon: Mail },
  { id: "payments", label: "Payment Methods", icon: CreditCard },
];

function AdminPanel() {
  const [authLoading, setAuthLoading] = useState(true);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [admin, setAdmin] = useState<AdminUser | null>(null);

  const [tab, setTab] = useState<TabId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [orderDrawerTab, setOrderDrawerTab] = useState<"details" | "chat">("details");
  const [unreadOnlyFilter, setUnreadOnlyFilter] = useState(false);
  const [services, setServices] = useState<AdminService[]>([]);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [campaigns, setCampaigns] = useState<AdminCampaign[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [smtpConfig, setSmtpConfig] = useState<SmtpConfigMasked>({
    host: "",
    port: 587,
    secure: false,
    user: "",
    pass: "",
    hasPassword: false,
    fromName: "Nimsara Liyanage",
    fromEmail: "contact@nimsaraliyanage.com",
    replyTo: "contact@nimsaraliyanage.com",
  });
  const [emailLogs, setEmailLogs] = useState<EmailLogItem[]>([]);
  const [paymentData, setPaymentData] = useState<PaymentMethodsData | null>(null);
  const [blogPosts, setBlogPosts] = useState<AdminBlogPostItem[]>([]);
  const [siteSeo, setSiteSeo] = useState<SiteSeoConfig>(DEFAULT_SITE_SEO);

  const [composerSeed, setComposerSeed] = useState<{
    to: string;
    subject: string;
    message: string;
    orderId?: string;
  } | null>(null);

  const loadAllData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [ovRes, ordRes, svcRes, cpnRes, cmpRes, custRes, smtpRes, payRes, blogRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/orders"),
        fetch("/api/admin/services"),
        fetch("/api/admin/coupons"),
        fetch("/api/admin/campaigns"),
        fetch("/api/admin/customers"),
        fetch("/api/admin/smtp"),
        fetch("/api/admin/payment-methods"),
        fetch("/api/admin/blog"),
      ]);

      if (ovRes.status === 401) {
        setAdmin(null);
        return;
      }

      const [ov, ord, svc, cpn, cmp, cust, smtp, pay, blog] = await Promise.all([
        ovRes.json(),
        ordRes.json(),
        svcRes.json(),
        cpnRes.json(),
        cmpRes.json(),
        custRes.json(),
        smtpRes.json(),
        payRes.json(),
        blogRes.json(),
      ]);

      setOverview(ov);
      setOrders(ord.orders ?? []);
      setServices(svc.services ?? []);
      setCoupons(cpn.coupons ?? []);
      setCampaigns(cmp.campaigns ?? []);
      setCustomers(cust.customers ?? []);
      if (smtp.config) setSmtpConfig(smtp.config);
      setEmailLogs(smtp.logs ?? []);
      setPaymentData(pay);
      setBlogPosts(blog.posts ?? []);
      if (blog.siteSeo) setSiteSeo(blog.siteSeo);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => r.json())
      .then((data) => {
        setHasAdmin(Boolean(data.hasAdmin));
        if (data.authenticated && data.admin) {
          setAdmin(data.admin);
          loadAllData();
        }
      })
      .finally(() => setAuthLoading(false));
  }, [loadAllData]);

  useEffect(() => {
    if (!admin) return;
    const id = setInterval(async () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      try {
        const res = await fetch("/api/admin/orders");
        if (!res.ok) return;
        const data = (await res.json()) as { orders?: AdminOrder[] };
        if (Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      } catch {
        // ignore transient polling errors
      }
    }, 15000);
    return () => clearInterval(id);
  }, [admin]);

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAdmin(null);
    setHasAdmin(true);
  }

  function handleSelectOrderFromOverview(order: AdminOrder) {
    setOrderDrawerTab("details");
    setSelectedOrder(order);
    setTab("orders");
  }

  function handleOpenUnreadOrderChat(order: AdminOrder) {
    setOrderDrawerTab("chat");
    setSelectedOrder({ ...order, unreadClientMessages: 0 });
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, unreadClientMessages: 0 } : o)));
    setTab("orders");
  }

  async function handleMarkAllRead() {
    await fetch("/api/admin/orders/mark-all-read", { method: "POST" }).catch(() => {});
    setOrders((prev) => prev.map((o) => ({ ...o, unreadClientMessages: 0 })));
    setSelectedOrder((cur) => (cur ? { ...cur, unreadClientMessages: 0 } : null));
  }

  function handleOpenEmailComposer(opts: { to: string; subject: string; message: string; orderId?: string }) {
    setComposerSeed(opts);
    setSelectedOrder(null);
    setTab("smtp");
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading workspace…
      </div>
    );
  }

  if (!admin) {
    return (
      <AdminAuthScreen
        hasAdmin={hasAdmin}
        onSuccess={(user) => {
          setAdmin(user);
          setHasAdmin(true);
          loadAllData();
        }}
      />
    );
  }

  const activeNav = NAV_ITEMS.find((n) => n.id === tab) ?? NAV_ITEMS[0]!;
  const unreadOrders = orders.filter((o) => (o.unreadClientMessages ?? 0) > 0);
  const totalUnreadClientMessages = unreadOrders.reduce((sum, o) => sum + (o.unreadClientMessages ?? 0), 0);

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-card p-5">
      <div>
        <div className="flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary font-display text-base text-secondary-foreground">
              N
            </span>
            <div>
              <p className="font-display text-lg leading-none text-foreground">Nimsara</p>
              <p className="mt-0.5 font-mono text-[10px] tracking-wider text-muted-foreground">ADMIN STUDIO</p>
            </div>
          </a>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg border border-border p-1.5 text-muted-foreground lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-8 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition ${
                  active
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${active ? "text-primary" : ""}`} />
                  {item.label}
                </span>
                {item.id === "orders" && (totalUnreadClientMessages > 0 || orders.filter((o) => o.serviceStatus === "PENDING").length > 0) && (
                  <span className="flex items-center gap-1">
                    {totalUnreadClientMessages > 0 && (
                      <span
                        title={`${totalUnreadClientMessages} unread client message(s)`}
                        className="rounded-full bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground"
                      >
                        {totalUnreadClientMessages} new
                      </span>
                    )}
                    {orders.filter((o) => o.serviceStatus === "PENDING").length > 0 && (
                      <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${active ? "bg-primary/20 text-secondary-foreground" : "bg-muted text-foreground"}`}>
                        {orders.filter((o) => o.serviceStatus === "PENDING").length}
                      </span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-border pt-4">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-between rounded-xl border border-border px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
        >
          <span>View live site</span>
          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
        </a>
        <div className="flex items-center justify-between rounded-xl bg-background px-3.5 py-2.5">
          <div className="min-w-0 pr-2">
            <p className="truncate text-xs font-medium text-foreground">
              {admin.firstName} {admin.lastName}
            </p>
            <p className="truncate text-[10px] text-muted-foreground">{admin.email}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 w-72 max-w-[82vw] border-r border-border bg-card shadow-2xl">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-border bg-background/90 px-4 py-3.5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-border bg-card p-2 text-foreground lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-2xl leading-none text-foreground sm:text-3xl">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <button
            onClick={loadAllData}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>

        {totalUnreadClientMessages > 0 && (
          <div className="border-b border-primary/25 bg-primary/10 px-4 py-3 sm:px-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Bell className="h-3.5 w-3.5" />
                </span>
                <p className="font-medium text-foreground">
                  You have{" "}
                  <span className="font-semibold text-primary">
                    {totalUnreadClientMessages} unread client {totalUnreadClientMessages === 1 ? "message" : "messages"}
                  </span>{" "}
                  across {unreadOrders.length} {unreadOrders.length === 1 ? "order" : "orders"}.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {unreadOrders[0] && (
                  <button
                    type="button"
                    onClick={() => handleOpenUnreadOrderChat(unreadOrders[0]!)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground transition hover:opacity-90"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Open {unreadOrders[0].orderNumber} Chat
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setUnreadOnlyFilter(true);
                    setTab("orders");
                  }}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  Filter unread ({unreadOrders.length})
                </button>
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-7xl p-4 sm:p-8">
          {tab === "overview" && overview && (
            <OverviewIncomeTab
              data={overview}
              onSelectOrder={handleSelectOrderFromOverview}
              onNavigate={(next) => setTab(next)}
            />
          )}

          {tab === "orders" && (
            <OrdersTab
              orders={orders}
              selectedOrder={selectedOrder}
              initialDrawerTab={orderDrawerTab}
              unreadOnly={unreadOnlyFilter}
              onUnreadOnlyChange={setUnreadOnlyFilter}
              onSelectOrder={setSelectedOrder}
              onMarkOrderRead={(orderId) => {
                setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, unreadClientMessages: 0 } : o)));
                setSelectedOrder((cur) => (cur?.id === orderId ? { ...cur, unreadClientMessages: 0 } : cur));
              }}
              onOrderUpdated={(updated) => {
                setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
                setSelectedOrder((cur) => (cur?.id === updated.id ? updated : cur));
                loadAllData();
              }}
              onOrderMessagesUpdated={(orderId, messages) => {
                setOrders((prev) =>
                  prev.map((o) => (o.id === orderId ? { ...o, messages, unreadClientMessages: 0 } : o)),
                );
                setSelectedOrder((cur) =>
                  cur?.id === orderId ? { ...cur, messages, unreadClientMessages: 0 } : cur,
                );
              }}
              onOpenEmailComposer={handleOpenEmailComposer}
            />
          )}

          {tab === "services" && <ServicesTab services={services} onRefresh={loadAllData} />}

          {tab === "blog" && <BlogSeoTab posts={blogPosts} siteSeo={siteSeo} onRefresh={loadAllData} />}

          {tab === "coupons" && (
            <CouponsCampaignsTab
              coupons={coupons}
              campaigns={campaigns}
              services={services}
              onRefresh={loadAllData}
            />
          )}

          {tab === "smtp" && (
            <CustomersSmtpTab
              customers={customers}
              smtpConfig={smtpConfig}
              emailLogs={emailLogs}
              composerSeed={composerSeed}
              onClearComposerSeed={() => setComposerSeed(null)}
              onRefresh={loadAllData}
            />
          )}

          {tab === "payments" && paymentData && (
            <PaymentMethodsTab data={paymentData} onRefresh={loadAllData} />
          )}
        </main>
      </div>
    </div>
  );
}
