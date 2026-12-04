export type EmailSocialLink = {
  id: "instagram" | "facebook" | "youtube" | "x" | "tiktok";
  label: string;
  href: string;
  iconFile: string;
  darkIconFile: string;
};

const DEFAULT_BASE_URL = "https://nimsaraliyanage.com";

export function normalizeHttpsBaseUrl(raw?: string): string {
  const candidate = raw?.trim() || DEFAULT_BASE_URL;
  try {
    const parsed = new URL(candidate);
    const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    const isPrivateIpv4 =
      /^(0|10|127)\./.test(hostname) ||
      /^169\.254\./.test(hostname) ||
      /^192\.168\./.test(hostname) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);
    const isPrivateIpv6 =
      hostname === "::" ||
      hostname === "::1" ||
      hostname.startsWith("fc") ||
      hostname.startsWith("fd") ||
      hostname.startsWith("fe80:");
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal") ||
      isPrivateIpv4 ||
      isPrivateIpv6
    ) {
      return DEFAULT_BASE_URL;
    }
    return `https://${parsed.host}`;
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
    badge: `${EMAIL_ASSET_BASE}/signature-badge.png`,
    favlogo: `${EMAIL_SITE_URL}/favicon.png`,
    favlogoWhite: `${EMAIL_ASSET_BASE}/favlogo-white.png`,
  },
  icons: {
    globe: `${EMAIL_ASSET_BASE}/icon-globe.png`,
    globeBadge: `${EMAIL_ASSET_BASE}/badge-globe.png`,
    pinBadge: `${EMAIL_ASSET_BASE}/badge-pin.png`,
    mailBadge: `${EMAIL_ASSET_BASE}/badge-mail.png`,
    pinWhite: `${EMAIL_ASSET_BASE}/icon-pin-white.png`,
    mailWhite: `${EMAIL_ASSET_BASE}/icon-mail-white.png`,
    globeWhite: `${EMAIL_ASSET_BASE}/icon-globe-white.png`,
  },
} as const;

const RAW_SOCIAL_LINKS: EmailSocialLink[] = [
  {
    id: "instagram",
    label: "Instagram",
    href: process.env["EMAIL_SOCIAL_INSTAGRAM"] ?? "https://www.instagram.com/nimsara_liyanage",
    iconFile: "icon-instagram.png",
    darkIconFile: "icon-instagram-white.png",
  },
  {
    id: "facebook",
    label: "Facebook",
    href: process.env["EMAIL_SOCIAL_FACEBOOK"] ?? "https://www.facebook.com/nimsaraliyanage.official",
    iconFile: "icon-facebook.png",
    darkIconFile: "icon-facebook-white.png",
  },
  {
    id: "youtube",
    label: "YouTube",
    href: process.env["EMAIL_SOCIAL_YOUTUBE"] ?? "https://www.youtube.com/nimsaraliyanage",
    iconFile: "icon-youtube.png",
    darkIconFile: "icon-youtube-white.png",
  },
  {
    id: "x",
    label: "X",
    href: process.env["EMAIL_SOCIAL_X"] ?? "https://x.com/nimsara_online",
    iconFile: "icon-x.png",
    darkIconFile: "icon-x-white.png",
  },
  {
    id: "tiktok",
    label: "TikTok",
    href: process.env["EMAIL_SOCIAL_TIKTOK"] ?? "https://www.tiktok.com/@nimsaraliyanage",
    iconFile: "icon-tiktok.png",
    darkIconFile: "icon-tiktok-white.png",
  },
];

/** Returns only valid HTTPS social links so missing optional links never break layout. */
export function getConfiguredEmailSocialLinks(
  overrideLinks?: Partial<Record<EmailSocialLink["id"], string>>,
): Array<EmailSocialLink & { iconUrl: string; darkIconUrl: string; badgeUrl: string }> {
  return RAW_SOCIAL_LINKS.map((item) => {
    const href = (overrideLinks?.[item.id] ?? item.href).trim();
    return {
      ...item,
      href,
      iconUrl: `${EMAIL_ASSET_BASE}/${item.iconFile}`,
      darkIconUrl: `${EMAIL_ASSET_BASE}/${item.darkIconFile}`,
      badgeUrl: `${EMAIL_ASSET_BASE}/badge-${item.id}.png`,
    };
  }).filter((item) => /^https?:\/\//i.test(item.href));
}
