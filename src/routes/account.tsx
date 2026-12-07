import { createFileRoute } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Footer, Nav, EMAIL } from "@/components/site";
import { createSeoHead } from "@/lib/seo";
import {
  CustomerDashboard,
  type CustomerDashboardData,
} from "@/components/account/CustomerDashboard";

export const Route = createFileRoute("/account")({
  head: () =>
    createSeoHead({
      title: "Client Account | Nimsara Liyanage",
      description: "Sign in to manage your Nimsara Liyanage service orders.",
      noIndex: true,
    }),
  component: Account,
});

import { ALL_COUNTRIES, formatPhoneForCountry, getPhonePlaceholder, isValidCountryCode } from "@/lib/countries";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_REQUIREMENT_HINT,
  validateStrongPassword,
} from "@/lib/password-policy";

function Account() {
  const search = Route.useSearch() as { email?: string; order?: string; activate?: string; reset?: string };
  const [checkingSession, setCheckingSession] = useState(true);
  const [dashboard, setDashboard] = useState<CustomerDashboardData | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [tokenFlow, setTokenFlow] = useState<{
    kind: "activate" | "reset";
    token: string;
    email: string;
    firstName: string;
    lastName: string;
  } | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [tokenPassword, setTokenPassword] = useState("");
  const [tokenSubmitting, setTokenSubmitting] = useState(false);

  const [mode, setMode] = useState<"login" | "create" | "forgot">("login");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Auth form fields
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [country, setCountry] = useState("LK");
  const [countryManual, setCountryManual] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(search.email ?? "");
  const [password, setPassword] = useState("");

  useEffect(() => {
    fetch("/api/public/geo")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { countryCode?: string } | null) => {
        if (countryManual) return;
        if (data?.countryCode && isValidCountryCode(data.countryCode)) {
          setCountry(data.countryCode.toUpperCase());
        }
      })
      .catch(() => {});
  }, [countryManual]);

  async function loadAccount(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch("/api/account/me");
      if (res.ok) {
        const body = (await res.json()) as CustomerDashboardData;
        setDashboard(body);
      } else {
        setDashboard(null);
      }
    } catch {
      // keep state unchanged
    } finally {
      setCheckingSession(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    (async () => {
      await loadAccount();
      const rawToken = search.reset || search.activate;
      if (!rawToken) return;
      const isReset = Boolean(search.reset);
      const statusUrl = isReset
        ? `/api/account/reset-status?token=${encodeURIComponent(rawToken)}`
        : `/api/account/activation-status?token=${encodeURIComponent(rawToken)}`;
      const res = await fetch(statusUrl).catch(() => null);
      if (res?.ok) {
        const info = (await res.json()) as {
          valid: boolean;
          email: string;
          firstName: string;
          lastName: string;
          hasPassword?: boolean;
        };
        if (info.valid && (isReset || !info.hasPassword)) {
          setTokenFlow({
            kind: isReset ? "reset" : "activate",
            token: rawToken,
            email: info.email,
            firstName: info.firstName,
            lastName: info.lastName,
          });
        }
      } else if (res) {
        const err = await res.json().catch(() => ({}));
        setError(err.error ?? (isReset ? "Reset link expired or already used." : "Activation link expired or already used."));
      }
    })();
  }, []);

  async function handleTokenSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!tokenFlow) return;
    const pwErr = validateStrongPassword(tokenPassword);
    if (pwErr) {
      setTokenError(pwErr);
      return;
    }
    setTokenSubmitting(true);
    setTokenError(null);
    const endpoint = tokenFlow.kind === "reset" ? "/api/account/reset-password" : "/api/account/activate";
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: tokenFlow.token, password: tokenPassword }),
    });
    const body = await res.json().catch(() => ({}));
    setTokenSubmitting(false);
    if (!res.ok) {
      setTokenError(body.error ?? "Could not update password.");
      return;
    }
    setTokenPassword("");
    setTokenFlow(null);
    setDashboard(body as CustomerDashboardData);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setForgotNotice(null);

    if (mode === "forgot") {
      const res = await fetch("/api/account/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const body = await res.json().catch(() => ({}));
      setSubmitting(false);
      if (!res.ok) {
        setError(body.error ?? "Could not send password reset email.");
        return;
      }
      setForgotNotice(
        body.message ?? "If an account exists for that email address, we’ve sent a password reset link.",
      );
      return;
    }

    if (mode === "create") {
      const pwErr = validateStrongPassword(password);
      if (pwErr) {
        setSubmitting(false);
        setError(pwErr);
        return;
      }
    }

    const endpoint = mode === "login" ? "/api/account/login" : "/api/account/register";
    const payload =
      mode === "login"
        ? { email, password }
        : { firstName, lastName, country, phone, email, password };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    setSubmitting(false);

    if (!res.ok) {
      setError(body.error ?? "Authentication failed. Please check your details.");
      return;
    }

    setPassword("");
    setDashboard(body as CustomerDashboardData);
  }

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/account/logout", { method: "POST" }).catch(() => {});
    setLoggingOut(false);
    setDashboard(null);
    setMode("login");
    setError(null);
  }

  const input =
    "mt-2 w-full rounded-2xl border border-input bg-background px-5 py-3.5 text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

  return (
    <main className="min-h-screen overflow-x-clip bg-background text-foreground">
      <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
      <Nav />
      <section className="relative z-10 px-4 pb-20 pt-28 sm:px-6 sm:pt-32">
        {checkingSession ? (
          <div className="mx-auto flex max-w-7xl items-center justify-center rounded-[2rem] border border-border bg-card py-24 shadow-soft">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Loading your client portal…
            </div>
          </div>
        ) : dashboard ? (
          <CustomerDashboard
            data={dashboard}
            {...(search.order ? { initialOrderNumber: search.order } : {})}
            onDataUpdated={setDashboard}
            onRefresh={() => loadAccount(true)}
            onLogout={handleLogout}
            refreshing={refreshing}
            loggingOut={loggingOut}
          />
        ) : tokenFlow ? (
          <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-[2rem] bg-secondary p-8 text-secondary-foreground shadow-soft sm:p-12">
              <p className="font-mono text-sm text-primary">
                {tokenFlow.kind === "reset" ? "PASSWORD RECOVERY" : "ACTIVATE YOUR PORTAL"}
              </p>
              <h1 className="mt-4 font-display text-5xl leading-[0.9] sm:text-7xl">
                {tokenFlow.kind === "reset" ? "New password," : "Almost in,"}
                <br />
                <span className="italic text-primary">{tokenFlow.firstName}.</span>
              </h1>
              <p className="mt-7 max-w-md text-secondary-foreground/70">
                {tokenFlow.kind === "reset" ? (
                  <>
                    Choose a fresh password for{" "}
                    <strong className="text-secondary-foreground">{tokenFlow.email}</strong>. Other active sessions
                    will be signed out automatically.
                  </>
                ) : (
                  <>
                    Your order details are already saved under{" "}
                    <strong className="text-secondary-foreground">{tokenFlow.email}</strong>. Choose a password once to
                    unlock your Client Portal &amp; order chat.
                  </>
                )}
              </p>
              {search.order && (
                <p className="mt-6 inline-block rounded-full border border-secondary-foreground/20 px-4 py-1.5 font-mono text-xs text-primary">
                  ORDER REF · {search.order}
                </p>
              )}
            </div>

            <form onSubmit={handleTokenSubmit} className="rounded-[2rem] bg-card p-8 shadow-soft sm:p-12">
              <h2 className="font-display text-4xl">
                {tokenFlow.kind === "reset" ? "Reset your password." : "Set your password."}
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                {tokenFlow.kind === "reset"
                  ? `Enter a new password for ${tokenFlow.firstName} ${tokenFlow.lastName}.`
                  : `One step to finish setting up your account for ${tokenFlow.firstName} ${tokenFlow.lastName}.`}
              </p>

              <label className="mt-6 block text-sm">
                Account email
                <input readOnly value={tokenFlow.email} className={`${input} bg-muted/60 text-muted-foreground`} />
              </label>

              <label className="mt-4 block text-sm">
                {tokenFlow.kind === "reset" ? "New password" : "Choose a password"}
                <div className="relative">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    minLength={PASSWORD_MIN_LENGTH}
                    maxLength={PASSWORD_MAX_LENGTH}
                    autoComplete="new-password"
                    value={tokenPassword}
                    onChange={(e) => setTokenPassword(e.target.value)}
                    placeholder={PASSWORD_REQUIREMENT_HINT}
                    className={`${input} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-[56%] -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <span className="mt-1.5 block text-xs text-muted-foreground">{PASSWORD_REQUIREMENT_HINT}</span>
              </label>

              {tokenError && (
                <p className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {tokenError}
                </p>
              )}

              <button
                type="submit"
                disabled={tokenSubmitting}
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.01] disabled:opacity-60"
              >
                {tokenSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {tokenSubmitting
                  ? "Saving password…"
                  : tokenFlow.kind === "reset"
                    ? "Update Password & Sign In"
                    : "Activate Account & View Orders"}
              </button>

              <button
                type="button"
                onClick={() => setTokenFlow(null)}
                className="mt-5 block w-full text-center text-xs text-muted-foreground underline hover:text-foreground"
              >
                Already have a password? Sign in instead
              </button>
            </form>
          </div>
        ) : (
          <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-[2rem] bg-secondary p-8 text-secondary-foreground shadow-soft sm:p-12">
              <p className="font-mono text-sm text-primary">CUSTOMER ACCOUNT</p>
              <h1 className="mt-4 font-display text-5xl leading-[0.9] sm:text-7xl">
                Your services,
                <br />
                <span className="italic text-primary">all together.</span>
              </h1>
              <p className="mt-7 max-w-md text-secondary-foreground/70">
                Sign in or create an account with your checkout email to track orders, submit bank
                deposit slips, and follow project milestones in one private workspace.
              </p>
              <div className="mt-10 space-y-3 border-t border-secondary-foreground/15 pt-6 text-sm text-secondary-foreground/75">
                <p>• Past orders with your email link automatically</p>
                <p>• Submit & track direct bank transfer references</p>
                <p>• Saved billing profile for fast future checkout</p>
              </div>
            </div>

            <div className="rounded-[2rem] bg-card p-8 shadow-soft sm:p-12">
              <div className="flex gap-2 rounded-full bg-muted p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setForgotNotice(null);
                  }}
                  className={`flex-1 rounded-full px-4 py-2 text-sm transition-colors ${
                    mode === "login" || mode === "forgot"
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("create");
                    setError(null);
                    setForgotNotice(null);
                  }}
                  className={`flex-1 rounded-full px-4 py-2 text-sm transition-colors ${
                    mode === "create"
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Create account
                </button>
              </div>

              <h2 className="mt-8 font-display text-4xl">
                {mode === "login"
                  ? "Welcome back."
                  : mode === "forgot"
                    ? "Recover your password."
                    : "Start your account."}
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                {mode === "login"
                  ? "Sign in to view your order history and service updates."
                  : mode === "forgot"
                    ? "Enter your account email and we’ll send a 1-hour recovery link."
                    : "Use the same email address you use for checkout so prior orders connect automatically."}
              </p>

              {search.order && (
                <p className="mt-4 rounded-2xl border border-primary/25 bg-primary/8 px-4 py-3 text-xs text-foreground">
                  Order <span className="font-mono font-semibold text-primary">{search.order}</span> is ready — sign
                  in or switch to <strong>Create account</strong> with your checkout email to view &amp; message about
                  this order.
                </p>
              )}

              <form onSubmit={handleSubmit} className="mt-8">
                {mode === "create" && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="text-sm">
                        First name
                        <input
                          required
                          name="firstName"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className={input}
                        />
                      </label>
                      <label className="text-sm">
                        Last name
                        <input
                          required
                          name="lastName"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className={input}
                        />
                      </label>
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-[0.42fr_0.58fr]">
                      <label className="text-sm">
                        Country
                        <select
                          name="country"
                          value={country}
                          onChange={(e) => {
                            const next = e.target.value.toUpperCase();
                            setCountryManual(true);
                            setCountry(next);
                            if (phone.trim()) {
                              setPhone(formatPhoneForCountry(phone.replace(/^\+\d+\s*/, ""), next).formatted);
                            }
                          }}
                          className={input}
                        >
                          {ALL_COUNTRIES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.name} ({c.dialCode})
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-sm">
                        Phone number
                        <input
                          required
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => {
                            const res = formatPhoneForCountry(e.target.value, country);
                            if (res.detectedCountry && res.detectedCountry !== country) {
                              setCountryManual(true);
                              setCountry(res.detectedCountry);
                            }
                            setPhone(res.formatted);
                          }}
                          placeholder={getPhonePlaceholder(country)}
                          className={input}
                        />
                      </label>
                    </div>
                  </>
                )}

                <label className="mt-4 block text-sm">
                  Email address
                  <input
                    required
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={input}
                  />
                </label>

                {mode !== "forgot" && (
                  <label className="mt-4 block text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span>Password</span>
                      {mode === "login" && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode("forgot");
                            setError(null);
                            setForgotNotice(null);
                          }}
                          className="text-xs text-primary underline hover:opacity-80"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        required
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                        minLength={mode === "create" ? PASSWORD_MIN_LENGTH : 1}
                        maxLength={mode === "create" ? PASSWORD_MAX_LENGTH : undefined}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === "create" ? PASSWORD_REQUIREMENT_HINT : "Enter password"}
                        className={`${input} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-4 top-[56%] -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {mode === "create" && (
                      <span className="mt-1.5 block text-xs text-muted-foreground">
                        {PASSWORD_REQUIREMENT_HINT}
                      </span>
                    )}
                  </label>
                )}

                {forgotNotice && (
                  <p className="mt-5 rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800">
                    {forgotNotice}
                  </p>
                )}

                {error && (
                  <p className="mt-5 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.01] disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {submitting
                    ? mode === "login"
                      ? "Signing in…"
                      : mode === "forgot"
                        ? "Sending reset link…"
                        : "Creating account…"
                    : mode === "login"
                      ? "Sign in"
                      : mode === "forgot"
                        ? "Send password reset link"
                        : "Create account"}
                </button>

                {mode === "forgot" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError(null);
                      setForgotNotice(null);
                    }}
                    className="mt-4 block w-full text-center text-xs text-muted-foreground underline hover:text-foreground"
                  >
                    ← Back to Sign in
                  </button>
                )}
              </form>

              <p className="mt-6 text-center text-xs text-muted-foreground">
                Need help with an existing order? Email{" "}
                <a className="text-foreground underline" href={`mailto:${EMAIL}`}>
                  {EMAIL}
                </a>{" "}
                or{" "}
                <a href="/track-order" className="text-foreground underline">
                  track by order number
                </a>
                .
              </p>
            </div>
          </div>
        )}
      </section>
      <Footer />
    </main>
  );
}
