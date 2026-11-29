import { randomBytes } from "node:crypto";
import { prisma } from "./db.server";
import {
  buildCookieString,
  createDbSession,
  destroyDbSession,
  hashPassword,
  hashSessionToken,
  parseCookieHeader,
  verifyPassword,
} from "./admin-auth.server";

const CUSTOMER_SESSION_COOKIE = "nl_customer_session";
const ACTIVATION_TTL_HOURS = 48;

export { hashPassword, verifyPassword };

export async function createActivationToken(customerId: string): Promise<string> {
  const rawToken = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + ACTIVATION_TTL_HOURS * 60 * 60 * 1000);
  await prisma.accountActivationToken.create({
    data: {
      customerId,
      tokenHash: hashSessionToken(rawToken),
      expiresAt,
    },
  });
  return rawToken;
}

export async function inspectActivationToken(rawToken: string) {
  const tokenHash = hashSessionToken(rawToken.trim());
  const record = await prisma.accountActivationToken.findUnique({
    where: { tokenHash },
    include: { customer: true },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return null;
  }
  return record;
}

export async function consumeActivationTokenAndSetPassword(params: {
  rawToken: string;
  password: string;
}) {
  const tokenHash = hashSessionToken(params.rawToken.trim());
  const record = await prisma.accountActivationToken.findUnique({
    where: { tokenHash },
    include: { customer: true },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { ok: false as const, error: "Activation link has expired or already been used." };
  }

  const passwordHash = await hashPassword(params.password);
  const customer = await prisma.$transaction(async (tx) => {
    await tx.accountActivationToken.updateMany({
      where: { customerId: record.customerId, usedAt: null },
      data: { usedAt: new Date() },
    });
    return tx.customer.update({
      where: { id: record.customerId },
      data: { passwordHash },
    });
  });

  return { ok: true as const, customer };
}

export async function createPasswordResetToken(customerId: string): Promise<{ rawToken: string; rateLimited: boolean }> {
  // Cooldown 60s to prevent inbox flooding / email-bomb abuse
  const recent = await prisma.passwordResetToken.findFirst({
    where: {
      customerId,
      usedAt: null,
      expiresAt: { gt: new Date(Date.now() + 59 * 60 * 1000) },
    },
    select: { id: true },
  });
  if (recent) {
    return { rawToken: "", rateLimited: true };
  }

  const rawToken = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry
  await prisma.passwordResetToken.create({
    data: {
      customerId,
      tokenHash: hashSessionToken(rawToken),
      expiresAt,
    },
  });
  return { rawToken, rateLimited: false };
}

export async function inspectPasswordResetToken(rawToken: string) {
  const tokenHash = hashSessionToken(rawToken.trim());
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { customer: true },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return null;
  }
  return record;
}

export async function consumePasswordResetToken(params: {
  rawToken: string;
  password: string;
}) {
  const tokenHash = hashSessionToken(params.rawToken.trim());
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { customer: true },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { ok: false as const, error: "Password reset link has expired or already been used." };
  }

  const passwordHash = await hashPassword(params.password);
  const customer = await prisma.$transaction(async (tx) => {
    await tx.passwordResetToken.updateMany({
      where: { customerId: record.customerId, usedAt: null },
      data: { usedAt: new Date() },
    });
    await tx.accountActivationToken.updateMany({
      where: { customerId: record.customerId, usedAt: null },
      data: { usedAt: new Date() },
    });
    // Revoke older sessions for security after a password reset
    await tx.customerSession.deleteMany({
      where: { customerId: record.customerId },
    });
    return tx.customer.update({
      where: { id: record.customerId },
      data: { passwordHash },
    });
  });

  return { ok: true as const, customer };
}

export function buildCustomerSessionCookie(token: string, request: Request): string {
  return buildCookieString(CUSTOMER_SESSION_COOKIE, token, request);
}

export function clearCustomerSessionCookie(request: Request): string {
  return buildCookieString(CUSTOMER_SESSION_COOKIE, "", request, 0);
}

export async function createCustomerSession(customerId: string): Promise<string> {
  return createDbSession(customerId);
}

export async function destroyCustomerSession(request: Request): Promise<void> {
  return destroyDbSession(request, CUSTOMER_SESSION_COOKIE);
}

export async function getCustomerFromRequest(request: Request) {
  const cookies = parseCookieHeader(request.headers.get("cookie"));
  const token = cookies[CUSTOMER_SESSION_COOKIE];
  if (!token) return null;

  const session = await prisma.customerSession.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    include: {
      customer: {
        include: { profile: true },
      },
    },
  });

  if (!session || session.expiresAt < new Date()) {
    return null;
  }

  return {
    id: session.customer.id,
    email: session.customer.email,
    firstName: session.customer.firstName,
    lastName: session.customer.lastName,
    phoneE164: session.customer.phoneE164,
    role: session.customer.role,
    createdAt: session.customer.createdAt,
    profile: session.customer.profile,
    sessionId: session.id,
  };
}
