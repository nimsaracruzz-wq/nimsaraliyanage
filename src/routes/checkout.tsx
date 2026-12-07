import { createFileRoute } from "@tanstack/react-router";
import { createSeoHead } from "@/lib/seo";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Nav, Footer, EMAIL, WHATSAPP } from "@/components/site";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Landmark,
  Loader2,
  MessageSquare,
  RefreshCw,
  Tag,
} from "lucide-react";

type CatalogService = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  price: number;
  currency: string;
  categoryName: string;
  buttonMode: "CHECKOUT" | "CONTACT_FIRST" | "BOTH";
  primaryLabel: string;
  secondaryLabel: string;
  contactNote: string;
};

type PaymentMethodsPublic = {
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

type PayHerePayload = {
  merchant_id: string;
  notify_url: string;
  return_url: string;
  cancel_url: string;
  order_id: string;
  amount: string;
  currency: string;
  hash: string;
  sandbox: boolean;
  items: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  custom_1: string;
};

type PayHereWindow = Window & {
  payhere?: {
    startPayment: (payment: PayHerePayload) => void;
    onCompleted?: (orderId: string) => void;
    onDismissed?: () => void;
    onError?: (error: string) => void;
  };
};

type PayHereSessionState = {
  orderNumber: string;
  statusToken: string;
  total: string;
  currency: string;
  payment: PayHerePayload;
  stage: "popup_open" | "verifying" | "paid" | "awaiting_webhook" | "failed" | "dismissed";
  errorMessage?: string;
  transactionRef?: string | null;
  accountStatus?: string;
  activationToken?: string;
};

const fallbackServices: CatalogService[] = [
  {
    id: "fallback-1",
    slug: "social-media-consultancy",
    name: "Social Media Consultancy",
    shortDescription: "Social media strategy, digital presence development, account security guidance and platform recovery support.",
    fullDescription: "Social media strategy, digital presence development, account security guidance and platform recovery support.",
    price: 18500,
    currency: "LKR",
    categoryName: "Digital Services",
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    contactNote: "",
  },
  {
    id: "fallback-2",
    slug: "web-app-development",
    name: "Web & App Development",
    shortDescription: "Modern websites, web applications, mobile solutions and custom e-commerce platforms.",
    fullDescription: "Modern websites, web applications, mobile solutions and custom e-commerce platforms.",
    price: 65000,
    currency: "LKR",
    categoryName: "Digital Services",
    buttonMode: "CONTACT_FIRST",
    primaryLabel: "Contact before placing",
    secondaryLabel: "WhatsApp scope",
    contactNote: "Custom scope & timeline — please contact Nimsara before placing an order.",
  },
  {
    id: "fallback-3",
    slug: "digital-marketing",
    name: "Digital Marketing",
    shortDescription: "Search engine optimization, search engine marketing, content strategy and online brand growth.",
    fullDescription: "Search engine optimization, search engine marketing, content strategy and online brand growth.",
    price: 24500,
    currency: "LKR",
    categoryName: "Digital Services",
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    contactNote: "",
  },
  {
    id: "fallback-4",
    slug: "branding-creative-strategy",
    name: "Branding & Creative Strategy",
    shortDescription: "Brand positioning, visual identity, creative direction and digital communication.",
    fullDescription: "Brand positioning, visual identity, creative direction and digital communication.",
    price: 32000,
    currency: "LKR",
    categoryName: "Digital Services",
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    contactNote: "",
  },
  {
    id: "fallback-5",
    slug: "e-commerce-consulting",
    name: "E-Commerce Consulting",
    shortDescription: "Online business development, e-commerce strategy, store experiences and digital commerce solutions.",
    fullDescription: "Online business development, e-commerce strategy, store experiences and digital commerce solutions.",
    price: 20000,
    currency: "LKR",
    categoryName: "Digital Services",
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    contactNote: "",
  },
];

import {
  ALL_COUNTRIES,
  formatPhoneForCountry,
  getCountryByCode,
  getPhonePlaceholder,
  isValidCountryCode,
} from "@/lib/countries";

export const Route = createFileRoute("/checkout")({
  head: () =>
    createSeoHead({
      title: "Secure Checkout | Nimsara Liyanage",
      description: "Complete your selected service order.",
      noIndex: true,
    }),
  component: Checkout,
});

function Checkout() {
  const search = Route.useSearch() as {
    service?: string;
    coupon?: string;
    order?: string;
    payhere_status?: string;
  };
  const [catalogServices, setCatalogServices] = useState<CatalogService[]>(fallbackServices);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodsPublic>({
    payhere: { enabled: true, label: "PayHere Online Payment", description: "Visa, Mastercard, LankaQR & local bank cards" },
    bankTransfer: {
      enabled: true,
      label: "Direct Bank Transfer",
      bankName: "Commercial Bank of Ceylon",
      accountName: "Nimsara Liyanage",
      accountNumber: "",
      branch: "Negombo",
      instructions: "Transfer the total amount using your order number as the deposit reference.",
    },
    consultationInvoice: { enabled: false, label: "Book & Pay After Scope Call", instructions: "" },
  });
  const [catalogLoaded, setCatalogLoaded] = useState(false);

  const service = useMemo(
    () => catalogServices.find((entry) => entry.slug === search.service),
    [catalogServices, search.service],
  );

  const [country, setCountry] = useState("LK");
  const [notice, setNotice] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [payHereReady, setPayHereReady] = useState(false);
  const [payHereScriptError, setPayHereScriptError] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"payhere" | "bank_transfer" | "consultation_invoice">("payhere");

  const [couponInput, setCouponInput] = useState(search.coupon ?? "");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; total: number } | null>(null);
  const [couponError, setCouponError] = useState<string>();
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [payhereState, setPayhereState] = useState<PayHereSessionState | null>(null);
  const payhereStateRef = useRef<PayHereSessionState | null>(null);
  payhereStateRef.current = payhereState;

  const [manualConfirmation, setManualConfirmation] = useState<{
    orderNumber: string;
    statusToken: string;
    total: string;
    currency: string;
    mode: "bank_transfer" | "consultation_invoice";
    paymentStatus?: string;
    accountStatus?: string;
    activationToken?: string;
    instructions: {
      label: string;
      bankName?: string;
      branch?: string;
      accountName?: string;
      accountNumber?: string;
      instructions: string;
    };
  } | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [bankRefInput, setBankRefInput] = useState("");
  const [bankRefNote, setBankRefNote] = useState("");
  const [bankRefSaving, setBankRefSaving] = useState(false);
  const [bankRefSubmitted, setBankRefSubmitted] = useState<string | null>(null);
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [createAccountNow, setCreateAccountNow] = useState(false);
  const [accountPassword, setAccountPassword] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneValid, setPhoneValid] = useState<boolean | null>(null);
  const countryTouchedRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const input =
    "w-full rounded-2xl border border-input bg-background px-5 py-3.5 text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
  const selectedCountry = getCountryByCode(country);

  function handleCountryChange(nextCode: string) {
    countryTouchedRef.current = true;
    const upper = nextCode.toUpperCase();
    setCountry(upper);
    if (phoneInput.trim()) {
      const res = formatPhoneForCountry(phoneInput.replace(/^\+\d+\s*/, ""), upper);
      setPhoneInput(res.formatted);
      setPhoneValid(res.formatted ? res.isValid : null);
    }
  }

  function handlePhoneChange(rawValue: string) {
    const res = formatPhoneForCountry(rawValue, selectedCountry.code);
    if (res.detectedCountry && res.detectedCountry !== selectedCountry.code) {
      countryTouchedRef.current = true;
      setCountry(res.detectedCountry);
    }
    setPhoneInput(res.formatted);
    setPhoneValid(res.formatted ? res.isValid : null);
  }

  function copyValue(key: string, value: string) {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  useEffect(() => {
    fetch("/api/account/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.authenticated || !data?.customer) return;
        const c = data.customer as { firstName?: string; lastName?: string; email?: string; phoneE164?: string };
        const p = (data.profile ?? {}) as {
          countryCode?: string;
          address1?: string;
          address2?: string;
          city?: string;
          state?: string;
          postalCode?: string;
        };
        if (p.countryCode && isValidCountryCode(p.countryCode)) {
          countryTouchedRef.current = true;
          setCountry(p.countryCode.toUpperCase());
        }
        if (c.phoneE164) {
          const res = formatPhoneForCountry(c.phoneE164, p.countryCode || "LK");
          setPhoneInput(res.formatted);
          setPhoneValid(res.formatted ? res.isValid : null);
        }
        if (c.email) {
          setCheckoutEmail(c.email);
          setSignedInEmail(c.email);
        }
        const f = formRef.current;
        if (!f) return;
        const setIfEmpty = (name: string, val?: string) => {
          const el = f.elements.namedItem(name) as HTMLInputElement | null;
          if (el && !el.value && val) el.value = val;
        };
        setIfEmpty("firstName", c.firstName);
        setIfEmpty("lastName", c.lastName);
        setIfEmpty("email", c.email);
        setIfEmpty("address1", p.address1);
        setIfEmpty("address2", p.address2);
        setIfEmpty("city", p.city);
        setIfEmpty("state", p.state);
        setIfEmpty("postalCode", p.postalCode);
      })
      .catch(() => {});
  }, []);

  // Auto-detect visitor country & phone calling code from IP address
  useEffect(() => {
    fetch("/api/public/geo")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { countryCode?: string } | null) => {
        if (countryTouchedRef.current) return;
        if (data?.countryCode && isValidCountryCode(data.countryCode)) {
          setCountry(data.countryCode.toUpperCase());
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/public/catalog")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.services?.length) setCatalogServices(data.services);
        if (data?.paymentMethods) {
          setPaymentMethods(data.paymentMethods);
          if (data.paymentMethods.payhere?.enabled) setPaymentMethod("payhere");
          else if (data.paymentMethods.bankTransfer?.enabled) setPaymentMethod("bank_transfer");
          else if (data.paymentMethods.consultationInvoice?.enabled) setPaymentMethod("consultation_invoice");
        }
      })
      .catch(() => {})
      .finally(() => setCatalogLoaded(true));
  }, []);

  // Load PayHere SDK (official payhere.js with fallback to payhere-2.0.js)
  useEffect(() => {
    if (!paymentMethods.payhere.enabled) return;
    let cancelled = false;
    const loadScript = (src: string, onFail?: () => void) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => {
        if (!cancelled) {
          setPayHereReady(true);
          setPayHereScriptError(false);
        }
      };
      s.onerror = () => {
        if (onFail) onFail();
        else if (!cancelled) {
          setPayHereScriptError(true);
          setNotice("PayHere popup script could not load. You can still use Hosted PayHere Redirect or Direct Bank Transfer.");
        }
      };
      document.head.appendChild(s);
      return s;
    };

    const primary = loadScript("https://www.payhere.lk/lib/payhere.js", () => {
      loadScript("https://www.payhere.lk/lib/payhere-2.0.js");
    });

    return () => {
      cancelled = true;
      primary.remove();
    };
  }, [paymentMethods.payhere.enabled]);

  // Resume PayHere return/cancel state if redirected back via return_url/cancel_url
  useEffect(() => {
    if (!search.order) return;
    try {
      const raw = sessionStorage.getItem(`nl_ph_${search.order}`);
      if (!raw) return;
      const saved = JSON.parse(raw) as PayHereSessionState;
      if (search.payhere_status === "cancel") {
        setPayhereState({ ...saved, stage: "dismissed" });
      } else {
        setPayhereState({ ...saved, stage: "verifying" });
        pollOrderStatus(saved.orderNumber, saved.statusToken);
      }
    } catch {
      // ignore storage errors
    }
  }, [search.order, search.payhere_status]);

  async function reportPayHereEvent(
    orderNumber: string,
    statusToken: string,
    event: "completed_client" | "dismissed" | "error",
    errorMessage?: string,
  ) {
    await fetch("/api/checkout/payhere-event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderNumber, statusToken, event, errorMessage }),
    }).catch(() => {});
  }

  async function checkOrderStatusOnce(orderNumber: string, statusToken: string) {
    const res = await fetch(
      `/api/checkout/status?orderNumber=${encodeURIComponent(orderNumber)}&token=${encodeURIComponent(statusToken)}`,
    );
    if (!res.ok) return null;
    return (await res.json()) as {
      orderNumber: string;
      paymentStatus: string;
      serviceStatus: string;
      transactionRef: string | null;
      lastReason: string | null;
    };
  }

  async function pollOrderStatus(orderNumber: string, statusToken: string) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const status = await checkOrderStatusOnce(orderNumber, statusToken);
      if (status?.paymentStatus === "PAID") {
        setPayhereState((prev) =>
          prev ? { ...prev, stage: "paid", transactionRef: status.transactionRef } : prev,
        );
        return;
      }
      if (status?.paymentStatus === "FAILED") {
        setPayhereState((prev) =>
          prev
            ? {
                ...prev,
                stage: "failed",
                errorMessage: status.lastReason || "Payment failed during gateway verification.",
              }
            : prev,
        );
        return;
      }
      await new Promise((r) => setTimeout(r, 1800));
    }
    setPayhereState((prev) =>
      prev && prev.stage === "verifying" ? { ...prev, stage: "awaiting_webhook" } : prev,
    );
  }

  function launchPayHereSdk(session: PayHereSessionState) {
    const win = window as PayHereWindow;
    const ph = win.payhere;
    if (!ph) {
      setPayhereState({
        ...session,
        stage: "failed",
        errorMessage: "PayHere JS SDK is not loaded yet. Use Hosted PayHere Checkout or Direct Bank Transfer below.",
      });
      return;
    }

    try {
      sessionStorage.setItem(`nl_ph_${session.orderNumber}`, JSON.stringify(session));
    } catch {
      // ignore
    }

    ph.onCompleted = (completedOrderId: string) => {
      cleanupPayHereModal();
      const current = payhereStateRef.current ?? session;
      setPayhereState({ ...current, stage: "verifying" });
      reportPayHereEvent(completedOrderId || current.orderNumber, current.statusToken, "completed_client");
      pollOrderStatus(current.orderNumber, current.statusToken);
    };

    ph.onDismissed = () => {
      cleanupPayHereModal();
      const current = payhereStateRef.current ?? session;
      setPayhereState({ ...current, stage: "dismissed" });
      reportPayHereEvent(current.orderNumber, current.statusToken, "dismissed");
    };

    ph.onError = (error: string) => {
      cleanupPayHereModal();
      const current = payhereStateRef.current ?? session;
      const errText = String(error || "Payment failed");
      setPayhereState({ ...current, stage: "failed", errorMessage: errText });
      reportPayHereEvent(current.orderNumber, current.statusToken, "error", errText);
    };

    setPayhereState({ ...session, stage: "popup_open" });
    ph.startPayment(session.payment);
  }

  function submitHostedPayHerePost(payment: PayHerePayload) {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = payment.sandbox
      ? "https://sandbox.payhere.lk/pay/checkout"
      : "https://www.payhere.lk/pay/checkout";
    const fields: Record<string, string> = {
      merchant_id: payment.merchant_id,
      return_url: payment.return_url,
      cancel_url: payment.cancel_url,
      notify_url: payment.notify_url,
      order_id: payment.order_id,
      items: payment.items,
      currency: payment.currency,
      amount: payment.amount,
      first_name: payment.first_name,
      last_name: payment.last_name,
      email: payment.email,
      phone: payment.phone,
      address: payment.address,
      city: payment.city,
      country: payment.country,
      hash: payment.hash,
      custom_1: payment.custom_1,
    };
    for (const [k, v] of Object.entries(fields)) {
      const hidden = document.createElement("input");
      hidden.type = "hidden";
      hidden.name = k;
      hidden.value = v;
      form.appendChild(hidden);
    }
    document.body.appendChild(form);
    form.submit();
  }

  function cleanupPayHereModal() {
    document.querySelectorAll(".ph-backdrop, .ph-checkout-frame, .ph-loader").forEach((el) => {
      const parent = el.parentElement;
      if (parent && parent !== document.body && parent.id !== "root") {
        parent.remove();
      } else {
        el.remove();
      }
    });
    document
      .querySelectorAll('div[id*="payhere" i], div[id*="ph-" i], iframe[src*="payhere" i]')
      .forEach((el) => el.remove());
  }

  async function switchToBankTransfer(orderNumber: string, statusToken: string) {
    cleanupPayHereModal();
    setSubmitting(true);
    const res = await fetch("/api/checkout/switch-method", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderNumber, statusToken, paymentMethod: "bank_transfer" }),
    });
    const body = await res.json().catch(() => ({}));
    setSubmitting(false);
    if (!res.ok) {
      setNotice(body.error ?? "Could not switch to bank transfer.");
      return;
    }
    setPayhereState(null);
    setManualConfirmation(body);
  }

  async function submitBankReference(e: FormEvent) {
    e.preventDefault();
    if (!manualConfirmation || !bankRefInput.trim()) return;
    setBankRefSaving(true);
    const res = await fetch("/api/checkout/bank-reference", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        orderNumber: manualConfirmation.orderNumber,
        statusToken: manualConfirmation.statusToken,
        reference: bankRefInput.trim(),
        note: bankRefNote.trim() || undefined,
      }),
    });
    setBankRefSaving(false);
    if (res.ok) {
      setBankRefSubmitted(bankRefInput.trim());
    }
  }

  async function applyCoupon(codeOverride?: string) {
    if (!service) return;
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) {
      setAppliedCoupon(null);
      setCouponError(undefined);
      return;
    }
    setApplyingCoupon(true);
    setCouponError(undefined);
    const res = await fetch("/api/public/coupon-validate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, serviceSlug: service.slug }),
    });
    const body = await res.json().catch(() => ({}));
    setApplyingCoupon(false);
    if (!res.ok) {
      setAppliedCoupon(null);
      setCouponError(body.error ?? "Invalid coupon code.");
      return;
    }
    setAppliedCoupon({ code: body.code, discount: body.discount, total: body.total });
  }

  useEffect(() => {
    if (catalogLoaded && service && search.coupon && !appliedCoupon) {
      applyCoupon(search.coupon);
    }
  }, [catalogLoaded, service?.slug]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!service || payhereState?.stage === "popup_open") return;
    setSubmitting(true);
    setNotice(undefined);
    const form = new FormData(event.currentTarget);
    const emailStr = String(form.get("email") ?? "").trim();
    if (emailStr) setCheckoutEmail(emailStr);
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        service: service.slug,
        firstName: form.get("firstName"),
        lastName: form.get("lastName"),
        email: form.get("email"),
        phone: form.get("phone"),
        country,
        address1: form.get("address1"),
        address2: form.get("address2"),
        city: form.get("city"),
        state: form.get("state"),
        postalCode: form.get("postalCode"),
        couponCode: appliedCoupon?.code ?? undefined,
        paymentMethod,
        termsAccepted: form.get("termsAccepted") === "on",
        ...(createAccountNow && accountPassword.trim().length >= 8
          ? { accountPassword: accountPassword.trim() }
          : {}),
      }),
    });
    const body = await response.json().catch(() => ({}));
    setSubmitting(false);
    if (!response.ok) {
      setNotice(body.error ?? "We couldn't start checkout. Please try again.");
      return;
    }
    if (body.mode && body.mode !== "payhere") {
      setManualConfirmation(body);
      return;
    }

    const session: PayHereSessionState = {
      orderNumber: body.orderNumber,
      statusToken: body.statusToken,
      total: body.total,
      currency: body.currency,
      payment: body.payment,
      stage: "popup_open",
      ...(body.accountStatus ? { accountStatus: body.accountStatus } : {}),
      ...(body.activationToken ? { activationToken: body.activationToken } : {}),
    };

    if (payHereReady && (window as PayHereWindow).payhere) {
      launchPayHereSdk(session);
    } else {
      // Fallback cleanly to hosted POST or show fallback actions
      setPayhereState({
        ...session,
        stage: "failed",
        errorMessage: "PayHere popup SDK did not initialize. Click 'Open PayHere Hosted Checkout' or switch to Direct Bank Transfer.",
      });
    }
  }

  if (catalogLoaded && !service && !payhereState && !manualConfirmation) {
    return (
      <main className="min-h-screen bg-background text-foreground">
        <Nav />
        <section className="px-4 pb-24 pt-36 sm:px-6">
          <div className="mx-auto max-w-2xl rounded-[2rem] bg-card p-8 text-center shadow-soft sm:p-12">
            <p className="font-mono text-sm text-primary">CHECKOUT</p>
            <h1 className="mt-4 font-display text-5xl leading-none sm:text-7xl">
              Choose a <span className="italic text-primary">service</span> first.
            </h1>
            <p className="mt-6 text-muted-foreground">
              We could not find that service. Please return to the services section and make one selection.
            </p>
            <a className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground" href="/#services">
              View services
            </a>
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  if (service?.buttonMode === "CONTACT_FIRST") {
    return (
      <main className="min-h-screen bg-background text-foreground">
        <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
        <Nav />
        <section className="relative z-10 px-4 pb-24 pt-36 sm:px-6">
          <div className="mx-auto max-w-2xl rounded-[2rem] bg-card p-8 shadow-soft sm:p-12">
            <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 font-mono text-xs text-primary">
              CONSULTATION REQUIRED FIRST
            </span>
            <h1 className="mt-5 font-display text-4xl leading-[0.95] sm:text-6xl">
              Let’s scope <span className="italic text-primary">{service.name}</span> first.
            </h1>
            <p className="mt-5 text-muted-foreground">
              {service.contactNote ||
                "Because every project has custom requirements, timeline, and architecture, please message before placing an order."}
            </p>
            <div className="mt-6 rounded-2xl bg-muted/60 p-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Starting estimate</span>
                <span className="font-mono font-medium text-foreground">
                  {service.currency} {service.price.toLocaleString("en-LK")}
                </span>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi Nimsara, I'd like to discuss ${service.name} before placing an order.`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.02]"
              >
                <MessageSquare className="h-4 w-4" />
                Chat on WhatsApp
              </a>
              <a
                href={`mailto:${EMAIL}?subject=${encodeURIComponent(`Project Inquiry: ${service.name}`)}`}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-6 py-3.5 text-sm font-medium text-foreground hover:bg-muted"
              >
                Email Nimsara
              </a>
              <a href="/#services" className="inline-flex items-center px-4 py-3 text-sm text-muted-foreground hover:text-foreground">
                ← Back to services
              </a>
            </div>
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  // ON-PAGE PAYHERE STATUS / ERROR CATCH / AUTOMATIC CONFIRMATION VIEW
  if (payhereState && payhereState.stage !== "popup_open") {
    const isLocalhost =
      typeof window !== "undefined" &&
      (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
    const isUnauthorizedErr =
      (payhereState.errorMessage ?? "").toLowerCase().includes("unauthorized") ||
      (payhereState.errorMessage ?? "").toLowerCase().includes("domain");

    return (
      <main className="min-h-screen bg-background text-foreground">
        <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
        <Nav />
        <section className="relative z-10 px-4 pb-24 pt-36 sm:px-6">
          <div className="mx-auto max-w-2xl rounded-[2rem] border border-border bg-card p-8 shadow-soft sm:p-12">
            {payhereState.stage === "paid" ? (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <p className="mt-5 font-mono text-xs tracking-wider text-emerald-700">AUTOMATIC PAYMENT CONFIRMED</p>
                <h1 className="mt-2 font-display text-4xl sm:text-5xl">
                  Thank you — payment received.
                </h1>
                <p className="mt-4 text-sm text-muted-foreground">
                  Order <span className="font-mono font-semibold text-foreground">{payhereState.orderNumber}</span> for{" "}
                  <strong>{payhereState.payment.items}</strong> ({payhereState.currency}{" "}
                  {Number(payhereState.total).toLocaleString("en-LK")}) has been automatically verified via PayHere.
                  {payhereState.transactionRef && (
                    <>
                      {" "}
                      Transaction Ref: <span className="font-mono text-foreground">{payhereState.transactionRef}</span>.
                    </>
                  )}
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <a
                    href={`/account?order=${encodeURIComponent(payhereState.orderNumber)}${payhereState.payment.email ? `&email=${encodeURIComponent(payhereState.payment.email)}` : ""}${payhereState.activationToken ? `&activate=${encodeURIComponent(payhereState.activationToken)}` : ""}`}
                    className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground"
                  >
                    {payhereState.activationToken
                      ? "Set Password & Open Order Chat →"
                      : "Open in My Account & Order Chat →"}
                  </a>
                  <a href="/track-order" className="rounded-full border border-border px-6 py-3 text-sm font-medium">
                    Track order
                  </a>
                  <a href="/" className="rounded-full border border-border px-6 py-3 text-sm font-medium">
                    Return home
                  </a>
                </div>
              </>
            ) : payhereState.stage === "verifying" ? (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
                <p className="mt-5 font-mono text-xs tracking-wider text-primary">
                  VERIFYING PAYMENT
                </p>
                <h1 className="mt-2 font-display text-4xl sm:text-5xl">
                  Confirming with PayHere…
                </h1>
                <p className="mt-3 text-sm text-muted-foreground">
                  Order <span className="font-mono text-foreground">{payhereState.orderNumber}</span> ·{" "}
                  <span className="font-mono">
                    {payhereState.currency} {Number(payhereState.total).toLocaleString("en-LK")}
                  </span>
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    onClick={() => submitHostedPayHerePost(payhereState.payment)}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-5 py-2.5 text-xs font-medium hover:bg-muted"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Popup didn’t open? Use Hosted PayHere Page
                  </button>
                  {paymentMethods.bankTransfer.enabled && (
                    <button
                      disabled={submitting}
                      onClick={() => switchToBankTransfer(payhereState.orderNumber, payhereState.statusToken)}
                      className="rounded-full border border-border px-5 py-2.5 text-xs font-medium hover:bg-muted"
                    >
                      Switch to Direct Bank Transfer
                    </button>
                  )}
                </div>
              </>
            ) : payhereState.stage === "awaiting_webhook" ? (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-700">
                  <RefreshCw className="h-6 w-6" />
                </div>
                <p className="mt-5 font-mono text-xs tracking-wider text-amber-700">AWAITING SERVER IPN WEBHOOK</p>
                <h1 className="mt-2 font-display text-4xl sm:text-5xl">
                  PayHere checkout finished.
                </h1>
                <p className="mt-4 text-sm text-muted-foreground">
                  Order <span className="font-mono font-semibold text-foreground">{payhereState.orderNumber}</span> was completed on the PayHere window and is waiting for PayHere’s server callback (<code className="font-mono text-xs">notify_url</code>) to verify the signature and mark it paid.
                </p>
                {isLocalhost && (
                  <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900">
                    <strong>Localhost notice:</strong> PayHere servers cannot reach <code className="font-mono">127.0.0.1</code> directly. Ensure your active ngrok tunnel points to port <code className="font-mono">8080</code> and matches <code className="font-mono">PAYHERE_NOTIFY_URL</code> in <code className="font-mono">.env</code> to receive automatic IPN confirmation locally.
                  </div>
                )}
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      setPayhereState({ ...payhereState, stage: "verifying" });
                      pollOrderStatus(payhereState.orderNumber, payhereState.statusToken);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-xs font-medium text-primary-foreground"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Check Payment Status
                  </button>
                  <a href="/account" className="rounded-full border border-border px-5 py-3 text-xs font-medium">
                    View in Client Portal
                  </a>
                </div>
              </>
            ) : (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-700">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <p className="mt-5 font-mono text-xs tracking-wider text-rose-700">
                  {payhereState.stage === "dismissed" ? "PAYMENT CANCELLED" : "PAYMENT FAILED — ERROR CAUGHT"}
                </p>
                <h1 className="mt-2 font-display text-4xl sm:text-5xl">
                  {payhereState.stage === "dismissed"
                    ? "Checkout was closed."
                    : "PayHere could not complete payment."}
                </h1>
                {payhereState.errorMessage && (
                  <div className="mt-4 rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 font-mono text-xs text-rose-800">
                    {payhereState.errorMessage}
                  </div>
                )}
                {isLocalhost && (isUnauthorizedErr || payhereState.stage === "failed") && (
                  <div className="mt-4 rounded-2xl border border-border bg-muted/60 p-4 text-xs text-muted-foreground space-y-1.5">
                    <p className="font-medium text-foreground">Why PayHere rejects localhost:</p>
                    <p>
                      PayHere binds each <code className="font-mono">PAYHERE_MERCHANT_SECRET</code> to one specific domain in the PayHere Sandbox Portal. Your <code className="font-mono">.env</code> is currently configured for <code className="font-mono">spirits-dreamy-voice.ngrok-free.dev</code>, so requests from <code className="font-mono">localhost:8080</code> fail PayHere’s domain check unless you either:
                    </p>
                    <p>• Register <code className="font-mono">localhost</code> in PayHere Sandbox → Domains &amp; Credentials and use that domain’s Merchant Secret in <code className="font-mono">.env</code>, or</p>
                    <p>• Open the site via your active ngrok HTTPS URL matching <code className="font-mono">PAYHERE_NOTIFY_URL</code>.</p>
                  </div>
                )}
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    onClick={() => launchPayHereSdk(payhereState)}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-xs font-medium text-primary-foreground"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry PayHere
                  </button>
                  <button
                    onClick={() => submitHostedPayHerePost(payhereState.payment)}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-5 py-3 text-xs font-medium hover:bg-muted"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> PayHere Hosted Page
                  </button>
                  {paymentMethods.bankTransfer.enabled && (
                    <button
                      disabled={submitting}
                      onClick={() => switchToBankTransfer(payhereState.orderNumber, payhereState.statusToken)}
                      className="inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-3 text-xs font-medium text-secondary-foreground"
                    >
                      <Landmark className="h-3.5 w-3.5" /> Switch to Direct Bank Transfer
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  // ON-PAGE DIRECT BANK TRANSFER / CONSULTATION INVOICE CONFIRMATION
  if (manualConfirmation) {
    return (
      <main className="min-h-screen bg-background text-foreground">
        <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
        <Nav />
        <section className="relative z-10 px-4 pb-24 pt-36 sm:px-6">
          <div className="mx-auto max-w-2xl rounded-[2rem] border border-border bg-card p-6 shadow-soft sm:p-10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
                {manualConfirmation.paymentStatus === "PAID" ? (
                  <CheckCircle2 className="h-6 w-6 text-emerald-700" />
                ) : (
                  <Landmark className="h-6 w-6" />
                )}
              </div>
              <span className="rounded-full border border-border bg-background px-3 py-1 font-mono text-xs">
                {manualConfirmation.paymentStatus === "PAID" ? "PAYMENT ACCEPTED" : "AWAITING BANK DEPOSIT"}
              </span>
            </div>

            <p className="mt-5 font-mono text-xs tracking-wider text-primary">
              {manualConfirmation.mode === "bank_transfer" ? "DIRECT BANK TRANSFER" : "ORDER RESERVED"}
            </p>
            <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">
              Deposit Reference:{" "}
              <span className="font-mono text-2xl text-primary sm:text-3xl">{manualConfirmation.orderNumber}</span>
            </h1>
            {checkoutEmail && (
              <p className="mt-2 text-xs text-muted-foreground">
                We’ve also emailed these bank details and your 6-digit deposit reference to{" "}
                <strong className="text-foreground">{checkoutEmail}</strong>.
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => copyValue("ref", manualConfirmation.orderNumber)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 font-mono text-xs hover:bg-muted"
              >
                {copiedKey === "ref" ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === "ref" ? "Copied reference" : "Copy reference number"}
              </button>
              <span className="text-sm text-muted-foreground">
                Amount to deposit:{" "}
                <strong className="font-mono text-foreground">
                  {manualConfirmation.currency} {Number(manualConfirmation.total).toLocaleString("en-LK")}
                </strong>
              </span>
            </div>

            <div className="mt-6 space-y-2.5 rounded-2xl border border-border bg-background p-5 text-sm">
              {manualConfirmation.mode === "bank_transfer" ? (
                <>
                  <p className="font-medium text-foreground">{manualConfirmation.instructions.label}</p>
                  <div className="grid gap-2 pt-1 text-xs sm:grid-cols-2">
                    {manualConfirmation.instructions.bankName && (
                      <div>
                        <span className="text-muted-foreground">Bank:</span>{" "}
                        <strong className="text-foreground">{manualConfirmation.instructions.bankName}</strong>
                      </div>
                    )}
                    {manualConfirmation.instructions.branch && (
                      <div>
                        <span className="text-muted-foreground">Branch:</span>{" "}
                        <strong className="text-foreground">{manualConfirmation.instructions.branch}</strong>
                      </div>
                    )}
                    {manualConfirmation.instructions.accountName && (
                      <div>
                        <span className="text-muted-foreground">Account Name:</span>{" "}
                        <strong className="text-foreground">{manualConfirmation.instructions.accountName}</strong>
                      </div>
                    )}
                    {manualConfirmation.instructions.accountNumber && (
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Account No:</span>
                        <strong className="font-mono text-foreground">{manualConfirmation.instructions.accountNumber}</strong>
                        <button
                          type="button"
                          onClick={() => copyValue("acct", manualConfirmation.instructions.accountNumber ?? "")}
                          className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] hover:bg-muted"
                        >
                          {copiedKey === "acct" ? "Copied" : "Copy"}
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="pt-2 text-xs text-muted-foreground">
                    Use <strong className="font-mono text-foreground">{manualConfirmation.orderNumber}</strong> as your transfer remark/reference. {manualConfirmation.instructions.instructions}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-medium text-foreground">{manualConfirmation.instructions.label}</p>
                  <p className="text-xs text-muted-foreground">{manualConfirmation.instructions.instructions}</p>
                </>
              )}
            </div>

            {manualConfirmation.mode === "bank_transfer" && (
              <form onSubmit={submitBankReference} className="mt-6 rounded-2xl border border-border bg-background p-5">
                <p className="text-xs font-medium text-foreground">Already transferred? Submit your bank slip / receipt reference</p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    required
                    value={bankRefInput}
                    onChange={(e) => setBankRefInput(e.target.value)}
                    placeholder="Bank transaction / slip ref #"
                    className="rounded-xl border border-input bg-card px-3.5 py-2 font-mono text-xs outline-none focus:border-primary"
                  />
                  <input
                    value={bankRefNote}
                    onChange={(e) => setBankRefNote(e.target.value)}
                    placeholder="Bank / time (optional)"
                    className="rounded-xl border border-input bg-card px-3.5 py-2 text-xs outline-none focus:border-primary"
                  />
                  <button
                    disabled={bankRefSaving}
                    className="rounded-xl bg-secondary px-4 py-2 text-xs font-medium text-secondary-foreground"
                  >
                    {bankRefSaving ? "Saving…" : "Submit Ref"}
                  </button>
                </div>
                {bankRefSubmitted && (
                  <p className="mt-2.5 text-xs text-emerald-700">
                    Reference <span className="font-mono">{bankRefSubmitted}</span> saved! We will verify your bank deposit and confirm shortly.
                  </p>
                )}
              </form>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href={`/account?order=${encodeURIComponent(manualConfirmation.orderNumber)}${checkoutEmail ? `&email=${encodeURIComponent(checkoutEmail)}` : ""}${manualConfirmation.activationToken ? `&activate=${encodeURIComponent(manualConfirmation.activationToken)}` : ""}`}
                className="rounded-full bg-secondary px-6 py-2.5 text-xs font-medium text-secondary-foreground"
              >
                {manualConfirmation.activationToken
                  ? "Set Password & View Order →"
                  : "Open My Account & Chat →"}
              </a>
              <button
                type="button"
                onClick={async () => {
                  const st = await checkOrderStatusOnce(manualConfirmation.orderNumber, manualConfirmation.statusToken);
                  if (st) setManualConfirmation({ ...manualConfirmation, paymentStatus: st.paymentStatus });
                }}
                className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-xs font-medium hover:bg-muted"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh Approval Status
              </button>
              <a
                href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi Nimsara, I placed Bank Transfer order ${manualConfirmation.orderNumber} (${manualConfirmation.currency} ${Number(manualConfirmation.total).toLocaleString("en-LK")}).`)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-primary px-6 py-2.5 text-xs font-medium text-primary-foreground"
              >
                Send slip via WhatsApp
              </a>
              <a href="/" className="rounded-full border border-border px-5 py-2.5 text-xs font-medium">
                Return home
              </a>
            </div>
          </div>
        </section>
        <Footer />
      </main>
    );
  }

  const activeService = service ?? fallbackServices[0]!;
  const finalTotal = appliedCoupon ? appliedCoupon.total : activeService.price;

  return (
    <main className="min-h-screen overflow-x-clip bg-background text-foreground">
      <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
      <Nav />
      <section className="relative z-10 px-4 pb-20 pt-32 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 max-w-3xl">
            <p className="font-mono text-sm text-primary">SECURE CHECKOUT / 01</p>
            <h1 className="mt-3 font-display text-5xl leading-[0.9] sm:text-7xl">
              Let’s make it <span className="italic text-primary">happen.</span>
            </h1>
            <p className="mt-5 max-w-xl text-muted-foreground">
              Pay automatically with PayHere (Visa / Mastercard / LankaQR) or deposit via Direct Bank Transfer right on this page.
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <form ref={formRef} onSubmit={submit} className="rounded-[2rem] bg-card p-6 shadow-soft sm:p-10">
              <h2 className="font-display text-3xl">Your details</h2>
              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <label>
                  First name<span className="ml-1 text-primary">*</span>
                  <input required name="firstName" autoComplete="given-name" className={`mt-2 ${input}`} />
                </label>
                <label>
                  Last name<span className="ml-1 text-primary">*</span>
                  <input required name="lastName" autoComplete="family-name" className={`mt-2 ${input}`} />
                </label>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label>
                  Email address<span className="ml-1 text-primary">*</span>
                  <input required type="email" name="email" autoComplete="email" className={`mt-2 ${input}`} />
                </label>
                <label>
                  Phone number<span className="ml-1 text-primary">*</span>
                  <div className="mt-2 flex gap-2">
                    <select
                      aria-label="Country calling code"
                      value={selectedCountry.code}
                      onChange={(event) => handleCountryChange(event.target.value)}
                      className="w-[116px] shrink-0 rounded-2xl border border-input bg-muted px-3 py-3.5 text-sm font-medium text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                    >
                      {ALL_COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} {c.dialCode}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="tel"
                      name="phone"
                      autoComplete="tel"
                      value={phoneInput}
                      onChange={(event) => handlePhoneChange(event.target.value)}
                      placeholder={getPhonePlaceholder(selectedCountry.code)}
                      className={input}
                    />
                  </div>
                  {phoneInput.trim().length > 0 && (
                    <p
                      className={`mt-1.5 text-xs ${
                        phoneValid ? "text-emerald-700" : "text-muted-foreground"
                      }`}
                    >
                      {phoneValid
                        ? `Valid ${selectedCountry.name} (${selectedCountry.dialCode}) number`
                        : `Format for ${selectedCountry.name} (${selectedCountry.dialCode}): e.g. ${getPhonePlaceholder(selectedCountry.code)}`}
                    </p>
                  )}
                </label>
              </div>

              <h2 className="mt-10 font-display text-3xl">Billing address</h2>
              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <label>
                  Country<span className="ml-1 text-primary">*</span>
                  <select value={country} onChange={(event) => handleCountryChange(event.target.value)} className={`mt-2 ${input}`}>
                    {ALL_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.dialCode})
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  City<span className="ml-1 text-primary">*</span>
                  <input required name="city" autoComplete="address-level2" className={`mt-2 ${input}`} />
                </label>
              </div>
              <label className="mt-4 block">
                Address line 1<span className="ml-1 text-primary">*</span>
                <input required name="address1" autoComplete="address-line1" className={`mt-2 ${input}`} />
              </label>
              <label className="mt-4 block">
                Address line 2 <span className="text-muted-foreground">(optional)</span>
                <input name="address2" autoComplete="address-line2" className={`mt-2 ${input}`} />
              </label>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label>
                  State / Province
                  <input name="state" autoComplete="address-level1" className={`mt-2 ${input}`} />
                </label>
                <label>
                  Postal / ZIP code<span className="ml-1 text-primary">*</span>
                  <input required name="postalCode" autoComplete="postal-code" className={`mt-2 ${input}`} />
                </label>
              </div>

              {/* First-Order Account Creation */}
              <div className="mt-8 rounded-2xl border border-border bg-background p-4">
                {signedInEmail ? (
                  <p className="text-xs text-muted-foreground">
                    Signed in as <strong className="text-foreground">{signedInEmail}</strong> — this order links directly
                    to your Client Portal &amp; order chat.
                  </p>
                ) : (
                  <>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={createAccountNow}
                        onChange={(e) => setCreateAccountNow(e.target.checked)}
                        className="mt-0.5 accent-primary"
                      />
                      <div className="text-xs">
                        <span className="font-medium text-foreground">
                          Create my Client Portal password now (optional)
                        </span>
                        <p className="mt-0.5 text-muted-foreground">
                          Skip this to get an instant one-click activation link in your order confirmation instead.
                        </p>
                      </div>
                    </label>
                    {createAccountNow && (
                      <label className="mt-3 block text-xs">
                        Choose account password (min 8 characters)
                        <input
                          required
                          type="password"
                          minLength={8}
                          autoComplete="new-password"
                          value={accountPassword}
                          onChange={(e) => setAccountPassword(e.target.value)}
                          placeholder="Minimum 8 characters"
                          className={`mt-1.5 ${input}`}
                        />
                      </label>
                    )}
                  </>
                )}
              </div>

              <h2 className="mt-10 font-display text-3xl">Payment method</h2>
              <div className="mt-5 grid gap-3">
                {paymentMethods.payhere.enabled && (
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                      paymentMethod === "payhere" ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethodRadio"
                      checked={paymentMethod === "payhere"}
                      onChange={() => setPaymentMethod("payhere")}
                      className="mt-1 accent-primary"
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
                        <span className="inline-flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-primary" />
                          {paymentMethods.payhere.label}
                        </span>
                        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-700">
                          INSTANT AUTO
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{paymentMethods.payhere.description}</p>
                    </div>
                  </label>
                )}

                {paymentMethods.bankTransfer.enabled && (
                  <div
                    className={`rounded-2xl border p-4 transition ${
                      paymentMethod === "bank_transfer" ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="radio"
                        name="paymentMethodRadio"
                        checked={paymentMethod === "bank_transfer"}
                        onChange={() => setPaymentMethod("bank_transfer")}
                        className="mt-1 accent-primary"
                      />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-medium">
                          <span className="inline-flex items-center gap-2">
                            <Landmark className="h-4 w-4 text-primary" />
                            {paymentMethods.bankTransfer.label}
                          </span>
                          <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                            BANK VERIFICATION
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Deposit directly to our bank account with your unique order reference number.
                        </p>
                      </div>
                    </label>

                    {paymentMethod === "bank_transfer" && (
                      <div className="mt-4 space-y-1.5 rounded-xl border border-border bg-background p-3.5 text-xs">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-primary">Bank Account Details</p>
                        <div className="grid gap-1 sm:grid-cols-2">
                          {paymentMethods.bankTransfer.bankName && (
                            <p>
                              <span className="text-muted-foreground">Bank:</span>{" "}
                              <strong>{paymentMethods.bankTransfer.bankName}</strong>
                            </p>
                          )}
                          {paymentMethods.bankTransfer.branch && (
                            <p>
                              <span className="text-muted-foreground">Branch:</span>{" "}
                              <strong>{paymentMethods.bankTransfer.branch}</strong>
                            </p>
                          )}
                          {paymentMethods.bankTransfer.accountName && (
                            <p>
                              <span className="text-muted-foreground">Account Name:</span>{" "}
                              <strong>{paymentMethods.bankTransfer.accountName}</strong>
                            </p>
                          )}
                          {paymentMethods.bankTransfer.accountNumber && (
                            <p>
                              <span className="text-muted-foreground">Account No:</span>{" "}
                              <strong className="font-mono">{paymentMethods.bankTransfer.accountNumber}</strong>
                            </p>
                          )}
                        </div>
                        <p className="pt-1 text-muted-foreground">
                          Your deposit reference number will be generated as soon as you click{" "}
                          <strong className="text-foreground">Generate Reference &amp; Place Order</strong>.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {paymentMethods.consultationInvoice.enabled && (
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                      paymentMethod === "consultation_invoice" ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethodRadio"
                      checked={paymentMethod === "consultation_invoice"}
                      onChange={() => setPaymentMethod("consultation_invoice")}
                      className="mt-1 accent-primary"
                    />
                    <div className="flex-1">
                      <div className="font-medium">{paymentMethods.consultationInvoice.label}</div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{paymentMethods.consultationInvoice.instructions}</p>
                    </div>
                  </label>
                )}
              </div>

              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-border bg-background p-4 text-sm leading-relaxed">
                <input
                  type="checkbox"
                  id="termsAccepted"
                  name="termsAccepted"
                  required
                  className="mt-1 h-4 w-4 shrink-0 accent-primary"
                />
                <div>
                  <label htmlFor="termsAccepted" className="cursor-pointer text-muted-foreground">
                    I have read and agree to the Terms and Conditions and acknowledge the Refund Policy.
                  </label>
                  <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    <a
                      href="/terms-and-conditions"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-foreground underline decoration-primary/50 underline-offset-4 hover:text-primary"
                    >
                      Read Terms and Conditions
                    </a>
                    <a
                      href="/refund-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-foreground underline decoration-primary/50 underline-offset-4 hover:text-primary"
                    >
                      Read Refund Policy
                    </a>
                  </p>
                </div>
              </div>

              {notice && (
                <p className="mt-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900">
                  {notice}
                </p>
              )}
              <button
                disabled={
                  submitting ||
                  payhereState?.stage === "popup_open" ||
                  (paymentMethod === "payhere" && !payHereReady && !payHereScriptError)
                }
                className="mt-8 w-full rounded-full bg-primary px-6 py-4 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.01] disabled:opacity-60"
              >
                {submitting
                  ? "Preparing order…"
                  : payhereState?.stage === "popup_open"
                    ? "Complete payment in PayHere…"
                    : paymentMethod === "payhere" && !payHereReady && !payHereScriptError
                      ? "Loading PayHere gateway…"
                      : paymentMethod === "payhere"
                        ? "Pay with PayHere"
                        : paymentMethod === "bank_transfer"
                          ? "Generate Reference & Place Order"
                          : "Place order"}
              </button>
              <p className="mt-4 text-center text-xs text-muted-foreground">
                Need help?{" "}
                <a className="text-foreground underline" href={`mailto:${EMAIL}`}>
                  Contact us
                </a>
                .
              </p>
            </form>

            <aside className="h-fit rounded-[2rem] bg-secondary p-6 text-secondary-foreground shadow-soft sm:p-10">
              <p className="font-mono text-xs tracking-[0.18em] text-primary">ORDER SUMMARY</p>
              <h2 className="mt-5 font-display text-4xl leading-none">{activeService.name}</h2>
              <p className="mt-4 text-sm leading-relaxed opacity-70">{activeService.shortDescription}</p>

              <div className="mt-6 border-t border-secondary-foreground/15 pt-5">
                <label className="block text-xs uppercase tracking-wider opacity-70">Coupon / Promo code</label>
                <div className="mt-2 flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-50" />
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="LAUNCH20"
                      className="w-full rounded-full border border-secondary-foreground/20 bg-secondary-foreground/5 py-2.5 pl-9 pr-4 font-mono text-xs uppercase text-secondary-foreground outline-none focus:border-primary"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={applyingCoupon}
                    onClick={() => applyCoupon()}
                    className="rounded-full bg-secondary-foreground/15 px-4 py-2.5 text-xs font-medium text-secondary-foreground transition hover:bg-primary hover:text-primary-foreground"
                  >
                    {applyingCoupon ? "Checking…" : "Apply"}
                  </button>
                </div>
                {couponError && <p className="mt-2 text-xs text-red-300">{couponError}</p>}
                {appliedCoupon && (
                  <p className="mt-2 text-xs text-emerald-300">
                    Code {appliedCoupon.code} applied (-{activeService.currency} {appliedCoupon.discount.toLocaleString("en-LK")})
                  </p>
                )}
              </div>

              <div className="mt-6 space-y-4 border-y border-secondary-foreground/15 py-6 text-sm">
                <div className="flex justify-between">
                  <span className="opacity-70">Service category</span>
                  <span>{activeService.categoryName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Subtotal</span>
                  <span className="font-mono">
                    {activeService.currency} {activeService.price.toLocaleString("en-LK")}
                  </span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Discount ({appliedCoupon.code})</span>
                    <span className="font-mono">
                      -{activeService.currency} {appliedCoupon.discount.toLocaleString("en-LK")}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="opacity-70">Tax</span>
                  <span>{activeService.currency} 0</span>
                </div>
              </div>
              <div className="mt-6 flex items-end justify-between">
                <span className="font-display text-3xl">Total</span>
                <span className="font-mono text-xl text-primary">
                  {activeService.currency} {finalTotal.toLocaleString("en-LK")}
                </span>
              </div>
            </aside>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
