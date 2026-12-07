import nodemailer from "nodemailer";
import { lookup, Resolver } from "node:dns/promises";
import { isIP } from "node:net";
import { prisma } from "./db.server";
import { renderBrandedEmailHtml, type BrandedEmailOptions } from "./email-template";
import {
  DEFAULT_SITE_SEO,
  posts as SEEDED_BLOG_POSTS,
  type BlogPost,
  type SiteSeoConfig,
} from "./posts";

export type ServiceButtonMode = "CHECKOUT" | "CONTACT_FIRST" | "BOTH";

export type ServiceUiConfig = {
  buttonMode: ServiceButtonMode;
  primaryLabel: string;
  secondaryLabel: string;
  contactNote: string;
  tags: string[];
  dark: boolean;
  sortOrder: number;
};

export type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
  replyTo: string;
};

export type CampaignItem = {
  id: string;
  name: string;
  headline: string;
  badge: string;
  couponCode: string;
  targetSlug: string; // "all" or a service slug
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
};

export type PaymentMethodsConfig = {
  payhere: {
    enabled: boolean;
    label: string;
    description: string;
  };
  bankTransfer: {
    enabled: boolean;
    label: string;
    bankName: string;
    accountName: string;
    accountNumber: string;
    branch: string;
    instructions: string;
  };
  consultationInvoice: {
    enabled: boolean;
    label: string;
    instructions: string;
  };
};

const DEFAULT_SERVICE_CONFIGS_BY_SLUG: Record<string, Partial<ServiceUiConfig>> = {
  "social-media-consultancy": {
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    tags: ["Strategy", "Security", "Recovery"],
    dark: true,
    sortOrder: 1,
  },
  "web-app-development": {
    buttonMode: "CONTACT_FIRST",
    primaryLabel: "Contact before placing",
    secondaryLabel: "WhatsApp scope",
    contactNote: "Custom scope & timeline — please contact Nimsara before placing an order.",
    tags: ["Websites", "Web apps", "Mobile", "E-commerce"],
    dark: false,
    sortOrder: 2,
  },
  "digital-marketing": {
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    tags: ["SEO", "SEM", "Content"],
    dark: false,
    sortOrder: 3,
  },
  "branding-creative-strategy": {
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    tags: ["Positioning", "Identity", "Creative"],
    dark: false,
    sortOrder: 4,
  },
  "e-commerce-consulting": {
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    tags: ["Commerce", "Stores", "Growth"],
    dark: false,
    sortOrder: 5,
  },
};

export const DEFAULT_PAYMENT_METHODS: PaymentMethodsConfig = {
  payhere: {
    enabled: true,
    label: "PayHere Online Payment",
    description: "Visa, Mastercard, LankaQR & local bank cards via PayHere",
  },
  bankTransfer: {
    enabled: true,
    label: "Direct Bank Transfer",
    bankName: "Commercial Bank of Ceylon",
    accountName: "Nimsara Liyanage",
    accountNumber: "",
    branch: "Negombo",
    instructions: "Transfer the total amount and reply with your order number & slip.",
  },
  consultationInvoice: {
    enabled: false,
    label: "Book & Pay After Scope Call",
    instructions: "Reserve your slot now and settle via custom invoice after project review.",
  },
};

const gmailFallbackUser = process.env["GMAIL_USER"]?.trim() ?? "";
const gmailFallbackPass = (process.env["GMAIL_APP_PASSWORD"] ?? "").replace(/\s+/g, "");
const hasGmailFallback = Boolean(gmailFallbackUser && gmailFallbackPass);

export const DEFAULT_SMTP_CONFIG: SmtpConfig = {
  host: process.env["SMTP_HOST"] ?? (hasGmailFallback ? "smtp.gmail.com" : "smtp.gmail.com"),
  port: Number(process.env["SMTP_PORT"] ?? 465),
  secure: process.env["SMTP_SECURE"] ? process.env["SMTP_SECURE"] === "true" : true,
  user: process.env["SMTP_USER"] ?? gmailFallbackUser,
  pass: (process.env["SMTP_PASS"] ?? process.env["SMTP_PASSWORD"] ?? gmailFallbackPass).replace(/\s+/g, ""),
  fromName: "Nimsara Liyanage",
  fromEmail: process.env["SMTP_FROM"] ?? (gmailFallbackUser || "contact@nimsaraliyanage.com"),
  replyTo: "contact@nimsaraliyanage.com",
};

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await prisma.applicationSetting.findUnique({ where: { key } });
  if (!row || row.value === null || typeof row.value !== "object") return fallback;
  return row.value as T;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  await prisma.applicationSetting.upsert({
    where: { key },
    update: { value: value as never },
    create: { key, value: value as never },
  });
}

export function resolveServiceUiConfig(
  service: { id: string; slug: string },
  storedMap: Record<string, Partial<ServiceUiConfig>>,
  indexFallback = 99,
): ServiceUiConfig {
  const fromSlug = DEFAULT_SERVICE_CONFIGS_BY_SLUG[service.slug] ?? {};
  const fromStore = storedMap[service.id] ?? {};
  const buttonMode: ServiceButtonMode = fromStore.buttonMode ?? fromSlug.buttonMode ?? "BOTH";
  return {
    buttonMode,
    primaryLabel:
      fromStore.primaryLabel ??
      fromSlug.primaryLabel ??
      (buttonMode === "CONTACT_FIRST" ? "Contact before placing" : "Select service"),
    secondaryLabel: fromStore.secondaryLabel ?? fromSlug.secondaryLabel ?? "Inquire",
    contactNote:
      fromStore.contactNote ??
      fromSlug.contactNote ??
      (buttonMode === "CONTACT_FIRST"
        ? "Custom project scope — please contact before placing an order."
        : ""),
    tags: Array.isArray(fromStore.tags)
      ? fromStore.tags
      : Array.isArray(fromSlug.tags)
        ? fromSlug.tags
        : ["Digital Service"],
    dark: typeof fromStore.dark === "boolean" ? fromStore.dark : Boolean(fromSlug.dark),
    sortOrder:
      typeof fromStore.sortOrder === "number"
        ? fromStore.sortOrder
        : (fromSlug.sortOrder ?? indexFallback),
  };
}

export async function getServiceConfigsMap(): Promise<Record<string, Partial<ServiceUiConfig>>> {
  return getSetting<Record<string, Partial<ServiceUiConfig>>>("service_configs", {});
}

export async function getCampaigns(): Promise<CampaignItem[]> {
  const val = await getSetting<{ items?: CampaignItem[] } | CampaignItem[]>("campaigns", { items: [] });
  if (Array.isArray(val)) return val;
  return Array.isArray(val.items) ? val.items : [];
}

export async function saveCampaigns(items: CampaignItem[]): Promise<void> {
  await setSetting("campaigns", { items });
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  const val = await getSetting<{ items?: BlogPost[] } | BlogPost[]>("blog_posts", {
    items: SEEDED_BLOG_POSTS,
  });
  const list = Array.isArray(val) ? val : Array.isArray(val.items) ? val.items : SEEDED_BLOG_POSTS;
  return list.length > 0 ? list : SEEDED_BLOG_POSTS;
}

export async function saveBlogPosts(items: BlogPost[]): Promise<void> {
  await setSetting("blog_posts", { items });
}

export async function getSiteSeoConfig(): Promise<SiteSeoConfig> {
  const stored = await getSetting<Partial<SiteSeoConfig>>("site_seo", {});
  return { ...DEFAULT_SITE_SEO, ...stored };
}

export async function saveSiteSeoConfig(cfg: SiteSeoConfig): Promise<void> {
  await setSetting("site_seo", cfg);
}

export async function getPaymentMethodsConfig(): Promise<PaymentMethodsConfig> {
  const stored = await getSetting<Partial<PaymentMethodsConfig>>("payment_methods", {});
  return {
    payhere: { ...DEFAULT_PAYMENT_METHODS.payhere, ...(stored.payhere ?? {}) },
    bankTransfer: { ...DEFAULT_PAYMENT_METHODS.bankTransfer, ...(stored.bankTransfer ?? {}) },
    consultationInvoice: {
      ...DEFAULT_PAYMENT_METHODS.consultationInvoice,
      ...(stored.consultationInvoice ?? {}),
    },
  };
}

export async function getSmtpConfig(): Promise<SmtpConfig> {
  const stored = await getSetting<Partial<SmtpConfig>>("smtp_config", {});
  const merged: SmtpConfig = {
    ...DEFAULT_SMTP_CONFIG,
    ...stored,
    host: stored.host?.trim() || DEFAULT_SMTP_CONFIG.host,
    user: stored.user?.trim() || DEFAULT_SMTP_CONFIG.user,
    pass: stored.pass || DEFAULT_SMTP_CONFIG.pass,
    fromEmail: stored.fromEmail?.trim() || DEFAULT_SMTP_CONFIG.fromEmail,
    replyTo: stored.replyTo?.trim() || DEFAULT_SMTP_CONFIG.replyTo,
  };
  if (merged.host.toLowerCase() === "smtp.gmail.com" && merged.pass) {
    merged.pass = merged.pass.replace(/\s+/g, "");
  }
  return merged;
}

export function maskSmtpConfig(cfg: SmtpConfig) {
  return {
    ...cfg,
    pass: cfg.pass ? "••••••••••••" : "",
    hasPassword: Boolean(cfg.pass),
  };
}

function isLoopbackIp(ip: string): boolean {
  return ip.startsWith("127.") || ip === "::1";
}

/**
 * Creates a Nodemailer transport that bypasses bogus OS /etc/hosts or local DNS
 * stub loopback entries (e.g. Ubuntu/Debian `127.0.1.1 mail.example.com` inside
 * Coolify/Docker) by querying public DNS (1.1.1.1 / 8.8.8.8) while preserving
 * strict TLS SNI verification for the original hostname.
 */
export async function createSmtpTransport(cfg: SmtpConfig) {
  let connectHost = cfg.host;
  let tlsServername: string | undefined;

  if (cfg.host && !isIP(cfg.host) && cfg.host.toLowerCase() !== "localhost") {
    try {
      const osResolved = await lookup(cfg.host);
      if (isLoopbackIp(osResolved.address)) {
        const publicResolver = new Resolver();
        publicResolver.setServers(["1.1.1.1", "8.8.8.8"]);
        const publicIps = await publicResolver.resolve4(cfg.host).catch(() => []);
        const realIp = publicIps.find((ip) => !isLoopbackIp(ip));
        if (realIp) {
          connectHost = realIp;
          tlsServername = cfg.host;
        }
      }
    } catch {
      // Fall back to default host resolution if lookup fails
    }
  }

  return nodemailer.createTransport({
    host: connectHost,
    port: cfg.port,
    secure: cfg.secure,
    auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
    ...(tlsServername ? { tls: { servername: tlsServername } } : {}),
  });
}

export async function sendSmtpEmail(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  orderId?: string;
  kind?: string;
  template?: Omit<BrandedEmailOptions, "subject" | "text" | "replyToEmail" | "brandName">;
}): Promise<{ ok: boolean; error?: string; messageId?: string }> {
  const cfg = await getSmtpConfig();
  if (!cfg.host || !cfg.fromEmail) {
    return { ok: false, error: "SMTP host and sender email are not configured yet." };
  }

  const transporter = await createSmtpTransport(cfg);

  const html =
    params.html ??
    renderBrandedEmailHtml({
      subject: params.subject,
      text: params.text,
      brandName: cfg.fromName || "Nimsara Liyanage",
      replyToEmail: cfg.replyTo || cfg.fromEmail,
      ...(params.template ?? {}),
    });

  const senderEmail =
    cfg.host.toLowerCase() === "smtp.gmail.com" && cfg.user.includes("@")
      ? cfg.user
      : cfg.fromEmail;

  try {
    const info = await transporter.sendMail({
      from: cfg.fromName ? `"${cfg.fromName}" <${senderEmail}>` : senderEmail,
      replyTo: cfg.replyTo || cfg.fromEmail || senderEmail,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html,
    });

    await prisma.emailNotification.create({
      data: {
        orderId: params.orderId ?? null,
        recipient: params.to,
        kind: params.kind ?? "ADMIN_OUTREACH",
        status: "SENT",
        attempts: 1,
        sentAt: new Date(),
      },
    });

    return { ok: true, messageId: info.messageId };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send email via SMTP.";
    await prisma.emailNotification.create({
      data: {
        orderId: params.orderId ?? null,
        recipient: params.to,
        kind: params.kind ?? "ADMIN_OUTREACH",
        status: "FAILED",
        attempts: 1,
      },
    });
    return { ok: false, error: message };
  }
}

export async function validateCouponForAmount(input: {
  code: string;
  subtotal: number;
  currency: string;
}) {
  const normalized = input.code.trim().toUpperCase();
  if (!normalized) return { valid: false as const, error: "Enter a coupon code." };

  const coupon = await prisma.coupon.findUnique({ where: { code: normalized } });
  if (!coupon || !coupon.isActive) {
    return { valid: false as const, error: "Coupon code is invalid or inactive." };
  }

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    return { valid: false as const, error: "This coupon campaign hasn't started yet." };
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    return { valid: false as const, error: "This coupon code has expired." };
  }
  if (coupon.maxRedemptions !== null && coupon.redemptionCount >= coupon.maxRedemptions) {
    return { valid: false as const, error: "This coupon has reached its redemption limit." };
  }
  if (coupon.discountType === "FIXED" && coupon.currency && coupon.currency !== input.currency) {
    return { valid: false as const, error: `This coupon applies to ${coupon.currency} orders only.` };
  }

  const rawAmount = Number(coupon.amount);
  const discount =
    coupon.discountType === "PERCENTAGE"
      ? Math.min(input.subtotal, Math.round((input.subtotal * rawAmount) / 100))
      : Math.min(input.subtotal, rawAmount);

  const total = Math.max(0, Number((input.subtotal - discount).toFixed(2)));
  return {
    valid: true as const,
    couponId: coupon.id,
    code: coupon.code,
    discountType: coupon.discountType,
    amount: rawAmount,
    discount,
    total,
  };
}

export async function getPublicCatalog() {
  const [services, configMap, campaigns, paymentMethods] = await Promise.all([
    prisma.service.findMany({
      where: { isActive: true },
      include: { category: true },
      orderBy: { createdAt: "asc" },
    }),
    getServiceConfigsMap(),
    getCampaigns(),
    getPaymentMethodsConfig(),
  ]);

  const now = new Date();
  const activeCampaigns = campaigns.filter((c) => {
    if (!c.isActive) return false;
    if (c.startsAt && new Date(c.startsAt) > now) return false;
    if (c.expiresAt && new Date(c.expiresAt) < now) return false;
    return true;
  });

  const enrichedServices = services
    .map((s, idx) => {
      const ui = resolveServiceUiConfig(s, configMap, idx + 1);
      return {
        id: s.id,
        name: s.name,
        slug: s.slug,
        shortDescription: s.shortDescription,
        fullDescription: s.fullDescription,
        price: Number(s.price),
        currency: s.currency,
        deliveryEstimate: s.deliveryEstimate ?? "Confirmed after consultation",
        categoryName: s.category.name,
        ...ui,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    services: enrichedServices,
    campaigns: activeCampaigns,
    paymentMethods: {
      payhere: {
        enabled: paymentMethods.payhere.enabled && Boolean(process.env["PAYHERE_MERCHANT_ID"]),
        label: paymentMethods.payhere.label,
        description: paymentMethods.payhere.description,
      },
      bankTransfer: paymentMethods.bankTransfer,
      consultationInvoice: paymentMethods.consultationInvoice,
    },
  };
}

export type OrderChatReadState = {
  admin: Record<string, string>;
  customer: Record<string, string>;
};

export async function getOrderChatReadState(): Promise<OrderChatReadState> {
  const stored = await getSetting<Partial<OrderChatReadState>>("order_chat_read_state", {});
  return {
    admin: stored.admin && typeof stored.admin === "object" ? stored.admin : {},
    customer: stored.customer && typeof stored.customer === "object" ? stored.customer : {},
  };
}

export async function markOrderChatRead(role: "admin" | "customer", orderId: string): Promise<void> {
  const current = await getOrderChatReadState();
  const next: OrderChatReadState = {
    admin: { ...current.admin },
    customer: { ...current.customer },
  };
  next[role][orderId] = new Date().toISOString();
  await setSetting("order_chat_read_state", next);
}

export async function markAllOrderChatsRead(role: "admin" | "customer", orderIds: string[]): Promise<void> {
  if (orderIds.length === 0) return;
  const current = await getOrderChatReadState();
  const next: OrderChatReadState = {
    admin: { ...current.admin },
    customer: { ...current.customer },
  };
  const now = new Date().toISOString();
  for (const id of orderIds) {
    next[role][id] = now;
  }
  await setSetting("order_chat_read_state", next);
}

export function countUnreadMessages(
  messages: Array<{ senderRole: string; createdAt: Date | string }> | undefined,
  viewerRole: "ADMIN" | "CUSTOMER",
  lastReadIso?: string,
): number {
  if (!messages || messages.length === 0) return 0;
  const targetSender = viewerRole === "ADMIN" ? "CUSTOMER" : "ADMIN";
  const lastReadMs = lastReadIso ? new Date(lastReadIso).getTime() : 0;
  return messages.filter((m) => {
    if (m.senderRole !== targetSender) return false;
    const msgMs = typeof m.createdAt === "string" ? new Date(m.createdAt).getTime() : m.createdAt.getTime();
    return msgMs > lastReadMs;
  }).length;
}
