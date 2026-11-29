export type BrandedEmailOptions = {
  subject: string;
  text: string;
  eyebrow?: string;
  headline?: string;
  orderNumber?: string;
  serviceName?: string;
  amountLabel?: string;
  statusLabel?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  replyToEmail?: string;
  brandName?: string;
};

function escapeHtml(raw: string): string {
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
    '<a href="$1" style="color:#CE5626;text-decoration:underline;text-underline-offset:3px;">$1</a>',
  );
}

function formatParagraphsHtml(text: string): string {
  const blocks = text
    .trim()
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length === 0) {
    return '<p style="margin:0;color:#24201C;font-size:15px;line-height:1.68;">&nbsp;</p>';
  }

  return blocks
    .map((block) => {
      const escaped = escapeHtml(block);
      const htmlLines = linkifyEscaped(escaped).replace(/\n/g, "<br />");
      return `<p style="margin:0 0 16px 0;color:#24201C;font-size:15px;line-height:1.7;">${htmlLines}</p>`;
    })
    .join("");
}

/**
 * Generates an editorial 2026 email template aligned with the portfolio's
 * warm alabaster (#F4EFE6), charcoal ink (#1F1B18), and terracotta (#CE5626) tokens.
 */
export function renderBrandedEmailHtml(opts: BrandedEmailOptions): string {
  const brand = opts.brandName?.trim() || "Nimsara Liyanage";
  const eyebrow = escapeHtml((opts.eyebrow || "CLIENT DISPATCH").toUpperCase());
  const headline = escapeHtml(opts.headline || opts.subject);
  const replyTo = escapeHtml(opts.replyToEmail || "contact@nimsaraliyanage.com");
  const bodyHtml = formatParagraphsHtml(opts.text);

  const hasMeta = Boolean(opts.orderNumber || opts.serviceName || opts.amountLabel || opts.statusLabel);

  const metaRows: string[] = [];
  if (opts.orderNumber) {
    metaRows.push(
      `<tr>
        <td style="padding:6px 0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;letter-spacing:0.08em;color:#6E655D;text-transform:uppercase;">Order Ref</td>
        <td align="right" style="padding:6px 0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:13px;font-weight:600;color:#1F1B18;">${escapeHtml(opts.orderNumber)}</td>
      </tr>`,
    );
  }
  if (opts.serviceName) {
    metaRows.push(
      `<tr>
        <td style="padding:6px 0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;letter-spacing:0.08em;color:#6E655D;text-transform:uppercase;">Service</td>
        <td align="right" style="padding:6px 0;font-size:13px;font-weight:600;color:#1F1B18;">${escapeHtml(opts.serviceName)}</td>
      </tr>`,
    );
  }
  if (opts.amountLabel) {
    metaRows.push(
      `<tr>
        <td style="padding:6px 0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;letter-spacing:0.08em;color:#6E655D;text-transform:uppercase;">Amount</td>
        <td align="right" style="padding:6px 0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:13px;font-weight:600;color:#1F1B18;">${escapeHtml(opts.amountLabel)}</td>
      </tr>`,
    );
  }
  if (opts.statusLabel) {
    metaRows.push(
      `<tr>
        <td style="padding:6px 0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:11px;letter-spacing:0.08em;color:#6E655D;text-transform:uppercase;">Status</td>
        <td align="right" style="padding:6px 0;"><span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#EFE7DA;border:1px solid #DDD2C1;font-family:'SFMono-Regular',Consolas,monospace;font-size:11px;font-weight:600;color:#CE5626;">${escapeHtml(opts.statusLabel)}</span></td>
      </tr>`,
    );
  }

  const metaCardHtml = hasMeta
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:22px 0;background:#F4EFE6;border:1px solid #E2D9CB;border-radius:16px;">
        <tr>
          <td style="padding:16px 20px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              ${metaRows.join("")}
            </table>
          </td>
        </tr>
      </table>`
    : "";

  const ctaHtml =
    opts.ctaUrl && opts.ctaLabel
      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0 8px 0;">
          <tr>
            <td style="border-radius:999px;background:#CE5626;">
              <a href="${escapeHtml(opts.ctaUrl)}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;font-weight:600;color:#FBF9F5;text-decoration:none;border-radius:999px;">${escapeHtml(opts.ctaLabel)} &nbsp;&#8599;</a>
            </td>
          </tr>
        </table>`
      : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${escapeHtml(opts.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE6;color:#24201C;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4EFE6;padding:32px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FBF9F5;border:1px solid #E4DDD2;border-radius:28px;overflow:hidden;">
          <!-- Editorial Charcoal Masthead -->
          <tr>
            <td style="background-color:#1F1B18;padding:30px 32px 32px 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;border-radius:999px;background:#FBF9F5;color:#1F1B18;font-family:Georgia,'Times New Roman',serif;font-size:15px;font-weight:600;vertical-align:middle;">N</span>
                    <span style="display:inline-block;margin-left:10px;font-family:'SFMono-Regular',Consolas,monospace;font-size:11px;letter-spacing:0.16em;color:#C4B9AB;text-transform:uppercase;vertical-align:middle;">${escapeHtml(brand)}</span>
                  </td>
                  <td align="right" style="font-family:'SFMono-Regular',Consolas,monospace;font-size:10px;letter-spacing:0.14em;color:#CE5626;text-transform:uppercase;">
                    ${eyebrow}
                  </td>
                </tr>
              </table>
              <h1 style="margin:24px 0 0 0;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:32px;line-height:1.12;letter-spacing:-0.02em;color:#FBF9F5;">
                ${headline}
              </h1>
            </td>
          </tr>

          <!-- Editorial Body Surface -->
          <tr>
            <td style="padding:32px 32px 26px 32px;background-color:#FBF9F5;">
              ${bodyHtml}
              ${metaCardHtml}
              ${ctaHtml}
            </td>
          </tr>

          <!-- Hairline Editorial Footer -->
          <tr>
            <td style="padding:20px 32px 26px 32px;background-color:#F4EFE6;border-top:1px solid #E4DDD2;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="font-size:12px;line-height:1.5;color:#6E655D;">
                    <strong style="color:#1F1B18;font-weight:600;">${escapeHtml(brand)}</strong> · Digital Strategy, Web &amp; Brand Systems<br />
                    Negombo, Sri Lanka · <a href="mailto:${replyTo}" style="color:#CE5626;text-decoration:none;">${replyTo}</a>
                  </td>
                  <td align="right" valign="bottom" style="font-family:'SFMono-Regular',Consolas,monospace;font-size:10px;color:#8B8177;white-space:nowrap;">
                    © 2026
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
