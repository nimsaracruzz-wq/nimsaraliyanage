import portrait from "@/assets/nimsara-portrait.webp";

export const SITE_URL = "https://nimsaraliyanage.com";
export const SITE_NAME = "Nimsara Liyanage";
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const DEFAULT_SOCIAL_IMAGE = new URL(portrait, `${SITE_URL}/`).toString();
export const SOCIAL_PROFILES = [
  "https://www.facebook.com/nimsaraliyanage.official",
  "https://www.instagram.com/nimsara_liyanage",
  "https://x.com/nimsara_online",
  "https://www.youtube.com/nimsaraliyanage",
  "https://www.tiktok.com/@nimsaraliyanage",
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
    { name: "author", content: SITE_NAME },
    {
      name: "robots",
      content: options.noIndex ? "noindex, nofollow" : "index, follow, max-image-preview:large",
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
  url: SITE_URL,
  image: DEFAULT_SOCIAL_IMAGE,
  description:
    "A Sri Lankan entrepreneur, digital marketer and technology enthusiast interested in business, innovation and digital experiences.",
  jobTitle: "Entrepreneur, Digital Marketer and Technology Enthusiast",
  sameAs: [...SOCIAL_PROFILES],
  knowsAbout: [
    "Entrepreneurship",
    "Digital marketing",
    "Search engine optimization",
    "Technology",
    "Web development",
    "Brand strategy",
  ],
};

export const websiteSchema = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  inLanguage: "en",
  publisher: { "@id": PERSON_ID },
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
    inLanguage: "en",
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
