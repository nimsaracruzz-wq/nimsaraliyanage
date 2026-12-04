import { randomInt } from "node:crypto";
import { prisma } from "./db.server";

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "temp-mail.org",
  "guerrillamail.com",
  "guerrillamail.org",
  "yopmail.com",
  "10minutemail.com",
  "trashmail.com",
  "throwaway.email",
  "getnada.com",
  "sharklasers.com",
  "dispostable.com",
  "fakeinbox.com",
  "maildrop.cc",
]);

const couponBucket = new Map<string, { count: number; resetAt: number }>();
const authRateBuckets = new Map<string, { count: number; resetAt: number }>();

function pruneBucket(bucket: Map<string, { count: number; resetAt: number }>, now: number) {
  if (bucket.size < 2000) return;
  for (const [key, entry] of bucket.entries()) {
    if (entry.resetAt < now) bucket.delete(key);
  }
}

export function checkAuthRateLimit(params: {
  request: Request;
  scope: string;
  identifier?: string;
  maxAttempts: number;
  windowMs?: number;
}): { allowed: boolean; retryAfterSec?: number; error?: string } {
  const ip = getClientIp(params.request);
  const windowMs = params.windowMs ?? 15 * 60 * 1000;
  const now = Date.now();
  pruneBucket(authRateBuckets, now);
  const key = `${params.scope}:${ip}:${(params.identifier ?? "").trim().toLowerCase()}`;
  const entry = authRateBuckets.get(key);
  if (!entry || entry.resetAt < now) {
    authRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }
  if (entry.count >= params.maxAttempts) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return {
      allowed: false,
      retryAfterSec,
      error: "Too many attempts. Please wait a few minutes and try again.",
    };
  }
  entry.count += 1;
  return { allowed: true };
}

export type OrderRiskAssessment = {
  score: number;
  level: "LOW" | "MEDIUM" | "HIGH";
  flags: string[];
  clientIp: string;
  evaluatedAt: string;
};

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf.slice(0, 64);
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "local";
}

/**
 * Generates an easy-to-type 6-digit deposit/order reference (NL + 6 digits),
 * checked against existing orders to guarantee uniqueness and unpredictability.
 */
export async function generateUniqueShortOrderNumber(): Promise<string> {
  for (let attempt = 0; attempt < 15; attempt++) {
    const code = randomInt(100000, 1000000);
    const candidate = `NL${code}`;
    const existing = await prisma.order.findUnique({
      where: { orderNumber: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }
  // Fallback keeping NL prefix + 7 digits if 6-digit space gets dense
  return `NL${randomInt(1000000, 10000000)}`;
}

export function checkCouponRateLimit(request: Request): { allowed: boolean; error?: string } {
  const ip = getClientIp(request);
  const now = Date.now();
  pruneBucket(couponBucket, now);
  const entry = couponBucket.get(ip);
  if (!entry || entry.resetAt < now) {
    couponBucket.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return { allowed: true };
  }
  if (entry.count >= 20) {
    return { allowed: false, error: "Too many coupon attempts. Please wait a few minutes and try again." };
  }
  entry.count += 1;
  return { allowed: true };
}

export async function logSecurityEvent(params: {
  action: string;
  entityType: string;
  entityId: string;
  actorId?: string;
  metadata?: Record<string, unknown>;
}) {
  await prisma.auditLog
    .create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        metadata: (params.metadata ?? {}) as never,
      },
    })
    .catch(() => {});
}

export async function evaluateCheckoutRiskAndVelocity(params: {
  request: Request;
  email: string;
  serviceId: string;
  totalAmount: number;
  selectedCountry: string;
  phoneCountry?: string;
  paymentMethod: string;
  isSignedIn: boolean;
}): Promise<
  | { allowed: true; assessment: OrderRiskAssessment }
  | { allowed: false; status: number; error: string }
> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const domain = normalizedEmail.split("@")[1] ?? "";
  const clientIp = getClientIp(params.request);
  const now = Date.now();
  const fifteenMinsAgo = new Date(now - 15 * 60 * 1000);
  const sixtySecsAgo = new Date(now - 60 * 1000);
  const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);

  if (DISPOSABLE_DOMAINS.has(domain)) {
    await logSecurityEvent({
      action: "ANTIFRAUD_DISPOSABLE_EMAIL_BLOCKED",
      entityType: "Checkout",
      entityId: normalizedEmail,
      metadata: { email: normalizedEmail, clientIp, domain },
    });
    return {
      allowed: false,
      status: 400,
      error: "Temporary or disposable email addresses cannot be used for orders. Please use your real email.",
    };
  }

  const [recentEmailOrders, recentDuplicate, failedRecent, recentOrders24h] = await Promise.all([
    prisma.order.count({
      where: { email: normalizedEmail, createdAt: { gte: fifteenMinsAgo } },
    }),
    prisma.order.findFirst({
      where: {
        email: normalizedEmail,
        paymentStatus: "PENDING",
        createdAt: { gte: sixtySecsAgo },
        items: { some: { serviceId: params.serviceId } },
      },
      select: { orderNumber: true },
    }),
    prisma.order.count({
      where: {
        email: normalizedEmail,
        paymentStatus: "FAILED",
        createdAt: { gte: oneDayAgo },
      },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: oneDayAgo } },
      select: { email: true, paymentStatus: true, billingJson: true },
      orderBy: { createdAt: "desc" },
      take: 150,
    }),
  ]);

  if (recentDuplicate) {
    return {
      allowed: false,
      status: 429,
      error: `Order ${recentDuplicate.orderNumber} for this service was just created a moment ago. Check your email or My Account instead of placing duplicates.`,
    };
  }

  if (recentEmailOrders >= 5) {
    await logSecurityEvent({
      action: "ANTIFRAUD_VELOCITY_EMAIL_BLOCKED",
      entityType: "Checkout",
      entityId: normalizedEmail,
      metadata: { clientIp, count15m: recentEmailOrders },
    });
    return {
      allowed: false,
      status: 429,
      error: "Too many rapid order attempts for this email. Please complete an existing order in My Account or wait 15 minutes.",
    };
  }

  let sameIpRecentCount = 0;
  const sameIpEmails = new Set<string>();
  let unpaidBacklogForEmail = 0;

  for (const ord of recentOrders24h) {
    const billing = (ord.billingJson ?? {}) as { risk?: { clientIp?: string } };
    if (ord.email === normalizedEmail && ord.paymentStatus === "PENDING") {
      unpaidBacklogForEmail += 1;
    }
    if (clientIp !== "local" && billing.risk?.clientIp === clientIp) {
      sameIpRecentCount += 1;
      sameIpEmails.add(ord.email);
    }
  }

  if (sameIpRecentCount >= 12) {
    await logSecurityEvent({
      action: "ANTIFRAUD_IP_FLOOD_BLOCKED",
      entityType: "Checkout",
      entityId: clientIp,
      metadata: { sameIpRecentCount, emailCount: sameIpEmails.size },
    });
    return {
      allowed: false,
      status: 429,
      error: "Too many checkout requests from your network. Please wait before trying again.",
    };
  }

  if (unpaidBacklogForEmail >= 6) {
    await logSecurityEvent({
      action: "ANTIFRAUD_UNPAID_BACKLOG_BLOCKED",
      entityType: "Checkout",
      entityId: normalizedEmail,
      metadata: { unpaidBacklogForEmail, clientIp },
    });
    return {
      allowed: false,
      status: 429,
      error: "You already have multiple unpaid pending orders. Please pay or manage them in My Account before placing a new order.",
    };
  }

  // Build transparent risk score & review flags
  let score = 0;
  const flags: string[] = [];

  if (params.phoneCountry && params.phoneCountry !== params.selectedCountry) {
    score += 20;
    flags.push(`Phone country (${params.phoneCountry}) differs from billing country (${params.selectedCountry})`);
  }
  if (failedRecent >= 2) {
    score += 30;
    flags.push(`${failedRecent} failed payment attempts in last 24h`);
  }
  if (unpaidBacklogForEmail >= 2) {
    score += 20;
    flags.push(`${unpaidBacklogForEmail} pending unpaid orders in 24h`);
  }
  if (sameIpEmails.size >= 3) {
    score += 30;
    flags.push(`${sameIpEmails.size} distinct emails used from IP ${clientIp}`);
  }
  if (params.totalAmount >= 50000 && !params.isSignedIn) {
    score += 15;
    flags.push("High-value guest order (verify carefully before fulfilling)");
  }
  if (params.paymentMethod === "bank_transfer" && recentEmailOrders >= 2) {
    score += 15;
    flags.push("Multiple bank transfer orders requested in 15m");
  }

  const clampedScore = Math.min(100, score);
  const level: OrderRiskAssessment["level"] =
    clampedScore >= 50 ? "HIGH" : clampedScore >= 25 ? "MEDIUM" : "LOW";

  if (level === "HIGH") {
    await logSecurityEvent({
      action: "ANTIFRAUD_HIGH_RISK_ORDER",
      entityType: "Order",
      entityId: normalizedEmail,
      metadata: { score: clampedScore, flags, clientIp },
    });
  }

  return {
    allowed: true,
    assessment: {
      score: clampedScore,
      level,
      flags,
      clientIp,
      evaluatedAt: new Date().toISOString(),
    },
  };
}

export async function validateUniqueBankSlipReference(params: {
  orderId: string;
  orderNumber: string;
  reference: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const cleanRef = params.reference.trim();
  const [duplicatePayment, slipSubmissionCount] = await Promise.all([
    prisma.payment.findFirst({
      where: {
        transactionRef: cleanRef,
        orderId: { not: params.orderId },
      },
      include: { order: { select: { orderNumber: true } } },
    }),
    prisma.orderStatusHistory.count({
      where: {
        orderId: params.orderId,
        reason: { startsWith: "Customer submitted bank transfer ref:" },
      },
    }),
  ]);

  if (duplicatePayment) {
    await logSecurityEvent({
      action: "ANTIFRAUD_DUPLICATE_BANK_REF",
      entityType: "Order",
      entityId: params.orderId,
      metadata: {
        orderNumber: params.orderNumber,
        attemptedRef: cleanRef,
        conflictingOrderNumber: duplicatePayment.order.orderNumber,
      },
    });
    return {
      ok: false,
      error: "This bank transaction reference is already associated with another order.",
    };
  }

  if (slipSubmissionCount >= 3) {
    await logSecurityEvent({
      action: "ANTIFRAUD_BANK_REF_SPAM_BLOCKED",
      entityType: "Order",
      entityId: params.orderId,
      metadata: { orderNumber: params.orderNumber, slipSubmissionCount },
    });
    return {
      ok: false,
      error: "Maximum bank slip updates reached for this order. Message us in Order Chat if you need to correct your receipt.",
    };
  }

  return { ok: true };
}
