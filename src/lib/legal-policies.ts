export type LegalBlock = { type: "paragraph"; text: string } | { type: "list"; items: string[] };

export type LegalSection = {
  title: string;
  blocks: LegalBlock[];
  subsections?: { title: string; blocks: LegalBlock[] }[];
};

export type LegalPolicy = {
  title: string;
  slug: string;
  sections: LegalSection[];
};

export const LEGAL_POLICY_VERSION = "2026-11-30";
export const CHECKOUT_TERMS_CONSENT_TEXT =
  "I have read and agree to the Terms and Conditions and acknowledge the Refund Policy.";

export function serializeLegalPolicy(policy: LegalPolicy): string {
  const lines = [policy.title, `Last Updated: ${LEGAL_POLICY_VERSION}`];
  for (const section of policy.sections) {
    lines.push("", section.title);
    for (const block of section.blocks) {
      lines.push(
        "",
        block.type === "paragraph" ? block.text : block.items.map((item) => `- ${item}`).join("\n"),
      );
    }
    for (const subsection of section.subsections ?? []) {
      lines.push("", subsection.title);
      for (const block of subsection.blocks) {
        lines.push(
          "",
          block.type === "paragraph"
            ? block.text
            : block.items.map((item) => `- ${item}`).join("\n"),
        );
      }
    }
  }
  return lines.join("\n");
}

export const refundPolicy: LegalPolicy = {
  title: "Refund Policy",
  slug: "/refund-policy",
  sections: [
    {
      title: "1. General Policy",
      blocks: [
        {
          type: "paragraph",
          text: "At Nimsara Liyanage, we provide professional assistance and support services relating to social media account recovery, account access issues, compromised accounts, account restrictions, and related digital assistance services.",
        },
        {
          type: "paragraph",
          text: "Our services involve professional time, case evaluation, technical analysis, preparation, administrative work, communication, and recovery-related procedures. Payment is made for the services and work undertaken, not solely for the outcome of a recovery request.",
        },
        {
          type: "paragraph",
          text: "Due to the nature of social media recovery services, all payments are generally non-refundable once work on the client's case has commenced, subject to applicable law and the exceptions described in this policy.",
        },
      ],
    },
    {
      title: "2. No Guarantee of Account Recovery",
      blocks: [
        {
          type: "paragraph",
          text: "We do not guarantee that any social media account will be successfully recovered, restored, unlocked, reinstated, or made accessible.",
        },
        {
          type: "paragraph",
          text: "Final decisions regarding account access, restrictions, suspensions, verification, and reinstatement are made by the relevant social media platform, including but not limited to Meta, Instagram, Facebook, TikTok, YouTube, X, and other third-party services.",
        },
        {
          type: "paragraph",
          text: "An unsuccessful recovery outcome does not, by itself, constitute a failure to provide our contracted service and does not automatically entitle the client to a refund.",
        },
      ],
    },
    {
      title: "3. Non-Refundable Services",
      blocks: [
        {
          type: "paragraph",
          text: "Payments are generally non-refundable once any of the following activities have commenced:",
        },
        {
          type: "list",
          items: [
            "Initial case assessment or investigation.",
            "Technical analysis or troubleshooting.",
            "Preparation of recovery documentation or requests.",
            "Processing of the client's recovery case.",
            "Recovery-related research or procedures.",
            "Administrative work, communication, or coordination.",
            "Any other work specifically included in the purchased service.",
          ],
        },
        {
          type: "paragraph",
          text: "These activities may involve significant professional time and resources even if the account is ultimately not recovered.",
        },
      ],
    },
    {
      title: "4. Unsuccessful Recovery Cases",
      blocks: [
        {
          type: "paragraph",
          text: "If an account cannot be recovered, reinstated, unlocked, or restored despite our efforts, the client is not automatically entitled to a refund.",
        },
        {
          type: "paragraph",
          text: "The service is based on professional effort and assistance rather than a guaranteed result.",
        },
        {
          type: "paragraph",
          text: "We are not responsible for the final decisions, response times, restrictions, or actions of third-party social media platforms.",
        },
      ],
    },
    {
      title: "5. Client Responsibilities",
      blocks: [
        {
          type: "paragraph",
          text: "Clients are responsible for providing accurate, complete, and truthful information relevant to their cases.",
        },
        {
          type: "paragraph",
          text: "Refunds may not be available where a service outcome or delay is affected by:",
        },
        {
          type: "list",
          items: [
            "Incorrect, misleading, incomplete, or false information supplied by the client.",
            "Failure to provide requested documentation or information.",
            "Failure to cooperate with recovery procedures.",
            "Delays in responding to communications.",
            "Actions taken by the client that interfere with the recovery process.",
            "Previous recovery attempts, restrictions, or account circumstances not disclosed to us.",
          ],
        },
      ],
    },
    {
      title: "6. Cancellation Requests",
      blocks: [
        {
          type: "paragraph",
          text: "Clients may contact us to request cancellation before work on their case begins.",
        },
        {
          type: "paragraph",
          text: "Cancellation requests submitted before service commencement may be considered for a refund, subject to applicable payment processing costs, contractual terms, and applicable law.",
        },
        {
          type: "paragraph",
          text: "Once work has commenced, cancellation requests are generally not eligible for a refund because professional services and resources may already have been allocated to the case.",
        },
      ],
    },
    {
      title: "7. Exceptions",
      blocks: [
        {
          type: "paragraph",
          text: "Nothing in this Refund Policy is intended to exclude, limit, or override any consumer rights, legal remedies, or refund entitlements that cannot legally be excluded under applicable law.",
        },
        {
          type: "paragraph",
          text: "If we fail to provide a service that we are legally required to provide, or if a refund is legally required, the client's rights will be respected.",
        },
      ],
    },
    {
      title: "8. Payment Disputes",
      blocks: [
        {
          type: "paragraph",
          text: "Clients are encouraged to contact us directly before initiating a payment dispute or chargeback so that we can review the circumstances and attempt to resolve the issue.",
        },
        {
          type: "paragraph",
          text: "We maintain relevant records of service communications, case processing, payment information, and service activities, where legally permitted, for the purpose of resolving disputes.",
        },
      ],
    },
    {
      title: "9. Contact",
      blocks: [
        {
          type: "paragraph",
          text: "For refund-related questions or cancellation requests, please contact:",
        },
        { type: "paragraph", text: "Website: nimsaraliyanage.com" },
        { type: "paragraph", text: "Email: contact@nimsaraliyanage.com" },
        {
          type: "paragraph",
          text: "Please include your order reference and the email address used when purchasing the service.",
        },
      ],
    },
  ],
};

export const privacyPolicy: LegalPolicy = {
  title: "Privacy Policy",
  slug: "/privacy-policy",
  sections: [
    {
      title: "1. Introduction",
      blocks: [
        {
          type: "paragraph",
          text: 'Nimsara Liyanage ("we", "our", or "us") respects your privacy and is committed to protecting the personal information you provide when using our website and services.',
        },
        {
          type: "paragraph",
          text: "This Privacy Policy explains how we collect, use, store, disclose, and protect personal information when you visit nimsaraliyanage.com, contact us, or purchase our services.",
        },
      ],
    },
    {
      title: "2. Information We Collect",
      blocks: [
        {
          type: "paragraph",
          text: "Depending on how you interact with our website and services, we may collect the following information:",
        },
      ],
      subsections: [
        {
          title: "Personal Information",
          blocks: [
            {
              type: "list",
              items: [
                "Name.",
                "Email address.",
                "Contact information.",
                "Billing information.",
                "Information you voluntarily submit through forms or communications.",
              ],
            },
          ],
        },
        {
          title: "Social Media Account Information",
          blocks: [
            {
              type: "paragraph",
              text: "When you request social media recovery assistance, you may provide information relating to your account, including:",
            },
            {
              type: "list",
              items: [
                "Social media platform and account username.",
                "Account URLs or profile information.",
                "Account restriction, suspension, hacking, or access-related details.",
                "Screenshots, supporting documentation, and relevant correspondence.",
                "Information necessary to assess or process your recovery request.",
              ],
            },
            {
              type: "paragraph",
              text: "We only request information reasonably necessary for the relevant service.",
            },
          ],
        },
        {
          title: "Payment Information",
          blocks: [
            {
              type: "paragraph",
              text: "Payments may be processed through third-party payment providers.",
            },
            {
              type: "paragraph",
              text: "We may receive payment status, transaction identifiers, billing information, and other limited payment-related information from payment providers.",
            },
            {
              type: "paragraph",
              text: "We do not intentionally store complete payment card details on our own servers unless explicitly disclosed and appropriately secured.",
            },
          ],
        },
        {
          title: "Technical Information",
          blocks: [
            {
              type: "paragraph",
              text: "We may collect limited technical information, including:",
            },
            {
              type: "list",
              items: [
                "IP address.",
                "Browser type and version.",
                "Device information.",
                "Website usage information.",
                "Cookies and similar technologies.",
                "Referring pages and basic website analytics.",
              ],
            },
          ],
        },
      ],
    },
    {
      title: "3. How We Use Your Information",
      blocks: [
        { type: "paragraph", text: "We may use your information to:" },
        {
          type: "list",
          items: [
            "Provide social media recovery and related services.",
            "Assess and process recovery requests.",
            "Communicate with clients.",
            "Respond to inquiries and support requests.",
            "Process payments and maintain transaction records.",
            "Prevent fraud, abuse, and unauthorized requests.",
            "Improve our website and services.",
            "Comply with legal obligations.",
            "Resolve disputes and enforce contractual terms.",
          ],
        },
      ],
    },
    {
      title: "4. Account Security and Sensitive Information",
      blocks: [
        {
          type: "paragraph",
          text: "We encourage clients not to share passwords, authentication codes, recovery codes, or other highly sensitive credentials unless strictly necessary and specifically requested through an appropriate secure process.",
        },
        {
          type: "paragraph",
          text: "We do not request passwords or authentication codes through ordinary public contact channels.",
        },
        {
          type: "paragraph",
          text: "Clients should never send payment card details, passwords, or sensitive authentication information through unsecured messages.",
        },
      ],
    },
    {
      title: "5. Disclosure to Third Parties",
      blocks: [
        {
          type: "paragraph",
          text: "We may share limited personal information with service providers where necessary to operate our business and provide our services, including:",
        },
        {
          type: "list",
          items: [
            "Payment processing providers.",
            "Hosting and infrastructure providers.",
            "Email and communication providers.",
            "Security and fraud prevention providers.",
            "Professional advisers.",
            "Authorities where required by law.",
          ],
        },
        {
          type: "paragraph",
          text: "We do not sell personal information to third parties for their own marketing purposes.",
        },
      ],
    },
    {
      title: "6. Data Retention",
      blocks: [
        {
          type: "paragraph",
          text: "We retain personal information for as long as reasonably necessary to provide our services, maintain business records, resolve disputes, prevent fraud, and comply with applicable legal obligations.",
        },
        {
          type: "paragraph",
          text: "When personal information is no longer reasonably necessary, we may delete it or anonymize it, subject to applicable legal and technical requirements.",
        },
      ],
    },
    {
      title: "7. Cookies and Analytics",
      blocks: [
        {
          type: "paragraph",
          text: "Our website may use cookies, analytics tools, or similar technologies to improve website functionality, understand website traffic, and maintain website security.",
        },
        {
          type: "paragraph",
          text: "You may be able to manage cookies through your browser settings or through any cookie consent tools provided on our website.",
        },
      ],
    },
    {
      title: "8. Data Security",
      blocks: [
        {
          type: "paragraph",
          text: "We take reasonable technical and organizational measures to protect personal information against unauthorized access, disclosure, alteration, loss, or misuse.",
        },
        {
          type: "paragraph",
          text: "However, no internet transmission, storage system, or electronic communication can be guaranteed to be completely secure.",
        },
      ],
    },
    {
      title: "9. Your Privacy Rights",
      blocks: [
        {
          type: "paragraph",
          text: "Depending on your location and applicable laws, you may have rights relating to your personal information, including:",
        },
        {
          type: "list",
          items: [
            "Requesting access to personal information.",
            "Requesting correction of inaccurate information.",
            "Requesting deletion of certain information.",
            "Objecting to certain processing activities.",
            "Requesting restriction of certain processing activities.",
            "Requesting a copy of certain personal information.",
          ],
        },
        {
          type: "paragraph",
          text: "To submit a privacy-related request, contact us using the contact information provided below.",
        },
      ],
    },
    {
      title: "10. International Data Transfers",
      blocks: [
        {
          type: "paragraph",
          text: "Your information may be processed or stored in countries other than the country in which you reside, depending on the service providers and infrastructure we use.",
        },
        {
          type: "paragraph",
          text: "Where applicable, we take reasonable steps to ensure that such transfers comply with relevant privacy and data protection laws.",
        },
      ],
    },
    {
      title: "11. Children's Privacy",
      blocks: [
        {
          type: "paragraph",
          text: "Our services are not intended for children who are prohibited from using our services under applicable law.",
        },
        {
          type: "paragraph",
          text: "We do not knowingly collect personal information from children in violation of applicable privacy laws.",
        },
      ],
    },
    {
      title: "12. Changes to This Privacy Policy",
      blocks: [
        { type: "paragraph", text: "We may update this Privacy Policy from time to time." },
        {
          type: "paragraph",
          text: "Any changes will be published on this page with an updated revision date.",
        },
      ],
    },
    {
      title: "13. Contact Information",
      blocks: [
        {
          type: "paragraph",
          text: "For questions, requests, or concerns regarding this Privacy Policy or your personal information, contact:",
        },
        { type: "paragraph", text: "Website: nimsaraliyanage.com" },
        { type: "paragraph", text: "Email: contact@nimsaraliyanage.com" },
      ],
    },
  ],
};

export const termsPolicy: LegalPolicy = {
  title: "Terms and Conditions",
  slug: "/terms-and-conditions",
  sections: [
    {
      title: "1. Agreement to Terms",
      blocks: [
        {
          type: "paragraph",
          text: 'These Terms and Conditions govern the use of nimsaraliyanage.com and the services provided by Nimsara Liyanage ("we", "our", or "us").',
        },
        {
          type: "paragraph",
          text: "By accessing our website, submitting a service request, or purchasing our services, you agree to these Terms and Conditions, subject to applicable law.",
        },
        {
          type: "paragraph",
          text: "If you do not agree with these terms, you should not purchase or use our services.",
        },
      ],
    },
    {
      title: "2. Description of Services",
      blocks: [
        {
          type: "paragraph",
          text: "We provide assistance and support services relating to social media account recovery, compromised account assistance, restricted account assistance, account access issues, and related digital services.",
        },
        {
          type: "paragraph",
          text: "The specific scope, pricing, requirements, and nature of the service will be communicated to the client before or during the purchase process.",
        },
        {
          type: "paragraph",
          text: "Our services may involve assessment, guidance, troubleshooting, preparation, communication assistance, research, and other recovery-related activities.",
        },
      ],
    },
    {
      title: "3. No Guaranteed Results",
      blocks: [
        {
          type: "paragraph",
          text: "We do not guarantee the recovery, reinstatement, unlocking, restoration, or accessibility of any social media account.",
        },
        {
          type: "paragraph",
          text: "Social media platforms independently control their systems, account verification procedures, enforcement decisions, recovery processes, and account access.",
        },
        {
          type: "paragraph",
          text: "We do not control third-party platforms and cannot guarantee:",
        },
        {
          type: "list",
          items: [
            "Account recovery.",
            "Account reinstatement.",
            "Removal of restrictions.",
            "Removal of suspensions.",
            "Platform response times.",
            "Platform approval of submitted requests.",
            "Preservation of followers, messages, content, data, or account history.",
          ],
        },
        {
          type: "paragraph",
          text: "Clients acknowledge that purchasing our services does not guarantee a specific outcome.",
        },
      ],
    },
    {
      title: "4. Client Authorization and Ownership",
      blocks: [
        {
          type: "paragraph",
          text: "Clients must have lawful authority to request assistance with the account concerned.",
        },
        { type: "paragraph", text: "You represent and warrant that:" },
        {
          type: "list",
          items: [
            "You are the account owner or are legally authorized to act on behalf of the account owner.",
            "You will provide accurate and truthful information.",
            "You will not request assistance with unauthorized access to another person's account.",
            "You will not use our services to commit fraud, harassment, identity theft, unlawful surveillance, or other unlawful activities.",
            "You will comply with applicable laws and the rules of the relevant social media platform.",
          ],
        },
        {
          type: "paragraph",
          text: "We reserve the right to refuse or terminate requests that we reasonably believe involve unlawful conduct, unauthorized access, fraud, or misuse of our services.",
        },
      ],
    },
    {
      title: "5. Client Cooperation",
      blocks: [
        {
          type: "paragraph",
          text: "Clients must provide reasonably necessary information, documents, and cooperation required for the service.",
        },
        {
          type: "paragraph",
          text: "Failure to provide accurate information or cooperate with reasonable requests may delay, limit, or prevent the provision of services.",
        },
        {
          type: "paragraph",
          text: "We are not responsible for delays or complications caused by incomplete information, inaccurate statements, client inactivity, or circumstances outside our reasonable control.",
        },
      ],
    },
    {
      title: "6. Service Fees and Payments",
      blocks: [
        {
          type: "paragraph",
          text: "All service prices and payment requirements will be communicated before purchase.",
        },
        {
          type: "paragraph",
          text: "Clients agree to pay the applicable service fees using the payment methods offered.",
        },
        {
          type: "paragraph",
          text: "Unless otherwise expressly stated, payment is required before the service begins.",
        },
        {
          type: "paragraph",
          text: "We reserve the right to suspend or decline services where payment has not been completed or payment cannot be verified.",
        },
      ],
    },
    {
      title: "7. Refund Policy",
      blocks: [
        { type: "paragraph", text: "Our Refund Policy forms part of these Terms and Conditions." },
        {
          type: "paragraph",
          text: "Payments are generally non-refundable once work has commenced, subject to applicable law and the exceptions outlined in our Refund Policy.",
        },
        {
          type: "paragraph",
          text: "The failure to recover an account does not automatically entitle the client to a refund, provided the service has been properly performed in accordance with the agreed scope and applicable law.",
        },
      ],
    },
    {
      title: "8. Third-Party Platforms",
      blocks: [
        {
          type: "paragraph",
          text: "Our services may relate to third-party platforms, including Instagram, Facebook, Meta, TikTok, YouTube, X, and other social media services.",
        },
        {
          type: "paragraph",
          text: "We are an independent service provider and are not affiliated with, endorsed by, sponsored by, or officially associated with these platforms unless expressly stated.",
        },
        {
          type: "paragraph",
          text: "Third-party platforms may change their policies, procedures, technical systems, security requirements, or account enforcement decisions at any time.",
        },
        {
          type: "paragraph",
          text: "We are not responsible for decisions made independently by third-party platforms.",
        },
      ],
    },
    {
      title: "9. Prohibited Use",
      blocks: [
        { type: "paragraph", text: "You may not use our website or services to:" },
        {
          type: "list",
          items: [
            "Access accounts without authorization.",
            "Impersonate another individual.",
            "Commit fraud or financial crimes.",
            "Bypass security measures for unlawful purposes.",
            "Harass, threaten, or harm other individuals.",
            "Violate the rights of another person.",
            "Engage in any activity prohibited by applicable law.",
          ],
        },
        {
          type: "paragraph",
          text: "We reserve the right to reject, suspend, or terminate services if we reasonably believe that a client is engaging in prohibited activity.",
        },
      ],
    },
    {
      title: "10. Limitation of Liability",
      blocks: [
        {
          type: "paragraph",
          text: "To the maximum extent permitted by applicable law, we shall not be liable for losses arising from circumstances outside our reasonable control, including:",
        },
        {
          type: "list",
          items: [
            "Decisions or actions taken by social media platforms.",
            "Permanent account suspensions or restrictions imposed by third parties.",
            "Loss of followers, messages, photographs, videos, content, or account data resulting from third-party platform actions.",
            "Platform technical failures, outages, or policy changes.",
            "Delays caused by third parties.",
            "Incorrect or incomplete information supplied by clients.",
            "Unauthorized use of accounts by third parties before, during, or after the service.",
          ],
        },
        {
          type: "paragraph",
          text: "Nothing in these Terms excludes or limits liability where such exclusion or limitation is prohibited by applicable law, including liability for fraud, intentional misconduct, or other liabilities that cannot legally be excluded.",
        },
      ],
    },
    {
      title: "11. Intellectual Property",
      blocks: [
        {
          type: "paragraph",
          text: "Unless otherwise stated, website content, branding, written materials, design elements, and other materials made available on our website are owned by us or used with appropriate authorization.",
        },
        {
          type: "paragraph",
          text: "You may not copy, reproduce, distribute, commercially exploit, or misuse website content without permission, except where permitted by applicable law.",
        },
      ],
    },
    {
      title: "12. Privacy",
      blocks: [
        {
          type: "paragraph",
          text: "Your personal information is handled in accordance with our Privacy Policy.",
        },
        {
          type: "paragraph",
          text: "By using our website and services, you acknowledge that information may be processed as described in our Privacy Policy, subject to applicable law.",
        },
      ],
    },
    {
      title: "13. Termination",
      blocks: [
        {
          type: "paragraph",
          text: "We reserve the right to suspend, refuse, or terminate services where:",
        },
        {
          type: "list",
          items: [
            "The client violates these Terms.",
            "The client provides false or misleading information.",
            "The client requests unlawful assistance.",
            "The client fails to cooperate with reasonable service requirements.",
            "Continued provision of the service would create legal, security, or operational concerns.",
          ],
        },
        {
          type: "paragraph",
          text: "Termination shall not affect rights or obligations that accrued before termination or any rights that cannot legally be excluded.",
        },
      ],
    },
    {
      title: "14. Governing Law",
      blocks: [
        {
          type: "paragraph",
          text: "These Terms and Conditions shall be interpreted and applied in accordance with the applicable laws of Sri Lanka, subject to mandatory consumer protection laws that may apply to the client.",
        },
        {
          type: "paragraph",
          text: "Any disputes shall be handled by the competent courts or dispute resolution bodies as required by applicable law.",
        },
      ],
    },
    {
      title: "15. Amendments",
      blocks: [
        {
          type: "paragraph",
          text: "We reserve the right to amend these Terms and Conditions from time to time.",
        },
        {
          type: "paragraph",
          text: "Updated terms will be published on our website. The updated version will include the revision date.",
        },
      ],
    },
    {
      title: "16. Contact",
      blocks: [
        {
          type: "paragraph",
          text: "For questions regarding these Terms and Conditions, please contact:",
        },
        { type: "paragraph", text: "Website: nimsaraliyanage.com" },
        { type: "paragraph", text: "Email: contact@nimsaraliyanage.com" },
      ],
    },
  ],
};
