export type AdminUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
};

export type AdminOrderItem = {
  id: string;
  serviceId: string;
  serviceName: string;
  categoryName: string;
  unitPrice: number;
  quantity: number;
};

export type AdminOrderPayment = {
  id: string;
  provider: string;
  transactionRef: string | null;
  status: string;
  amount: number;
  currency: string;
  createdAt: string;
};

export type AdminOrder = {
  id: string;
  orderNumber: string;
  customerId: string | null;
  email: string;
  firstName: string;
  lastName: string;
  phoneE164: string;
  billingJson: {
    city?: string;
    state?: string;
    country?: string;
    address1?: string;
    address2?: string;
    postalCode?: string;
    paymentMethod?: string;
    coupon?: { code: string; discount: number };
    risk?: {
      score: number;
      level: "LOW" | "MEDIUM" | "HIGH";
      flags: string[];
      clientIp?: string;
      evaluatedAt?: string;
    };
    termsAcceptance?: {
      accepted: boolean;
      acceptedAt: string;
      consentText: string;
      policyVersion: string;
      termsPolicySha256: string;
      refundPolicySha256: string;
      ipAddress: string;
      userAgent: string;
    };
  };
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  paymentStatus: string;
  serviceStatus: string;
  createdAt: string;
  updatedAt: string;
  items: AdminOrderItem[];
  payments: AdminOrderPayment[];
  statusHistory: Array<{
    id: string;
    field: string;
    previous: string | null;
    next: string;
    reason: string | null;
    createdAt: string;
  }>;
  notes: Array<{
    id: string;
    authorId: string;
    body: string;
    createdAt: string;
  }>;
  messages?: Array<{
    id: string;
    senderRole: "CUSTOMER" | "ADMIN";
    senderName: string;
    body: string;
    createdAt: string;
  }>;
  unreadClientMessages?: number;
};

export type AdminService = {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  price: number;
  currency: string;
  deliveryEstimate: string;
  isActive: boolean;
  orderCount: number;
  buttonMode: "CHECKOUT" | "CONTACT_FIRST" | "BOTH";
  primaryLabel: string;
  secondaryLabel: string;
  contactNote: string;
  tags: string[];
  dark: boolean;
  sortOrder: number;
};

export type AdminCoupon = {
  id: string;
  code: string;
  discountType: "FIXED" | "PERCENTAGE";
  amount: number;
  currency: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  maxRedemptions: number | null;
  redemptionCount: number;
  isActive: boolean;
  createdAt: string;
};

export type AdminCampaign = {
  id: string;
  name: string;
  headline: string;
  badge: string;
  couponCode: string;
  targetSlug: string;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
};

export type AdminCustomer = {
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
};

export type SmtpConfigMasked = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  hasPassword: boolean;
  fromName: string;
  fromEmail: string;
  replyTo: string;
};

export type EmailLogItem = {
  id: string;
  orderId: string | null;
  recipient: string;
  kind: string;
  status: string;
  attempts: number;
  sentAt: string | null;
  createdAt: string;
};

export type PaymentMethodsData = {
  config: {
    payhere: { enabled: boolean; label: string; description: string };
    bankTransfer: {
      enabled: boolean;
      label: string;
      bankName: string;
      accountName: string;
      accountNumber: string;
      branch: string;
      instructions: string;
    };
    consultationInvoice: { enabled: boolean; label: string; instructions: string };
  };
  payhereConfigured: boolean;
  payhereSandbox: boolean;
  payments: Array<{
    id: string;
    orderId: string;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    provider: string;
    transactionRef: string | null;
    status: string;
    amount: number;
    currency: string;
    createdAt: string;
  }>;
};

export type OverviewData = {
  kpis: {
    paidRevenue: number;
    pendingRevenue: number;
    refundedAmount: number;
    totalOrders: number;
    paidOrdersCount: number;
    conversionRate: number;
    averageOrderValue: number;
    uniqueCustomers: number;
    activeServices: number;
    activeCoupons: number;
    activeCampaigns: number;
  };
  revenueSeries: Array<{ date: string; paid: number; pending: number; orders: number }>;
  serviceBreakdown: Array<{ name: string; paid: number; pending: number; count: number }>;
  providerBreakdown: Array<{ provider: string; paid: number; pending: number; count: number }>;
  recentOrders: AdminOrder[];
  recentEmails: EmailLogItem[];
};

export function formatMoney(amount: number, currency = "LKR") {
  return `${currency} ${Math.round(amount).toLocaleString("en-LK")}`;
}

export function statusPillClass(status: string): string {
  switch (status) {
    case "PAID":
    case "COMPLETED":
    case "SENT":
      return "bg-emerald-500/10 text-emerald-700 border-emerald-600/20";
    case "IN_PROGRESS":
    case "PROCESSING":
      return "bg-sky-500/10 text-sky-700 border-sky-600/20";
    case "PENDING":
    case "REFUND_REQUESTED":
      return "bg-amber-500/10 text-amber-800 border-amber-600/20";
    case "FAILED":
    case "CANCELLED":
    case "REFUNDED":
    case "PARTIALLY_REFUNDED":
      return "bg-rose-500/10 text-rose-700 border-rose-600/20";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}
