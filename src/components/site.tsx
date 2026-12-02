import { AnimatePresence, motion, useScroll, type Variants } from "motion/react";
import { ArrowUpRight, Facebook, Instagram, Menu, X, Youtube } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import signatureBlack from "@/assets/signature-black.png";

export const ease = [0.22, 1, 0.36, 1] as const;
export const EMAIL = "contact@nimsaraliyanage.com";
export const PHONE = "+94 71-896-9472";
export const WHATSAPP = "94718969472";

export const rise: Variants = {
  hidden: { opacity: 0, y: 40, filter: "blur(8px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 1, ease } },
};

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={rise}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      transition={{ delay }}
    >
      {children}
    </motion.div>
  );
}


const links = [
  ["About", "/#about"],
  ["Expertise", "/#expertise"],
  ["Insights", "/#insights"],
  ["Blog", "/blog"],
  ["Contact", "/#contact"],
] as const;

const socialLinks = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/nimsaraliyanage.official",
    icon: <Facebook className="h-4 w-4" aria-hidden="true" />,
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/nimsara_liyanage",
    icon: <Instagram className="h-4 w-4" aria-hidden="true" />,
  },
  {
    name: "X",
    href: "https://x.com/nimsara_online",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M18.9 1.15h3.68l-8.04 9.16L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.59l5.25 6.93zm-1.29 19.49h2.04L6.49 3.24H4.3z" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/nimsaraliyanage",
    icon: <Youtube className="h-4 w-4" aria-hidden="true" />,
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@nimsaraliyanage",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M19.59 6.69a4.79 4.79 0 0 1-3.77-4.1V2h-3.55v13.67a2.9 2.9 0 1 1-2.9-2.9c.35 0 .69.06 1.01.18v-3.7a6.5 6.5 0 1 0 5.44 6.42V8.03a8.3 8.3 0 0 0 4.85 1.56V6.04c-.37 0-.74-.04-1.08-.12z" />
      </svg>
    ),
  },
] as const;

const policyLinks = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
  { label: "Refund Policy", href: "/refund-policy" },
] as const;

const exploreLinks = [
  { label: "About Nimsara", href: "/about" },
  { label: "Social media recovery", href: "/social-media-recovery-sri-lanka" },
  { label: "Digital marketing", href: "/digital-marketing-sri-lanka" },
  { label: "SEO", href: "/seo-sri-lanka" },
  { label: "Web development", href: "/web-development-sri-lanka" },
  { label: "Branding", href: "/branding" },
  { label: "E-commerce consulting", href: "/ecommerce-consulting-sri-lanka" },
  { label: "Journal", href: "/blog" },
] as const;

export function Nav() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => scrollY.on("change", (v) => setScrolled(v > 40)), [scrollY]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-secondary/20 backdrop-blur-[2px] sm:hidden"
          />
        )}
      </AnimatePresence>

      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1, ease, delay: 0.2 }}
        className="fixed inset-x-0 top-4 z-50 flex flex-col items-center px-4"
      >
        <motion.nav
          layout
          className={`flex w-full max-w-md items-center justify-between gap-2 rounded-full border border-border bg-glass p-1.5 backdrop-blur-xl transition-shadow sm:w-auto sm:max-w-none sm:gap-1 ${scrolled || mobileOpen ? "shadow-soft" : ""}`}
        >
          <a
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center rounded-full pl-2 pr-2"
          >
            <img
              src={signatureBlack}
              alt="Nimsara Liyanage"
              className="h-8 w-auto object-contain"
            />
          </a>

          <div className="hidden items-center sm:flex">
            {links.map(([l, h]) => (
              <a
                key={h}
                href={h}
                className="rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {l}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <a
              href="/account"
              onClick={() => setMobileOpen(false)}
              className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.03]"
            >
              My account
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background/80 text-foreground transition-colors hover:bg-muted sm:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </motion.nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.28, ease }}
              className="mt-2.5 w-full max-w-md overflow-hidden rounded-[1.75rem] border border-border bg-card/95 p-4 shadow-soft backdrop-blur-2xl sm:hidden"
            >
              <div className="flex flex-col divide-y divide-border/70">
                {links.map(([label, href], index) => (
                  <a
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className="group flex items-center justify-between py-3 text-foreground transition-colors hover:text-primary"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="font-mono text-[11px] text-primary">
                        0{index + 1}
                      </span>
                      <span className="font-display text-2xl tracking-tight">
                        {label}
                      </span>
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-xs text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:bg-primary group-hover:text-primary-foreground">
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                <a
                  href="/track-order"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-border bg-background/80 px-3.5 py-1.5 font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Track Your Order
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>
    </>
  );
}


export function Footer() {
  return (
    <footer className="px-4 pb-10 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <p className="select-none font-display text-[18vw] leading-none tracking-tighter text-muted">Nimsara</p>
        <nav
          aria-label="Explore pages"
          className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[1.75rem] border border-border bg-card/70 p-5 text-sm text-muted-foreground sm:p-6"
        >
          <span className="font-mono text-[10px] tracking-[0.18em] text-primary">EXPLORE</span>
          {exploreLinks.map(({ label, href }) => (
            <a key={href} href={href} className="transition-colors hover:text-foreground">
              {label}
            </a>
          ))}
        </nav>
        <div className="mb-6 flex flex-col gap-4 rounded-[1.75rem] border border-border bg-card/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-primary">FOLLOW ALONG</p>
            <p className="mt-1 text-sm text-muted-foreground">Connect with Nimsara on social media.</p>
          </div>
          <nav aria-label="Social media" className="flex flex-wrap gap-2">
            {socialLinks.map(({ name, href, icon }) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Follow Nimsara on ${name}`}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-background px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {icon}
                <span>{name}</span>
              </a>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-4 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:justify-between">
          <span>© Nimsara Liyanage 2026. All rights reserved.</span>
          <div className="flex flex-wrap gap-4">
            {policyLinks.map(({ label, href }) => (
              <a key={href} href={href} className="hover:text-foreground">{label}</a>
            ))}
            <a href="/track-order" className="hover:text-foreground">Track Your Order</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

