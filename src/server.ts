import "./lib/error-capture";

import { createHash } from "node:crypto";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { prisma } from "./lib/db.server";
import {
  createOrderStatusToken,
  createPayHerePayment,
  isVerifiedPayHereNotification,
  verifyOrderStatusToken,
} from "./lib/payhere.server";
import { isHttpsRequest } from "./lib/admin-auth.server";
import { handleAdminAndPublicApi } from "./lib/admin-api.server";
import { handleCustomerAccountApi } from "./lib/customer-api.server";
import {
  buildCustomerSessionCookie,
  createActivationToken,
  createCustomerSession,
  getCustomerFromRequest,
  hashPassword,
} from "./lib/customer-auth.server";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { getCountryByCode, getCountryName, isValidCountryCode } from "./lib/countries";
import { validateStrongPassword } from "./lib/password-policy";
import { z } from "zod";
import {
  checkAuthRateLimit,
  evaluateCheckoutRiskAndVelocity,
  getClientIp,
  generateUniqueShortOrderNumber,
  logSecurityEvent,
  validateUniqueBankSlipReference,
} from "./lib/antifraud.server";
import {
  CHECKOUT_TERMS_CONSENT_TEXT,
  LEGAL_POLICY_VERSION,
  refundPolicy,
  serializeLegalPolicy,
  termsPolicy,
} from "./lib/legal-policies";
import {
  getBlogPosts,
  getPaymentMethodsConfig,
  getServiceConfigsMap,
  resolveServiceUiConfig,
  sendSmtpEmail,
  validateCouponForAmount,
  type PaymentMethodsConfig,
} from "./lib/store-config.server";
import { canonicalFor, SITE_URL } from "./lib/seo";
import { renderPaymentConfirmationEmail } from "./lib/email-template";
import { sitemapStaticPaths } from "./lib/seo-content";

const TERMS_POLICY_SNAPSHOT = serializeLegalPolicy(termsPolicy);
const REFUND_POLICY_SNAPSHOT = serializeLegalPolicy(refundPolicy);
const TERMS_POLICY_SHA256 = createHash("sha256").update(TERMS_POLICY_SNAPSHOT).digest("hex");
const REFUND_POLICY_SHA256 = createHash("sha256").update(REFUND_POLICY_SNAPSHOT).digest("hex");

function sendBankTransferInstructionsEmail(params: {
  origin: string;
  orderNumber: string;
  email: string;
  firstName: string;
  orderId: string;
  serviceName: string;
  totalStr: string;
  currency: string;
  bank: PaymentMethodsConfig["bankTransfer"];
  activationToken?: string;
}) {
  const bankLines = [
    params.bank.bankName ? `Bank: ${params.bank.bankName}` : "",
    params.bank.branch ? `Branch: ${params.bank.branch}` : "",
    params.bank.accountName ? `Account Name: ${params.bank.accountName}` : "",
    params.bank.accountNumber ? `Account No: ${params.bank.accountNumber}` : "",
    `Deposit Reference: ${params.orderNumber}`,
    `Amount to Transfer: ${params.currency} ${Number(params.totalStr).toLocaleString("en-LK")}`,
  ]
    .filter(Boolean)
    .join("\n");

  const accountHref = params.activationToken
    ? `${params.origin}/account?activate=${encodeURIComponent(params.activationToken)}&order=${encodeURIComponent(params.orderNumber)}&email=${encodeURIComponent(params.email)}`
    : `${params.origin}/account?order=${encodeURIComponent(params.orderNumber)}&email=${encodeURIComponent(params.email)}`;

  return sendSmtpEmail({
    to: params.email,
    subject: `Bank Transfer Details — Deposit Ref ${params.orderNumber}`,
    text: `Hi ${params.firstName},\n\nThank you for booking ${params.serviceName}. Please transfer ${params.currency} ${Number(params.totalStr).toLocaleString("en-LK")} to complete your order.\n\n${bankLines}\n\nImportant: Enter ${params.orderNumber} as your bank transfer remark/reference, then open your Client Portal to submit your slip & chat directly about your order.`,
    orderId: params.orderId,
    kind: "BANK_TRANSFER_DETAILS",
    template: {
      eyebrow: "DIRECT BANK TRANSFER",
      headline: `Deposit Ref: ${params.orderNumber}`,
      orderNumber: params.orderNumber,
      serviceName: params.serviceName,
      amountLabel: `${params.currency} ${Number(params.totalStr).toLocaleString("en-LK")}`,
      statusLabel: "AWAITING DEPOSIT",
      ctaLabel: params.activationToken ? "Set Password & Submit Slip" : "Submit Slip & Open Order Chat",
      ctaUrl: accountHref,
    },
  });
}

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

const checkoutSchema = z.object({
  service: z.string().min(1).max(200),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(6).max(32),
  country: z.string().length(2),
  address1: z.string().trim().min(1).max(255),
  address2: z.string().trim().max(255).optional(),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().min(1).max(32),
  termsAccepted: z
    .boolean()
    .refine((accepted) => accepted, "You must agree to the Terms and Conditions before placing an order."),
  couponCode: z.string().trim().max(64).optional(),
  paymentMethod: z.enum(["payhere", "bank_transfer", "consultation_invoice"]).default("payhere"),
  accountPassword: z
    .string()
    .superRefine((val, ctx) => {
      const err = validateStrongPassword(val);
      if (err) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: err });
      }
    })
    .optional(),
});

const geoIpCache = new Map<string, { countryCode: string; expiresAt: number }>();

function isPrivateOrLocalIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  return (
    !clean ||
    clean === "local" ||
    clean === "::1" ||
    clean === "127.0.0.1" ||
    clean.startsWith("127.") ||
    clean.startsWith("10.") ||
    clean.startsWith("192.168.") ||
    clean.startsWith("169.254.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(clean) ||
    clean.startsWith("fc") ||
    clean.startsWith("fd") ||
    clean.startsWith("fe80:")
  );
}

async function detectCountryFromRequest(request: Request): Promise<{ countryCode: string; source: string }> {
  // 1. Instant zero-latency edge/proxy geo headers (Cloudflare, Vercel, Nginx/GeoIP)
  for (const headerName of ["cf-ipcountry", "x-vercel-ip-country", "x-country-code"]) {
    const val = request.headers.get(headerName)?.trim().toUpperCase();
    if (val && val !== "XX" && val !== "T1" && isValidCountryCode(val)) {
      return { countryCode: val, source: headerName };
    }
  }

  // 2. Public IP geolocation lookup with 24h in-memory cache and 1.5s timeout
  const ip = getClientIp(request);
  if (isPrivateOrLocalIp(ip)) {
    return { countryCode: "LK", source: "default" };
  }

  const now = Date.now();
  const cached = geoIpCache.get(ip);
  if (cached && cached.expiresAt > now) {
    return { countryCode: cached.countryCode, source: "cache" };
  }

  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,country_code`, {
      signal: AbortSignal.timeout(1500),
      headers: { accept: "application/json" },
    });
    if (res.ok) {
      const data = (await res.json()) as { success?: boolean; country_code?: string };
      const code = data.country_code?.trim().toUpperCase();
      if (data.success !== false && code && isValidCountryCode(code)) {
        if (geoIpCache.size > 5000) geoIpCache.clear();
        geoIpCache.set(ip, { countryCode: code, expiresAt: now + 24 * 60 * 60 * 1000 });
        return { countryCode: code, source: "ipwho.is" };
      }
    }
  } catch {
    // Never block checkout on geo lookup timeout/failure
  }

  return { countryCode: "LK", source: "default" };
}

async function api(request: Request) {
  const url = new URL(request.url);

  if (url.pathname === "/api/health" && request.method === "GET") {
    return Response.json({ ok: true, status: "healthy" }, { status: 200 });
  }

  if (url.hostname === "www.nimsaraliyanage.com" && request.method === "GET") {
    return Response.redirect(`${SITE_URL}${url.pathname}${url.search}`, 301);
  }

  if ((url.pathname === "/index.html" || url.pathname === "/index.php") && request.method === "GET") {
    return Response.redirect(`${SITE_URL}/`, 301);
  }

  if (url.pathname === "/api/public/geo" && request.method === "GET") {
    const { countryCode, source } = await detectCountryFromRequest(request);
    const info = getCountryByCode(countryCode);
    return Response.json({
      countryCode: info.code,
      countryName: info.name,
      dialCode: info.dialCode,
      source,
    });
  }

  if (url.pathname === "/sitemap.xml" && request.method === "GET") {
    const posts = await getBlogPosts();
    const published = posts.filter((p) => p.status === "PUBLISHED" && !p.seo?.noIndex);
    const today = new Date().toISOString().slice(0, 10);
    const legalPaths = new Set(["/privacy-policy", "/terms-and-conditions", "/refund-policy"]);
    const urls: Array<{ loc: string; lastmod?: string; changefreq: string; priority: string }> = [
      ...sitemapStaticPaths.map((path) => ({
        loc: new URL(path, `${SITE_URL}/`).toString(),
        lastmod: today,
        changefreq: path === "/" || path === "/blog" ? "weekly" : legalPaths.has(path) ? "yearly" : "monthly",
        priority: path === "/" ? "1.0" : legalPaths.has(path) ? "0.4" : "0.9",
      })),
      ...published.map((p) => ({
        loc:
          canonicalFor(`/blog/${encodeURIComponent(p.slug)}`, p.seo?.canonicalUrl) ??
          new URL(`/blog/${encodeURIComponent(p.slug)}`, `${SITE_URL}/`).toString(),
        lastmod: p.updatedAtIso || p.publishedAtIso,
        changefreq: "monthly",
        priority: "0.8",
      })),
    ];
    const escapeXml = (value: string) =>
      value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((item) => {
        const lastmod = item.lastmod ? new Date(item.lastmod) : null;
        const date = lastmod && !Number.isNaN(lastmod.getTime()) ? lastmod.toISOString().slice(0, 10) : null;
        return `  <url>\n    <loc>${escapeXml(item.loc)}</loc>${date ? `\n    <lastmod>${date}</lastmod>` : ""}\n    <changefreq>${item.changefreq}</changefreq>\n    <priority>${item.priority}</priority>\n  </url>`;
      })
      .join("\n")}\n</urlset>\n`;
    return new Response(xml, {
      status: 200,
      headers: { "content-type": "application/xml; charset=utf-8" },
    });
  }

  if (url.pathname === "/robots.txt" && request.method === "GET") {
    const bots = ["Googlebot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot", "Google-Extended", "*"];
    const body = [
      ...bots.flatMap((bot) => [
        `User-agent: ${bot}`,
        "Allow: /",
        "Allow: /blog/",
        "Allow: /llms.txt",
        "Allow: /llms-full.txt",
        "Disallow: /api/",
        "Disallow: /account",
        "Disallow: /checkout",
        "Disallow: /track-order",
        "",
      ]),
      `Sitemap: ${SITE_URL}/sitemap.xml`,
    ].join("\n");
    return new Response(body, {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const adminDelegated = await handleAdminAndPublicApi(request);
  if (adminDelegated) return adminDelegated;

  const customerDelegated = await handleCustomerAccountApi(request);
  if (customerDelegated) return customerDelegated;

  if (url.pathname === "/api/checkout" && request.method === "POST") {
    const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      const consentIssue = parsed.error.issues.find((issue) => issue.path[0] === "termsAccepted");
      return Response.json(
        { error: consentIssue?.message ?? "Please check your checkout details." },
        { status: 400 },
      );
    }
    const input = parsed.data;
    const phone = parsePhoneNumberFromString(input.phone, input.country as never);
    if (!phone?.isValid()) return Response.json({ error: "Please enter a valid phone number." }, { status: 400 });
    const service = await prisma.service.findFirst({ where: { slug: input.service, isActive: true }, include: { category: true } });
    if (!service) return Response.json({ error: "This service is unavailable." }, { status: 404 });

    const [configMap, paymentMethods] = await Promise.all([
      getServiceConfigsMap(),
      getPaymentMethodsConfig(),
    ]);
    const uiConfig = resolveServiceUiConfig(service, configMap);
    if (uiConfig.buttonMode === "CONTACT_FIRST") {
      return Response.json(
        { error: "This service requires a consultation before placing an order. Please contact us first." },
        { status: 400 },
      );
    }

    if (input.paymentMethod === "payhere" && !paymentMethods.payhere.enabled) {
      return Response.json({ error: "Online payment is currently unavailable." }, { status: 400 });
    }
    if (input.paymentMethod === "bank_transfer" && !paymentMethods.bankTransfer.enabled) {
      return Response.json({ error: "Bank transfer is currently unavailable." }, { status: 400 });
    }
    if (input.paymentMethod === "consultation_invoice" && !paymentMethods.consultationInvoice.enabled) {
      return Response.json({ error: "Invoice booking is currently unavailable." }, { status: 400 });
    }

    const subtotal = Number(service.price);
    let total = subtotal;
    let appliedCoupon: { code: string; discount: number; couponId: string } | null = null;
    if (input.couponCode?.trim()) {
      const couponCheck = await validateCouponForAmount({
        code: input.couponCode,
        subtotal,
        currency: service.currency,
      });
      if (!couponCheck.valid) return Response.json({ error: couponCheck.error }, { status: 400 });
      total = couponCheck.total;
      appliedCoupon = {
        code: couponCheck.code,
        discount: couponCheck.discount,
        couponId: couponCheck.couponId,
      };
    }

    const normalizedEmail = input.email.toLowerCase();
    const [signedInCustomer, existingCustomer] = await Promise.all([
      getCustomerFromRequest(request),
      prisma.customer.findUnique({
        where: { email: normalizedEmail },
        select: { id: true, passwordHash: true, role: true },
      }),
    ]);

    const riskCheck = await evaluateCheckoutRiskAndVelocity({
      request,
      email: normalizedEmail,
      serviceId: service.id,
      totalAmount: total,
      selectedCountry: input.country,
      ...(phone.country ? { phoneCountry: phone.country } : {}),
      paymentMethod: input.paymentMethod,
      isSignedIn: Boolean(signedInCustomer),
    });
    if (!riskCheck.allowed) {
      return Response.json({ error: riskCheck.error }, { status: riskCheck.status });
    }

    // Security: only allow setting a password directly at checkout for brand-new emails
    // so an unauthenticated guest cannot claim an existing unactivated customer's orders.
    const canSetPasswordAtCheckout = Boolean(
      input.accountPassword && !signedInCustomer && !existingCustomer,
    );
    const newPasswordHash = canSetPasswordAtCheckout && input.accountPassword
      ? await hashPassword(input.accountPassword)
      : null;

    const orderNumber = await generateUniqueShortOrderNumber();
    const subtotalStr = subtotal.toFixed(2);
    const totalStr = total.toFixed(2);
    const termsAcceptance = {
      accepted: true,
      acceptedAt: new Date().toISOString(),
      consentText: CHECKOUT_TERMS_CONSENT_TEXT,
      policyVersion: LEGAL_POLICY_VERSION,
      termsPolicySha256: TERMS_POLICY_SHA256,
      refundPolicySha256: REFUND_POLICY_SHA256,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent")?.slice(0, 512) ?? "",
    };

    const { order, resolvedCustomerId, customerHasPasswordAfter } = await prisma.$transaction(async (tx) => {
      if (appliedCoupon) {
        await tx.coupon.update({
          where: { id: appliedCoupon.couponId },
          data: { redemptionCount: { increment: 1 } },
        });
      }

      let resolvedId = signedInCustomer?.id ?? existingCustomer?.id ?? null;
      let hasPasswordAfter = Boolean(existingCustomer?.passwordHash);

      // First order creation also creates or enriches unactivated Customer + Profile cleanly
      if (!existingCustomer) {
        const createdCustomer = await tx.customer.create({
          data: {
            email: normalizedEmail,
            firstName: input.firstName,
            lastName: input.lastName,
            phoneE164: phone.number,
            ...(newPasswordHash ? { passwordHash: newPasswordHash } : {}),
            role: "CUSTOMER",
            profile: {
              create: {
                countryCode: input.country,
                address1: input.address1,
                address2: input.address2 ?? "",
                city: input.city,
                state: input.state ?? "",
                postalCode: input.postalCode,
              },
            },
          },
        });
        resolvedId = createdCustomer.id;
        hasPasswordAfter = Boolean(newPasswordHash);
      } else if (!existingCustomer.passwordHash || signedInCustomer?.id === existingCustomer.id) {
        await tx.customer.update({
          where: { id: existingCustomer.id },
          data: {
            firstName: input.firstName,
            lastName: input.lastName,
            phoneE164: phone.number,
            ...(newPasswordHash ? { passwordHash: newPasswordHash } : {}),
            profile: {
              upsert: {
                create: {
                  countryCode: input.country,
                  address1: input.address1,
                  address2: input.address2 ?? "",
                  city: input.city,
                  state: input.state ?? "",
                  postalCode: input.postalCode,
                },
                update: {
                  countryCode: input.country,
                  address1: input.address1,
                  address2: input.address2 ?? "",
                  city: input.city,
                  state: input.state ?? "",
                  postalCode: input.postalCode,
                },
              },
            },
          },
        });
        if (newPasswordHash) hasPasswordAfter = true;
      }

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          ...(resolvedId ? { customerId: resolvedId } : {}),
          email: normalizedEmail,
          firstName: input.firstName,
          lastName: input.lastName,
          phoneE164: phone.number,
          billingJson: {
            country: input.country,
            address1: input.address1,
            address2: input.address2 ?? "",
            city: input.city,
            state: input.state ?? "",
            postalCode: input.postalCode,
            ...(appliedCoupon ? { coupon: { code: appliedCoupon.code, discount: appliedCoupon.discount } } : {}),
            paymentMethod: input.paymentMethod,
            risk: riskCheck.assessment,
            termsAcceptance,
          },
          subtotal: subtotalStr,
          total: totalStr,
          currency: service.currency,
          items: {
            create: {
              serviceId: service.id,
              serviceName: service.name,
              categoryName: service.category.name,
              unitPrice: subtotalStr,
              quantity: 1,
            },
          },
          payments: {
            create: {
              provider: input.paymentMethod,
              amount: totalStr,
              currency: service.currency,
            },
          },
        },
        include: { items: true },
      });

      await tx.auditLog.create({
        data: {
          actorId: resolvedId,
          action: "CHECKOUT_TERMS_ACCEPTED",
          entityType: "Order",
          entityId: createdOrder.id,
          metadata: {
            orderNumber: createdOrder.orderNumber,
            email: normalizedEmail,
            ...termsAcceptance,
            termsPolicySnapshot: TERMS_POLICY_SNAPSHOT,
            refundPolicySnapshot: REFUND_POLICY_SNAPSHOT,
          },
        },
      });

      if (resolvedId) {
        await tx.order.updateMany({
          where: { email: normalizedEmail, customerId: null },
          data: { customerId: resolvedId },
        });
      }

      return {
        order: createdOrder,
        resolvedCustomerId: resolvedId,
        customerHasPasswordAfter: hasPasswordAfter,
      };
    });

    let newSessionCookie: string | null = null;
    let activationToken: string | undefined;
    let accountStatus:
      | "signed_in"
      | "created_and_signed_in"
      | "activation_pending"
      | "existing_login_required";

    if (signedInCustomer) {
      accountStatus = "signed_in";
    } else if (newPasswordHash && resolvedCustomerId) {
      const sessionToken = await createCustomerSession(resolvedCustomerId);
      newSessionCookie = buildCustomerSessionCookie(sessionToken, request);
      accountStatus = "created_and_signed_in";
    } else if (!customerHasPasswordAfter && resolvedCustomerId) {
      activationToken = await createActivationToken(resolvedCustomerId);
      accountStatus = "activation_pending";
    } else {
      accountStatus = "existing_login_required";
    }

    const statusToken = createOrderStatusToken(order.orderNumber, order.email);
    const responseHeaders: Record<string, string> = { "content-type": "application/json" };
    if (newSessionCookie) {
      responseHeaders["set-cookie"] = newSessionCookie;
    }

    if (input.paymentMethod !== "payhere") {
      if (input.paymentMethod === "bank_transfer") {
        sendBankTransferInstructionsEmail({
          origin: url.origin,
          orderNumber: order.orderNumber,
          email: order.email,
          firstName: order.firstName,
          orderId: order.id,
          serviceName: service.name,
          totalStr,
          currency: service.currency,
          bank: paymentMethods.bankTransfer,
          ...(activationToken ? { activationToken } : {}),
        }).catch(() => {});
      }

      return new Response(
        JSON.stringify({
          mode: input.paymentMethod,
          orderNumber: order.orderNumber,
          statusToken,
          total: totalStr,
          currency: service.currency,
          accountStatus,
          ...(activationToken ? { activationToken } : {}),
          instructions:
            input.paymentMethod === "bank_transfer"
              ? paymentMethods.bankTransfer
              : paymentMethods.consultationInvoice,
        }),
        { status: 200, headers: responseHeaders },
      );
    }

    const payment = createPayHerePayment({
      orderId: order.orderNumber,
      amount: totalStr,
      currency: service.currency as "LKR" | "USD",
      origin: url.origin,
    });
    return new Response(
      JSON.stringify({
        mode: "payhere",
        orderNumber: order.orderNumber,
        statusToken,
        total: totalStr,
        currency: service.currency,
        accountStatus,
        ...(activationToken ? { activationToken } : {}),
        payment: {
          ...payment,
          items: service.name,
          first_name: input.firstName,
          last_name: input.lastName,
          email: input.email,
          phone: phone.number,
          address: `${input.address1} ${input.address2 ?? ""}`.trim(),
          city: input.city,
          country: getCountryName(input.country),
          custom_1: order.id,
        },
      }),
      { status: 200, headers: responseHeaders },
    );
  }

  if (url.pathname === "/api/orders/track" && request.method === "POST") {
    const rate = checkAuthRateLimit({ request, scope: "order_track", maxAttempts: 15 });
    if (!rate.allowed) {
      return Response.json(
        { error: rate.error ?? "Too many lookup attempts. Please wait a few minutes." },
        { status: 429, headers: rate.retryAfterSec ? { "retry-after": String(rate.retryAfterSec) } : {} },
      );
    }
    const schema = z.object({
      orderNumber: z.string().trim().min(3).max(32),
      email: z.string().trim().email().max(320),
    });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: "Please enter a valid order number and checkout email." },
        { status: 400 },
      );
    }
    const normalizedOrderNumber = parsed.data.orderNumber.toUpperCase();
    const normalizedEmail = parsed.data.email.toLowerCase();

    const order = await prisma.order.findUnique({
      where: { orderNumber: normalizedOrderNumber },
      include: {
        items: true,
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        statusHistory: { orderBy: { createdAt: "desc" }, take: 12 },
      },
    });

    if (!order || order.email.toLowerCase() !== normalizedEmail) {
      return Response.json(
        { error: "No order found matching that order number and email address." },
        { status: 404 },
      );
    }

    const latestPayment = order.payments[0];
    return Response.json({
      order: {
        orderNumber: order.orderNumber,
        customerFirstName: order.firstName,
        serviceName: order.items[0]?.serviceName ?? "Service",
        categoryName: order.items[0]?.categoryName ?? "",
        total: Number(order.total.toString()),
        currency: order.currency,
        paymentStatus: order.paymentStatus,
        serviceStatus: order.serviceStatus,
        provider: latestPayment?.provider ?? "payhere",
        transactionRef: latestPayment?.transactionRef ?? null,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
        statusHistory: order.statusHistory.map((h) => ({
          id: h.id,
          field: h.field,
          previous: h.previous,
          next: h.next,
          reason: h.reason,
          createdAt: h.createdAt.toISOString(),
        })),
      },
    });
  }

  if (url.pathname === "/api/checkout/status" && request.method === "GET") {
    const orderNumber = url.searchParams.get("orderNumber") ?? "";
    const token = url.searchParams.get("token") ?? "";
    if (!orderNumber || !token) return Response.json({ error: "Missing order lookup parameters." }, { status: 400 });
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true, payments: true, statusHistory: { orderBy: { createdAt: "desc" }, take: 3 } },
    });
    if (!order || !verifyOrderStatusToken(order.orderNumber, order.email, token)) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }
    return Response.json({
      orderNumber: order.orderNumber,
      paymentStatus: order.paymentStatus,
      serviceStatus: order.serviceStatus,
      total: Number(order.total.toString()),
      currency: order.currency,
      serviceName: order.items[0]?.serviceName ?? "",
      provider: order.payments[0]?.provider ?? "payhere",
      transactionRef: order.payments[0]?.transactionRef ?? null,
      lastReason: order.statusHistory[0]?.reason ?? null,
    });
  }

  if (url.pathname === "/api/checkout/payhere-event" && request.method === "POST") {
    const schema = z.object({
      orderNumber: z.string().min(1).max(32),
      statusToken: z.string().min(16).max(128),
      event: z.enum(["completed_client", "dismissed", "error"]),
      errorMessage: z.string().max(500).optional(),
    });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Invalid event payload." }, { status: 400 });
    const { orderNumber, statusToken, event, errorMessage } = parsed.data;
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { payments: true },
    });
    if (!order || !verifyOrderStatusToken(order.orderNumber, order.email, statusToken)) {
      return Response.json({ error: "Unauthorized order event." }, { status: 403 });
    }
    // Never overwrite a confirmed PAID order from client events
    if (order.paymentStatus === "PAID") {
      return Response.json({ paymentStatus: order.paymentStatus, serviceStatus: order.serviceStatus });
    }
    const payment = order.payments[0];
    const nextPaymentStatus =
      event === "error" ? "FAILED" : event === "dismissed" ? "CANCELLED" : order.paymentStatus;
    const reasonText =
      event === "error"
        ? `PayHere client error: ${errorMessage || "Payment could not be completed"}`
        : event === "dismissed"
          ? "PayHere checkout dismissed by customer"
          : "PayHere client onCompleted fired — awaiting server IPN verification";

    await prisma.$transaction(async (tx) => {
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          field: "paymentStatus",
          previous: order.paymentStatus,
          next: nextPaymentStatus,
          reason: reasonText,
        },
      });
      if (payment && nextPaymentStatus !== order.paymentStatus) {
        await tx.payment.update({ where: { id: payment.id }, data: { status: nextPaymentStatus } });
      }
      if (nextPaymentStatus !== order.paymentStatus) {
        await tx.order.update({ where: { id: order.id }, data: { paymentStatus: nextPaymentStatus } });
      }
    });

    return Response.json({ paymentStatus: nextPaymentStatus, serviceStatus: order.serviceStatus });
  }

  if (url.pathname === "/api/checkout/bank-reference" && request.method === "POST") {
    const schema = z.object({
      orderNumber: z.string().min(1).max(32),
      statusToken: z.string().min(16).max(128),
      reference: z.string().trim().min(2).max(128),
      note: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Please enter a valid deposit reference number." }, { status: 400 });
    const { orderNumber, statusToken, reference, note } = parsed.data;
    const order = await prisma.order.findUnique({ where: { orderNumber }, include: { payments: true } });
    if (!order || !verifyOrderStatusToken(order.orderNumber, order.email, statusToken)) {
      return Response.json({ error: "Unauthorized order update." }, { status: 403 });
    }
    if (order.paymentStatus === "PAID") {
      return Response.json({ error: "This order is already marked paid." }, { status: 400 });
    }
    const slipGuard = await validateUniqueBankSlipReference({
      orderId: order.id,
      orderNumber: order.orderNumber,
      reference,
    });
    if (!slipGuard.ok) {
      return Response.json({ error: slipGuard.error }, { status: 400 });
    }
    const payment = order.payments[0];
    await prisma.$transaction(async (tx) => {
      if (payment) {
        await tx.payment.update({
          where: { id: payment.id },
          data: { provider: "bank_transfer", transactionRef: reference, status: "PENDING" },
        });
      }
      await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "PENDING" } });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          field: "paymentStatus",
          previous: order.paymentStatus,
          next: "PENDING",
          reason: `Customer submitted bank transfer ref: ${reference}`,
        },
      });
      await tx.adminNote.create({
        data: {
          orderId: order.id,
          authorId: "Customer (Checkout)",
          body: `Submitted bank transfer ref: ${reference}${note ? ` — ${note}` : ""}`,
        },
      });
    });
    return Response.json({ ok: true, reference });
  }

  if (url.pathname === "/api/checkout/switch-method" && request.method === "POST") {
    const schema = z.object({
      orderNumber: z.string().min(1).max(32),
      statusToken: z.string().min(16).max(128),
      paymentMethod: z.enum(["bank_transfer", "payhere"]),
    });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Invalid switch request." }, { status: 400 });
    const { orderNumber, statusToken, paymentMethod } = parsed.data;
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true, payments: true },
    });
    if (!order || !verifyOrderStatusToken(order.orderNumber, order.email, statusToken)) {
      return Response.json({ error: "Unauthorized request." }, { status: 403 });
    }
    if (order.paymentStatus === "PAID") {
      return Response.json({ error: "This order is already paid." }, { status: 400 });
    }
    const paymentMethods = await getPaymentMethodsConfig();
    if (paymentMethod === "bank_transfer" && !paymentMethods.bankTransfer.enabled) {
      return Response.json({ error: "Bank transfer is currently disabled." }, { status: 400 });
    }
    const payment = order.payments[0];
    await prisma.$transaction(async (tx) => {
      if (payment) {
        await tx.payment.update({ where: { id: payment.id }, data: { provider: paymentMethod, status: "PENDING" } });
      }
      await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "PENDING" } });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          field: "paymentStatus",
          previous: order.paymentStatus,
          next: "PENDING",
          reason: `Customer switched payment method to ${paymentMethod}`,
        },
      });
    });

    if (paymentMethod === "bank_transfer") {
      sendBankTransferInstructionsEmail({
        origin: url.origin,
        orderNumber: order.orderNumber,
        email: order.email,
        firstName: order.firstName,
        orderId: order.id,
        serviceName: order.items[0]?.serviceName ?? "Service",
        totalStr: order.total.toFixed(2),
        currency: order.currency,
        bank: paymentMethods.bankTransfer,
      }).catch(() => {});

      return Response.json({
        mode: "bank_transfer",
        orderNumber: order.orderNumber,
        statusToken,
        total: order.total.toFixed(2),
        currency: order.currency,
        instructions: paymentMethods.bankTransfer,
      });
    }

    const payherePayload = createPayHerePayment({
      orderId: order.orderNumber,
      amount: order.total.toFixed(2),
      currency: order.currency as "LKR" | "USD",
      origin: url.origin,
    });
    const billing = (order.billingJson ?? {}) as { address1?: string; address2?: string; city?: string; country?: string };
    return Response.json({
      mode: "payhere",
      orderNumber: order.orderNumber,
      statusToken,
      total: order.total.toFixed(2),
      currency: order.currency,
      payment: {
        ...payherePayload,
        items: order.items[0]?.serviceName ?? "Service",
        first_name: order.firstName,
        last_name: order.lastName,
        email: order.email,
        phone: order.phoneE164,
        address: `${billing.address1 ?? ""} ${billing.address2 ?? ""}`.trim(),
        city: billing.city ?? "",
        country: getCountryName(billing.country),
        custom_1: order.id,
      },
    });
  }

  if (url.pathname === "/api/payhere/notify" && request.method === "POST") {
    const form = await request.formData();
    const merchantId = String(form.get("merchant_id") ?? ""), orderId = String(form.get("order_id") ?? ""), amount = String(form.get("payhere_amount") ?? ""), currency = String(form.get("payhere_currency") ?? ""), statusCode = String(form.get("status_code") ?? ""), signature = String(form.get("md5sig") ?? "");
    if (!isVerifiedPayHereNotification({ merchantId, orderId, amount, currency: currency as "LKR" | "USD", statusCode, signature })) {
      await logSecurityEvent({
        action: "PAYHERE_SIGNATURE_MISMATCH",
        entityType: "Order",
        entityId: orderId || "unknown",
        metadata: { merchantId, amount, currency, statusCode },
      });
      return new Response("invalid", { status: 400 });
    }
    const order = await prisma.order.findUnique({ where: { orderNumber: orderId }, include: { payments: true, items: true } });
    if (!order || order.total.toFixed(2) !== Number(amount).toFixed(2) || order.currency !== currency) {
      await logSecurityEvent({
        action: "PAYHERE_AMOUNT_MISMATCH",
        entityType: "Order",
        entityId: order?.id ?? orderId,
        metadata: {
          orderNumber: orderId,
          expected: order ? `${order.currency} ${order.total.toFixed(2)}` : "missing",
          received: `${currency} ${amount}`,
        },
      });
      return new Response("invalid", { status: 400 });
    }
    const payment = order.payments[0]; if (!payment) return new Response("invalid", { status: 400 });
    const paymentStatus = statusCode === "2" ? "PAID" : statusCode === "0" ? "PENDING" : statusCode === "-1" ? "CANCELLED" : "FAILED";
    const txRef = String(form.get("payment_id") ?? "").trim();
    const methodLabel = String(form.get("method") ?? "").trim();

    if (txRef) {
      const replay = await prisma.payment.findUnique({
        where: { transactionRef: txRef },
        select: { id: true, orderId: true },
      });
      if (replay && replay.orderId !== order.id) {
        await logSecurityEvent({
          action: "PAYHERE_REPLAY_BLOCKED",
          entityType: "Order",
          entityId: order.id,
          metadata: { orderNumber: order.orderNumber, txRef, conflictingOrderId: replay.orderId },
        });
        return new Response("invalid", { status: 400 });
      }
    }

    // Idempotent check: never double-send receipts if PAID IPN was already processed
    if (order.paymentStatus === "PAID" && paymentStatus === "PAID") {
      return new Response("1");
    }

    let ipnPaidCustomerId: string | null = order.customerId;
    let ipnCustomerNeedsActivation = false;

    await prisma.$transaction(async (tx) => {
      await tx.paymentNotification.create({ data: { paymentId: payment.id, signature, payload: { orderId, amount, currency, statusCode, paymentId: txRef, method: methodLabel } } });
      await tx.payment.update({ where: { id: payment.id }, data: { status: paymentStatus, provider: "payhere", ...(txRef ? { transactionRef: txRef } : {}) } });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          field: "paymentStatus",
          previous: order.paymentStatus,
          next: paymentStatus,
          reason: `PayHere automatic IPN (status_code=${statusCode}${methodLabel ? `, method=${methodLabel}` : ""})`,
        },
      });
      if (paymentStatus === "PAID") {
        const customer = await tx.customer.upsert({
          where: { email: order.email },
          update: { firstName: order.firstName, lastName: order.lastName, phoneE164: order.phoneE164 },
          create: { email: order.email, firstName: order.firstName, lastName: order.lastName, phoneE164: order.phoneE164 },
        });
        ipnPaidCustomerId = customer.id;
        ipnCustomerNeedsActivation = !customer.passwordHash;
        await tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus,
            customerId: customer.id,
            ...(order.serviceStatus === "PENDING" ? { serviceStatus: "PROCESSING" } : {}),
          },
        });
      } else {
        await tx.order.update({ where: { id: order.id }, data: { paymentStatus } });
      }
    });

    if (paymentStatus === "PAID") {
      const ipnActivationToken =
        ipnCustomerNeedsActivation && ipnPaidCustomerId
          ? await createActivationToken(ipnPaidCustomerId).catch(() => undefined)
          : undefined;

      // Best-effort automatic confirmation email if SMTP is configured
      const portalUrl = ipnActivationToken
        ? `${url.origin}/account?activate=${encodeURIComponent(ipnActivationToken)}&order=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.email)}`
        : `${url.origin}/account?order=${encodeURIComponent(order.orderNumber)}`;
      const paidEmail = renderPaymentConfirmationEmail({
        firstName: order.firstName,
        orderNumber: order.orderNumber,
        serviceName: order.items[0]?.serviceName ?? "Service",
        amountLabel: `${order.currency} ${order.total.toFixed(2)}`,
        statusLabel: "PAID",
        ctaLabel: ipnActivationToken ? "Set Password & Open Order" : "Open Order & Chat",
        portalUrl,
        body: `Hi ${order.firstName},\n\nWe have automatically confirmed your PayHere payment of ${order.currency} ${order.total.toFixed(2)} for ${order.items[0]?.serviceName ?? "your service"} (Order ${order.orderNumber}${txRef ? `, Ref: ${txRef}` : ""}).\n\nOur team has started processing your order and you can message us directly inside your client portal.`,
      });
      sendSmtpEmail({
        to: order.email,
        subject: paidEmail.subject,
        text: paidEmail.text,
        html: paidEmail.html,
        orderId: order.id,
        kind: "ORDER_PAID_AUTO",
      }).catch(() => {});
    }

    return new Response("1");
  }
  return null;
}

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

function verifySameOriginForMutation(request: Request): Response | null {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return null;
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/admin/") && !url.pathname.startsWith("/api/account/")) {
    return null;
  }
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.host.toLowerCase() !== host.toLowerCase()) {
      return Response.json({ error: "Cross-origin request blocked." }, { status: 403 });
    }
  } catch {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }
  return null;
}

function applySecurityHeaders(request: Request, response: Response): Response {
  const headers = new Headers(response.headers);
  const url = new URL(request.url);

  headers.set("x-content-type-options", "nosniff");
  headers.set("x-frame-options", "DENY");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set("permissions-policy", "camera=(), microphone=(), geolocation=(), payment=(self)");
  if (!headers.has("content-security-policy")) {
    headers.set(
      "content-security-policy",
      "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self' https://www.payhere.lk https://sandbox.payhere.lk;",
    );
  }
  if (isHttpsRequest(request)) {
    headers.set("strict-transport-security", "max-age=31536000; includeSubDomains");
  }
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/adminpp") ||
    url.pathname.startsWith("/account")
  ) {
    headers.set("cache-control", "no-store, private");
    headers.set("x-robots-tag", "noindex, nofollow");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const csrfBlocked = verifySameOriginForMutation(request);
      if (csrfBlocked) return applySecurityHeaders(request, csrfBlocked);

      const apiResponse = await api(request);
      if (apiResponse) return applySecurityHeaders(request, apiResponse);
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return applySecurityHeaders(request, normalized);
    } catch (error) {
      console.error(error);
      return applySecurityHeaders(
        request,
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
      );
    }
  },
};
