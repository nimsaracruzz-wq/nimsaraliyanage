import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Eye, EyeOff, Mail, Send, Server, Users } from "lucide-react";
import { renderBrandedEmailHtml } from "@/lib/email-template";
import { formatMoney, statusPillClass, type AdminCustomer, type EmailLogItem, type SmtpConfigMasked } from "./types";

export function CustomersSmtpTab({
  customers,
  smtpConfig,
  emailLogs,
  composerSeed,
  onClearComposerSeed,
  onRefresh,
}: {
  customers: AdminCustomer[];
  smtpConfig: SmtpConfigMasked;
  emailLogs: EmailLogItem[];
  composerSeed: { to: string; subject: string; message: string; orderId?: string } | null;
  onClearComposerSeed: () => void;
  onRefresh: () => void;
}) {
  // Email composer state
  const [to, setTo] = useState(composerSeed?.to ?? "");
  const [subject, setSubject] = useState(composerSeed?.subject ?? "");
  const [message, setMessage] = useState(composerSeed?.message ?? "");
  const [orderId, setOrderId] = useState(composerSeed?.orderId ?? "");
  const [eyebrow, setEyebrow] = useState("CLIENT DISPATCH");
  const [headline, setHeadline] = useState("");
  const [ctaLabel] = useState("Open Client Portal");
  const [ctaUrl] = useState("https://nimsaraliyanage.com/account");
  const [showPreview, setShowPreview] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ ok: boolean; text: string } | null>(null);

  // SMTP server settings state
  const [host, setHost] = useState(smtpConfig.host);
  const [port, setPort] = useState(String(smtpConfig.port || 587));
  const [secure, setSecure] = useState(smtpConfig.secure);
  const [user, setUser] = useState(smtpConfig.user);
  const [pass, setPass] = useState(smtpConfig.pass);
  const [fromName, setFromName] = useState(smtpConfig.fromName);
  const [fromEmail, setFromEmail] = useState(smtpConfig.fromEmail);
  const [replyTo, setReplyTo] = useState(smtpConfig.replyTo);
  const [savingSmtp, setSavingSmtp] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpNotice, setSmtpNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (composerSeed) {
      setTo(composerSeed.to);
      setSubject(composerSeed.subject);
      setMessage(composerSeed.message);
      setOrderId(composerSeed.orderId ?? "");
      setSendResult(null);
    }
  }, [composerSeed]);

  useEffect(() => {
    setHost(smtpConfig.host);
    setPort(String(smtpConfig.port || 587));
    setSecure(smtpConfig.secure);
    setUser(smtpConfig.user);
    setPass(smtpConfig.pass);
    setFromName(smtpConfig.fromName);
    setFromEmail(smtpConfig.fromEmail);
    setReplyTo(smtpConfig.replyTo);
  }, [smtpConfig]);

  const inputClass =
    "mt-1 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary";

  const previewHtml = useMemo(
    () =>
      renderBrandedEmailHtml({
        subject: subject || "Project Update — Nimsara Liyanage",
        headline: headline || subject || "Project Update",
        eyebrow: eyebrow || "CLIENT DISPATCH",
        text:
          message ||
          "Hi there,\n\nSharing a quick update on your project milestones and next steps. Feel free to reply directly in your Client Portal anytime.",
        ...(ctaLabel.trim() ? { ctaLabel: ctaLabel.trim() } : {}),
        ...(ctaUrl.trim() ? { ctaUrl: ctaUrl.trim() } : {}),
        brandName: fromName || "Nimsara Liyanage",
        replyToEmail: replyTo || fromEmail || "contact@nimsaraliyanage.com",
      }),
    [subject, headline, eyebrow, message, ctaLabel, ctaUrl, fromName, replyTo, fromEmail],
  );

  async function sendEmail(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setSendResult(null);
    const res = await fetch("/api/admin/smtp/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        to,
        subject,
        message,
        orderId: orderId || undefined,
        eyebrow: eyebrow || undefined,
        headline: headline || undefined,
        ...(ctaLabel.trim() ? { ctaLabel: ctaLabel.trim() } : {}),
        ...(ctaUrl.trim() ? { ctaUrl: ctaUrl.trim() } : {}),
      }),
    });
    const body = await res.json().catch(() => ({}));
    setSending(false);
    if (!res.ok) {
      setSendResult({ ok: false, text: body.error ?? "Failed to send email." });
      return;
    }
    setSendResult({ ok: true, text: `Email sent to ${to}.` });
    onClearComposerSeed();
    onRefresh();
  }

  async function saveSmtp(e: FormEvent) {
    e.preventDefault();
    setSavingSmtp(true);
    setSmtpNotice(null);
    const res = await fetch("/api/admin/smtp", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        host,
        port: Number(port) || 587,
        secure,
        user,
        pass,
        fromName,
        fromEmail,
        replyTo: replyTo || fromEmail,
      }),
    });
    const body = await res.json().catch(() => ({}));
    setSavingSmtp(false);
    if (!res.ok) {
      setSmtpNotice({ ok: false, text: body.error ?? "Could not save SMTP settings." });
      return;
    }
    setSmtpNotice({ ok: true, text: "SMTP configuration saved." });
    onRefresh();
  }

  async function verifySmtp() {
    setTestingSmtp(true);
    setSmtpNotice(null);
    const res = await fetch("/api/admin/smtp/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ testRecipient: to || undefined }),
    });
    const body = await res.json().catch(() => ({}));
    setTestingSmtp(false);
    setSmtpNotice({
      ok: res.ok,
      text: res.ok ? body.message : (body.error ?? "SMTP verification failed."),
    });
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Compose Email via SMTP */}
        <form onSubmit={sendEmail} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary" />
              <h2 className="font-display text-2xl text-foreground">Contact Customer (SMTP)</h2>
            </div>
            {customers.length > 0 && (
              <select
                value=""
                onChange={(e) => {
                  const picked = customers.find((c) => c.email === e.target.value);
                  if (picked) {
                    setTo(picked.email);
                    if (!subject) setSubject(`Hello ${picked.firstName} — Nimsara Liyanage`);
                    if (!message) setMessage(`Hi ${picked.firstName},\n\nHope you're doing well!\n\nBest regards,\nNimsara Liyanage`);
                  }
                }}
                className="max-w-[180px] rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs outline-none"
              >
                <option value="">Pick client…</option>
                {customers.map((c) => (
                  <option key={c.email} value={c.email}>
                    {c.firstName} {c.lastName}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {(
              [
                [
                  "Kickoff",
                  "PROJECT KICKOFF",
                  "We’re ready to begin.",
                  "Project Kickoff — Next Steps",
                  "Hi there,\n\nWe have reviewed your requirements and are kicking off your project today. You can reply to questions or drop links anytime inside your Client Portal.",
                ],
                [
                  "Status Update",
                  "PROGRESS UPDATE",
                  "A fresh milestone update.",
                  "Milestone Update on Your Project",
                  "Hi there,\n\nQuick progress update: this phase is moving cleanly and on schedule. Let me know in your order chat if you'd like to review anything early.",
                ],
                [
                  "Payment Reminder",
                  "PAYMENT REMINDER",
                  "Complete your deposit to begin.",
                  "Payment Reminder — Deposit Reference",
                  "Hi there,\n\nFriendly reminder to transfer the order amount using your unique deposit reference and submit your slip inside your Client Portal so we can begin right away.",
                ],
              ] as const
            ).map(([label, eb, hl, sub, msg]) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setEyebrow(eb);
                  setHeadline(hl);
                  setSubject(sub);
                  setMessage(msg);
                }}
                className="rounded-full border border-border bg-background px-3 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {label} preset
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-muted-foreground">
              Recipient Email
              <input
                required
                type="email"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="client@example.com"
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Subject
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Project scope & next steps"
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Template Eyebrow
              <input
                value={eyebrow}
                onChange={(e) => setEyebrow(e.target.value)}
                placeholder="CLIENT DISPATCH"
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Email Headline
              <input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Defaults to Subject"
                className={inputClass}
              />
            </label>
          </div>

          <label className="mt-3 block text-xs font-medium text-muted-foreground">
            Message
            <textarea
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message to the customer…"
              className={inputClass}
            />
          </label>

          {sendResult && (
            <p className={`mt-3 text-xs ${sendResult.ok ? "text-emerald-700" : "text-rose-700"}`}>
              {sendResult.text}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-medium text-foreground hover:bg-muted"
            >
              {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPreview ? "Hide 2026 Preview" : "Preview 2026 Template"}
            </button>
            <button
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-xs font-medium text-primary-foreground disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" /> {sending ? "Sending…" : "Send SMTP email"}
            </button>
          </div>
        </form>

        {/* SMTP Server Settings */}
        <form onSubmit={saveSmtp} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-primary" />
              <h2 className="font-display text-2xl text-foreground">Mail Transport (Gmail / SMTP)</h2>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setHost("smtp.gmail.com");
                  setPort("465");
                  setSecure(true);
                  if (user.includes("@gmail.com")) setFromEmail(user);
                }}
                className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                  host.toLowerCase() === "smtp.gmail.com"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                Gmail App Password
              </button>
              <button
                type="button"
                onClick={() => {
                  if (host.toLowerCase() === "smtp.gmail.com") setHost("");
                  setPort("587");
                  setSecure(false);
                }}
                className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                  host.toLowerCase() !== "smtp.gmail.com"
                    ? "border-secondary bg-secondary text-secondary-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                Custom SMTP
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {host.toLowerCase() === "smtp.gmail.com"
              ? "Ready for Gmail now: enter your Gmail address and 16-character Google App Password (spaces are stripped automatically). Switch to Custom SMTP anytime."
              : "Connect your custom domain mail server (Zoho, Resend, Hostinger, or AWS SES)."}
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-medium text-muted-foreground sm:col-span-2">
              SMTP Host
              <input
                required
                value={host}
                onChange={(e) => setHost(e.target.value)}
                placeholder="smtp.gmail.com"
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Port
              <input
                required
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-muted-foreground">
              {host.toLowerCase() === "smtp.gmail.com" ? "Gmail Address" : "SMTP Username"}
              <input
                value={user}
                onChange={(e) => {
                  const val = e.target.value;
                  setUser(val);
                  if (
                    host.toLowerCase() === "smtp.gmail.com" &&
                    val.includes("@") &&
                    (!fromEmail || fromEmail === "contact@nimsaraliyanage.com" || fromEmail.endsWith("@gmail.com"))
                  ) {
                    setFromEmail(val);
                  }
                }}
                placeholder={host.toLowerCase() === "smtp.gmail.com" ? "yourname@gmail.com" : "contact@nimsaraliyanage.com"}
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              {host.toLowerCase() === "smtp.gmail.com" ? "Google App Password (16 chars)" : "SMTP Password / Key"}
              <input
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder={host.toLowerCase() === "smtp.gmail.com" ? "xxxx xxxx xxxx xxxx" : "App password"}
                className={inputClass}
              />
            </label>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-muted-foreground">
              From Name
              <input
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              From Email
              <input
                required
                type="email"
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={secure}
                onChange={(e) => setSecure(e.target.checked)}
                className="accent-primary"
              />
              Use SSL/TLS (Port 465)
            </label>
            <label className="text-xs text-muted-foreground">
              Reply-To:{" "}
              <input
                value={replyTo}
                onChange={(e) => setReplyTo(e.target.value)}
                className="ml-1 rounded-lg border border-input bg-background px-2.5 py-1 text-xs"
              />
            </label>
          </div>

          {smtpNotice && (
            <p className={`mt-3 flex items-center gap-1.5 text-xs ${smtpNotice.ok ? "text-emerald-700" : "text-rose-700"}`}>
              {smtpNotice.ok && <CheckCircle2 className="h-3.5 w-3.5" />}
              {smtpNotice.text}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              disabled={savingSmtp}
              className="rounded-full bg-secondary px-5 py-2 text-xs font-medium text-secondary-foreground"
            >
              {savingSmtp ? "Saving…" : "Save SMTP"}
            </button>
            <button
              type="button"
              disabled={testingSmtp}
              onClick={verifySmtp}
              className="rounded-full border border-border px-5 py-2 text-xs font-medium hover:bg-muted"
            >
              {testingSmtp ? "Verifying…" : "Verify connection"}
            </button>
          </div>
        </form>
      </div>

      {/* Live 2026 Branded Email Template Preview */}
      {showPreview && (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-primary">
                Live Outgoing Mail Preview
              </p>
              <h3 className="font-display text-2xl text-foreground">
                Editorial 2026 SMTP Template
              </h3>
            </div>
            <span className="rounded-full border border-border bg-background px-3 py-1 font-mono text-[10px] text-muted-foreground">
              Used automatically by receipts, order chat alerts &amp; outreach
            </span>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-[#F4EFE6]">
            <iframe
              title="2026 SMTP Email Template Preview"
              srcDoc={previewHtml}
              sandbox="allow-same-origin"
              className="h-[520px] w-full border-0"
            />
          </div>
        </div>
      )}

      {/* Customer Directory + Email Log */}
      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <h3 className="font-display text-2xl text-foreground">Customer Directory</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="pb-2">Client</th>
                  <th className="pb-2">Phone / City</th>
                  <th className="pb-2">Orders</th>
                  <th className="pb-2 text-right">Spend</th>
                  <th className="pb-2 text-right">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-muted-foreground">
                      No customers found yet.
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.email} className="hover:bg-muted/30">
                      <td className="py-3">
                        <p className="font-medium text-foreground">
                          {c.firstName} {c.lastName}
                        </p>
                        <p className="text-muted-foreground">{c.email}</p>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        <p>{c.phoneE164 || "—"}</p>
                        <p>{[c.city, c.country].filter(Boolean).join(", ")}</p>
                      </td>
                      <td className="py-3 font-mono">{c.ordersCount}</td>
                      <td className="py-3 text-right font-mono">
                        {formatMoney(c.paidSpend + c.pendingSpend)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => {
                            setTo(c.email);
                            setSubject(`Hello ${c.firstName} — Nimsara Liyanage`);
                            setMessage(`Hi ${c.firstName},\n\nFollowing up regarding your service request.\n\nBest regards,\nNimsara Liyanage`);
                          }}
                          className="rounded-lg border border-border px-2.5 py-1 hover:border-primary hover:text-primary"
                        >
                          Email
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-4 font-display text-2xl text-foreground">Email Delivery Log</h3>
          <div className="space-y-2.5">
            {emailLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground">No SMTP emails dispatched yet.</p>
            ) : (
              emailLogs.slice(0, 10).map((log) => (
                <div key={log.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background p-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{log.recipient}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {log.kind} · {new Date(log.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${statusPillClass(log.status)}`}>
                    {log.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
