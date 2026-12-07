import { parsePhoneNumberFromString } from "libphonenumber-js";
import { getCountryName } from "./countries";
import { validateStrongPassword } from "./password-policy";
import { z } from "zod";
import { prisma } from "./db.server";
import {
  buildCustomerSessionCookie,
  clearCustomerSessionCookie,
  consumeActivationTokenAndSetPassword,
  consumePasswordResetToken,
  createActivationToken,
  createCustomerSession,
  createPasswordResetToken,
  destroyCustomerSession,
  getCustomerFromRequest,
  hashPassword,
  inspectActivationToken,
  inspectPasswordResetToken,
  verifyPassword,
} from "./customer-auth.server";
import { createOrderStatusToken, createPayHerePayment } from "./payhere.server";
import { checkAuthRateLimit, validateUniqueBankSlipReference } from "./antifraud.server";
import {
  countUnreadMessages,
  getOrderChatReadState,
  getPaymentMethodsConfig,
  markOrderChatRead,
  sendSmtpEmail,
} from "./store-config.server";
import { EMAIL_SITE_URL } from "./email-config";
import {
  renderEmailVerificationEmail,
  renderPasswordChangedEmail,
  renderPasswordResetEmail,
  renderRegistrationConfirmationEmail,
  renderWelcomeEmail,
} from "./email-template";

const strongPasswordSchema = z.string().superRefine((val, ctx) => {
  const err = validateStrongPassword(val);
  if (err) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: err });
  }
});

const registerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(100),
  lastName: z.string().trim().min(1, "Last name is required.").max(100),
  country: z.string().trim().length(2).default("LK"),
  phone: z.string().trim().min(6, "Enter a valid phone number.").max(32),
  email: z.string().trim().email("Enter a valid email address.").max(320),
  password: strongPasswordSchema,
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(320),
  password: z.string().min(1, "Password is required.").max(128),
});

const profileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(100),
  lastName: z.string().trim().min(1, "Last name is required.").max(100),
  phone: z.string().trim().min(6, "Enter a valid phone number.").max(32),
  countryCode: z.string().trim().length(2).default("LK"),
  address1: z.string().trim().max(255).optional().default(""),
  address2: z.string().trim().max(255).optional().default(""),
  city: z.string().trim().max(100).optional().default(""),
  state: z.string().trim().max(100).optional().default(""),
  postalCode: z.string().trim().max(32).optional().default(""),
});

async function linkGuestOrders(customerId: string, email: string) {
  await prisma.order.updateMany({
    where: { email: email.toLowerCase(), customerId: null },
    data: { customerId },
  });
}

export async function buildCustomerDashboardPayload(customerId: string) {
  const [customer, paymentMethods, readState] = await Promise.all([
    prisma.customer.findUnique({
      where: { id: customerId },
      include: { profile: true },
    }),
    getPaymentMethodsConfig(),
    getOrderChatReadState(),
  ]);

  if (!customer) return null;

  const orders = await prisma.order.findMany({
    where: {
      OR: [{ customerId: customer.id }, { email: customer.email.toLowerCase() }],
    },
    include: {
      items: {
        include: {
          service: { select: { slug: true } },
        },
      },
      payments: { orderBy: { createdAt: "desc" } },
      statusHistory: { orderBy: { createdAt: "desc" }, take: 12 },
      messages: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  const activeOrders = orders.filter((o) =>
    ["PENDING", "PROCESSING", "IN_PROGRESS"].includes(o.serviceStatus),
  ).length;
  const completedOrders = orders.filter((o) => o.serviceStatus === "COMPLETED").length;
  const pendingPaymentOrders = orders.filter(
    (o) => o.paymentStatus === "PENDING" || o.paymentStatus === "FAILED",
  ).length;

  const paidByCurrency: Record<string, number> = {};
  for (const o of orders) {
    if (o.paymentStatus === "PAID") {
      paidByCurrency[o.currency] = (paidByCurrency[o.currency] ?? 0) + Number(o.total.toString());
    }
  }

  const serializedOrders = orders.map((o) => {
      const latestPayment = o.payments[0];
      const billing = (o.billingJson ?? {}) as {
        country?: string;
        address1?: string;
        address2?: string;
        city?: string;
        state?: string;
        postalCode?: string;
        coupon?: { code: string; discount: number };
        paymentMethod?: string;
      };
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        statusToken: createOrderStatusToken(o.orderNumber, o.email),
        serviceName: o.items[0]?.serviceName ?? "Service",
        serviceSlug: o.items[0]?.service?.slug ?? "",
        categoryName: o.items[0]?.categoryName ?? "",
        subtotal: Number(o.subtotal.toString()),
        total: Number(o.total.toString()),
        currency: o.currency,
        paymentStatus: o.paymentStatus,
        serviceStatus: o.serviceStatus,
        provider: latestPayment?.provider ?? billing.paymentMethod ?? "payhere",
        transactionRef: latestPayment?.transactionRef ?? null,
        coupon: billing.coupon ?? null,
        billingAddress: {
          country: billing.country ?? "LK",
          address1: billing.address1 ?? "",
          address2: billing.address2 ?? "",
          city: billing.city ?? "",
          state: billing.state ?? "",
          postalCode: billing.postalCode ?? "",
        },
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString(),
        unreadAdminMessages: countUnreadMessages(o.messages, "CUSTOMER", readState.customer[o.id]),
        statusHistory: o.statusHistory.map((h) => ({
          id: h.id,
          field: h.field,
          previous: h.previous,
          next: h.next,
          reason: h.reason,
          createdAt: h.createdAt.toISOString(),
        })),
        messages: o.messages.map((m) => ({
          id: m.id,
          senderRole: m.senderRole,
          senderName: m.senderName,
          body: m.body,
          createdAt: m.createdAt.toISOString(),
        })),
      };
    });

  const unreadMessagesTotal = serializedOrders.reduce((sum, o) => sum + o.unreadAdminMessages, 0);

  return {
    customer: {
      id: customer.id,
      email: customer.email,
      firstName: customer.firstName,
      lastName: customer.lastName,
      phoneE164: customer.phoneE164 ?? "",
      role: customer.role,
      createdAt: customer.createdAt.toISOString(),
    },
    profile: {
      countryCode: customer.profile?.countryCode ?? "LK",
      address1: customer.profile?.address1 ?? "",
      address2: customer.profile?.address2 ?? "",
      city: customer.profile?.city ?? "",
      state: customer.profile?.state ?? "",
      postalCode: customer.profile?.postalCode ?? "",
    },
    summary: {
      totalOrders: orders.length,
      activeOrders,
      completedOrders,
      pendingPaymentOrders,
      paidByCurrency,
      unreadMessagesTotal,
    },
    paymentMethods: {
      payhere: {
        enabled: paymentMethods.payhere.enabled,
        label: paymentMethods.payhere.label,
      },
      bankTransfer: paymentMethods.bankTransfer,
    },
    orders: serializedOrders,
  };
}

export async function handleCustomerAccountApi(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (!path.startsWith("/api/account")) return null;

  if (path === "/api/account/me" && method === "GET") {
    const auth = await getCustomerFromRequest(request);
    if (!auth) return Response.json({ authenticated: false }, { status: 401 });
    const payload = await buildCustomerDashboardPayload(auth.id);
    if (!payload) return Response.json({ authenticated: false }, { status: 401 });
    return Response.json({ authenticated: true, ...payload });
  }

  if (path === "/api/account/activation-status" && method === "GET") {
    const token = url.searchParams.get("token") ?? "";
    if (!token || token.length < 16) {
      return Response.json({ valid: false, error: "Invalid activation token." }, { status: 400 });
    }
    const record = await inspectActivationToken(token);
    if (!record) {
      return Response.json(
        { valid: false, error: "This activation link is expired or has already been used." },
        { status: 404 },
      );
    }
    return Response.json({
      valid: true,
      email: record.customer.email,
      firstName: record.customer.firstName,
      lastName: record.customer.lastName,
      hasPassword: Boolean(record.customer.passwordHash),
    });
  }

  if (path === "/api/account/activate" && method === "POST") {
    const rate = checkAuthRateLimit({ request, scope: "customer_activate", maxAttempts: 10 });
    if (!rate.allowed) return Response.json({ error: rate.error }, { status: 429 });
    const schema = z.object({
      token: z.string().min(16).max(128),
      password: strongPasswordSchema,
    });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Provide a valid activation link and strong password (8-12 chars, upper, lower, number)." },
        { status: 400 },
      );
    }
    const result = await consumeActivationTokenAndSetPassword({
      rawToken: parsed.data.token,
      password: parsed.data.password,
    });
    if (!result.ok) {
      return Response.json({ error: result.error }, { status: 400 });
    }
    await linkGuestOrders(result.customer.id, result.customer.email);
    const publicOrigin =
      url.hostname === "127.0.0.1" || url.hostname === "0.0.0.0" ? EMAIL_SITE_URL : url.origin;
    const regEmail = renderRegistrationConfirmationEmail({
      firstName: result.customer.firstName,
      email: result.customer.email,
      portalUrl: `${publicOrigin}/account`,
    });
    sendSmtpEmail({
      to: result.customer.email,
      subject: regEmail.subject,
      text: regEmail.text,
      html: regEmail.html,
      kind: "ACCOUNT_ACTIVATED",
    }).catch(() => {});
    const sessionToken = await createCustomerSession(result.customer.id);
    const payload = await buildCustomerDashboardPayload(result.customer.id);
    return new Response(JSON.stringify({ authenticated: true, ...payload }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "set-cookie": buildCustomerSessionCookie(sessionToken, request),
      },
    });
  }

  if (path === "/api/account/forgot-password" && method === "POST") {
    const rate = checkAuthRateLimit({ request, scope: "customer_forgot_pw", maxAttempts: 6 });
    if (!rate.allowed) return Response.json({ error: rate.error }, { status: 429 });
    const schema = z.object({ email: z.string().trim().email("Enter a valid email address.").max(320) });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Enter a valid email address." },
        { status: 400 },
      );
    }
    const normalizedEmail = parsed.data.email.toLowerCase();
    const customer = await prisma.customer.findUnique({ where: { email: normalizedEmail } });

    if (customer) {
      const { rawToken, rateLimited } = await createPasswordResetToken(customer.id);
      if (!rateLimited && rawToken) {
        const resetUrl = `${EMAIL_SITE_URL}/account?reset=${encodeURIComponent(rawToken)}&email=${encodeURIComponent(normalizedEmail)}`;
        const resetEmail = renderPasswordResetEmail({
          firstName: customer.firstName,
          resetUrl,
        });
        sendSmtpEmail({
          to: normalizedEmail,
          subject: resetEmail.subject,
          text: resetEmail.text,
          html: resetEmail.html,
          kind: "PASSWORD_RESET",
        }).catch(() => {});
      }
    }

    // Uniform response prevents email account enumeration
    return Response.json({
      ok: true,
      message: "If an account exists for that email address, we’ve sent a password reset link.",
    });
  }

  if (path === "/api/account/reset-status" && method === "GET") {
    const token = url.searchParams.get("token") ?? "";
    if (!token || token.length < 16) {
      return Response.json({ valid: false, error: "Invalid reset link." }, { status: 400 });
    }
    const record = await inspectPasswordResetToken(token);
    if (!record) {
      return Response.json(
        { valid: false, error: "This password reset link is expired or has already been used." },
        { status: 404 },
      );
    }
    return Response.json({
      valid: true,
      email: record.customer.email,
      firstName: record.customer.firstName,
      lastName: record.customer.lastName,
    });
  }

  if (path === "/api/account/reset-password" && method === "POST") {
    const rate = checkAuthRateLimit({ request, scope: "customer_reset_pw", maxAttempts: 10 });
    if (!rate.allowed) return Response.json({ error: rate.error }, { status: 429 });
    const schema = z.object({
      token: z.string().min(16).max(128),
      password: strongPasswordSchema,
    });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Provide a valid reset link and strong password (8-12 chars, upper, lower, number)." },
        { status: 400 },
      );
    }
    const result = await consumePasswordResetToken({
      rawToken: parsed.data.token,
      password: parsed.data.password,
    });
    if (!result.ok) {
      return Response.json({ error: result.error }, { status: 400 });
    }
    await linkGuestOrders(result.customer.id, result.customer.email);
    const publicOrigin =
      url.hostname === "127.0.0.1" || url.hostname === "0.0.0.0" ? EMAIL_SITE_URL : url.origin;
    const changedEmail = renderPasswordChangedEmail({
      firstName: result.customer.firstName,
      portalUrl: `${publicOrigin}/account`,
    });
    sendSmtpEmail({
      to: result.customer.email,
      subject: changedEmail.subject,
      text: changedEmail.text,
      html: changedEmail.html,
      kind: "PASSWORD_CHANGED",
    }).catch(() => {});
    const sessionToken = await createCustomerSession(result.customer.id);
    const payload = await buildCustomerDashboardPayload(result.customer.id);
    return new Response(JSON.stringify({ authenticated: true, ...payload }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "set-cookie": buildCustomerSessionCookie(sessionToken, request),
      },
    });
  }

  if (path === "/api/account/register" && method === "POST") {
    const rate = checkAuthRateLimit({ request, scope: "customer_register", maxAttempts: 10 });
    if (!rate.allowed) return Response.json({ error: rate.error }, { status: 429 });
    const parsed = registerSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Please check your registration details." },
        { status: 400 },
      );
    }
    const { firstName, lastName, country, phone, email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase();
    const parsedPhone = parsePhoneNumberFromString(phone, country as never);
    if (!parsedPhone?.isValid()) {
      return Response.json({ error: "Please enter a valid phone number for the selected country." }, { status: 400 });
    }

    const existing = await prisma.customer.findUnique({ where: { email: normalizedEmail } });
    if (existing?.passwordHash) {
      return Response.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 },
      );
    }

    // Security: never allow unauthenticated registration to directly claim an
    // existing unactivated guest customer record and immediately view prior orders.
    // Send a signed activation link to the email owner instead.
    if (existing && !existing.passwordHash) {
      const activationToken = await createActivationToken(existing.id);
      const verifyUrl = `${EMAIL_SITE_URL}/account?activate=${encodeURIComponent(activationToken)}&email=${encodeURIComponent(normalizedEmail)}`;
      const verifyEmail = renderEmailVerificationEmail({
        firstName: existing.firstName || firstName,
        verifyUrl,
      });
      sendSmtpEmail({
        to: normalizedEmail,
        subject: verifyEmail.subject,
        text: verifyEmail.text,
        html: verifyEmail.html,
        kind: "ACCOUNT_ACTIVATION_VERIFY",
      }).catch(() => {});

      return Response.json(
        {
          error:
            "We found an existing order history for this email. For your security, we sent a verification link to your inbox so you can safely set your password.",
        },
        { status: 202 },
      );
    }

    const passwordHash = await hashPassword(password);
    const customer = await prisma.customer.create({
      data: {
        email: normalizedEmail,
        firstName,
        lastName,
        phoneE164: parsedPhone.number,
        passwordHash,
        role: "CUSTOMER",
        profile: {
          create: { countryCode: country },
        },
      },
    });

    await linkGuestOrders(customer.id, normalizedEmail);
    const token = await createCustomerSession(customer.id);
    const payload = await buildCustomerDashboardPayload(customer.id);

    const welcomeEmail = renderWelcomeEmail({
      firstName,
      portalUrl: `${url.hostname === "127.0.0.1" || url.hostname === "0.0.0.0" ? EMAIL_SITE_URL : url.origin}/account`,
    });
    sendSmtpEmail({
      to: normalizedEmail,
      subject: welcomeEmail.subject,
      text: welcomeEmail.text,
      html: welcomeEmail.html,
      kind: "CUSTOMER_WELCOME",
    }).catch(() => {});

    return new Response(JSON.stringify({ authenticated: true, ...payload }), {
      status: 201,
      headers: {
        "content-type": "application/json",
        "set-cookie": buildCustomerSessionCookie(token, request),
      },
    });
  }

  if (path === "/api/account/login" && method === "POST") {
    const ipRate = checkAuthRateLimit({ request, scope: "customer_login_ip", maxAttempts: 20 });
    if (!ipRate.allowed) return Response.json({ error: ipRate.error }, { status: 429 });
    const parsed = loginSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Please enter your email and password." },
        { status: 400 },
      );
    }
    const normalizedEmail = parsed.data.email.toLowerCase();
    const acctRate = checkAuthRateLimit({
      request,
      scope: "customer_login_acct",
      identifier: normalizedEmail,
      maxAttempts: 12,
    });
    if (!acctRate.allowed) return Response.json({ error: acctRate.error }, { status: 429 });
    const customer = await prisma.customer.findUnique({ where: { email: normalizedEmail } });
    if (!customer || !customer.passwordHash) {
      return Response.json({ error: "Invalid email or password." }, { status: 401 });
    }
    const ok = await verifyPassword(parsed.data.password, customer.passwordHash);
    if (!ok) {
      return Response.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await linkGuestOrders(customer.id, normalizedEmail);
    const token = await createCustomerSession(customer.id);
    const payload = await buildCustomerDashboardPayload(customer.id);

    return new Response(JSON.stringify({ authenticated: true, ...payload }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "set-cookie": buildCustomerSessionCookie(token, request),
      },
    });
  }

  if (path === "/api/account/logout" && method === "POST") {
    await destroyCustomerSession(request);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "set-cookie": clearCustomerSessionCookie(request),
      },
    });
  }

  // Protected customer endpoints below
  const auth = await getCustomerFromRequest(request);
  if (!auth) {
    return Response.json({ error: "Please sign in to continue." }, { status: 401 });
  }

  if (path === "/api/account/profile" && method === "PATCH") {
    const parsed = profileSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Please check your profile fields." },
        { status: 400 },
      );
    }
    const data = parsed.data;
    const parsedPhone = parsePhoneNumberFromString(data.phone, data.countryCode as never);
    if (!parsedPhone?.isValid()) {
      return Response.json({ error: "Please enter a valid phone number." }, { status: 400 });
    }

    await prisma.customer.update({
      where: { id: auth.id },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phoneE164: parsedPhone.number,
        profile: {
          upsert: {
            create: {
              countryCode: data.countryCode,
              address1: data.address1,
              address2: data.address2,
              city: data.city,
              state: data.state,
              postalCode: data.postalCode,
            },
            update: {
              countryCode: data.countryCode,
              address1: data.address1,
              address2: data.address2,
              city: data.city,
              state: data.state,
              postalCode: data.postalCode,
            },
          },
        },
      },
    });

    const payload = await buildCustomerDashboardPayload(auth.id);
    return Response.json({ authenticated: true, ...payload });
  }

  if (path === "/api/account/orders/bank-reference" && method === "POST") {
    const schema = z.object({
      orderNumber: z.string().min(1).max(32),
      reference: z.string().trim().min(2, "Enter your bank slip / receipt reference.").max(128),
      note: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid deposit reference." },
        { status: 400 },
      );
    }
    const order = await prisma.order.findUnique({
      where: { orderNumber: parsed.data.orderNumber },
      include: { payments: { orderBy: { createdAt: "desc" } } },
    });
    if (!order || (order.customerId !== auth.id && order.email.toLowerCase() !== auth.email.toLowerCase())) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }
    if (order.paymentStatus === "PAID") {
      return Response.json({ error: "This order is already marked as paid." }, { status: 400 });
    }

    const slipGuard = await validateUniqueBankSlipReference({
      orderId: order.id,
      orderNumber: order.orderNumber,
      reference: parsed.data.reference,
    });
    if (!slipGuard.ok) {
      return Response.json({ error: slipGuard.error }, { status: 400 });
    }

    const payment = order.payments[0];
    await prisma.$transaction(async (tx) => {
      if (payment) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            provider: "bank_transfer",
            transactionRef: parsed.data.reference,
            status: "PENDING",
          },
        });
      }
      await tx.order.update({
        where: { id: order.id },
        data: { paymentStatus: "PENDING", customerId: auth.id },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          field: "paymentStatus",
          previous: order.paymentStatus,
          next: "PENDING",
          changedById: auth.id,
          reason: `Customer submitted bank transfer ref: ${parsed.data.reference}`,
        },
      });
      await tx.adminNote.create({
        data: {
          orderId: order.id,
          authorId: `${auth.firstName} ${auth.lastName} (Portal)`,
          body: `Submitted bank transfer ref: ${parsed.data.reference}${parsed.data.note ? ` — ${parsed.data.note}` : ""}`,
        },
      });
    });

    const payload = await buildCustomerDashboardPayload(auth.id);
    return Response.json({ authenticated: true, ...payload });
  }

  if (path === "/api/account/orders/payhere-retry" && method === "POST") {
    const schema = z.object({ orderNumber: z.string().min(1).max(32) });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Missing order number." }, { status: 400 });

    const order = await prisma.order.findUnique({
      where: { orderNumber: parsed.data.orderNumber },
      include: { items: true, payments: { orderBy: { createdAt: "desc" } } },
    });
    if (!order || (order.customerId !== auth.id && order.email.toLowerCase() !== auth.email.toLowerCase())) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }
    if (order.paymentStatus === "PAID") {
      return Response.json({ error: "This order is already paid." }, { status: 400 });
    }

    const paymentMethods = await getPaymentMethodsConfig();
    if (!paymentMethods.payhere.enabled) {
      return Response.json({ error: "PayHere checkout is currently disabled." }, { status: 400 });
    }

    const billing = (order.billingJson ?? {}) as { address1?: string; address2?: string; city?: string; country?: string };
    const payherePayload = createPayHerePayment({
      orderId: order.orderNumber,
      amount: order.total.toFixed(2),
      currency: order.currency as "LKR" | "USD",
      origin: url.origin,
    });

    return Response.json({
      orderNumber: order.orderNumber,
      statusToken: createOrderStatusToken(order.orderNumber, order.email),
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

  const orderMessagesMatch = path.match(/^\/api\/account\/orders\/([^/]+)\/messages$/);
  if (orderMessagesMatch?.[1]) {
    const orderNumber = decodeURIComponent(orderMessagesMatch[1]);
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!order || (order.customerId !== auth.id && order.email.toLowerCase() !== auth.email.toLowerCase())) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }

    if (method === "GET") {
      await markOrderChatRead("customer", order.id).catch(() => {});
      return Response.json({
        messages: order.messages.map((m) => ({
          id: m.id,
          senderRole: m.senderRole,
          senderName: m.senderName,
          body: m.body,
          createdAt: m.createdAt.toISOString(),
        })),
      });
    }

    if (method === "POST") {
      const schema = z.object({ body: z.string().trim().min(1, "Message cannot be empty.").max(2000) });
      const parsed = schema.safeParse(await request.json().catch(() => null));
      if (!parsed.success) {
        return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid message." }, { status: 400 });
      }
      const created = await prisma.orderMessage.create({
        data: {
          orderId: order.id,
          senderRole: "CUSTOMER",
          senderName: `${auth.firstName} ${auth.lastName}`.trim() || auth.email,
          body: parsed.data.body,
        },
      });
      await markOrderChatRead("customer", order.id).catch(() => {});
      const updated = await prisma.orderMessage.findMany({
        where: { orderId: order.id },
        orderBy: { createdAt: "asc" },
      });
      return Response.json(
        {
          message: {
            id: created.id,
            senderRole: created.senderRole,
            senderName: created.senderName,
            body: created.body,
            createdAt: created.createdAt.toISOString(),
          },
          messages: updated.map((m) => ({
            id: m.id,
            senderRole: m.senderRole,
            senderName: m.senderName,
            body: m.body,
            createdAt: m.createdAt.toISOString(),
          })),
        },
        { status: 201 },
      );
    }
  }

  return Response.json({ error: "Not found." }, { status: 404 });
}
