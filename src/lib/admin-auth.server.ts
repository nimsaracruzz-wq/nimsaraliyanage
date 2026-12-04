import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "./db.server";

const ADMIN_SESSION_COOKIE = "nl_admin_session";
const SESSION_TTL_DAYS = 14;

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function parseCookieHeader(header: string | null): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(value);
    } catch {
      out[key] = value;
    }
  }
  return out;
}

export function isHttpsRequest(request: Request): boolean {
  try {
    const parsed = new URL(request.url);
    if (parsed.protocol === "https:") return true;
    const fwdProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
    if (fwdProto === "https") return true;
    const isLocalhost =
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "0.0.0.0" ||
      parsed.hostname === "::1";
    return process.env["NODE_ENV"] === "production" && !isLocalhost;
  } catch {
    return process.env["NODE_ENV"] === "production";
  }
}

export function buildCookieString(name: string, token: string, request: Request, maxAgeSeconds = SESSION_TTL_DAYS * 24 * 60 * 60): string {
  const isHttps = isHttpsRequest(request);
  return `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${isHttps ? "; Secure" : ""}`;
}

export function buildSessionCookie(token: string, request: Request): string {
  return buildCookieString(ADMIN_SESSION_COOKIE, token, request);
}

export function clearSessionCookie(request: Request): string {
  return buildCookieString(ADMIN_SESSION_COOKIE, "", request, 0);
}

export async function createDbSession(customerId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await prisma.customerSession.create({
    data: {
      customerId,
      tokenHash: hashSessionToken(token),
      expiresAt,
    },
  });
  return token;
}

export async function destroyDbSession(request: Request, cookieName: string): Promise<void> {
  const cookies = parseCookieHeader(request.headers.get("cookie"));
  const token = cookies[cookieName];
  if (!token) return;
  await prisma.customerSession.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
}

export async function hasAnyAdmin(): Promise<boolean> {
  const count = await prisma.customer.count({ where: { role: "ADMIN" } });
  return count > 0;
}

export async function getAdminFromRequest(request: Request) {
  const cookies = parseCookieHeader(request.headers.get("cookie"));
  const token = cookies[ADMIN_SESSION_COOKIE];
  if (!token) return null;

  const tokenHash = hashSessionToken(token);
  const session = await prisma.customerSession.findUnique({
    where: { tokenHash },
    include: { customer: true },
  });

  if (!session || session.expiresAt < new Date() || session.customer.role !== "ADMIN") {
    return null;
  }

  return {
    id: session.customer.id,
    email: session.customer.email,
    firstName: session.customer.firstName,
    lastName: session.customer.lastName,
    sessionId: session.id,
  };
}

export async function createAdminSession(customerId: string): Promise<string> {
  return createDbSession(customerId);
}

export async function destroyAdminSession(request: Request): Promise<void> {
  return destroyDbSession(request, ADMIN_SESSION_COOKIE);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
