import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

type PaymentInput = {
  orderId: string;
  amount: string;
  currency: "LKR" | "USD";
  origin?: string;
};

type NotificationInput = {
  orderId: string;
  amount: string;
  currency: string;
  merchantId: string;
  statusCode: string;
  signature: string;
};

function md5(value: string) {
  return createHash("md5").update(value, "utf8").digest("hex").toUpperCase();
}

const EPHEMERAL_DEV_SECRET = randomBytes(32).toString("hex");

function getTokenSecret(): string {
  const configured =
    process.env["SESSION_SECRET"]?.trim() ||
    process.env["PAYHERE_MERCHANT_SECRET"]?.trim() ||
    process.env["DATABASE_URL"]?.trim();
  if (configured) return configured;
  if (process.env["NODE_ENV"] === "production") {
    throw new Error("SESSION_SECRET or PAYHERE_MERCHANT_SECRET must be configured in production.");
  }
  return EPHEMERAL_DEV_SECRET;
}

export function createOrderStatusToken(orderNumber: string, email: string): string {
  return createHmac("sha256", getTokenSecret())
    .update(`${orderNumber}:${email.toLowerCase()}`)
    .digest("hex");
}

export function verifyOrderStatusToken(orderNumber: string, email: string, token: string): boolean {
  const expected = createOrderStatusToken(orderNumber, email);
  return (
    token.length === expected.length &&
    timingSafeEqual(Buffer.from(token, "utf8"), Buffer.from(expected, "utf8"))
  );
}

function configuration(origin?: string) {
  const merchantId = process.env["PAYHERE_MERCHANT_ID"];
  const merchantSecret = process.env["PAYHERE_MERCHANT_SECRET"];
  const notifyUrl = process.env["PAYHERE_NOTIFY_URL"];
  if (!merchantId || !merchantSecret || !notifyUrl) throw new Error("PayHere is not configured.");
  const baseOrigin = origin || new URL(notifyUrl).origin;
  const defaultReturnUrl = new URL("/checkout", baseOrigin).toString();
  const defaultCancelUrl = new URL("/checkout", baseOrigin).toString();
  return {
    merchantId,
    merchantSecret,
    notifyUrl,
    returnUrl: process.env["PAYHERE_RETURN_URL"] ?? defaultReturnUrl,
    cancelUrl: process.env["PAYHERE_CANCEL_URL"] ?? defaultCancelUrl,
    sandbox: process.env["PAYHERE_SANDBOX"] === "true",
  };
}

/** Generates the SDK payload hash on the server; the merchant secret never reaches the browser. */
export function createPayHerePayment(input: PaymentInput) {
  const config = configuration(input.origin);
  const amount = Number(input.amount).toFixed(2);
  const secretHash = md5(config.merchantSecret);
  const returnUrlObj = new URL(config.returnUrl);
  returnUrlObj.searchParams.set("order", input.orderId);
  returnUrlObj.searchParams.set("payhere_status", "return");
  const cancelUrlObj = new URL(config.cancelUrl);
  cancelUrlObj.searchParams.set("order", input.orderId);
  cancelUrlObj.searchParams.set("payhere_status", "cancel");

  return {
    merchant_id: config.merchantId,
    notify_url: config.notifyUrl,
    return_url: returnUrlObj.toString(),
    cancel_url: cancelUrlObj.toString(),
    order_id: input.orderId,
    amount,
    currency: input.currency,
    hash: md5(`${config.merchantId}${input.orderId}${amount}${input.currency}${secretHash}`),
    sandbox: config.sandbox,
  };
}

/** Verifies PayHere's server-to-server notification before an order can be marked paid. */
export function isVerifiedPayHereNotification(input: NotificationInput) {
  const config = configuration();
  if (input.merchantId !== config.merchantId) return false;
  const expected = md5(
    `${input.merchantId}${input.orderId}${input.amount}${input.currency}${input.statusCode}${md5(config.merchantSecret)}`,
  );
  const received = input.signature.toUpperCase();
  return received.length === expected.length && timingSafeEqual(Buffer.from(received), Buffer.from(expected));
}
