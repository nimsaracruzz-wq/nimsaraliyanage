export type BlogFaqItem = {
  q: string;
  a: string;
};

export type BlogPostSeo = {
  focusKeyword: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl?: string;
  noIndex?: boolean;
  faqs?: BlogFaqItem[];
};

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  tag: string;
  date: string;
  publishedAtIso: string;
  updatedAtIso: string;
  read: string;
  status: "PUBLISHED" | "DRAFT";
  authorName: string;
  coverImage?: string;
  coverAlt?: string;
  body: string[];
  seo: BlogPostSeo;
};

export type SiteSeoConfig = {
  siteTitle: string;
  siteDescription: string;
  siteKeywords: string;
  canonicalBaseUrl: string;
  authorName: string;
  defaultOgImage: string;
  googleSiteVerification: string;
  twitterHandle: string;
};

export type SeoCheckItem = {
  id: string;
  label: string;
  pass: boolean;
  points: number;
  tip: string;
};

export type SeoAnalysisResult = {
  score: number;
  wordCount: number;
  estimatedRead: string;
  checks: SeoCheckItem[];
};

export const DEFAULT_SITE_SEO: SiteSeoConfig = {
  siteTitle: "Nimsara Liyanage | Entrepreneur & Digital Marketer",
  siteDescription:
    "Discover Nimsara Liyanage, a Sri Lankan entrepreneur and digital marketer exploring technology, account recovery support, digital strategy and innovation.",
  siteKeywords:
    "Nimsara Liyanage, social media consultancy Sri Lanka, hacked account recovery, SEO Sri Lanka, branding Negombo, web development",
  canonicalBaseUrl: "https://nimsaraliyanage.com",
  authorName: "Nimsara Liyanage",
  defaultOgImage: "",
  googleSiteVerification: "",
  twitterHandle: "",
};

export function slugifyBlogTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 96);
}

export function estimateReadTime(body: string[]): { wordCount: number; estimatedRead: string } {
  const words = body
    .join(" ")
    .replace(/[#*_`>-]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 200));
  return { wordCount: words, estimatedRead: `${mins} min` };
}

export function analyzePostSeo(post: Partial<BlogPost>): SeoAnalysisResult {
  const title = (post.title ?? "").trim();
  const slug = (post.slug ?? "").trim().toLowerCase();
  const excerpt = (post.excerpt ?? "").trim();
  const body = Array.isArray(post.body) ? post.body.filter((b) => b.trim().length > 0) : [];
  const fullBodyText = body.join("\n").toLowerCase();
  const firstPara = (body[0] ?? "").toLowerCase();

  const focusKeyword = (post.seo?.focusKeyword ?? "").trim();
  const kwLower = focusKeyword.toLowerCase();
  const kwTokens = kwLower.split(/\s+/).filter((t) => t.length > 2);

  const metaTitle = (post.seo?.metaTitle || title).trim();
  const metaDesc = (post.seo?.metaDescription || excerpt).trim();
  const { wordCount, estimatedRead } = estimateReadTime(body);

  const hasKeywordInSlug = Boolean(
    kwLower &&
      (slug.includes(slugifyBlogTitle(kwLower)) ||
        (kwTokens.length > 0 && kwTokens.every((t) => slug.includes(t)))),
  );
  const hasHeading = body.some((block) => /^\s*#{2,3}\s+/.test(block));

  const checks: SeoCheckItem[] = [
    {
      id: "kw-set",
      label: "Focus keyword defined",
      pass: focusKeyword.length >= 2,
      points: 10,
      tip: "Add a specific target search phrase (e.g. hacked Instagram recovery Sri Lanka).",
    },
    {
      id: "kw-h1",
      label: "Focus keyword in article title (H1)",
      pass: Boolean(kwLower && title.toLowerCase().includes(kwLower)),
      points: 10,
      tip: "Include your exact focus keyword naturally inside the article headline.",
    },
    {
      id: "kw-meta-title",
      label: "Focus keyword in SEO title tag",
      pass: Boolean(kwLower && metaTitle.toLowerCase().includes(kwLower)),
      points: 10,
      tip: "Put the focus keyword near the start of your SEO Meta Title.",
    },
    {
      id: "kw-slug",
      label: "Clean URL slug contains focus keyword",
      pass: hasKeywordInSlug && slug.length > 3 && slug.length <= 75,
      points: 10,
      tip: "Keep your URL slug lowercase with hyphens and include the focus keyword.",
    },
    {
      id: "kw-meta-desc",
      label: "Focus keyword in meta description",
      pass: Boolean(kwLower && metaDesc.toLowerCase().includes(kwLower)),
      points: 10,
      tip: "Mention the focus keyword in the search snippet meta description.",
    },
    {
      id: "kw-intro",
      label: "Focus keyword in opening & body copy",
      pass: Boolean(
        kwLower &&
          (firstPara.includes(kwLower) ||
            (body[1] ?? "").toLowerCase().includes(kwLower)) &&
          fullBodyText.includes(kwLower),
      ),
      points: 10,
      tip: "Use your focus keyword in the opening paragraph so Google understands relevance early.",
    },
    {
      id: "title-len",
      label: "SEO title length optimal (35–60 chars)",
      pass: metaTitle.length >= 35 && metaTitle.length <= 60,
      points: 10,
      tip: `Current SEO title is ${metaTitle.length} chars. Aim for 35–60 chars to avoid Google truncation.`,
    },
    {
      id: "desc-len",
      label: "Meta description length optimal (115–160 chars)",
      pass: metaDesc.length >= 115 && metaDesc.length <= 160,
      points: 10,
      tip: `Current meta description is ${metaDesc.length} chars. Aim for 115–160 chars for full SERP snippets.`,
    },
    {
      id: "headings",
      label: "Structured with H2/H3 subheadings (##)",
      pass: hasHeading,
      points: 10,
      tip: "Start at least one section line with `## Subheading` for Google featured snippets.",
    },
    {
      id: "depth",
      label: "Strong article depth (200+ words & excerpt)",
      pass: wordCount >= 200 && excerpt.length >= 40,
      points: 10,
      tip: `Current length: ${wordCount} words. Write at least 200 words for strong organic ranking.`,
    },
  ];

  const score = checks.reduce((sum, item) => sum + (item.pass ? item.points : 0), 0);
  return { score, wordCount, estimatedRead, checks };
}

export function buildOptimizedPostSeo(post: Partial<BlogPost>): {
  slug: string;
  seo: BlogPostSeo;
} {
  const title = (post.title ?? "").trim() || "Digital Strategy Guide";
  const kw = (post.seo?.focusKeyword ?? "").trim() || title.split(/\s+/).slice(0, 4).join(" ").toLowerCase();
  const rawSlug = post.slug?.trim() || slugifyBlogTitle(title);
  const kwSlug = slugifyBlogTitle(kw);
  const slug = kwSlug && !rawSlug.includes(kwSlug) ? `${kwSlug}-${rawSlug}`.slice(0, 68) : rawSlug;

  let metaTitle = title;
  if (!metaTitle.toLowerCase().includes(kw.toLowerCase())) {
    metaTitle = `${kw} — ${title}`;
  }
  if (metaTitle.length > 58) {
    metaTitle = metaTitle.slice(0, 57).trim();
  }
  if (metaTitle.length < 36) {
    metaTitle = `${metaTitle} | Nimsara Liyanage`.slice(0, 59);
  }

  const baseDesc = (post.excerpt || post.body?.[0] || title).trim();
  let metaDescription = baseDesc.toLowerCase().includes(kw.toLowerCase())
    ? baseDesc
    : `Learn ${kw}: ${baseDesc}`;
  if (metaDescription.length < 120) {
    metaDescription = `${metaDescription} Actionable guide by Nimsara Liyanage covering strategy, security, and measurable digital growth.`;
  }
  if (metaDescription.length > 158) {
    metaDescription = `${metaDescription.slice(0, 155).trim()}...`;
  }

  return {
    slug,
    seo: {
      focusKeyword: kw,
      metaTitle,
      metaDescription,
      ...(post.seo?.canonicalUrl ? { canonicalUrl: post.seo.canonicalUrl } : {}),
      ...(typeof post.seo?.noIndex === "boolean" ? { noIndex: post.seo.noIndex } : {}),
      ...(post.seo?.faqs ? { faqs: post.seo.faqs } : {}),
    },
  };
}

export const posts: BlogPost[] = [
  {
    id: "seed-post-1",
    slug: "recover-hacked-social-media-account",
    title: "Hacked Social Media Account Recovery: First-Hour Action Checklist",
    excerpt:
      "A calm, practical checklist for hacked social media account recovery when your business page or creator profile is compromised.",
    tag: "Recovery",
    date: "Nov 2, 2026",
    publishedAtIso: "2026-11-02T09:00:00.000Z",
    updatedAtIso: "2026-11-02T09:00:00.000Z",
    read: "2 min",
    status: "PUBLISHED",
    authorName: "Nimsara Liyanage",
    body: [
      "Hacked social media account recovery starts in the first 60 minutes after you notice suspicious logins or unauthorized email changes. Losing access to a business page feels like losing your shopfront overnight, so speed and clean evidence collection matter immediately.",
      "## 1. Lock Down Your Primary Email & Devices First",
      "Before filing any platform appeal, change the password on the primary email linked to your account from a clean device. Enable app-based two-factor authentication, sign out unknown browser sessions, and check forwarding rules that attackers sometimes leave behind.",
      "## 2. Preserve Ownership Proof & Use Official Forms",
      "Take screenshots of suspicious security alert emails, original username history, linked Meta Business Manager IDs, and ad billing receipts. Submit only through official platform help centers—never pay unverified third parties DMing claims that they can 'unlock' your account.",
      "## 3. Escalate Brand & Ad Account Compromises Properly",
      "When business pages, ad accounts, or creator profiles face stubborn lockout loops or two-factor hijackers, structured ticket evidence makes the difference between automated rejections and human review. Reach out via our consultancy service if you need hands-on guidance securing and recovering business assets.",
    ],
    seo: {
      focusKeyword: "hacked social media account recovery",
      metaTitle: "Hacked Social Media Account Recovery Checklist (2026)",
      metaDescription:
        "Step-by-step hacked social media account recovery guide for the first hour. Secure email, gather ownership proof, and recover business pages safely.",
      faqs: [
        {
          q: "How fast should I act for hacked social media account recovery?",
          a: "Act within the first hour: secure your primary email account, revoke unknown sessions, and screenshot security alert emails showing changed credentials.",
        },
        {
          q: "Should I pay third-party account unlockers on Instagram or Telegram?",
          a: "No. Unverified 'unlock' claims are almost always scams. Always use official platform recovery channels or verified business support escalation.",
        },
      ],
    },
  },
  {
    id: "seed-post-2",
    slug: "branding-beyond-the-logo",
    title: "Modern Brand Strategy: Why Branding Is More Than Your Logo",
    excerpt:
      "How a clear modern brand strategy shapes customer trust, pricing power, and recognition long before anyone notices your logo mark.",
    tag: "Branding",
    date: "Oct 18, 2026",
    publishedAtIso: "2026-10-18T09:00:00.000Z",
    updatedAtIso: "2026-10-18T09:00:00.000Z",
    read: "2 min",
    status: "PUBLISHED",
    authorName: "Nimsara Liyanage",
    body: [
      "A modern brand strategy defines the promise customers remember when your logo isn't on screen. A logo is only a signature; a brand is the emotional and commercial conviction people feel whenever they encounter your product or service.",
      "## Positioning Beats Visual Polish Alone",
      "Strong brands start with sharp positioning: who you serve, what problem you solve better than alternatives, and why your standard is worth paying for. Even minimalist typography looks expensive when backed by disciplined positioning.",
      "## Consistency Across Every Customer Touchpoint",
      "Once your message is clear, every website headline, onboarding email, invoice, and social post should speak in one coherent voice. When digital design, speed, and communication align seamlessly, referrals compound naturally without heavy ad spend.",
    ],
    seo: {
      focusKeyword: "modern brand strategy",
      metaTitle: "Modern Brand Strategy: Why Branding Goes Beyond a Logo",
      metaDescription:
        "Discover why a clear modern brand strategy drives trust, customer recall, and pricing power across your website, content, and client experience.",
    },
  },
  {
    id: "seed-post-3",
    slug: "why-your-business-needs-a-fast-website",
    title: "Fast Business Website Design: Why Speed Wins Google Traffic in 2026",
    excerpt:
      "Why fast business website design directly boosts Google rankings, mobile conversions, and buyer confidence in 2026.",
    tag: "Web Development",
    date: "Oct 3, 2026",
    publishedAtIso: "2026-10-03T09:00:00.000Z",
    updatedAtIso: "2026-10-03T09:00:00.000Z",
    read: "2 min",
    status: "PUBLISHED",
    authorName: "Nimsara Liyanage",
    body: [
      "Fast business website design is no longer an optional technical detail—it is the first impression clients judge before they ever send a message. In 2026, mobile visitors leave sluggish pages within three seconds and Google rewards Core Web Vitals performance.",
      "## Speed Directly Impacts Search Rankings & Ad ROI",
      "Whether visitors arrive from Google Search, Instagram ads, or WhatsApp referrals, every extra second of load delay drops inquiry conversion rates. Clean server-side rendering, compact WebP assets, and disciplined typography keep pages responsive everywhere.",
      "## Turn Traffic Into Trackable Client Orders",
      "A fast modern website paired with transparent service pricing, instant online checkout, and clean client communication turns passive visitors into paying customers reliably around the clock.",
    ],
    seo: {
      focusKeyword: "fast business website design",
      metaTitle: "Fast Business Website Design & Google SEO in 2026",
      metaDescription:
        "Learn how fast business website design improves Google search rankings, mobile load speeds, and client conversion rates for growing brands in 2026.",
    },
  },
];
