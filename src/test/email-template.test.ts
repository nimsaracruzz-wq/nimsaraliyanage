import { describe, expect, it } from "vitest";
import { normalizeHttpsBaseUrl } from "@/lib/email-config";
import {
  renderBrandedEmailHtml,
  renderEmailVerificationEmail,
  renderPasswordChangedEmail,
  renderPasswordResetEmail,
  renderPaymentConfirmationEmail,
  renderRegistrationConfirmationEmail,
  renderSecurityNotificationEmail,
  renderWelcomeEmail,
} from "@/lib/email-template";

describe("monochrome SMTP email templates", () => {
  it("uses a public HTTPS base URL for email links", () => {
    expect(normalizeHttpsBaseUrl("http://nimsaraliyanage.com/account")).toBe(
      "https://nimsaraliyanage.com",
    );

    for (const url of [
      "http://localhost:3000",
      "http://127.0.0.1:8080",
      "http://10.0.0.8",
      "http://172.20.0.8",
      "http://192.168.1.8",
      "http://[fd00::1]",
    ]) {
      expect(normalizeHttpsBaseUrl(url)).toBe("https://nimsaraliyanage.com");
    }
  });

  it("renders the password reset template with exact brand identity and no legacy colors", () => {
    const resetUrl =
      "https://nimsaraliyanage.com/account?reset=tok_abc1234567890&email=isuru%40example.com";
    const { subject, text, html } = renderPasswordResetEmail({
      firstName: "Isuru",
      resetUrl,
    });

    expect(subject).toContain("Reset your Client Portal password");
    expect(text).toContain(resetUrl);
    expect(html).toContain("ACCOUNT SECURITY");
    expect(html).toContain("Reset your access,<br />Isuru.");
    expect(html).toContain("RESET YOUR PASSWORD");
    expect(html).toContain("Reset Your Password");
    expect(html).toContain(resetUrl.replace(/&/g, "&amp;"));
    expect(html).toContain('class="fallback-url"');
    expect(html).toContain("min-height:48px");
    expect(html).toContain("DIGITAL STRATEGY");
    expect(html).toContain("Connect with me");
    expect(html).toContain("Negombo, Sri Lanka");
    expect(html).toContain("contact@nimsaraliyanage.com");
    expect(html).toContain("Build  \u00B7  Innovate  \u00B7  Grow");

    // Signature & social PNGs hosted over HTTPS (never localhost)
    expect(html).toContain("https://nimsaraliyanage.com/email/signature-black.png");
    expect(html).toContain("https://nimsaraliyanage.com/email/signature-white.png");
    expect(html).toContain("https://nimsaraliyanage.com/favicon.png");
    expect(html).toContain("https://nimsaraliyanage.com/email/favlogo-white.png");
    expect(html).toContain('class="favlogo-light"');
    expect(html).toContain('class="favlogo-dark"');
    expect(html).not.toContain("nl-watermark.png");
    expect(html).toContain("https://nimsaraliyanage.com/email/icon-instagram-white.png");
    expect(html).toContain("https://nimsaraliyanage.com/email/icon-globe-white.png");
    expect(html).toContain("https://www.instagram.com/nimsara_liyanage");
    expect(html).toContain("https://www.facebook.com/nimsaraliyanage.official");
    expect(html).toContain("https://www.youtube.com/nimsaraliyanage");
    expect(html).toContain("https://x.com/nimsara_online");
    expect(html).toContain("https://www.tiktok.com/@nimsaraliyanage");
    expect(html).not.toContain("localhost");

    // No legacy terracotta/olive/gold tokens or <script> tags
    expect(html).not.toMatch(/#CE5626|#F4EFE6|<script/i);

    // Dark mode & Outlook VML markers
    expect(html).toContain('name="color-scheme" content="light dark"');
    expect(html).toContain("prefers-color-scheme: dark");
    expect(html).toContain("[data-ogsc]");
    expect(html).toContain("[data-ogsb]");
    expect(html).toContain("[data-ogsc] .favlogo-light");
    expect(html).toContain("[data-ogsc] .favlogo-dark");
    expect(html).toContain("#F1F0EC");
    expect(html).toContain("#F8F7F4");
    expect(html).toContain(".email-bg {\n        background-color: #000000 !important;");
    expect(html).toContain(
      "[data-ogsc] .email-bg, [data-ogsb] .email-bg { background-color: #000000 !important; }",
    );
    expect(html).toContain(
      "[data-ogsc] .email-footer, [data-ogsb] .email-footer { background-color: #000000 !important; }",
    );
    expect(html).not.toContain("background-color: #101010 !important");
    expect(html).not.toContain("background-color: #191919 !important");
    expect(html).not.toContain("background-color: #222222 !important");
    expect(html).toContain("v:roundrect");
  });

  it("handles long names, long emails, long URLs, and missing optional social links safely", () => {
    const longUrl =
      "https://nimsaraliyanage.com/account?reset=" +
      "a".repeat(160) +
      "&email=very.long.customer.address.for.testing%40subdomain.example.com";
    const html = renderBrandedEmailHtml({
      subject: "Long stress test",
      text: "Body text",
      headline: "Reset your access,\nAlexanderBenjaminChristopher.",
      ctaLabel: "Reset Your Password",
      ctaUrl: longUrl,
      showFallbackUrl: true,
      socialOverrides: { x: "", tiktok: "" },
    });

    expect(html).toContain("AlexanderBenjaminChristopher");
    expect(html).toContain("word-break:break-all");
    expect(html).toContain("https://www.instagram.com/nimsara_liyanage");
    expect(html).not.toContain("https://x.com/nimsara_online");
    expect(html).not.toContain("https://www.tiktok.com/@nimsaraliyanage");
  });

  it("renders all additional transactional templates with matching monochrome structure", () => {
    const templates = [
      renderWelcomeEmail({ firstName: "Nimsara", portalUrl: "https://nimsaraliyanage.com/account" }),
      renderEmailVerificationEmail({
        firstName: "Nimsara",
        verifyUrl: "https://nimsaraliyanage.com/account?activate=tok123",
      }),
      renderRegistrationConfirmationEmail({
        firstName: "Nimsara",
        email: "nimsara@example.com",
        portalUrl: "https://nimsaraliyanage.com/account",
      }),
      renderPaymentConfirmationEmail({
        firstName: "Nimsara",
        orderNumber: "NL482910",
        serviceName: "Social Media Consultancy",
        amountLabel: "LKR 18,500.00",
        portalUrl: "https://nimsaraliyanage.com/account?order=NL482910",
      }),
      renderSecurityNotificationEmail({
        firstName: "Nimsara",
        title: "New sign-in detected",
        message: "A new sign-in occurred on your Client Portal.",
        actionLabel: "Review Account",
        actionUrl: "https://nimsaraliyanage.com/account",
      }),
      renderPasswordChangedEmail({
        firstName: "Nimsara",
        portalUrl: "https://nimsaraliyanage.com/account",
      }),
    ];

    for (const tpl of templates) {
      expect(tpl.subject.length).toBeGreaterThan(5);
      expect(tpl.html).toContain("signature-black.png");
      expect(tpl.html).toContain("signature-white.png");
      expect(tpl.html).not.toMatch(/#CE5626|<script/i);
    }
  });
});
