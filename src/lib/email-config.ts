export type EmailSocialLink = {
  id: "instagram" | "facebook" | "youtube" | "x" | "tiktok";
  label: string;
  href: string;
  iconFile: string;
};

const DEFAULT_BASE_URL = "https://nimsaraliyanage.com";

function normalizeHttpsBaseUrl(raw?: string): string {
  const candidate = raw?.trim() || DEFAULT_BASE_URL;
  try {
    const parsed = new URL(candidate);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      return DEFAULT_BASE_URL;
    }
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return DEFAULT_BASE_URL;
  }
}

export const EMAIL_SITE_URL = normalizeHttpsBaseUrl(process.env["APP_BASE_URL"]);
export const EMAIL_ASSET_BASE = `${EMAIL_SITE_URL}/email`;

export const EMAIL_BRAND = {
  name: "Nimsara Liyanage",
  taglineRight: "DIGITAL STRATEGY \u00B7 WEB & BRAND SYSTEMS",
  footerMotto: "Build  \u00B7  Innovate  \u00B7  Grow",
  location: "Negombo, Sri Lanka",
  contactEmail: "contact@nimsaraliyanage.com",
  websiteLabel: "nimsaraliyanage.com",
  websiteUrl: EMAIL_SITE_URL,
  logos: {
    black: `${EMAIL_ASSET_BASE}/signature-black.png`,
    white: `${EMAIL_ASSET_BASE}/signature-white.png`,
    watermark: `${EMAIL_ASSET_BASE}/nl-watermark.png`,
  },
  icons: {
    globe: `${EMAIL_ASSET_BASE}/icon-globe.png`,
    pinWhite: `${EMAIL_ASSET_BASE}/icon-pin-white.png`,
    mailWhite: `${EMAIL_ASSET_BASE}/icon-mail-white.png`,
  },
} as const;

const RAW_SOCIAL_LINKS: EmailSocialLink[] = [
  {
    id: "instagram",
    label: "Instagram",
    href: process.env["EMAIL_SOCIAL_INSTAGRAM"] ?? "https://www.instagram.com/nimsara_liyanage",
    iconFile: "icon-instagram.png",
  },
  {
    id: "facebook",
    label: "Facebook",
    href: process.env["EMAIL_SOCIAL_FACEBOOK"] ?? "https://www.facebook.com/nimsaraliyanage.official",
    iconFile: "icon-facebook.png",
  },
  {
    id: "youtube",
    label: "YouTube",
    href: process.env["EMAIL_SOCIAL_YOUTUBE"] ?? "https://www.youtube.com/nimsaraliyanage",
    iconFile: "icon-youtube.png",
  },
  {
    id: "x",
    label: "X",
    href: process.env["EMAIL_SOCIAL_X"] ?? "https://x.com/nimsara_online",
    iconFile: "icon-x.png",
  },
  {
    id: "tiktok",
    label: "TikTok",
    href: process.env["EMAIL_SOCIAL_TIKTOK"] ?? "https://www.tiktok.com/@nimsaraliyanage",
    iconFile: "icon-tiktok.png",
  },
];

/** Returns only valid HTTPS social links so missing optional links never break layout. */
export function getConfiguredEmailSocialLinks(
  overrideLinks?: Partial<Record<EmailSocialLink["id"], string>>,
): Array<EmailSocialLink & { iconUrl: string }> {
  return RAW_SOCIAL_LINKS.map((item) => {
    const href = (overrideLinks?.[item.id] ?? item.href).trim();
    return {
      ...item,
      href,
      iconUrl: `${EMAIL_ASSET_BASE}/${item.iconFile}`,
    };
  }).filter((item) => /^https?:\/\//i.test(item.href));
}
