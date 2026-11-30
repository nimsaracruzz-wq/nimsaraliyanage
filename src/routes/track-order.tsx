import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Footer, Nav, EMAIL } from "@/components/site";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/track-order")({
  head: () =>
    createSeoHead({
      title: "Track an Order | Nimsara Liyanage",
      description: "Check the status of an existing service order.",
      noIndex: true,
    }),
  component: TrackOrder,
});

function TrackOrder() {
  const [submitted, setSubmitted] = useState(false);
  const input = "mt-2 w-full rounded-2xl border border-input bg-background px-5 py-3.5 text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setSubmitted(true); }
  return <main className="min-h-screen overflow-x-clip bg-background text-foreground"><div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" /><Nav /><section className="relative z-10 px-4 pb-20 pt-32 sm:px-6"><div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[1fr_0.9fr]"><div className="rounded-[2rem] bg-secondary p-8 text-secondary-foreground shadow-soft sm:p-12"><p className="font-mono text-sm text-primary">ORDER TRACKING</p><h1 className="mt-4 font-display text-5xl leading-[0.9] sm:text-7xl">Your work,<br /><span className="italic text-primary">in view.</span></h1><p className="mt-7 max-w-md text-secondary-foreground/70">Enter the order number from your confirmation email and the email address used at checkout to view your payment and service progress.</p></div><form onSubmit={submit} className="rounded-[2rem] bg-card p-8 shadow-soft sm:p-12"><h2 className="font-display text-4xl">Find your order</h2><p className="mt-3 text-sm text-muted-foreground">Your order number looks like <span className="font-mono text-foreground">NL1001</span>.</p><label className="mt-8 block text-sm">Order number<span className="ml-1 text-primary">*</span><input required name="orderNumber" pattern="NL[0-9]+" placeholder="NL1001" className={input} /></label><label className="mt-5 block text-sm">Checkout email<span className="ml-1 text-primary">*</span><input required type="email" name="email" autoComplete="email" placeholder="you@example.com" className={input} /></label><button className="mt-7 w-full rounded-full bg-primary px-6 py-4 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.01]">Track order</button>{submitted && <div className="mt-5 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">Secure order lookup will be available as soon as the server-side order API is connected. For immediate assistance, contact <a className="text-foreground underline" href={`mailto:${EMAIL}`}>{EMAIL}</a>.</div>}</form></div></section><Footer /></main>;
}
