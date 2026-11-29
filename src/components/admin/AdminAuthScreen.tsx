import { useState, type FormEvent } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import type { AdminUser } from "./types";

export function AdminAuthScreen({
  hasAdmin,
  onSuccess,
}: {
  hasAdmin: boolean;
  onSuccess: (admin: AdminUser) => void;
}) {
  const [firstName, setFirstName] = useState("Nimsara");
  const [lastName, setLastName] = useState("Liyanage");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(undefined);
    const endpoint = hasAdmin ? "/api/admin/login" : "/api/admin/setup";
    const payload = hasAdmin ? { email, password } : { firstName, lastName, email, password };
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    setSubmitting(false);
    if (!res.ok) {
      setError(body.error ?? "Authentication failed.");
      return;
    }
    onSuccess(body.admin);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="grain pointer-events-none fixed inset-0 z-0 opacity-35" />
      <div className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-[2rem] border border-border bg-card shadow-soft md:grid-cols-[0.95fr_1.05fr]">
        <div className="flex flex-col justify-between bg-secondary p-8 text-secondary-foreground sm:p-10">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-display text-lg text-primary-foreground">
                N
              </span>
              <span className="font-mono text-xs tracking-[0.2em] text-secondary-foreground/70">
                STUDIO OPERATIONS
              </span>
            </div>
            <h1 className="mt-8 font-display text-4xl leading-[0.95] sm:text-5xl">
              Manage orders, services &amp; <span className="italic text-primary">growth.</span>
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-secondary-foreground/70">
              Private workspace for client orders, SMTP outreach, button &amp; catalog rules,
              campaigns, and payment settlements.
            </p>
          </div>
          <div className="mt-10 border-t border-secondary-foreground/15 pt-5 text-xs text-secondary-foreground/60">
            <a href="/" className="hover:text-secondary-foreground">
              ← Return to nimsaraliyanage.com
            </a>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 font-mono text-[11px] text-muted-foreground">
            {hasAdmin ? <Lock className="h-3.5 w-3.5 text-primary" /> : <ShieldCheck className="h-3.5 w-3.5 text-primary" />}
            {hasAdmin ? "ADMIN SIGN IN" : "FIRST-TIME OWNER SETUP"}
          </div>
          <h2 className="mt-4 font-display text-3xl text-foreground">
            {hasAdmin ? "Sign in to workspace" : "Create owner credentials"}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {hasAdmin
              ? "Enter your administrator email and password."
              : "No admin account exists yet. Set up your private owner login below."}
          </p>

          {!hasAdmin && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-muted-foreground">
                First name
                <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                Last name
                <input required value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} />
              </label>
            </div>
          )}

          <label className="mt-4 block text-xs font-medium text-muted-foreground">
            Email address
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contact@nimsaraliyanage.com"
              className={inputClass}
            />
          </label>

          <label className="mt-4 block text-xs font-medium text-muted-foreground">
            Password {!hasAdmin && "(min 8 characters)"}
            <input
              required
              type="password"
              minLength={hasAdmin ? 1 : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </label>

          {error && (
            <p className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </p>
          )}

          <button
            disabled={submitting}
            className="mt-6 w-full rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-95 disabled:opacity-60"
          >
            {submitting
              ? "Authenticating…"
              : hasAdmin
                ? "Sign in to Admin"
                : "Create Admin & Enter"}
          </button>
        </form>
      </div>
    </div>
  );
}
