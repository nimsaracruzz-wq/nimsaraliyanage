import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { prisma } from "./db.server";
import { renderPaymentConfirmationEmail } from "./email-template";
import { checkAuthRateLimit, checkCouponRateLimit, getClientIp, logSecurityEvent } from "./antifraud.server";
import {
  buildSessionCookie,
  clearSessionCookie,
  createAdminSession,
  destroyAdminSession,
  getAdminFromRequest,
  hasAnyAdmin,
  hashPassword,
  verifyPassword,
} from "./admin-auth.server";
import {
  countUnreadMessages,
  createSmtpTransport,
  getBlogPosts,
  getCampaigns,
  getOrderChatReadState,
  getPaymentMethodsConfig,
  getPublicCatalog,
  getServiceConfigsMap,
  getSiteSeoConfig,
  getSmtpConfig,
  markAllOrderChatsRead,
  markOrderChatRead,
  maskSmtpConfig,
  resolveServiceUiConfig,
  saveBlogPosts,
  saveCampaigns,
  saveSiteSeoConfig,
  sendSmtpEmail,
  setSetting,
  validateCouponForAmount,
  type CampaignItem,
  type PaymentMethodsConfig,
  type ServiceUiConfig,
} from "./store-config.server";
import {
  analyzePostSeo,
  estimateReadTime,
  slugifyBlogTitle,
  type BlogPost,
  type SiteSeoConfig,
} from "./posts";

const PAYMENT_STATUSES = [
  "PENDING",
  "PAID",
  "FAILED",
  "CANCELLED",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
] as const;

const SERVICE_STATUSES = [
  "PENDING",
  "PROCESSING",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "REFUND_REQUESTED",
  "REFUNDED",
] as const;

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

async function requireAdmin(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return { ok: false as const, response: Response.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { ok: true as const, admin };
}

function serializeOrder(o: {
  id: string;
  orderNumber: string;
  customerId: string | null;
  email: string;
  firstName: string;
  lastName: string;
  phoneE164: string;
  billingJson: unknown;
  subtotal: { toString(): string };
  tax: { toString(): string };
  total: { toString(): string };
  currency: string;
  paymentStatus: string;
  serviceStatus: string;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: string;
    serviceId: string;
    serviceName: string;
    categoryName: string;
    unitPrice: { toString(): string };
    quantity: number;
  }>;
  payments: Array<{
    id: string;
    provider: string;
    transactionRef: string | null;
    status: string;
    amount: { toString(): string };
    currency: string;
    createdAt: Date;
  }>;
  statusHistory?: Array<{
    id: string;
    field: string;
    previous: string | null;
    next: string;
    reason: string | null;
    createdAt: Date;
  }>;
  notes?: Array<{
    id: string;
    authorId: string;
    body: string;
    createdAt: Date;
  }>;
  messages?: Array<{
    id: string;
    senderRole: string;
    senderName: string;
    body: string;
    createdAt: Date;
  }>;
}) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    customerId: o.customerId,
    email: o.email,
    firstName: o.firstName,
    lastName: o.lastName,
    phoneE164: o.phoneE164,
    billingJson: o.billingJson,
    subtotal: Number(o.subtotal.toString()),
    tax: Number(o.tax.toString()),
    total: Number(o.total.toString()),
    currency: o.currency,
    paymentStatus: o.paymentStatus,
    serviceStatus: o.serviceStatus,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    items: o.items.map((it) => ({
      ...it,
      unitPrice: Number(it.unitPrice.toString()),
    })),
    payments: o.payments.map((p) => ({
      ...p,
      amount: Number(p.amount.toString()),
      createdAt: p.createdAt.toISOString(),
    })),
    statusHistory: o.statusHistory?.map((h) => ({ ...h, createdAt: h.createdAt.toISOString() })) ?? [],
    notes: o.notes?.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() })) ?? [],
    messages: o.messages?.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })) ?? [],
  };
}

export async function handleAdminAndPublicApi(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // ---------------- PUBLIC STORE APIs ----------------
  if (path === "/api/public/catalog" && method === "GET") {
    const catalog = await getPublicCatalog();
    return Response.json(catalog);
  }

  if (path === "/api/public/blog" && method === "GET") {
    const [posts, siteSeo] = await Promise.all([getBlogPosts(), getSiteSeoConfig()]);
    return Response.json({
      posts: posts
        .filter((p) => p.status === "PUBLISHED")
        .sort((a, b) => new Date(b.publishedAtIso).getTime() - new Date(a.publishedAtIso).getTime()),
      siteSeo,
    });
  }

  if (path === "/api/public/coupon-validate" && method === "POST") {
    const rate = checkCouponRateLimit(request);
    if (!rate.allowed) {
      return Response.json({ error: rate.error ?? "Too many coupon attempts." }, { status: 429 });
    }
    const body = await readJson<{ code?: string; serviceSlug?: string }>(request);
    if (!body?.code || !body?.serviceSlug) {
      return Response.json({ error: "Coupon code and service are required." }, { status: 400 });
    }
    const service = await prisma.service.findFirst({
      where: { slug: body.serviceSlug, isActive: true },
    });
    if (!service) return Response.json({ error: "Service not found." }, { status: 404 });
    const res = await validateCouponForAmount({
      code: body.code,
      subtotal: Number(service.price),
      currency: service.currency,
    });
    if (!res.valid) return Response.json({ error: res.error }, { status: 400 });
    return Response.json(res);
  }

  // ---------------- ADMIN AUTH ----------------
  if (path === "/api/admin/session" && method === "GET") {
    const [hasAdmin, admin] = await Promise.all([hasAnyAdmin(), getAdminFromRequest(request)]);
    return Response.json({
      authenticated: Boolean(admin),
      hasAdmin,
      admin: admin
        ? { id: admin.id, email: admin.email, firstName: admin.firstName, lastName: admin.lastName }
        : null,
    });
  }

  if (path === "/api/admin/setup" && method === "POST") {
    if (await hasAnyAdmin()) {
      return Response.json({ error: "Admin account already exists. Please sign in." }, { status: 409 });
    }
    const schema = z.object({
      firstName: z.string().trim().min(1).max(100),
      lastName: z.string().trim().min(1).max(100),
      email: z.string().trim().email().max(320),
      password: z.string().min(8).max(128),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) {
      return Response.json({ error: "Provide valid name, email, and password (min 8 chars)." }, { status: 400 });
    }
    const data = parsed.data;
    const passwordHash = await hashPassword(data.password);
    const admin = await prisma.customer.upsert({
      where: { email: data.email.toLowerCase() },
      update: {
        firstName: data.firstName,
        lastName: data.lastName,
        passwordHash,
        role: "ADMIN",
      },
      create: {
        email: data.email.toLowerCase(),
        firstName: data.firstName,
        lastName: data.lastName,
        passwordHash,
        role: "ADMIN",
      },
    });
    const token = await createAdminSession(admin.id);
    return new Response(
      JSON.stringify({
        admin: { id: admin.id, email: admin.email, firstName: admin.firstName, lastName: admin.lastName },
      }),
      {
        status: 201,
        headers: {
          "content-type": "application/json",
          "set-cookie": buildSessionCookie(token, request),
        },
      },
    );
  }

  if (path === "/api/admin/login" && method === "POST") {
    const ipRate = checkAuthRateLimit({ request, scope: "admin_login_ip", maxAttempts: 12 });
    if (!ipRate.allowed) {
      return Response.json(
        { error: ipRate.error ?? "Too many login attempts." },
        { status: 429, headers: ipRate.retryAfterSec ? { "retry-after": String(ipRate.retryAfterSec) } : {} },
      );
    }
    const schema = z.object({
      email: z.string().trim().email().max(320),
      password: z.string().min(1).max(128),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) {
      return Response.json({ error: "Enter a valid email and password." }, { status: 400 });
    }
    const normalizedEmail = parsed.data.email.toLowerCase();
    const accountRate = checkAuthRateLimit({
      request,
      scope: "admin_login_acct",
      identifier: normalizedEmail,
      maxAttempts: 8,
    });
    if (!accountRate.allowed) {
      await logSecurityEvent({
        action: "ADMIN_LOGIN_RATE_LIMITED",
        entityType: "AdminAuth",
        entityId: normalizedEmail,
        metadata: { clientIp: getClientIp(request) },
      });
      return Response.json(
        { error: accountRate.error ?? "Too many login attempts." },
        { status: 429, headers: accountRate.retryAfterSec ? { "retry-after": String(accountRate.retryAfterSec) } : {} },
      );
    }
    const admin = await prisma.customer.findUnique({
      where: { email: normalizedEmail },
    });
    if (!admin || admin.role !== "ADMIN" || !admin.passwordHash) {
      await logSecurityEvent({
        action: "ADMIN_LOGIN_FAILED",
        entityType: "AdminAuth",
        entityId: normalizedEmail,
        metadata: { clientIp: getClientIp(request) },
      });
      return Response.json({ error: "Invalid administrator credentials." }, { status: 401 });
    }
    const valid = await verifyPassword(parsed.data.password, admin.passwordHash);
    if (!valid) {
      await logSecurityEvent({
        action: "ADMIN_LOGIN_FAILED",
        entityType: "AdminAuth",
        entityId: normalizedEmail,
        metadata: { clientIp: getClientIp(request) },
      });
      return Response.json({ error: "Invalid administrator credentials." }, { status: 401 });
    }
    const token = await createAdminSession(admin.id);
    return new Response(
      JSON.stringify({
        admin: { id: admin.id, email: admin.email, firstName: admin.firstName, lastName: admin.lastName },
      }),
      {
        status: 200,
        headers: {
          "content-type": "application/json",
          "set-cookie": buildSessionCookie(token, request),
        },
      },
    );
  }

  if (path === "/api/admin/logout" && method === "POST") {
    await destroyAdminSession(request);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "set-cookie": clearSessionCookie(request),
      },
    });
  }

  // Everything below requires authenticated ADMIN session
  if (!path.startsWith("/api/admin/")) return null;
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;
  const { admin } = auth;

  if (path === "/api/admin/blog/upload" && method === "POST") {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return Response.json({ error: "Invalid multipart upload." }, { status: 400 });
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "Choose an image to upload." }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) {
      return Response.json({ error: "Image must be 5 MB or smaller." }, { status: 413 });
    }
    if (!["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"].includes(file.type)) {
      return Response.json({ error: "Only JPG, PNG, WebP, GIF, and AVIF images are supported." }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const png =
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a;
    const gif = String.fromCharCode(...bytes.slice(0, 6)) === "GIF89a" || String.fromCharCode(...bytes.slice(0, 6)) === "GIF87a";
    const webp =
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
    const avif =
      String.fromCharCode(...bytes.slice(4, 8)) === "ftyp" &&
      ["avif", "avis", "mif1", "msf1"].includes(String.fromCharCode(...bytes.slice(8, 12)));
    if (!jpeg && !png && !gif && !webp && !avif) {
      return Response.json({ error: "The selected file is not a valid supported image." }, { status: 400 });
    }

    const extension =
      file.type === "image/jpeg"
        ? ".jpg"
        : file.type === "image/png"
          ? ".png"
          : file.type === "image/webp"
            ? ".webp"
            : file.type === "image/gif"
              ? ".gif"
              : ".avif";
    const fileName = `${randomUUID()}${extension}`;
    const uploadDir = join(process.cwd(), "public", "uploads", "blog");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(join(uploadDir, fileName), bytes);

    return Response.json({
      url: `/uploads/blog/${fileName}`,
      fileName,
    }, { status: 201 });
  }

  // ---------------- OVERVIEW & INCOME ANALYTICS ----------------
  if (path === "/api/admin/overview" && method === "GET") {
    const [orders, services, coupons, campaigns, emails, paymentMethods] = await Promise.all([
      prisma.order.findMany({
        include: { items: true, payments: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.service.findMany({ where: { isActive: true } }),
      prisma.coupon.findMany({ where: { isActive: true } }),
      getCampaigns(),
      prisma.emailNotification.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
      getPaymentMethodsConfig(),
    ]);

    let paidRevenue = 0;
    let pendingRevenue = 0;
    let refundedAmount = 0;
    let paidOrdersCount = 0;
    const byServiceMap = new Map<string, { name: string; paid: number; pending: number; count: number }>();
    const byProviderMap = new Map<string, { provider: string; paid: number; pending: number; count: number }>();
    const dailyMap = new Map<string, { date: string; paid: number; pending: number; orders: number }>();

    const uniqueCustomerEmails = new Set<string>();

    for (const o of orders) {
      uniqueCustomerEmails.add(o.email.toLowerCase());
      const amt = Number(o.total.toString());
      if (o.paymentStatus === "PAID") {
        paidRevenue += amt;
        paidOrdersCount += 1;
      } else if (o.paymentStatus === "PENDING") {
        pendingRevenue += amt;
      } else if (o.paymentStatus === "REFUNDED" || o.paymentStatus === "PARTIALLY_REFUNDED") {
        refundedAmount += amt;
      }

      const svcName = o.items[0]?.serviceName ?? "Other";
      const svcEntry = byServiceMap.get(svcName) ?? { name: svcName, paid: 0, pending: 0, count: 0 };
      svcEntry.count += 1;
      if (o.paymentStatus === "PAID") svcEntry.paid += amt;
      else if (o.paymentStatus === "PENDING") svcEntry.pending += amt;
      byServiceMap.set(svcName, svcEntry);

      const provider = o.payments[0]?.provider ?? "payhere";
      const provEntry = byProviderMap.get(provider) ?? { provider, paid: 0, pending: 0, count: 0 };
      provEntry.count += 1;
      if (o.paymentStatus === "PAID") provEntry.paid += amt;
      else if (o.paymentStatus === "PENDING") provEntry.pending += amt;
      byProviderMap.set(provider, provEntry);

      const dayKey = o.createdAt.toISOString().slice(0, 10);
      const dayEntry = dailyMap.get(dayKey) ?? { date: dayKey, paid: 0, pending: 0, orders: 0 };
      dayEntry.orders += 1;
      if (o.paymentStatus === "PAID") dayEntry.paid += amt;
      else if (o.paymentStatus === "PENDING") dayEntry.pending += amt;
      dailyMap.set(dayKey, dayEntry);
    }

    const revenueSeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
    const serviceBreakdown = Array.from(byServiceMap.values()).sort((a, b) => b.count - a.count);
    const providerBreakdown = Array.from(byProviderMap.values());

    return Response.json({
      kpis: {
        paidRevenue,
        pendingRevenue,
        refundedAmount,
        totalOrders: orders.length,
        paidOrdersCount,
        conversionRate: orders.length > 0 ? Math.round((paidOrdersCount / orders.length) * 100) : 0,
        averageOrderValue:
          orders.length > 0
            ? Math.round(orders.reduce((acc, o) => acc + Number(o.total.toString()), 0) / orders.length)
            : 0,
        uniqueCustomers: uniqueCustomerEmails.size,
        activeServices: services.length,
        activeCoupons: coupons.length,
        activeCampaigns: campaigns.filter((c) => c.isActive).length,
      },
      revenueSeries,
      serviceBreakdown,
      providerBreakdown,
      recentOrders: orders.slice(0, 6).map(serializeOrder),
      recentEmails: emails.map((e) => ({ ...e, createdAt: e.createdAt.toISOString(), sentAt: e.sentAt?.toISOString() ?? null })),
      paymentMethods,
    });
  }

  // ---------------- ORDERS ----------------
  if (path === "/api/admin/orders" && method === "GET") {
    const [orders, readState] = await Promise.all([
      prisma.order.findMany({
        include: {
          items: true,
          payments: true,
          statusHistory: { orderBy: { createdAt: "desc" } },
          notes: { orderBy: { createdAt: "desc" } },
          messages: { orderBy: { createdAt: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      }),
      getOrderChatReadState(),
    ]);
    return Response.json({
      orders: orders.map((o) => ({
        ...serializeOrder(o),
        unreadClientMessages: countUnreadMessages(o.messages, "ADMIN", readState.admin[o.id]),
      })),
    });
  }

  if (path === "/api/admin/orders/mark-all-read" && method === "POST") {
    const allOrders = await prisma.order.findMany({ select: { id: true } });
    await markAllOrderChatsRead(
      "admin",
      allOrders.map((o) => o.id),
    );
    return Response.json({ ok: true });
  }

  const orderMatch = path.match(/^\/api\/admin\/orders\/([^/]+)$/);
  if (orderMatch?.[1] && method === "PATCH") {
    const orderId = orderMatch[1];
    const schema = z.object({
      paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
      serviceStatus: z.enum(SERVICE_STATUSES).optional(),
      reason: z.string().trim().max(500).optional(),
      transactionRef: z.string().trim().max(128).optional(),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) {
      return Response.json({ error: "Invalid order update payload." }, { status: 400 });
    }
    const existing = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!existing) return Response.json({ error: "Order not found." }, { status: 404 });

    const { paymentStatus, serviceStatus, reason, transactionRef } = parsed.data;
    const firstPayment = existing.payments[0];
    await prisma.$transaction(async (tx) => {
      if (paymentStatus && paymentStatus !== existing.paymentStatus) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: existing.id,
            field: "paymentStatus",
            previous: existing.paymentStatus,
            next: paymentStatus,
            changedById: admin.id,
            reason: reason ?? null,
          },
        });
        if (firstPayment) {
          await tx.payment.update({
            where: { id: firstPayment.id },
            data: {
              status: paymentStatus,
              ...(transactionRef ? { transactionRef } : {}),
            },
          });
        }
      } else if (transactionRef && firstPayment) {
        await tx.payment.update({
          where: { id: firstPayment.id },
          data: { transactionRef },
        });
      }

      if (serviceStatus && serviceStatus !== existing.serviceStatus) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: existing.id,
            field: "serviceStatus",
            previous: existing.serviceStatus,
            next: serviceStatus,
            changedById: admin.id,
            reason: reason ?? null,
          },
        });
      }

      let linkedCustomerId = existing.customerId;
      if (paymentStatus === "PAID" && !linkedCustomerId) {
        const customer = await tx.customer.upsert({
          where: { email: existing.email.toLowerCase() },
          update: { firstName: existing.firstName, lastName: existing.lastName, phoneE164: existing.phoneE164 },
          create: {
            email: existing.email.toLowerCase(),
            firstName: existing.firstName,
            lastName: existing.lastName,
            phoneE164: existing.phoneE164,
          },
        });
        linkedCustomerId = customer.id;
      }

      await tx.order.update({
        where: { id: existing.id },
        data: {
          ...(paymentStatus ? { paymentStatus } : {}),
          ...(serviceStatus ? { serviceStatus } : {}),
          ...(linkedCustomerId && linkedCustomerId !== existing.customerId ? { customerId: linkedCustomerId } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "ORDER_UPDATED",
          entityType: "Order",
          entityId: existing.id,
          metadata: { paymentStatus, serviceStatus, reason },
        },
      });
    });

    const updated = await prisma.order.findUniqueOrThrow({
      where: { id: existing.id },
      include: {
        items: true,
        payments: true,
        statusHistory: { orderBy: { createdAt: "desc" } },
        notes: { orderBy: { createdAt: "desc" } },
        messages: { orderBy: { createdAt: "asc" } },
      },
    });

    if (paymentStatus === "PAID" && existing.paymentStatus !== "PAID") {
      const verifiedEmail = renderPaymentConfirmationEmail({
        firstName: updated.firstName,
        orderNumber: updated.orderNumber,
        serviceName: updated.items[0]?.serviceName ?? "Service",
        amountLabel: `${updated.currency} ${updated.total.toFixed(2)}`,
        statusLabel: "PAID",
        headline: `Payment approved,\n${updated.firstName}.`,
        subtitle: `Your payment for Order ${updated.orderNumber} is verified.`,
        ctaLabel: "Open Order & Chat",
        portalUrl: `${url.origin}/account?order=${encodeURIComponent(updated.orderNumber)}`,
      });
      sendSmtpEmail({
        to: updated.email,
        subject: `Payment Verified — Order ${updated.orderNumber}`,
        text: verifiedEmail.text,
        html: verifiedEmail.html,
        orderId: updated.id,
        kind: "BANK_PAYMENT_CONFIRMED",
      }).catch(() => {});
    }

    return Response.json({ order: serializeOrder(updated) });
  }

  const orderNoteMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/notes$/);
  if (orderNoteMatch?.[1] && method === "POST") {
    const orderId = orderNoteMatch[1];
    const schema = z.object({ body: z.string().trim().min(1).max(2000) });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) return Response.json({ error: "Note cannot be empty." }, { status: 400 });
    const note = await prisma.adminNote.create({
      data: {
        orderId,
        authorId: `${admin.firstName} ${admin.lastName}`.trim() || admin.email,
        body: parsed.data.body,
      },
    });
    return Response.json({ note: { ...note, createdAt: note.createdAt.toISOString() } }, { status: 201 });
  }

  const orderChatMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/messages$/);
  if (orderChatMatch?.[1]) {
    const orderId = orderChatMatch[1];
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!order) return Response.json({ error: "Order not found." }, { status: 404 });

    if (method === "GET") {
      await markOrderChatRead("admin", order.id).catch(() => {});
      return Response.json({
        messages: order.messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
      });
    }

    if (method === "POST") {
      const schema = z.object({
        body: z.string().trim().min(1, "Message cannot be empty.").max(2000),
        notifyEmail: z.boolean().optional().default(false),
      });
      const parsed = schema.safeParse(await readJson(request));
      if (!parsed.success) {
        return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid message." }, { status: 400 });
      }
      const senderName = `${admin.firstName} ${admin.lastName}`.trim() || "Nimsara Liyanage";
      const created = await prisma.orderMessage.create({
        data: {
          orderId: order.id,
          senderRole: "ADMIN",
          senderName,
          body: parsed.data.body,
        },
      });
      await markOrderChatRead("admin", order.id).catch(() => {});
      if (parsed.data.notifyEmail) {
        sendSmtpEmail({
          to: order.email,
          subject: `New message on Order ${order.orderNumber} (${order.items[0]?.serviceName ?? "Service"})`,
          text: `Hi ${order.firstName},\n\n${senderName} sent you a reply on order ${order.orderNumber}:\n\n"${parsed.data.body}"\n\nOpen your client portal below to continue the conversation.`,
          orderId: order.id,
          kind: "ORDER_CHAT_ADMIN_REPLY",
          template: {
            eyebrow: "ORDER MESSAGE",
            headline: `New reply on ${order.orderNumber}.`,
            orderNumber: order.orderNumber,
            serviceName: order.items[0]?.serviceName ?? "Service",
            statusLabel: order.serviceStatus.replace("_", " "),
            ctaLabel: "Reply in Client Portal",
            ctaUrl: `${url.origin}/account?order=${encodeURIComponent(order.orderNumber)}`,
          },
        }).catch(() => {});
      }
      const updated = await prisma.orderMessage.findMany({
        where: { orderId: order.id },
        orderBy: { createdAt: "asc" },
      });
      return Response.json(
        {
          message: { ...created, createdAt: created.createdAt.toISOString() },
          messages: updated.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
        },
        { status: 201 },
      );
    }
  }

  // ---------------- CUSTOMERS ----------------
  if (path === "/api/admin/customers" && method === "GET") {
    const [customers, orders] = await Promise.all([
      prisma.customer.findMany({ where: { role: "CUSTOMER" }, include: { profile: true } }),
      prisma.order.findMany({ include: { items: true }, orderBy: { createdAt: "desc" } }),
    ]);

    const map = new Map<
      string,
      {
        email: string;
        firstName: string;
        lastName: string;
        phoneE164: string;
        city: string;
        country: string;
        ordersCount: number;
        paidSpend: number;
        pendingSpend: number;
        lastOrderAt: string | null;
        lastOrderNumber: string | null;
        registered: boolean;
      }
    >();

    for (const c of customers) {
      map.set(c.email.toLowerCase(), {
        email: c.email,
        firstName: c.firstName,
        lastName: c.lastName,
        phoneE164: c.phoneE164 ?? "",
        city: c.profile?.city ?? "",
        country: c.profile?.countryCode ?? "",
        ordersCount: 0,
        paidSpend: 0,
        pendingSpend: 0,
        lastOrderAt: null,
        lastOrderNumber: null,
        registered: true,
      });
    }

    for (const o of orders) {
      const key = o.email.toLowerCase();
      const billing = (o.billingJson ?? {}) as { city?: string; country?: string };
      const existing = map.get(key) ?? {
        email: o.email,
        firstName: o.firstName,
        lastName: o.lastName,
        phoneE164: o.phoneE164,
        city: billing.city ?? "",
        country: billing.country ?? "",
        ordersCount: 0,
        paidSpend: 0,
        pendingSpend: 0,
        lastOrderAt: null,
        lastOrderNumber: null,
        registered: false,
      };
      existing.ordersCount += 1;
      const amt = Number(o.total.toString());
      if (o.paymentStatus === "PAID") existing.paidSpend += amt;
      else if (o.paymentStatus === "PENDING") existing.pendingSpend += amt;
      if (!existing.lastOrderAt) {
        existing.lastOrderAt = o.createdAt.toISOString();
        existing.lastOrderNumber = o.orderNumber;
      }
      map.set(key, existing);
    }

    const list = Array.from(map.values()).sort((a, b) => (b.lastOrderAt ?? "").localeCompare(a.lastOrderAt ?? ""));
    return Response.json({ customers: list });
  }

  // ---------------- SERVICES & BUTTON MANAGEMENT ----------------
  if (path === "/api/admin/services" && method === "GET") {
    const [services, categories, configMap] = await Promise.all([
      prisma.service.findMany({
        include: { category: true, _count: { select: { items: true } } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.serviceCategory.findMany({ orderBy: { name: "asc" } }),
      getServiceConfigsMap(),
    ]);
    return Response.json({
      categories,
      services: services
        .map((s, idx) => {
          const ui = resolveServiceUiConfig(s, configMap, idx + 1);
          return {
            id: s.id,
            categoryId: s.categoryId,
            categoryName: s.category.name,
            name: s.name,
            slug: s.slug,
            shortDescription: s.shortDescription,
            fullDescription: s.fullDescription,
            price: Number(s.price.toString()),
            currency: s.currency,
            deliveryEstimate: s.deliveryEstimate ?? "",
            isActive: s.isActive,
            orderCount: s._count.items,
            ...ui,
          };
        })
        .sort((a, b) => a.sortOrder - b.sortOrder),
    });
  }

  if (path === "/api/admin/services" && method === "POST") {
    const schema = z.object({
      name: z.string().trim().min(2).max(180),
      slug: z.string().trim().max(200).optional(),
      categoryName: z.string().trim().min(2).max(120).optional(),
      shortDescription: z.string().trim().min(3).max(1000),
      fullDescription: z.string().trim().max(5000).optional(),
      price: z.number().nonnegative(),
      currency: z.enum(["LKR", "USD"]).default("LKR"),
      deliveryEstimate: z.string().trim().max(120).optional(),
      isActive: z.boolean().default(true),
      buttonMode: z.enum(["CHECKOUT", "CONTACT_FIRST", "BOTH"]).default("BOTH"),
      primaryLabel: z.string().trim().max(80).optional(),
      secondaryLabel: z.string().trim().max(80).optional(),
      contactNote: z.string().trim().max(400).optional(),
      tags: z.array(z.string().trim().min(1).max(40)).max(8).optional(),
      dark: z.boolean().default(false),
      sortOrder: z.number().int().min(1).max(999).optional(),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) {
      return Response.json({ error: "Please check service details and price." }, { status: 400 });
    }
    const d = parsed.data;
    const baseSlug = slugify(d.slug || d.name) || `service-${Date.now()}`;
    const existingSlug = await prisma.service.findUnique({ where: { slug: baseSlug } });
    const finalSlug = existingSlug ? `${baseSlug}-${Math.floor(Math.random() * 900 + 100)}` : baseSlug;

    const catName = d.categoryName || "Digital Services";
    const catSlug = slugify(catName) || "digital-services";
    const category = await prisma.serviceCategory.upsert({
      where: { slug: catSlug },
      update: {},
      create: { name: catName, slug: catSlug },
    });

    const created = await prisma.service.create({
      data: {
        categoryId: category.id,
        name: d.name,
        slug: finalSlug,
        shortDescription: d.shortDescription,
        fullDescription: d.fullDescription || d.shortDescription,
        price: d.price.toFixed(2),
        currency: d.currency,
        deliveryEstimate: d.deliveryEstimate || "Confirmed after consultation",
        isActive: d.isActive,
      },
      include: { category: true },
    });

    const configMap = await getServiceConfigsMap();
    const uiConfig: ServiceUiConfig = {
      buttonMode: d.buttonMode,
      primaryLabel:
        d.primaryLabel?.trim() ||
        (d.buttonMode === "CONTACT_FIRST" ? "Contact before placing" : "Select service"),
      secondaryLabel: d.secondaryLabel?.trim() || "Inquire",
      contactNote: d.contactNote?.trim() || "",
      tags: d.tags?.length ? d.tags : ["Digital Service"],
      dark: d.dark,
      sortOrder: d.sortOrder ?? Object.keys(configMap).length + 10,
    };
    configMap[created.id] = uiConfig;
    await setSetting("service_configs", configMap);

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "SERVICE_CREATED",
        entityType: "Service",
        entityId: created.id,
        metadata: { name: created.name, buttonMode: d.buttonMode },
      },
    });

    return Response.json(
      {
        service: {
          ...created,
          price: Number(created.price.toString()),
          categoryName: created.category.name,
          orderCount: 0,
          ...uiConfig,
        },
      },
      { status: 201 },
    );
  }

  const serviceMatch = path.match(/^\/api\/admin\/services\/([^/]+)$/);
  if (serviceMatch?.[1] && method === "PATCH") {
    const serviceId = serviceMatch[1];
    const schema = z.object({
      name: z.string().trim().min(2).max(180).optional(),
      categoryName: z.string().trim().min(2).max(120).optional(),
      shortDescription: z.string().trim().min(3).max(1000).optional(),
      fullDescription: z.string().trim().max(5000).optional(),
      price: z.number().nonnegative().optional(),
      currency: z.enum(["LKR", "USD"]).optional(),
      deliveryEstimate: z.string().trim().max(120).optional(),
      isActive: z.boolean().optional(),
      buttonMode: z.enum(["CHECKOUT", "CONTACT_FIRST", "BOTH"]).optional(),
      primaryLabel: z.string().trim().max(80).optional(),
      secondaryLabel: z.string().trim().max(80).optional(),
      contactNote: z.string().trim().max(400).optional(),
      tags: z.array(z.string().trim().min(1).max(40)).max(8).optional(),
      dark: z.boolean().optional(),
      sortOrder: z.number().int().min(1).max(999).optional(),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) return Response.json({ error: "Invalid service update data." }, { status: 400 });
    const existing = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!existing) return Response.json({ error: "Service not found." }, { status: 404 });

    const d = parsed.data;
    let categoryId = existing.categoryId;
    if (d.categoryName) {
      const catSlug = slugify(d.categoryName) || "digital-services";
      const cat = await prisma.serviceCategory.upsert({
        where: { slug: catSlug },
        update: {},
        create: { name: d.categoryName, slug: catSlug },
      });
      categoryId = cat.id;
    }

    const updated = await prisma.service.update({
      where: { id: serviceId },
      data: {
        categoryId,
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.shortDescription !== undefined ? { shortDescription: d.shortDescription } : {}),
        ...(d.fullDescription !== undefined ? { fullDescription: d.fullDescription } : {}),
        ...(d.price !== undefined ? { price: d.price.toFixed(2) } : {}),
        ...(d.currency !== undefined ? { currency: d.currency } : {}),
        ...(d.deliveryEstimate !== undefined ? { deliveryEstimate: d.deliveryEstimate } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
      },
      include: { category: true, _count: { select: { items: true } } },
    });

    const configMap = await getServiceConfigsMap();
    const currentUi = resolveServiceUiConfig(updated, configMap);
    const nextUi: ServiceUiConfig = {
      buttonMode: d.buttonMode ?? currentUi.buttonMode,
      primaryLabel: d.primaryLabel ?? currentUi.primaryLabel,
      secondaryLabel: d.secondaryLabel ?? currentUi.secondaryLabel,
      contactNote: d.contactNote ?? currentUi.contactNote,
      tags: d.tags ?? currentUi.tags,
      dark: d.dark ?? currentUi.dark,
      sortOrder: d.sortOrder ?? currentUi.sortOrder,
    };
    configMap[updated.id] = nextUi;
    await setSetting("service_configs", configMap);

    return Response.json({
      service: {
        ...updated,
        price: Number(updated.price.toString()),
        categoryName: updated.category.name,
        orderCount: updated._count.items,
        ...nextUi,
      },
    });
  }

  if (serviceMatch?.[1] && method === "DELETE") {
    const serviceId = serviceMatch[1];
    const orderCount = await prisma.orderItem.count({ where: { serviceId } });
    if (orderCount > 0) {
      // Preserve order history integrity: deactivate instead of breaking foreign keys unless force=true
      await prisma.service.update({ where: { id: serviceId }, data: { isActive: false } });
      return Response.json({
        archived: true,
        message: `This service has ${orderCount} linked order(s), so it was archived (hidden from storefront) to preserve order records.`,
      });
    }
    await prisma.service.delete({ where: { id: serviceId } });
    const configMap = await getServiceConfigsMap();
    delete configMap[serviceId];
    await setSetting("service_configs", configMap);
    return Response.json({ deleted: true });
  }

  // ---------------- COUPONS ----------------
  if (path === "/api/admin/coupons" && method === "GET") {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
    return Response.json({
      coupons: coupons.map((c) => ({
        ...c,
        amount: Number(c.amount.toString()),
        startsAt: c.startsAt?.toISOString() ?? null,
        expiresAt: c.expiresAt?.toISOString() ?? null,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
    });
  }

  if (path === "/api/admin/coupons" && method === "POST") {
    const schema = z.object({
      code: z.string().trim().min(2).max(64),
      discountType: z.enum(["FIXED", "PERCENTAGE"]),
      amount: z.number().positive(),
      currency: z.enum(["LKR", "USD"]).nullable().optional(),
      startsAt: z.string().nullable().optional(),
      expiresAt: z.string().nullable().optional(),
      maxRedemptions: z.number().int().positive().nullable().optional(),
      isActive: z.boolean().default(true),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) return Response.json({ error: "Invalid coupon details." }, { status: 400 });
    const d = parsed.data;
    if (d.discountType === "PERCENTAGE" && d.amount > 100) {
      return Response.json({ error: "Percentage discount cannot exceed 100%." }, { status: 400 });
    }
    const code = d.code.toUpperCase().replace(/\s+/g, "");
    const existing = await prisma.coupon.findUnique({ where: { code } });
    if (existing) return Response.json({ error: `Coupon code "${code}" already exists.` }, { status: 409 });

    const created = await prisma.coupon.create({
      data: {
        code,
        discountType: d.discountType,
        amount: d.amount.toFixed(2),
        currency: d.discountType === "FIXED" ? (d.currency ?? "LKR") : null,
        startsAt: d.startsAt ? new Date(d.startsAt) : null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        maxRedemptions: d.maxRedemptions ?? null,
        isActive: d.isActive,
      },
    });
    return Response.json(
      {
        coupon: {
          ...created,
          amount: Number(created.amount.toString()),
          startsAt: created.startsAt?.toISOString() ?? null,
          expiresAt: created.expiresAt?.toISOString() ?? null,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      { status: 201 },
    );
  }

  const couponMatch = path.match(/^\/api\/admin\/coupons\/([^/]+)$/);
  if (couponMatch?.[1] && method === "PATCH") {
    const id = couponMatch[1];
    const schema = z.object({
      isActive: z.boolean().optional(),
      amount: z.number().positive().optional(),
      maxRedemptions: z.number().int().positive().nullable().optional(),
      expiresAt: z.string().nullable().optional(),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) return Response.json({ error: "Invalid coupon update." }, { status: 400 });
    const d = parsed.data;
    const updated = await prisma.coupon.update({
      where: { id },
      data: {
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        ...(d.amount !== undefined ? { amount: d.amount.toFixed(2) } : {}),
        ...(d.maxRedemptions !== undefined ? { maxRedemptions: d.maxRedemptions } : {}),
        ...(d.expiresAt !== undefined ? { expiresAt: d.expiresAt ? new Date(d.expiresAt) : null } : {}),
      },
    });
    return Response.json({
      coupon: {
        ...updated,
        amount: Number(updated.amount.toString()),
        startsAt: updated.startsAt?.toISOString() ?? null,
        expiresAt: updated.expiresAt?.toISOString() ?? null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  }

  if (couponMatch?.[1] && method === "DELETE") {
    await prisma.coupon.delete({ where: { id: couponMatch[1] } });
    return Response.json({ deleted: true });
  }

  // ---------------- CAMPAIGNS ----------------
  if (path === "/api/admin/campaigns" && method === "GET") {
    return Response.json({ campaigns: await getCampaigns() });
  }

  if (path === "/api/admin/campaigns" && method === "POST") {
    const schema = z.object({
      name: z.string().trim().min(2).max(120),
      headline: z.string().trim().min(2).max(240),
      badge: z.string().trim().max(40).default("PROMO"),
      couponCode: z.string().trim().max(64).default(""),
      targetSlug: z.string().trim().max(200).default("all"),
      startsAt: z.string().nullable().optional(),
      expiresAt: z.string().nullable().optional(),
      isActive: z.boolean().default(true),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) return Response.json({ error: "Invalid campaign data." }, { status: 400 });
    const items = await getCampaigns();
    const item: CampaignItem = {
      id: randomUUID(),
      name: parsed.data.name,
      headline: parsed.data.headline,
      badge: parsed.data.badge || "PROMO",
      couponCode: parsed.data.couponCode.toUpperCase(),
      targetSlug: parsed.data.targetSlug || "all",
      startsAt: parsed.data.startsAt ?? null,
      expiresAt: parsed.data.expiresAt ?? null,
      isActive: parsed.data.isActive,
    };
    items.unshift(item);
    await saveCampaigns(items);
    return Response.json({ campaign: item }, { status: 201 });
  }

  const campaignMatch = path.match(/^\/api\/admin\/campaigns\/([^/]+)$/);
  if (campaignMatch?.[1] && method === "PATCH") {
    const id = campaignMatch[1];
    const body = await readJson<Partial<CampaignItem>>(request);
    if (!body) return Response.json({ error: "Invalid payload." }, { status: 400 });
    const items = await getCampaigns();
    const idx = items.findIndex((c) => c.id === id);
    const current = idx >= 0 ? items[idx] : undefined;
    if (!current) return Response.json({ error: "Campaign not found." }, { status: 404 });
    const updatedItem: CampaignItem = { ...current, ...body, id };
    items[idx] = updatedItem;
    await saveCampaigns(items);
    return Response.json({ campaign: updatedItem });
  }

  if (campaignMatch?.[1] && method === "DELETE") {
    const items = await getCampaigns();
    await saveCampaigns(items.filter((c) => c.id !== campaignMatch[1]));
    return Response.json({ deleted: true });
  }

  // ---------------- SMTP & CUSTOMER OUTREACH ----------------
  if (path === "/api/admin/smtp" && method === "GET") {
    const [config, logs] = await Promise.all([
      getSmtpConfig(),
      prisma.emailNotification.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    ]);
    return Response.json({
      config: maskSmtpConfig(config),
      logs: logs.map((l) => ({
        ...l,
        sentAt: l.sentAt?.toISOString() ?? null,
        createdAt: l.createdAt.toISOString(),
      })),
    });
  }

  if (path === "/api/admin/smtp" && method === "PUT") {
    const schema = z.object({
      host: z.string().trim().min(1).max(255),
      port: z.number().int().min(1).max(65535),
      secure: z.boolean(),
      user: z.string().trim().max(255),
      pass: z.string().max(255).optional(),
      fromName: z.string().trim().max(120),
      fromEmail: z.string().trim().email().max(320),
      replyTo: z.string().trim().max(320),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) return Response.json({ error: "Please check SMTP settings." }, { status: 400 });
    const existing = await getSmtpConfig();
    const incomingPass = parsed.data.pass ?? "";
    const keepExistingPass = !incomingPass || incomingPass.startsWith("••••");
    const cleanedPass =
      parsed.data.host.toLowerCase() === "smtp.gmail.com"
        ? incomingPass.replace(/\s+/g, "")
        : incomingPass;
    const nextConfig = {
      ...parsed.data,
      pass: keepExistingPass ? existing.pass : cleanedPass,
    };
    await setSetting("smtp_config", nextConfig);
    return Response.json({ config: maskSmtpConfig(nextConfig) });
  }

  if (path === "/api/admin/smtp/test" && method === "POST") {
    const body = await readJson<{ testRecipient?: string }>(request);
    const cfg = await getSmtpConfig();
    if (!cfg.host || !cfg.fromEmail) {
      return Response.json({ error: "Save SMTP host and sender email first." }, { status: 400 });
    }
    const transporter = await createSmtpTransport(cfg);
    try {
      await transporter.verify();
      if (body?.testRecipient) {
        const sendRes = await sendSmtpEmail({
          to: body.testRecipient,
          subject: "SMTP Verification — Nimsara Liyanage Admin",
          text: "Your SMTP configuration is verified and ready to deliver branded 2026 editorial client notifications and order receipts.",
          kind: "SMTP_TEST",
          template: {
            eyebrow: "SYSTEM VERIFIED",
            headline: "Your 2026 email dispatch is live.",
            statusLabel: "SMTP READY",
            ctaLabel: "Open Admin Studio",
            ctaUrl: `${url.origin}/adminpp`,
          },
        });
        if (!sendRes.ok) return Response.json({ error: sendRes.error }, { status: 500 });
      }
      return Response.json({ ok: true, message: "SMTP connection verified successfully." });
    } catch (err) {
      return Response.json(
        { error: err instanceof Error ? err.message : "SMTP connection verification failed." },
        { status: 400 },
      );
    }
  }

  if (path === "/api/admin/smtp/send" && method === "POST") {
    const schema = z.object({
      to: z.string().trim().email().max(320),
      subject: z.string().trim().min(1).max(200),
      message: z.string().trim().min(1).max(10000),
      orderId: z.string().trim().optional(),
      kind: z.string().trim().max(64).optional(),
      eyebrow: z.string().trim().max(60).optional(),
      headline: z.string().trim().max(200).optional(),
      ctaLabel: z.string().trim().max(80).optional(),
      ctaUrl: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) return Response.json({ error: "Recipient, subject, and message are required." }, { status: 400 });

    const linkedOrder = parsed.data.orderId
      ? await prisma.order.findUnique({ where: { id: parsed.data.orderId }, include: { items: true } })
      : null;

    const res = await sendSmtpEmail({
      to: parsed.data.to,
      subject: parsed.data.subject,
      text: parsed.data.message,
      ...(parsed.data.orderId ? { orderId: parsed.data.orderId } : {}),
      kind: parsed.data.kind ?? "CUSTOMER_CONTACT",
      template: {
        eyebrow: parsed.data.eyebrow || (linkedOrder ? "ORDER UPDATE" : "CLIENT DISPATCH"),
        headline: parsed.data.headline || parsed.data.subject,
        ...(linkedOrder
          ? {
              orderNumber: linkedOrder.orderNumber,
              ...(linkedOrder.items[0]?.serviceName ? { serviceName: linkedOrder.items[0].serviceName } : {}),
              amountLabel: `${linkedOrder.currency} ${linkedOrder.total.toFixed(2)}`,
              statusLabel: linkedOrder.paymentStatus,
              ctaLabel: parsed.data.ctaLabel || "Open in Client Portal",
              ctaUrl: parsed.data.ctaUrl || `${url.origin}/account?order=${encodeURIComponent(linkedOrder.orderNumber)}`,
            }
          : {
              ...(parsed.data.ctaLabel && parsed.data.ctaUrl
                ? { ctaLabel: parsed.data.ctaLabel, ctaUrl: parsed.data.ctaUrl }
                : {}),
            }),
      },
    });
    if (!res.ok) return Response.json({ error: res.error }, { status: 400 });
    return Response.json({ ok: true, messageId: res.messageId });
  }

  // ---------------- PAYMENT METHODS ----------------
  if (path === "/api/admin/payment-methods" && method === "GET") {
    const [config, payments] = await Promise.all([
      getPaymentMethodsConfig(),
      prisma.payment.findMany({
        include: { order: { select: { orderNumber: true, firstName: true, lastName: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
    ]);
    return Response.json({
      config,
      payhereConfigured: Boolean(process.env["PAYHERE_MERCHANT_ID"] && process.env["PAYHERE_MERCHANT_SECRET"]),
      payhereSandbox: process.env["PAYHERE_SANDBOX"] === "true",
      payments: payments.map((p) => ({
        id: p.id,
        orderId: p.orderId,
        orderNumber: p.order.orderNumber,
        customerName: `${p.order.firstName} ${p.order.lastName}`.trim(),
        customerEmail: p.order.email,
        provider: p.provider,
        transactionRef: p.transactionRef,
        status: p.status,
        amount: Number(p.amount.toString()),
        currency: p.currency,
        createdAt: p.createdAt.toISOString(),
      })),
    });
  }

  if (path === "/api/admin/payment-methods" && method === "PUT") {
    const body = await readJson<PaymentMethodsConfig>(request);
    if (!body || !body.payhere || !body.bankTransfer || !body.consultationInvoice) {
      return Response.json({ error: "Invalid payment methods payload." }, { status: 400 });
    }
    await setSetting("payment_methods", body);
    return Response.json({ config: await getPaymentMethodsConfig() });
  }

  // ---------------- BLOG POSTS & SEO STUDIO ----------------
  const blogPostInputSchema = z.object({
    title: z.string().trim().min(3, "Article title must be at least 3 characters.").max(180),
    slug: z.string().trim().max(120).optional(),
    excerpt: z.string().trim().min(10, "Short excerpt must be at least 10 characters.").max(400),
    tag: z.string().trim().min(2).max(50).default("Insights"),
    status: z.enum(["PUBLISHED", "DRAFT"]).default("PUBLISHED"),
    authorName: z.string().trim().min(1).max(100).optional(),
    coverImage: z.string().trim().max(512).optional(),
    coverAlt: z.string().trim().max(200).optional(),
    body: z.array(z.string().trim().min(1)).min(1, "Add at least one paragraph to the article."),
    seo: z.object({
      focusKeyword: z.string().trim().max(120).default(""),
      metaTitle: z.string().trim().max(120).default(""),
      metaDescription: z.string().trim().max(300).default(""),
      canonicalUrl: z.string().trim().max(500).optional(),
      noIndex: z.boolean().optional(),
      faqs: z
        .array(z.object({ q: z.string().trim().min(2).max(200), a: z.string().trim().min(2).max(600) }))
        .max(10)
        .optional(),
    }),
  });

  if (path === "/api/admin/blog" && method === "GET") {
    const [posts, siteSeo] = await Promise.all([getBlogPosts(), getSiteSeoConfig()]);
    return Response.json({
      posts: posts.map((p) => ({ ...p, seoAnalysis: analyzePostSeo(p) })),
      siteSeo,
    });
  }

  if (path === "/api/admin/blog/seo" && method === "PUT") {
    const schema = z.object({
      siteTitle: z.string().trim().min(3).max(140),
      siteDescription: z.string().trim().min(10).max(320),
      siteKeywords: z.string().trim().max(500).default(""),
      canonicalBaseUrl: z.string().trim().url("Enter a valid canonical domain URL (https://...)").max(255),
      authorName: z.string().trim().min(1).max(100),
      defaultOgImage: z.string().trim().max(512).default(""),
      googleSiteVerification: z.string().trim().max(200).default(""),
      twitterHandle: z.string().trim().max(64).default(""),
    });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Please check your SEO configuration." },
        { status: 400 },
      );
    }
    const cleanSeo: SiteSeoConfig = {
      ...parsed.data,
      canonicalBaseUrl: parsed.data.canonicalBaseUrl.replace(/\/+$/, ""),
    };
    await saveSiteSeoConfig(cleanSeo);
    return Response.json({ siteSeo: cleanSeo });
  }

  if (path === "/api/admin/blog/posts" && method === "POST") {
    const parsed = blogPostInputSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid blog post data." },
        { status: 400 },
      );
    }
    const existingPosts = await getBlogPosts();
    const baseSlug = slugifyBlogTitle(parsed.data.slug || parsed.data.title) || `post-${Date.now()}`;
    let uniqueSlug = baseSlug;
    let suffix = 2;
    while (existingPosts.some((p) => p.slug === uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${suffix++}`;
    }

    const nowIso = new Date().toISOString();
    const displayDate = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const { estimatedRead } = estimateReadTime(parsed.data.body);

    const newPost: BlogPost = {
      id: `post_${randomUUID()}`,
      slug: uniqueSlug,
      title: parsed.data.title,
      excerpt: parsed.data.excerpt,
      tag: parsed.data.tag,
      date: displayDate,
      publishedAtIso: nowIso,
      updatedAtIso: nowIso,
      read: estimatedRead,
      status: parsed.data.status,
      authorName: parsed.data.authorName || "Nimsara Liyanage",
      ...(parsed.data.coverImage ? { coverImage: parsed.data.coverImage } : {}),
      ...(parsed.data.coverAlt ? { coverAlt: parsed.data.coverAlt } : {}),
      body: parsed.data.body,
      seo: {
        focusKeyword: parsed.data.seo.focusKeyword,
        metaTitle: parsed.data.seo.metaTitle || parsed.data.title,
        metaDescription: parsed.data.seo.metaDescription || parsed.data.excerpt,
        ...(parsed.data.seo.canonicalUrl ? { canonicalUrl: parsed.data.seo.canonicalUrl } : {}),
        ...(typeof parsed.data.seo.noIndex === "boolean" ? { noIndex: parsed.data.seo.noIndex } : {}),
        ...(parsed.data.seo.faqs ? { faqs: parsed.data.seo.faqs } : {}),
      },
    };

    const nextList = [newPost, ...existingPosts];
    await saveBlogPosts(nextList);
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "BLOG_POST_CREATED",
        entityType: "BlogPost",
        entityId: newPost.id,
        metadata: { slug: newPost.slug, status: newPost.status },
      },
    });
    return Response.json({ post: { ...newPost, seoAnalysis: analyzePostSeo(newPost) } }, { status: 201 });
  }

  const blogMatch = path.match(/^\/api\/admin\/blog\/posts\/([^/]+)$/);
  if (blogMatch?.[1] && method === "PUT") {
    const postId = blogMatch[1];
    const parsed = blogPostInputSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid blog post data." },
        { status: 400 },
      );
    }
    const existingPosts = await getBlogPosts();
    const target = existingPosts.find((p) => p.id === postId);
    if (!target) return Response.json({ error: "Blog post not found." }, { status: 404 });

    const requestedSlug = slugifyBlogTitle(parsed.data.slug || parsed.data.title) || target.slug;
    const conflict = existingPosts.find((p) => p.id !== postId && p.slug === requestedSlug);
    const finalSlug = conflict ? `${requestedSlug}-${Date.now().toString().slice(-4)}` : requestedSlug;
    const { estimatedRead } = estimateReadTime(parsed.data.body);

    const { coverImage: _oldImg, coverAlt: _oldAlt, ...baseTarget } = target;
    const updatedPost: BlogPost = {
      ...baseTarget,
      slug: finalSlug,
      title: parsed.data.title,
      excerpt: parsed.data.excerpt,
      tag: parsed.data.tag,
      read: estimatedRead,
      status: parsed.data.status,
      updatedAtIso: new Date().toISOString(),
      ...(parsed.data.authorName ? { authorName: parsed.data.authorName } : {}),
      ...(parsed.data.coverImage ? { coverImage: parsed.data.coverImage } : {}),
      ...(parsed.data.coverAlt ? { coverAlt: parsed.data.coverAlt } : {}),
      body: parsed.data.body,
      seo: {
        focusKeyword: parsed.data.seo.focusKeyword,
        metaTitle: parsed.data.seo.metaTitle || parsed.data.title,
        metaDescription: parsed.data.seo.metaDescription || parsed.data.excerpt,
        ...(parsed.data.seo.canonicalUrl ? { canonicalUrl: parsed.data.seo.canonicalUrl } : {}),
        ...(typeof parsed.data.seo.noIndex === "boolean" ? { noIndex: parsed.data.seo.noIndex } : {}),
        ...(parsed.data.seo.faqs ? { faqs: parsed.data.seo.faqs } : {}),
      },
    };

    const nextList = existingPosts.map((p) => (p.id === postId ? updatedPost : p));
    await saveBlogPosts(nextList);
    return Response.json({ post: { ...updatedPost, seoAnalysis: analyzePostSeo(updatedPost) } });
  }

  if (blogMatch?.[1] && method === "DELETE") {
    const postId = blogMatch[1];
    const existingPosts = await getBlogPosts();
    const nextList = existingPosts.filter((p) => p.id !== postId);
    if (nextList.length === existingPosts.length) {
      return Response.json({ error: "Blog post not found." }, { status: 404 });
    }
    await saveBlogPosts(nextList);
    return Response.json({ ok: true });
  }

  return null;
}
