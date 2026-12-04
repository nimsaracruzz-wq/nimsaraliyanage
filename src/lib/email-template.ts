import { EMAIL_BRAND, getConfiguredEmailSocialLinks, type EmailSocialLink } from "./email-config";

export type BrandedEmailOptions = {
  subject: string;
  text: string;
  eyebrow?: string;
  headline?: string;
  subtitle?: string;
  cardHeading?: string;
  cardBody?: string;
  orderNumber?: string;
  serviceName?: string;
  amountLabel?: string;
  statusLabel?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  showFallbackUrl?: boolean;
  noticeText?: string;
  replyToEmail?: string;
  brandName?: string;
  socialOverrides?: Partial<Record<EmailSocialLink["id"], string>>;
  showWatermark?: boolean;
  year?: number;
};

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function linkifyEscaped(escaped: string): string {
  return escaped.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" class="body-link" style="color:#111111;text-decoration:underline;text-underline-offset:3px;word-break:break-all;overflow-wrap:anywhere;">$1</a>',
  );
}

function formatParagraphsHtml(text: string): string {
  const blocks = text
    .trim()
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length === 0) {
    return "";
  }

  return blocks
    .map((block, index) => {
      const escaped = escapeHtml(block);
      const htmlLines = linkifyEscaped(escaped).replace(/\n/g, "<br />");
      const marginBottom = index === blocks.length - 1 ? "0" : "14px";
      return `<p class="text-body" style="margin:0 0 ${marginBottom} 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#4A4A4A;font-size:15px;line-height:1.65;word-break:break-word;overflow-wrap:anywhere;">${htmlLines}</p>`;
    })
    .join("");
}

function renderMetadataRows(opts: BrandedEmailOptions): string {
  const rows: string[] = [];

  if (opts.orderNumber) {
    rows.push(`<tr>
      <td class="text-muted divider-line" style="padding:10px 8px 10px 0;border-bottom:1px solid #E6E4DF;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;letter-spacing:0.1em;color:#767676;text-transform:uppercase;white-space:nowrap;">Order Ref</td>
      <td align="right" class="text-primary divider-line" style="padding:10px 0;border-bottom:1px solid #E6E4DF;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:13px;font-weight:600;color:#111111;word-break:break-word;">${escapeHtml(opts.orderNumber)}</td>
    </tr>`);
  }
  if (opts.serviceName) {
    rows.push(`<tr>
      <td class="text-muted divider-line" style="padding:10px 8px 10px 0;border-bottom:1px solid #E6E4DF;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;letter-spacing:0.1em;color:#767676;text-transform:uppercase;white-space:nowrap;">Service</td>
      <td align="right" class="text-primary divider-line" style="padding:10px 0;border-bottom:1px solid #E6E4DF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:13px;font-weight:600;color:#111111;word-break:break-word;">${escapeHtml(opts.serviceName)}</td>
    </tr>`);
  }
  if (opts.amountLabel) {
    rows.push(`<tr>
      <td class="text-muted divider-line" style="padding:10px 8px 10px 0;border-bottom:1px solid #E6E4DF;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;letter-spacing:0.1em;color:#767676;text-transform:uppercase;white-space:nowrap;">Amount</td>
      <td align="right" class="text-primary divider-line" style="padding:10px 0;border-bottom:1px solid #E6E4DF;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:13px;font-weight:600;color:#111111;word-break:break-word;">${escapeHtml(opts.amountLabel)}</td>
    </tr>`);
  }
  if (opts.statusLabel) {
    rows.push(`<tr>
      <td class="text-muted" style="padding:12px 8px 2px 0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;letter-spacing:0.1em;color:#767676;text-transform:uppercase;white-space:nowrap;">Status</td>
      <td align="right" style="padding:12px 0 2px 0;">
        <span class="status-pill" style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#F1F0EC;border:1px solid #DFDDD8;font-family:'SFMono-Regular',Consolas,monospace;font-size:11px;font-weight:600;letter-spacing:0.06em;color:#111111;text-transform:uppercase;">${escapeHtml(opts.statusLabel)}</span>
      </td>
    </tr>`);
  }

  if (rows.length === 0) return "";
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px 0;border-collapse:collapse;">
    ${rows.join("")}
  </table>`;
}

function renderCtaButton(label: string, url: string): string {
  const safeUrl = escapeHtml(url);
  const safeLabel = escapeHtml(label);
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 4px 0;">
    <tr>
      <td align="center">
        <!--[if mso]>
        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${safeUrl}" style="height:48px;v-text-anchor:middle;width:270px;" arcsize="50%" strokecolor="#111111" fillcolor="#111111">
          <w:anchorlock/>
          <center style="color:#FFFFFF;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;">${safeLabel} &rarr;</center>
        </v:roundrect>
        <![endif]-->
        <!--[if !mso]><!-->
        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="cta-btn mobile-btn" style="display:inline-block;min-height:48px;box-sizing:border-box;background-color:#111111;border:1px solid #2E2E2E;color:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;font-size:14px;font-weight:600;line-height:1.25;letter-spacing:0.01em;text-decoration:none;padding:14px 32px;border-radius:999px;mso-hide:all;text-align:center;">
          ${safeLabel}&nbsp;&nbsp;<span style="font-family:Arial,sans-serif;">&#8594;</span>
        </a>
        <!--<![endif]-->
      </td>
    </tr>
  </table>`;
}

function renderFallbackUrlSection(url: string): string {
  const safeUrl = escapeHtml(url);
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0 12px 0;">
    <tr>
      <td class="divider-line" width="42%" style="border-bottom:1px solid #E6E4DF;font-size:1px;line-height:1px;">&nbsp;</td>
      <td align="center" class="text-muted" width="16%" style="font-family:'SFMono-Regular',Consolas,monospace;font-size:11px;letter-spacing:0.14em;color:#767676;padding:0 8px;">OR</td>
      <td class="divider-line" width="42%" style="border-bottom:1px solid #E6E4DF;font-size:1px;line-height:1px;">&nbsp;</td>
    </tr>
  </table>
  <p class="text-muted" style="margin:0 0 8px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:12px;line-height:1.5;color:#666666;text-align:center;">
    If the button does not work, copy and paste this link into your browser:
  </p>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="fallback-url" style="width:100%;table-layout:fixed;border:1px solid #E6E4DF;border-radius:10px;background-color:#F8F7F4;">
    <tr>
      <td style="padding:12px 14px;font-family:'SFMono-Regular',Consolas,monospace;font-size:12px;line-height:1.55;word-break:break-all;overflow-wrap:anywhere;">
        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="fallback-link" style="color:#111111;text-decoration:underline;text-underline-offset:3px;word-break:break-all;overflow-wrap:anywhere;">${safeUrl}</a>
      </td>
    </tr>
  </table>`;
}

function renderSocialSection(socialOverrides?: Partial<Record<EmailSocialLink["id"], string>>): string {
  const links = getConfiguredEmailSocialLinks(socialOverrides);

  // Use baked circular dark-badge PNGs (badge-*.png) so Gmail iOS full color
  // inversion NEVER turns the icon discs white-on-white in Dark Mode.
  const iconCells = links
    .map(
      (item) => `<td align="center" valign="middle" class="social-cell" style="padding:0 5px;">
        <a href="${escapeHtml(item.href)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(item.label)}" title="${escapeHtml(item.label)}" style="display:inline-block;text-decoration:none;line-height:0;">
          <img src="${escapeHtml(item.badgeUrl)}" alt="${escapeHtml(item.label)}" width="38" height="38" style="display:block;width:38px;height:38px;border:0;outline:none;text-decoration:none;" />
        </a>
      </td>`,
    )
    .join("");

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:26px 0 0 0;">
    <tr>
      <td class="divider-line" width="28%" style="border-bottom:1px solid #E6E4DF;font-size:1px;line-height:1px;">&nbsp;</td>
      <td align="center" class="text-primary" width="44%" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#111111;padding:0 10px;white-space:nowrap;">Connect with me</td>
      <td class="divider-line" width="28%" style="border-bottom:1px solid #E6E4DF;font-size:1px;line-height:1px;">&nbsp;</td>
    </tr>
  </table>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0 0 0;">
    ${
      iconCells
        ? `<tr>
            <td align="center">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto;">
                <tr>${iconCells}</tr>
              </table>
            </td>
          </tr>`
        : ""
    }
    <tr>
      <td align="center" style="padding-top:14px;">
        <a href="${escapeHtml(EMAIL_BRAND.websiteUrl)}" target="_blank" rel="noopener noreferrer" class="website-pill" style="display:inline-block;padding:6px 14px 6px 8px;border-radius:999px;background-color:#FFFFFF;border:1px solid #E6E4DF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:13px;font-weight:500;color:#111111;text-decoration:none;line-height:1.2;">
          <img src="${escapeHtml(EMAIL_BRAND.icons.globeBadge)}" alt="" width="24" height="24" style="display:inline-block;width:24px;height:24px;vertical-align:middle;margin-right:8px;border:0;" />
          <span class="website-link" style="vertical-align:middle;color:#111111;">${escapeHtml(EMAIL_BRAND.websiteLabel)}</span>
        </a>
      </td>
    </tr>
  </table>`;
}

/**
 * Generates a monochrome editorial HTML email matching the Nimsara Liyanage
 * signature brand system with:
 * - Isolated Gmail-safe responsive <style> block (fixes iPhone Gmail stripping)
 * - Always-visible dark header/badges with white PNG brand marks (fixes iPhone Gmail dark mode inversion)
 * - Dedicated prefers-color-scheme: dark block (Apple Mail iOS/macOS, Spark, Outlook Mac)
 * - Dedicated [data-ogsc]/[data-ogsb] block (Outlook.com / Outlook Mobile)
 * - Outlook VML bulletproof CTA buttons
 */
export function renderBrandedEmailHtml(opts: BrandedEmailOptions): string {
  const brand = opts.brandName?.trim() || EMAIL_BRAND.name;
  const eyebrow = (opts.eyebrow || "CLIENT DISPATCH").toUpperCase();
  const headline = opts.headline || opts.subject;
  const replyTo = opts.replyToEmail?.trim() || EMAIL_BRAND.contactEmail;
  const currentYear = opts.year ?? new Date().getFullYear();

  const cardHeading = opts.cardHeading?.trim();
  const cardBodyText = (opts.cardBody ?? opts.text).trim();
  const bodyHtml = formatParagraphsHtml(cardBodyText);
  const metadataHtml = renderMetadataRows(opts);
  const ctaHtml = opts.ctaUrl && opts.ctaLabel ? renderCtaButton(opts.ctaLabel, opts.ctaUrl) : "";
  const fallbackHtml =
    opts.showFallbackUrl && opts.ctaUrl ? renderFallbackUrlSection(opts.ctaUrl) : "";

  const noticeHtml = opts.noticeText?.trim()
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="notice-box" style="margin:18px 0 0 0;background-color:#F1F0EC;border-radius:10px;border:1px solid #E6E4DF;border-left:3px solid #111111;">
        <tr>
          <td class="text-body" style="padding:14px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:13px;line-height:1.55;color:#4A4A4A;word-break:break-word;">
            ${escapeHtml(opts.noticeText.trim())}
          </td>
        </tr>
      </table>`
    : "";

  const headlineLinesHtml = escapeHtml(headline).replace(/\n/g, "<br />");
  const subtitleHtml = opts.subtitle?.trim()
    ? `<p class="text-muted" style="margin:12px 0 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:15px;line-height:1.55;color:#555555;word-break:break-word;overflow-wrap:anywhere;">${escapeHtml(opts.subtitle.trim())}</p>`
    : "";

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${escapeHtml(opts.subject)}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:AllowPNG/>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->

  <!-- Block 1: Strictly Gmail-safe base & mobile responsive CSS (NO :root, NO [data-ogsc], NO prefers-color-scheme) -->
  <style type="text/css">
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }
    table, td {
      mso-table-lspace: 0pt;
      mso-table-rspace: 0pt;
    }
    img {
      -ms-interpolation-mode: bicubic;
      border: 0;
      outline: none;
      text-decoration: none;
    }
    a[x-apple-data-detectors] {
      color: inherit !important;
      text-decoration: none !important;
      font-size: inherit !important;
      font-family: inherit !important;
      font-weight: inherit !important;
      line-height: inherit !important;
    }
    u + #email-body a {
      color: inherit;
      text-decoration: none;
      font-size: inherit;
      font-family: inherit;
      font-weight: inherit;
      line-height: inherit;
    }
    @media only screen and (max-width: 620px) {
      .outer-pad {
        padding: 10px 8px !important;
      }
      .email-shell {
        border-radius: 16px !important;
      }
      .header-pad {
        padding: 20px 18px !important;
      }
      .inner-pad {
        padding: 20px 18px !important;
      }
      .hero-pad {
        padding: 22px 18px 18px 18px !important;
      }
      .card-wrap-pad {
        padding: 0 18px 24px 18px !important;
      }
      .card-pad {
        padding: 20px 16px !important;
      }
      .footer-pad {
        padding: 24px 18px !important;
      }
      .stack-cell {
        display: block !important;
        width: 100% !important;
        max-width: 100% !important;
        text-align: left !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
      }
      .header-logo {
        width: 148px !important;
        height: auto !important;
      }
      .mobile-pt-10 {
        padding-top: 10px !important;
      }
      .mobile-pt-18 {
        padding-top: 18px !important;
        border-top: 1px solid #E3E1DD !important;
        margin-top: 16px !important;
      }
      .hide-mobile {
        display: none !important;
        width: 0 !important;
        max-height: 0 !important;
        overflow: hidden !important;
        mso-hide: all !important;
      }
      .hero-title {
        font-size: 27px !important;
        line-height: 1.14 !important;
      }
      .mobile-btn {
        display: block !important;
        width: 100% !important;
        box-sizing: border-box !important;
        padding: 15px 16px !important;
      }
      .social-cell {
        padding: 0 4px !important;
      }
    }
  </style>

  <!-- Block 2: Apple Mail / Spark / Outlook Mac dark mode -->
  <style type="text/css">
    :root {
      color-scheme: light dark;
      supported-color-schemes: light dark;
    }
    @media (prefers-color-scheme: dark) {
      .email-bg {
        background-color: #000000 !important;
      }
      .email-shell {
        background-color: #0E0E0E !important;
        border-color: #262626 !important;
      }
      .surface-card {
        background-color: #161616 !important;
        border-color: #2A2A2A !important;
      }
      .notice-box {
        background-color: #161616 !important;
        border-color: #2A2A2A !important;
        border-left-color: #FFFFFF !important;
      }
      .text-primary {
        color: #FFFFFF !important;
      }
      .text-body {
        color: #CFCFCF !important;
      }
      .text-muted {
        color: #9A9A9A !important;
      }
      .divider-line {
        border-color: #2A2A2A !important;
      }
      .fallback-url {
        background-color: #0E0E0E !important;
        border-color: #2A2A2A !important;
      }
      .fallback-link, .body-link {
        color: #FFFFFF !important;
      }
      .website-pill {
        background-color: #161616 !important;
        border-color: #2E2E2E !important;
        color: #FFFFFF !important;
      }
      .website-link {
        color: #FFFFFF !important;
      }
      .social-icon-disc {
        background-color: #1A1A1A !important;
        border-color: #333333 !important;
      }
      .status-pill {
        background-color: #222222 !important;
        border-color: #3A3A3A !important;
        color: #FFFFFF !important;
      }
      .cta-btn {
        background-color: #FFFFFF !important;
        border-color: #FFFFFF !important;
        color: #000000 !important;
      }
      .email-header {
        background-color: #0E0E0E !important;
        border-bottom-color: #262626 !important;
      }
      .email-footer {
        background-color: #080808 !important;
        border-top-color: #262626 !important;
      }
    }
  </style>

  <!-- Block 3: Outlook.com / Outlook Mobile dark mode (isolated so Gmail never drops Block 1) -->
  <style type="text/css">
    [data-ogsc] .email-bg, [data-ogsb] .email-bg { background-color: #000000 !important; }
    [data-ogsc] .email-shell, [data-ogsb] .email-shell { background-color: #0E0E0E !important; border-color: #262626 !important; }
    [data-ogsc] .surface-card, [data-ogsb] .surface-card { background-color: #161616 !important; border-color: #2A2A2A !important; }
    [data-ogsc] .notice-box, [data-ogsb] .notice-box { background-color: #161616 !important; border-color: #2A2A2A !important; border-left-color: #FFFFFF !important; }
    [data-ogsc] .text-primary, [data-ogsb] .text-primary { color: #FFFFFF !important; }
    [data-ogsc] .text-body, [data-ogsb] .text-body { color: #CFCFCF !important; }
    [data-ogsc] .text-muted, [data-ogsb] .text-muted { color: #9A9A9A !important; }
    [data-ogsc] .divider-line, [data-ogsb] .divider-line { border-color: #2A2A2A !important; }
    [data-ogsc] .fallback-url, [data-ogsb] .fallback-url { background-color: #0E0E0E !important; border-color: #2A2A2A !important; }
    [data-ogsc] .fallback-link, [data-ogsc] .body-link, [data-ogsc] .website-link,
    [data-ogsb] .fallback-link, [data-ogsb] .body-link, [data-ogsb] .website-link { color: #FFFFFF !important; }
    [data-ogsc] .website-pill, [data-ogsb] .website-pill { background-color: #161616 !important; border-color: #2E2E2E !important; color: #FFFFFF !important; }
    [data-ogsc] .social-icon-disc, [data-ogsb] .social-icon-disc { background-color: #1A1A1A !important; border-color: #333333 !important; }
    [data-ogsc] .status-pill, [data-ogsb] .status-pill { background-color: #222222 !important; border-color: #3A3A3A !important; color: #FFFFFF !important; }
    [data-ogsc] .cta-btn, [data-ogsb] .cta-btn { background-color: #FFFFFF !important; border-color: #FFFFFF !important; color: #000000 !important; }
    [data-ogsc] .email-header, [data-ogsb] .email-header { background-color: #0E0E0E !important; border-bottom-color: #262626 !important; }
    [data-ogsc] .email-footer, [data-ogsb] .email-footer { background-color: #080808 !important; border-top-color: #262626 !important; }
  </style>
</head>
<body id="email-body" class="email-bg" style="margin:0;padding:0;width:100%;background-color:#F1F0EC;color:#111111;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(opts.subtitle || opts.subject)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="email-bg" style="width:100%;background-color:#F1F0EC;border-collapse:collapse;">
    <tr>
      <td align="center" class="outer-pad" style="padding:24px 12px;">
        <!--[if mso]>
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" align="center"><tr><td>
        <![endif]-->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="email-shell" style="width:100%;max-width:600px;background-color:#F8F7F4;border:1px solid #E3E1DD;border-radius:20px;overflow:hidden;border-collapse:separate;">

          <!-- Unified Editorial Header (centered logo & tagline; baked dark signature plate stays sharp) -->
          <tr>
            <td class="header-pad email-header divider-line" align="center" style="background-color:#F8F7F4;border-bottom:1px solid #E6E4DF;padding:24px 32px;text-align:center;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="text-align:center;">
                    <a href="${escapeHtml(EMAIL_BRAND.websiteUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;text-decoration:none;">
                      <img src="${escapeHtml(EMAIL_BRAND.logos.badge)}" alt="${escapeHtml(brand)}" width="184" height="57" class="header-logo" style="display:block;margin:0 auto;width:184px;max-width:100%;height:auto;border:0;" />
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top:12px;text-align:center;">
                    <span class="text-muted" style="display:inline-block;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:10px;font-weight:600;letter-spacing:0.14em;color:#666666;text-transform:uppercase;line-height:1.4;">
                      ${escapeHtml(EMAIL_BRAND.taglineRight)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Hero -->
          <tr>
            <td class="hero-pad" style="padding:28px 32px 22px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" align="left">
                    <p class="text-muted" style="margin:0 0 10px 0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;font-weight:600;letter-spacing:0.16em;color:#666666;text-transform:uppercase;">
                      ${escapeHtml(eyebrow)}
                    </p>
                    <h1 class="hero-title text-primary" style="margin:0;font-family:Georgia,'Times New Roman',Times,serif;font-weight:400;font-size:36px;line-height:1.1;letter-spacing:-0.02em;color:#111111;word-break:break-word;overflow-wrap:anywhere;">
                      ${headlineLinesHtml}
                    </h1>
                    ${subtitleHtml}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td class="card-wrap-pad" style="padding:0 32px 28px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="surface-card" style="width:100%;background-color:#FFFFFF;border:1px solid #E6E4DF;border-radius:16px;">
                <tr>
                  <td class="card-pad" style="padding:26px 26px 24px 26px;">
                    ${
                      cardHeading
                        ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px 0;">
                            <tr>
                              <td class="text-primary" style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;font-weight:700;letter-spacing:0.14em;color:#111111;text-transform:uppercase;white-space:nowrap;padding-right:12px;">
                                ${escapeHtml(cardHeading)}
                              </td>
                              <td class="divider-line" width="100%" style="border-bottom:1px solid #E6E4DF;font-size:1px;line-height:1px;">&nbsp;</td>
                            </tr>
                          </table>`
                        : ""
                    }
                    ${metadataHtml}
                    ${bodyHtml}
                    ${ctaHtml}
                    ${fallbackHtml}
                  </td>
                </tr>
              </table>

              ${noticeHtml}
              ${renderSocialSection(opts.socialOverrides)}
            </td>
          </tr>

          <!-- Unified Editorial Footer (centered logo & details; baked dark badges stay sharp) -->
          <tr>
            <td class="footer-pad email-footer divider-line" align="center" style="background-color:#F1F0EC;border-top:1px solid #E6E4DF;padding:28px 32px 26px 32px;text-align:center;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="text-align:center;">
                    <img src="${escapeHtml(EMAIL_BRAND.logos.badge)}" alt="${escapeHtml(brand)}" width="164" height="51" style="display:block;margin:0 auto;width:164px;max-width:100%;height:auto;border:0;" />
                    <p class="text-muted" style="margin:12px 0 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:11px;letter-spacing:0.14em;color:#666666;text-align:center;">
                      ${escapeHtml(EMAIL_BRAND.footerMotto)}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:18px 0 16px 0;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td class="divider-line" style="border-bottom:1px solid #DFDDD8;font-size:1px;line-height:1px;">&nbsp;</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:12px;line-height:1.65;color:#4A4A4A;text-align:center;">
                    <p class="text-primary" style="margin:0 0 6px 0;font-weight:600;color:#111111;">${escapeHtml(brand)}</p>
                    <p class="text-body" style="margin:0 0 6px 0;color:#4A4A4A;">
                      <img src="${escapeHtml(EMAIL_BRAND.icons.pinBadge)}" alt="" width="18" height="18" style="display:inline-block;width:18px;height:18px;vertical-align:middle;margin-right:6px;border:0;" />
                      <span style="vertical-align:middle;">${escapeHtml(EMAIL_BRAND.location)}</span>
                    </p>
                    <p style="margin:0 0 10px 0;">
                      <img src="${escapeHtml(EMAIL_BRAND.icons.mailBadge)}" alt="" width="18" height="18" style="display:inline-block;width:18px;height:18px;vertical-align:middle;margin-right:6px;border:0;" />
                      <a href="mailto:${escapeHtml(replyTo)}" class="text-primary" style="color:#111111;text-decoration:none;vertical-align:middle;word-break:break-all;">${escapeHtml(replyTo)}</a>
                    </p>
                    <p class="text-muted" style="margin:0;font-size:11px;color:#767676;">
                      &copy; ${currentYear} ${escapeHtml(brand)}. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <!--[if mso]>
        </td></tr></table>
        <![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderPasswordResetEmail(params: { firstName: string; resetUrl: string }) {
  const safeName = params.firstName.trim() || "there";
  const subject = "Reset your Client Portal password — Nimsara Liyanage";
  const text = `Hi ${safeName},\n\nWe received a request to reset the password for your Client Portal.\n\nUse the link below within 1 hour to choose a new password:\n${params.resetUrl}\n\nIf you didn't request this, you can safely ignore this email.`;
  const html = renderBrandedEmailHtml({
    subject,
    text,
    eyebrow: "ACCOUNT SECURITY",
    headline: `Reset your access,\n${safeName}.`,
    subtitle: "We received a request to reset the password for your Client Portal.",
    cardHeading: "RESET YOUR PASSWORD",
    cardBody: "Use the button below within 1 hour to choose a new password.",
    ctaLabel: "Reset Your Password",
    ctaUrl: params.resetUrl,
    showFallbackUrl: true,
    noticeText: "If you didn\u2019t request this, you can safely ignore this email.",
  });
  return { subject, text, html };
}

export function renderWelcomeEmail(params: { firstName: string; portalUrl: string }) {
  const safeName = params.firstName.trim() || "there";
  const subject = "Welcome to your Client Portal — Nimsara Liyanage";
  const text = `Hi ${safeName},\n\nYour client account is now active. You can sign in anytime to view your orders, submit bank deposit references, and message directly about active work.\n\nOpen Client Portal: ${params.portalUrl}`;
  const html = renderBrandedEmailHtml({
    subject,
    text,
    eyebrow: "CLIENT PORTAL",
    headline: `Welcome aboard,\n${safeName}.`,
    subtitle: "Your private Client Portal is active and ready whenever you need it.",
    cardHeading: "GET STARTED",
    cardBody:
      "Sign in anytime to view active orders, submit direct bank transfer references, and message directly about ongoing deliverables.",
    statusLabel: "ACCOUNT ACTIVE",
    ctaLabel: "Open Client Portal",
    ctaUrl: params.portalUrl,
    noticeText: "Keep this email for quick access to your Client Portal.",
  });
  return { subject, text, html };
}

export function renderEmailVerificationEmail(params: { firstName: string; verifyUrl: string }) {
  const safeName = params.firstName.trim() || "there";
  const subject = "Verify your email address — Nimsara Liyanage";
  const text = `Hi ${safeName},\n\nPlease verify your email address to activate your Client Portal access:\n${params.verifyUrl}\n\nIf you did not create this account, you can safely ignore this email.`;
  const html = renderBrandedEmailHtml({
    subject,
    text,
    eyebrow: "EMAIL VERIFICATION",
    headline: `Verify your email,\n${safeName}.`,
    subtitle: "Confirm your email address to activate full access to your Client Portal.",
    cardHeading: "CONFIRM EMAIL ADDRESS",
    cardBody: "Use the button below to verify your email address and finish setting up your account.",
    ctaLabel: "Verify Email Address",
    ctaUrl: params.verifyUrl,
    showFallbackUrl: true,
    noticeText: "If you didn\u2019t request this verification, you can safely ignore this email.",
  });
  return { subject, text, html };
}

export function renderRegistrationConfirmationEmail(params: {
  firstName: string;
  email: string;
  portalUrl: string;
}) {
  const safeName = params.firstName.trim() || "there";
  const subject = "Account registration confirmed — Nimsara Liyanage";
  const text = `Hi ${safeName},\n\nYour Client Portal account (${params.email}) has been registered successfully.\n\nAccess your dashboard anytime: ${params.portalUrl}`;
  const html = renderBrandedEmailHtml({
    subject,
    text,
    eyebrow: "ACCOUNT REGISTERED",
    headline: `Account confirmed,\n${safeName}.`,
    subtitle: `Your Client Portal registration for ${params.email} is complete.`,
    cardHeading: "ACCOUNT SUMMARY",
    cardBody: "Your profile is ready. You can manage orders, invoices, and direct messages in one place.",
    statusLabel: "REGISTERED",
    ctaLabel: "Go to Client Portal",
    ctaUrl: params.portalUrl,
    noticeText: "If you didn\u2019t register this account, please reply to contact@nimsaraliyanage.com immediately.",
  });
  return { subject, text, html };
}

export function renderPaymentConfirmationEmail(params: {
  firstName: string;
  orderNumber: string;
  serviceName: string;
  amountLabel: string;
  statusLabel?: string;
  portalUrl: string;
  ctaLabel?: string;
  headline?: string;
  subtitle?: string;
  body?: string;
}) {
  const safeName = params.firstName.trim() || "there";
  const subject = `Payment Confirmed — Order ${params.orderNumber}`;
  const text =
    params.body ??
    `Hi ${safeName},\n\nWe have confirmed your payment of ${params.amountLabel} for ${params.serviceName} (Order ${params.orderNumber}).\n\nOur team has begun processing your order. Open your Client Portal anytime to follow milestones or message directly:\n${params.portalUrl}`;
  const html = renderBrandedEmailHtml({
    subject,
    text,
    eyebrow: "PAYMENT CONFIRMED",
    headline: params.headline ?? `Thank you,\n${safeName}.`,
    subtitle: params.subtitle ?? `Your payment for Order ${params.orderNumber} is confirmed.`,
    cardHeading: "ORDER RECEIPT",
    cardBody:
      params.body ??
      "Our team has started processing your order. You can track milestones and message directly inside your Client Portal.",
    orderNumber: params.orderNumber,
    serviceName: params.serviceName,
    amountLabel: params.amountLabel,
    statusLabel: params.statusLabel ?? "PAID",
    ctaLabel: params.ctaLabel ?? "Open Order & Chat",
    ctaUrl: params.portalUrl,
    noticeText: "Need to share project files or brief details? Open your Client Portal using the button above.",
  });
  return { subject, text, html };
}

export function renderSecurityNotificationEmail(params: {
  firstName: string;
  title: string;
  message: string;
  notice?: string;
  actionLabel?: string;
  actionUrl?: string;
}) {
  const safeName = params.firstName.trim() || "there";
  const subject = `${params.title} — Nimsara Liyanage`;
  const text = `Hi ${safeName},\n\n${params.message}${params.actionUrl ? `\n\n${params.actionUrl}` : ""}`;
  const html = renderBrandedEmailHtml({
    subject,
    text,
    eyebrow: "SECURITY NOTICE",
    headline: `${params.title}`,
    subtitle: `Security update for ${safeName}.`,
    cardHeading: "SECURITY DETAILS",
    cardBody: params.message,
    statusLabel: "SECURITY ALERT",
    ...(params.actionLabel && params.actionUrl
      ? { ctaLabel: params.actionLabel, ctaUrl: params.actionUrl }
      : {}),
    noticeText:
      params.notice ??
      "If you did not recognize this activity, please reset your password or contact contact@nimsaraliyanage.com immediately.",
  });
  return { subject, text, html };
}

export function renderPasswordChangedEmail(params: { firstName: string; portalUrl: string }) {
  const safeName = params.firstName.trim() || "there";
  const subject = "Your Client Portal password was changed — Nimsara Liyanage";
  const text = `Hi ${safeName},\n\nYour Client Portal password has been updated successfully.\n\nIf you made this change, no further action is needed. If you didn't change your password, contact contact@nimsaraliyanage.com immediately.\n\nClient Portal: ${params.portalUrl}`;
  const html = renderBrandedEmailHtml({
    subject,
    text,
    eyebrow: "ACCOUNT SECURITY",
    headline: `Password updated,\n${safeName}.`,
    subtitle: "Your Client Portal password was changed successfully.",
    cardHeading: "SECURITY CONFIRMATION",
    cardBody: "If you made this change, you are all set and can continue using your Client Portal.",
    statusLabel: "PASSWORD CHANGED",
    ctaLabel: "Open Client Portal",
    ctaUrl: params.portalUrl,
    noticeText:
      "If you did not make this change, contact contact@nimsaraliyanage.com immediately to secure your account.",
  });
  return { subject, text, html };
}
