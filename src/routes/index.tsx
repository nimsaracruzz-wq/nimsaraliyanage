import { createFileRoute } from "@tanstack/react-router";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  AnimatePresence,
} from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import Lenis from "lenis";
import portrait from "@/assets/nimsara-portrait.webp";
import signatureBlack from "@/assets/signature-black.png";
import { Nav, Footer, Reveal, ease, EMAIL, PHONE, WHATSAPP } from "@/components/site";
import { Preloader } from "@/components/preloader";
import { getHomeSeoAndInsightsFn } from "@/lib/blog-fn";
import type { BlogPost } from "@/lib/posts";
import { JsonLd } from "@/components/JsonLd";
import { DEFAULT_SOCIAL_IMAGE, homeJsonLdGraph, PRIMARY_SEO_KEYWORDS } from "@/lib/seo";

export const Route = createFileRoute("/")({
  loader: () => getHomeSeoAndInsightsFn(),
  head: ({ loaderData }) => {
    const seo = loaderData?.siteSeo;
    const base = (seo?.canonicalBaseUrl || "https://nimsaraliyanage.com").replace(/\/+$/, "");
    const title =
      seo?.siteTitle ||
      "Nimsara Liyanage | Sri Lankan Entrepreneur, Digital Marketing, SEO & Social Media Recovery";
    const description =
      seo?.siteDescription ||
      "Official website of Nimsara Liyanage — Sri Lankan entrepreneur & digital marketer offering social media account recovery assistance, SEO services, web development, e-commerce consulting, and personal branding.";
    const ogImage = seo?.defaultOgImage || DEFAULT_SOCIAL_IMAGE;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "keywords", content: seo?.siteKeywords || PRIMARY_SEO_KEYWORDS },
        { name: "author", content: "Nimsara Liyanage" },
        { name: "geo.region", content: "LK" },
        { name: "geo.placename", content: "Negombo, Sri Lanka" },
        {
          name: "robots",
          content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
        },
        ...(seo?.googleSiteVerification
          ? [{ name: "google-site-verification", content: seo.googleSiteVerification }]
          : []),
        { property: "og:site_name", content: "Nimsara Liyanage" },
        { property: "og:locale", content: "en_LK" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: `${base}/` },
        { property: "og:image", content: ogImage },
        { property: "og:image:alt", content: "Portrait of Nimsara Liyanage" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:site", content: "@nimsara_online" },
        { name: "twitter:creator", content: "@nimsara_online" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: ogImage },
      ],
      links: [
        { rel: "canonical", href: `${base}/` },
        { rel: "alternate", href: `${base}/llms.txt`, type: "text/plain", title: "LLMs Summary" },
        { rel: "alternate", href: `${base}/llms-full.txt`, type: "text/plain", title: "LLMs Full Knowledge Guide" },
      ],
    };
  },
  component: Index,
});


function SplitWords({ text, className, delay = 0, start = true }: { text: string; className?: string; delay?: number; start?: boolean }) {
  return (
    <span className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: "110%" }}
            animate={start ? { y: 0 } : { y: "110%" }}
            transition={{ duration: 1.1, ease, delay: delay + i * 0.07 }}
          >
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </span>
  );
}

function Magnetic({ children }: { children: ReactNode }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 15 });
  const sy = useSpring(y, { stiffness: 200, damping: 15 });
  return (
    <motion.div
      style={{ x: sx, y: sy }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.3);
        y.set((e.clientY - r.top - r.height / 2) * 0.3);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      className="inline-block"
    >
      {children}
    </motion.div>
  );
}

function Hero({ loaded }: { loaded: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const circleScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);
  return (
    <section id="top" ref={ref} className="relative overflow-hidden px-4 pt-24 pb-0 sm:px-6 lg:pt-28">
      <div className="mx-auto grid max-w-7xl items-end gap-2 lg:grid-cols-12 lg:gap-4">
        <div className="relative z-20 flex flex-col justify-between gap-7 pt-2 pb-4 sm:gap-8 sm:pt-4 sm:pb-8 lg:col-span-7 lg:self-center lg:pt-6 lg:pb-12">
          <h1 className="font-display text-[clamp(2.25rem,5.5vw,5.75rem)] leading-[0.92]">
            <SplitWords text="Hey there, I'm" delay={0.08} start={loaded} />
            <br />
            {loaded ? (
              <motion.span
                layoutId="hero-name"
                transition={{ duration: 0.85, ease }}
                className="relative z-[95] inline-block whitespace-nowrap italic font-[500] text-primary"
              >
                Nimsara Liyanage
              </motion.span>
            ) : (
              <span className="invisible inline-block whitespace-nowrap italic font-[500] text-primary">
                Nimsara Liyanage
              </span>
            )}
          </h1>
          <Reveal delay={0.9} className="flex flex-col items-start gap-6 sm:gap-7">
            <p className="max-w-sm text-balance text-muted-foreground">
              Building businesses, shaping digital experiences and creating opportunities through
              technology, creativity and strategy.
            </p>
            <img
              src={signatureBlack}
              alt="Nimsara Liyanage handwritten signature"
              width={1024}
              height={341}
              className="block h-auto w-full max-w-[60%] select-none object-contain object-left sm:max-w-[300px] lg:max-w-[340px] xl:max-w-[360px]"
            />
            <Magnetic>
              <a
                href="#services"
                className="group inline-flex items-center gap-3 rounded-full bg-secondary py-2 pr-2 pl-6 text-sm text-secondary-foreground"
              >
                Explore services
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-500 group-hover:rotate-45">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </a>
            </Magnetic>
          </Reveal>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={loaded ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 1.05, ease, delay: 0.18 }}
          className="relative z-10 mt-2 ml-auto flex w-[92%] max-w-[440px] items-end justify-end sm:-mt-8 sm:w-[70%] sm:max-w-[500px] lg:col-span-5 lg:mt-0 lg:-ml-10 lg:w-[108%] lg:max-w-[580px]"
        >
          {/* Soft warm beige backdrop disc */}
          <motion.div
            style={{ scale: circleScale }}
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-8 aspect-square w-[82%] rounded-full bg-muted/75 sm:right-2 sm:top-6 lg:-right-2 lg:top-8 lg:w-[86%]"
          />
          {/* Thin terracotta editorial arc */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 bottom-[14%] aspect-square w-[58%] rounded-full border border-primary/50 sm:-right-16 lg:-right-20 lg:w-[62%]"
          />
          <motion.img
            style={{
              y: imgY,
              maskImage:
                "linear-gradient(to top, transparent 0%, black 22%), linear-gradient(to right, transparent 0%, black 16%), linear-gradient(to left, transparent 0%, black 7%)",
              WebkitMaskImage:
                "linear-gradient(to top, transparent 0%, black 22%), linear-gradient(to right, transparent 0%, black 16%), linear-gradient(to left, transparent 0%, black 7%)",
              maskComposite: "intersect",
              WebkitMaskComposite: "source-in",
            }}
            src={portrait}
            alt="Nimsara Liyanage portrait"
            width={819}
            height={1024}
            fetchPriority="high"
            className="relative z-10 block h-auto w-full select-none object-contain object-bottom drop-shadow-[0_18px_36px_rgba(32,26,20,0.08)]"
          />
        </motion.div>
      </div>
      {/* Smooth bottom blend into the marquee strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 bg-gradient-to-t from-background via-background/70 to-transparent sm:h-20"
      />
    </section>
  );
}

function Marquee() {
  const words = ["Social Media", "Branding", "SEO", "SEM", "Content", "E‑Commerce", "Strategy"];
  return (
    <div className="overflow-hidden border-y border-border py-6">
      <motion.div
        className="flex w-max gap-12 font-display text-4xl sm:text-5xl"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 30, ease: "linear", repeat: Infinity }}
      >
        {[...words, ...words].map((w, i) => (
          <span key={i} className="flex items-center gap-12">
            {w}
            <span className="text-primary">✦</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

function SectionLabel({ n, children }: { n: string; children: ReactNode }) {
  return (
    <div className="mb-10 flex items-center gap-3 text-sm text-muted-foreground">
      <span className="rounded-full bg-muted px-3 py-1 font-mono text-xs">{n}</span>
      {children}
    </div>
  );
}

const specs = [
  {
    t: "Entrepreneurship",
    d: "Exploring business opportunities, developing digital ventures and building ideas into practical business solutions.",
  },
  {
    t: "Digital Marketing",
    d: "Helping brands strengthen their online presence through digital strategy, social media, SEO, content and marketing initiatives.",
  },
  {
    t: "Technology & Development",
    d: "Exploring modern web technologies and developing websites, applications and e-commerce experiences.",
  },
  {
    t: "Business Strategy",
    d: "Understanding business challenges and identifying digital opportunities that support growth and innovation.",
  },
];

function Specialization() {
  const [open, setOpen] = useState(0);
  return (
    <section id="expertise" className="px-4 py-28 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <SectionLabel n="01">Professional identity</SectionLabel>
        <Reveal>
          <h2 className="mb-14 max-w-3xl font-display text-5xl leading-[0.95] sm:text-7xl">
            More than just <span className="italic text-primary">digital</span>
          </h2>
        </Reveal>
        <div className="divide-y divide-border border-y border-border">
          {specs.map((s, i) => (
            <button key={s.t} onMouseEnter={() => setOpen(i)} onClick={() => setOpen(i)} className="block w-full py-8 text-left">
              <div className="flex items-baseline gap-6">
                <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                <motion.span
                  animate={{ x: open === i ? 16 : 0, color: open === i ? "var(--primary)" : "var(--foreground)" }}
                  transition={{ duration: 0.6, ease }}
                  className="font-display text-3xl sm:text-5xl"
                >
                  {s.t}
                </motion.span>
              </div>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.p
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.6, ease }}
                    className="ml-12 max-w-xl overflow-hidden pt-4 text-muted-foreground"
                  >
                    {s.d}
                  </motion.p>
                )}
              </AnimatePresence>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

type StoreService = {
  id: string;
  name: string;
  shortDescription: string;
  price: number;
  currency: string;
  slug: string;
  tags: string[];
  dark: boolean;
  buttonMode: "CHECKOUT" | "CONTACT_FIRST" | "BOTH";
  primaryLabel: string;
  secondaryLabel: string;
  contactNote: string;
};

type StoreCampaign = {
  id: string;
  name: string;
  headline: string;
  badge: string;
  couponCode: string;
  targetSlug: string;
};

const fallbackServices: StoreService[] = [
  {
    id: "svc-1",
    name: "Social Media Consultancy",
    shortDescription: "Social media strategy, digital presence development, account security guidance and platform recovery support.",
    price: 18500,
    currency: "LKR",
    slug: "social-media-consultancy",
    tags: ["Strategy", "Security", "Recovery"],
    dark: true,
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    contactNote: "",
  },
  {
    id: "svc-2",
    name: "Web & App Development",
    shortDescription: "Modern websites, web applications, mobile solutions and custom e-commerce platforms.",
    price: 65000,
    currency: "LKR",
    slug: "web-app-development",
    tags: ["Websites", "Web apps", "Mobile", "E‑commerce"],
    dark: false,
    buttonMode: "CONTACT_FIRST",
    primaryLabel: "Contact before placing",
    secondaryLabel: "WhatsApp scope",
    contactNote: "Custom scope & timeline — please contact before placing an order.",
  },
  {
    id: "svc-3",
    name: "Digital Marketing",
    shortDescription: "Search engine optimization, search engine marketing, content strategy and online brand growth.",
    price: 24500,
    currency: "LKR",
    slug: "digital-marketing",
    tags: ["SEO", "SEM", "Content"],
    dark: false,
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    contactNote: "",
  },
  {
    id: "svc-4",
    name: "Branding & Creative Strategy",
    shortDescription: "Brand positioning, visual identity, creative direction and digital communication.",
    price: 32000,
    currency: "LKR",
    slug: "branding-creative-strategy",
    tags: ["Positioning", "Identity", "Creative"],
    dark: false,
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    contactNote: "",
  },
  {
    id: "svc-5",
    name: "E‑Commerce Consulting",
    shortDescription: "Online business development, e-commerce strategy, store experiences and digital commerce solutions.",
    price: 20000,
    currency: "LKR",
    slug: "e-commerce-consulting",
    tags: ["Commerce", "Stores", "Growth"],
    dark: false,
    buttonMode: "BOTH",
    primaryLabel: "Select service",
    secondaryLabel: "Inquire",
    contactNote: "",
  },
];

function Services() {
  const [services, setServices] = useState<StoreService[]>(fallbackServices);
  const [campaigns, setCampaigns] = useState<StoreCampaign[]>([]);

  useEffect(() => {
    fetch("/api/public/catalog")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.services) && data.services.length > 0) {
          setServices(data.services);
        }
        if (Array.isArray(data?.campaigns)) {
          setCampaigns(data.campaigns);
        }
      })
      .catch(() => { });
  }, []);

  const sitewideCampaign = campaigns.find((c) => c.targetSlug === "all") ?? campaigns[0];

  return (
    <section id="services" className="px-4 py-28 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <SectionLabel n="02">Services</SectionLabel>
        <Reveal>
          <div className="mb-14 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <h2 className="font-display text-5xl leading-[0.95] sm:text-7xl">
              Pick what you <span className="italic text-primary">need</span>
            </h2>
            {sitewideCampaign && (
              <div className="inline-flex flex-wrap items-center gap-3 self-start rounded-full border border-primary/30 bg-card px-4 py-2 text-xs shadow-soft">
                <span className="rounded-full bg-primary px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary-foreground">
                  {sitewideCampaign.badge}
                </span>
                <span className="text-foreground">{sitewideCampaign.headline}</span>
                {sitewideCampaign.couponCode && (
                  <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono font-medium text-primary">
                    {sitewideCampaign.couponCode}
                  </span>
                )}
              </div>
            )}
          </div>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => {
            const matchedCampaign = campaigns.find((c) => c.targetSlug === s.slug) ?? sitewideCampaign;
            const couponParam = matchedCampaign?.couponCode
              ? `&coupon=${encodeURIComponent(matchedCampaign.couponCode)}`
              : "";
            const whatsappHref = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
              s.buttonMode === "CONTACT_FIRST"
                ? `Hi Nimsara, I'd like to discuss ${s.name} before placing an order.`
                : `Hi Nimsara, I'd like to inquire about ${s.name}.`,
            )}`;
            const emailHref = `mailto:${EMAIL}?subject=${encodeURIComponent(`Inquiry: ${s.name}`)}`;

            return (
              <Reveal key={s.id} delay={Math.min(i * 0.08, 0.35)}>
                <motion.div
                  whileHover={{ y: -8 }}
                  transition={{ type: "spring", stiffness: 200, damping: 20 }}
                  className={`group flex h-full min-h-[420px] flex-col justify-between rounded-[2rem] p-8 shadow-soft sm:p-10 ${s.dark ? "bg-secondary text-secondary-foreground" : "bg-card"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-1.5">
                      <span className="font-mono text-xs opacity-60">
                        {String(i + 1).padStart(2, "0")} / Service
                      </span>
                      {s.buttonMode === "CONTACT_FIRST" && (
                        <span className="inline-flex w-fit items-center rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-primary">
                          Contact before ordering
                        </span>
                      )}
                    </div>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-500 group-hover:rotate-45">
                      <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                  <div>
                    <h3 className="mb-4 font-display text-4xl">{s.name}</h3>
                    <p className="mb-5 max-w-sm opacity-70">{s.shortDescription}</p>
                    <p className="mb-5 font-mono text-lg text-primary">
                      {s.currency} {s.price.toLocaleString("en-LK")}
                      {s.buttonMode === "CONTACT_FIRST" && (
                        <span className="ml-2 font-sans text-xs opacity-65">starting scope</span>
                      )}
                    </p>
                    <div className="mb-7 flex flex-wrap gap-2">
                      {s.tags.map((t) => (
                        <span key={t} className="rounded-full border border-current/20 px-3 py-1 text-xs opacity-80">
                          {t}
                        </span>
                      ))}
                    </div>
                    {s.buttonMode === "CONTACT_FIRST" ? (
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.03]"
                        >
                          {s.primaryLabel || "Contact before placing"}
                        </a>
                        <a
                          href={emailHref}
                          className="inline-flex rounded-full border border-current/25 px-5 py-3 text-sm font-medium transition-colors hover:bg-primary hover:text-primary-foreground"
                        >
                          Email brief
                        </a>
                      </div>
                    ) : s.buttonMode === "CHECKOUT" ? (
                      <a
                        href={`/checkout?service=${encodeURIComponent(s.slug)}${couponParam}`}
                        className="inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.03]"
                      >
                        {s.primaryLabel || "Select service"}
                      </a>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={`/checkout?service=${encodeURIComponent(s.slug)}${couponParam}`}
                          className="inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.03]"
                        >
                          {s.primaryLabel || "Select service"}
                        </a>
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex rounded-full border border-current/25 px-6 py-3 text-sm font-medium transition-colors hover:bg-primary hover:text-primary-foreground"
                        >
                          {s.secondaryLabel || "Inquire"}
                        </a>
                      </div>
                    )}
                  </div>
                </motion.div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function About() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const text =
    "Nimsara Liyanage is a Sri Lankan entrepreneur, digital marketer and technology enthusiast passionate about business innovation, digital transformation and creative problem-solving.";
  const words = text.split(" ");
  return (
    <section id="about" className="px-4 py-28 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <SectionLabel n="03">About me</SectionLabel>
        <p ref={ref} className="font-display text-4xl leading-[1.1] sm:text-6xl">
          {words.map((w, i) => (
            <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
              {w}
            </Word>
          ))}
        </p>
        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          {[
            ["Innovation", "Exploring new ideas, technologies and possibilities."],
            ["Purpose", "Creating solutions that deliver genuine value."],
            ["Growth", "Learning continuously and building for the future."],
          ].map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.1} className="rounded-3xl bg-card p-6 shadow-soft">
              <div className="mb-8 h-2 w-8 rounded-full bg-primary" />
              <h4 className="mb-2 font-medium">{t}</h4>
              <p className="text-sm text-muted-foreground">{d}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Insights({ latestPosts }: { latestPosts: BlogPost[] }) {
  return (
    <section id="insights" className="px-4 py-16 sm:px-6 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-8 overflow-hidden rounded-3xl bg-secondary p-6 text-secondary-foreground sm:gap-10 sm:rounded-[2.5rem] sm:p-14 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="min-w-0">
          <SectionLabel n="04">Insights</SectionLabel>
          <h2 className="font-display text-4xl leading-[0.98] sm:text-6xl lg:text-7xl">
            Ideas, experiences & <span className="italic text-primary">perspectives</span>
          </h2>
          {latestPosts.length > 0 && (
            <div className="mt-6 space-y-2 border-t border-secondary-foreground/15 pt-5 sm:mt-8 sm:space-y-2.5 sm:pt-6">
              {latestPosts.map((post) => (
                <a
                  key={post.slug}
                  href={`/blog/${encodeURIComponent(post.slug)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-w-0 items-start justify-between gap-3 rounded-xl py-1.5 text-sm leading-snug text-secondary-foreground/80 transition hover:text-primary sm:items-center"
                >
                  <span className="min-w-0 flex-1 break-words sm:truncate">{post.title}</span>
                  <span className="shrink-0 pt-0.5 text-primary transition-transform group-hover:translate-x-0.5 sm:pt-0">
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col justify-end">
          <p className="mb-6 max-w-md text-base leading-relaxed opacity-70 sm:mb-8 sm:text-lg">
            Thoughts and experiences across entrepreneurship, digital marketing, technology, business development and digital innovation.
          </p>
          <a href="/blog" className="inline-flex w-fit items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm text-primary-foreground">
            Explore insights
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

function Word({ children, progress, range }: { children: string; progress: ReturnType<typeof useScroll>["scrollYProgress"]; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.15, 1]);
  return (
    <motion.span style={{ opacity }} className="inline-block">
      {children}&nbsp;
    </motion.span>
  );
}

function Contact() {
  const [service, setService] = useState("General enquiry");
  const [status, setStatus] = useState<"idle" | "sent">("idle");
  useEffect(() => {
    const h = (e: Event) => setService((e as CustomEvent<string>).detail);
    window.addEventListener("pick-service", h);
    return () => window.removeEventListener("pick-service", h);
  }, []);
  const field = "w-full rounded-2xl border border-input bg-background px-5 py-4 outline-none transition focus:border-primary";
  return (
    <section id="contact" className="px-4 py-28 sm:px-6">
      <div className="mx-auto grid max-w-7xl gap-6 overflow-hidden rounded-[2.5rem] bg-secondary p-8 text-secondary-foreground sm:p-14 lg:grid-cols-2">
        <div className="flex flex-col justify-between gap-10">
          <div>
            <SectionLabel n="05">Let's connect</SectionLabel>
            <h2 className="font-display text-6xl leading-[0.9] sm:text-8xl">
              Have an idea? <span className="italic text-primary">Let's make it happen.</span>
            </h2>
          </div>
          <div className="space-y-2 text-lg">
            <a href={`mailto:${EMAIL}`} className="block hover:text-primary">{EMAIL}</a>
            <a href="tel:+94718969472" className="block hover:text-primary">{PHONE}</a>
            <p className="opacity-60">Negombo, Sri Lanka</p>
          </div>
        </div>
        <form
          className="space-y-4 rounded-[2rem] bg-card p-6 text-card-foreground sm:p-8"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const body = `${f.get("message")}\n\n— ${f.get("name")} (${f.get("email")})`;
            window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(service)}&body=${encodeURIComponent(body)}`;
            setStatus("sent");
          }}
        >
          <div className="flex flex-wrap gap-2">
            {["General enquiry", ...fallbackServices.map((s) => s.name)].map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => setService(s)}
                className="relative rounded-full px-4 py-2 text-sm"
              >
                {service === s && (
                  <motion.span layoutId="pill" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 300, damping: 30 }} />
                )}
                <span className={`relative ${service === s ? "text-primary-foreground" : "text-muted-foreground"}`}>{s}</span>
              </button>
            ))}
          </div>
          <input required name="name" placeholder="Your name" className={field} />
          <input required type="email" name="email" placeholder="Email address" className={field} />
          <textarea required name="message" rows={5} placeholder="Tell me about your project" className={field} />
          <button className="w-full rounded-full bg-secondary py-4 font-medium text-secondary-foreground transition-transform hover:scale-[1.01]">
            Contact me
          </button>
          <AnimatePresence>
            {status === "sent" && (
              <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-center text-sm text-primary">
                Thank you — your email app is opening with your message.
              </motion.p>
            )}
          </AnimatePresence>
        </form>
      </div>
    </section>
  );
}

function Index() {
  const { latestPosts } = Route.useLoaderData();
  const [loaded, setLoaded] = useState(false);
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.09, anchors: true });
    let id = 0;
    const raf = (t: number) => {
      lenis.raf(t);
      id = requestAnimationFrame(raf);
    };
    id = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(id);
      lenis.destroy();
    };
  }, []);
  return (
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <JsonLd data={homeJsonLdGraph} />
      <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
      <motion.div style={{ scaleX: bar }} className="fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-primary" />
      <Preloader onDone={() => setLoaded(true)} />
      <Nav />
      <div className="relative z-10">
        <Hero loaded={loaded} />
        <Marquee />
        <Specialization />
        <Services />
        <About />
        <Insights latestPosts={latestPosts} />
        <Contact />
        <Footer />
      </div>
    </main>
  );
}
