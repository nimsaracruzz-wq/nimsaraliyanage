import portrait from "@/assets/nimsara-portrait.webp";

export const SITE_URL = "https://nimsaraliyanage.com";
export const SITE_NAME = "Nimsara Liyanage";
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const SERVICE_ORG_ID = `${SITE_URL}/#organization`;
export const DEFAULT_SOCIAL_IMAGE = new URL(portrait, `${SITE_URL}/`).toString();

export const SOCIAL_PROFILES = [
  "https://www.facebook.com/nimsaraliyanage.official",
  "https://www.instagram.com/nimsara_liyanage",
  "https://x.com/nimsara_online",
  "https://www.youtube.com/nimsaraliyanage",
  "https://www.tiktok.com/@nimsaraliyanage",
] as const;

export const PRIMARY_SEO_KEYWORDS = [
  "Nimsara Liyanage",
  "Nimsara",
  "Nimsaraliyanage",
  "Nimsara Liyanage Sri Lanka",
  "Nimsara Liyanage Official",
  "Nimsara Liyanage Website",
  "Nimsara Liyanage Entrepreneur",
  "Nimsara Digital Entrepreneur",
  "Nimsara Liyanage Profile",
  "Nimsaraliyanage.com",
  "Sri Lankan Entrepreneur",
  "Entrepreneur Sri Lanka",
  "Digital Entrepreneur Sri Lanka",
  "Young Entrepreneur Sri Lanka",
  "Personal Brand Sri Lanka",
  "Social Media Recovery Sri Lanka",
  "Social Media Account Recovery",
  "Instagram Account Recovery Sri Lanka",
  "Facebook Account Recovery Sri Lanka",
  "YouTube Account Recovery Sri Lanka",
  "Hacked Instagram Account Recovery",
  "Hacked Facebook Account Recovery",
  "Disabled Instagram Account Recovery",
  "Disabled Facebook Account",
  "Social Media Recovery Expert Sri Lanka",
  "Social Media Security Sri Lanka",
  "Account Recovery Assistance",
  "Hacked Social Media Account",
  "Digital Marketing Sri Lanka",
  "Digital Marketing Services Sri Lanka",
  "Digital Marketing Expert Sri Lanka",
  "Social Media Marketing Sri Lanka",
  "Social Media Management Sri Lanka",
  "Content Marketing Sri Lanka",
  "Online Marketing Sri Lanka",
  "Digital Strategy Sri Lanka",
  "Digital Growth Sri Lanka",
  "Online Business Sri Lanka",
  "SEO Sri Lanka",
  "SEO Services Sri Lanka",
  "SEO Expert Sri Lanka",
  "SEO Specialist Sri Lanka",
  "SEO Consultant Sri Lanka",
  "Technical SEO",
  "On Page SEO",
  "Off Page SEO",
  "Local SEO Sri Lanka",
  "Keyword Research Sri Lanka",
  "Website SEO Audit",
  "Google Ranking Optimization",
  "Search Engine Optimization Sri Lanka",
  "Web Development Sri Lanka",
  "Website Development Sri Lanka",
  "Web Developer Sri Lanka",
  "Next.js Developer Sri Lanka",
  "Next.js Development",
  "Business Website Development",
  "E-commerce Website Development Sri Lanka",
  "Website Design Sri Lanka",
  "Website Redesign",
  "Responsive Web Development",
  "Personal Branding Sri Lanka",
  "Brand Strategy Sri Lanka",
  "Digital Branding Sri Lanka",
  "Graphic Design Sri Lanka",
  "Logo Design Sri Lanka",
  "Personal Brand Development",
  "Business Branding Sri Lanka",
  "Online Brand Building",
  "Digital Entrepreneurship",
  "Business Owner Sri Lanka",
  "Digital Business",
  "Online Business Entrepreneur",
  "Technology Entrepreneur",
  "Online Security",
  "Cybersecurity Awareness",
  "Website Optimization",
  "Google SEO",
  "Digital Solutions",
].join(", ");

export const SITELINK_PAGES = [
  {
    name: "About Nimsara Liyanage",
    path: "/about",
    description:
      "Profile of Sri Lankan entrepreneur Nimsara Liyanage — founder of Paxxmo, PC Center, and CEO of Abegoda Holdings.",
  },
  {
    name: "Social Media Recovery Sri Lanka",
    path: "/social-media-recovery-sri-lanka",
    description:
      "Instagram, Facebook, and YouTube hacked or disabled account recovery assistance and social media security guidance in Sri Lanka.",
  },
  {
    name: "Digital Marketing Sri Lanka",
    path: "/digital-marketing-sri-lanka",
    description:
      "Digital marketing services, social media marketing, content strategy, and online business growth in Sri Lanka.",
  },
  {
    name: "SEO Services Sri Lanka",
    path: "/seo-sri-lanka",
    description:
      "Technical SEO, on-page SEO, off-page SEO, local SEO, keyword research, and website SEO audits in Sri Lanka.",
  },
  {
    name: "Web Development Sri Lanka",
    path: "/web-development-sri-lanka",
    description:
      "Business website development, Next.js & modern responsive web design, website redesign, and e-commerce builds in Sri Lanka.",
  },
  {
    name: "Personal & Business Branding",
    path: "/branding",
    description:
      "Personal branding, brand strategy, digital branding, logo design, and online brand building in Sri Lanka.",
  },
  {
    name: "E-Commerce Consulting Sri Lanka",
    path: "/ecommerce-consulting-sri-lanka",
    description:
      "Online business strategy, e-commerce store optimization, and digital commerce consulting in Sri Lanka.",
  },
  {
    name: "Digital Journal & Blog",
    path: "/blog",
    description:
      "Articles and insights on social media security, SEO, digital marketing, branding, and web development.",
  },
] as const;

type SeoHeadOptions = {
  title: string;
  description: string;
  path?: string;
  canonicalUrl?: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  noIndex?: boolean;
  verification?: string;
  keywords?: string;
};

export function canonicalFor(path?: string, customUrl?: string) {
  const fallback = path ? new URL(path.replace(/^\/?/, "/"), SITE_URL).toString() : undefined;
  if (!customUrl) return fallback;

  try {
    const candidate = new URL(customUrl);
    if (
      candidate.protocol === "https:" &&
      candidate.hostname === new URL(SITE_URL).hostname &&
      !candidate.search &&
      !candidate.hash
    ) {
      return candidate.toString();
    }
  } catch {
    return fallback;
  }

  return fallback;
}

export function absoluteImageUrl(image?: string) {
  if (!image) return DEFAULT_SOCIAL_IMAGE;
  try {
    const url = new URL(image, `${SITE_URL}/`);
    return url.protocol === "https:" ? url.toString() : DEFAULT_SOCIAL_IMAGE;
  } catch {
    return DEFAULT_SOCIAL_IMAGE;
  }
}

export function createSeoHead(options: SeoHeadOptions) {
  const canonical = options.noIndex ? undefined : canonicalFor(options.path, options.canonicalUrl);
  const image = absoluteImageUrl(options.image);
  const meta = [
    { title: options.title },
    { name: "description", content: options.description },
    { name: "keywords", content: options.keywords || PRIMARY_SEO_KEYWORDS },
    { name: "author", content: SITE_NAME },
    { name: "geo.region", content: "LK" },
    { name: "geo.placename", content: "Negombo, Sri Lanka" },
    {
      name: "robots",
      content: options.noIndex
        ? "noindex, nofollow"
        : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "en_LK" },
    { property: "og:type", content: options.type ?? "website" },
    { property: "og:title", content: options.title },
    { property: "og:description", content: options.description },
    { property: "og:image", content: image },
    { property: "og:image:alt", content: options.imageAlt ?? "Portrait of Nimsara Liyanage" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:site", content: "@nimsara_online" },
    { name: "twitter:creator", content: "@nimsara_online" },
    { name: "twitter:title", content: options.title },
    { name: "twitter:description", content: options.description },
    { name: "twitter:image", content: image },
    { name: "twitter:image:alt", content: options.imageAlt ?? "Portrait of Nimsara Liyanage" },
    ...(options.verification
      ? [{ name: "google-site-verification", content: options.verification }]
      : []),
    ...(canonical ? [{ property: "og:url", content: canonical }] : []),
  ];

  return {
    meta,
    links: canonical ? [{ rel: "canonical", href: canonical }] : [],
  };
}

export const personSchema = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: SITE_NAME,
  alternateName: [
    "Nimsara",
    "Nimsaraliyanage",
    "Nimsara Liyanage Official",
    "Nimsara Liyanage Sri Lanka",
  ],
  url: SITE_URL,
  image: DEFAULT_SOCIAL_IMAGE,
  email: "mailto:contact@nimsaraliyanage.com",
  telephone: "+94-71-896-9472",
  nationality: {
    "@type": "Country",
    name: "Sri Lanka",
  },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Negombo",
    addressRegion: "Western Province",
    addressCountry: "LK",
  },
  description:
    "Nimsara Liyanage is a Sri Lankan digital entrepreneur, digital marketing strategist, SEO consultant, web developer, and social media account recovery specialist. Founder of Paxxmo and PC Center, and Founder & CEO of Abegoda Holdings.",
  jobTitle: "Digital Entrepreneur, SEO Consultant & Digital Marketing Strategist",
  worksFor: {
    "@type": "Organization",
    name: "Abegoda Holdings",
  },
  sameAs: [...SOCIAL_PROFILES],
  knowsAbout: [
    "Digital Entrepreneurship",
    "Social Media Account Recovery",
    "Instagram Account Recovery",
    "Facebook Account Recovery",
    "YouTube Account Recovery",
    "Social Media Security & Cybersecurity Awareness",
    "Digital Marketing Sri Lanka",
    "Social Media Marketing & Management",
    "Content Marketing & Digital Strategy",
    "Search Engine Optimization (SEO)",
    "Technical SEO, On-Page SEO, Off-Page SEO & Local SEO",
    "Website SEO Audits & Google Ranking Optimization",
    "Web Development & Next.js Development",
    "Business & E-commerce Website Development",
    "Personal Branding, Brand Strategy & Logo Design",
    "Online Business Growth & Digital Innovation",
  ],
};

export const professionalServiceSchema = {
  "@type": "ProfessionalService",
  "@id": SERVICE_ORG_ID,
  name: "Nimsara Liyanage — Digital Strategy, SEO, Web & Brand Systems",
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/favicon.png`,
  image: DEFAULT_SOCIAL_IMAGE,
  email: "contact@nimsaraliyanage.com",
  telephone: "+94-71-896-9472",
  founder: { "@id": PERSON_ID },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Negombo",
    addressRegion: "Western Province",
    addressCountry: "LK",
  },
  areaServed: [
    { "@type": "Country", name: "Sri Lanka" },
    { "@type": "AdministrativeArea", name: "Worldwide" },
  ],
  sameAs: [...SOCIAL_PROFILES],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Digital Services by Nimsara Liyanage",
    itemListElement: SITELINK_PAGES.filter((p) => p.path !== "/about" && p.path !== "/blog").map(
      (page) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: page.name,
          description: page.description,
          url: canonicalFor(page.path),
        },
      }),
    ),
  },
};

export const websiteSchema = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  name: SITE_NAME,
  alternateName: ["Nimsaraliyanage.com", "Nimsara Liyanage Official Website"],
  url: `${SITE_URL}/`,
  description:
    "Official website of Nimsara Liyanage — Sri Lankan entrepreneur offering social media account recovery assistance, digital marketing, SEO, Next.js & business web development, e-commerce consulting, and personal branding.",
  inLanguage: "en-LK",
  publisher: { "@id": PERSON_ID },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${SITE_URL}/blog?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

export const siteNavigationSchema = {
  "@type": "ItemList",
  "@id": `${SITE_URL}/#sitelinks`,
  name: "Primary Site Navigation",
  itemListElement: SITELINK_PAGES.map((page, index) => ({
    "@type": "SiteNavigationElement",
    position: index + 1,
    name: page.name,
    description: page.description,
    url: canonicalFor(page.path),
  })),
};

export const homeFaqSchema = {
  "@type": "FAQPage",
  "@id": `${SITE_URL}/#faq`,
  mainEntity: [
    {
      "@type": "Question",
      name: "Who is Nimsara Liyanage?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nimsara Liyanage is a Sri Lankan digital entrepreneur, digital marketing strategist, SEO consultant, and web developer based in Negombo, Sri Lanka. He is the founder of Paxxmo and PC Center, and the founder and CEO of Abegoda Holdings.",
      },
    },
    {
      "@type": "Question",
      name: "What social media recovery assistance does Nimsara Liyanage offer in Sri Lanka?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nimsara Liyanage provides structured case assessment, account security guidance, and step-by-step assistance for navigating official recovery and appeal processes for hacked or disabled Instagram, Facebook, and YouTube accounts in Sri Lanka. Final platform decisions remain controlled by each platform.",
      },
    },
    {
      "@type": "Question",
      name: "Does Nimsara Liyanage provide SEO and digital marketing services in Sri Lanka?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes. Services include technical SEO, on-page and off-page SEO, local SEO in Sri Lanka, keyword research, website SEO audits, social media marketing, content strategy, and digital growth consulting for businesses and personal brands.",
      },
    },
    {
      "@type": "Question",
      name: "What web development and branding services are available?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nimsara Liyanage designs and builds fast, responsive business websites, Next.js and modern React web applications, e-commerce websites, website redesigns, logo design, personal branding, and digital brand systems.",
      },
    },
    {
      "@type": "Question",
      name: "How can I contact Nimsara Liyanage for a project or consultation?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "You can reach Nimsara Liyanage via the official website at https://nimsaraliyanage.com, by email at contact@nimsaraliyanage.com, or by phone/WhatsApp at +94 71-896-9472.",
      },
    },
  ],
};

export function webPageSchema(input: { name: string; description: string; path: string }) {
  const url = canonicalFor(input.path);
  return {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: input.name,
    description: input.description,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": PERSON_ID },
    inLanguage: "en-LK",
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", ".aeo-lead", "summary"],
    },
  };
}

export function profilePageSchema(input: { name: string; description: string; path: string }) {
  const url = canonicalFor(input.path);
  return {
    "@type": "ProfilePage",
    "@id": `${url}#profilepage`,
    url,
    name: input.name,
    description: input.description,
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: { "@id": PERSON_ID },
    inLanguage: "en-LK",
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", ".aeo-lead"],
    },
  };
}

export function faqPageSchema(
  faqs: Array<{ question: string; answer: string }>,
  path: string,
) {
  const url = canonicalFor(path);
  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function breadcrumbSchema(items: Array<{ name: string; path: string }>) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonicalFor(item.path),
    })),
  };
}

export function serviceSchema(input: { name: string; description: string; path: string }) {
  return {
    "@type": "Service",
    "@id": `${canonicalFor(input.path)}#service`,
    name: input.name,
    description: input.description,
    url: canonicalFor(input.path),
    provider: { "@id": PERSON_ID },
    areaServed: {
      "@type": "Country",
      name: "Sri Lanka",
    },
  };
}

export function jsonLdGraph(...nodes: object[]) {
  return {
    "@context": "https://schema.org",
    "@graph": nodes,
  };
}

export const homeJsonLdGraph = jsonLdGraph(
  personSchema,
  professionalServiceSchema,
  websiteSchema,
  siteNavigationSchema,
  webPageSchema({
    name: "Nimsara Liyanage — Sri Lankan Entrepreneur, Digital Marketing, SEO & Social Media Recovery",
    description:
      "Official website of Nimsara Liyanage — Sri Lankan entrepreneur offering social media account recovery assistance, digital marketing, SEO, web development, e-commerce consulting, and personal branding.",
    path: "/",
  }),
  breadcrumbSchema([{ name: "Home", path: "/" }]),
  homeFaqSchema,
);
