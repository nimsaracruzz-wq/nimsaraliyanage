import portrait from "@/assets/nimsara-portrait.webp";

export type SeoContentSection = {
  title: string;
  paragraphs: string[];
  points?: Array<{ title: string; description: string }>;
  resources?: Array<{ label: string; href: string }>;
};

export type SeoContentFaq = {
  question: string;
  answer: string;
};

export type SeoContentLink = {
  label: string;
  href: string;
};

export type SeoContentPageData = {
  path: string;
  eyebrow: string;
  title: string;
  metaTitle: string;
  description: string;
  lead: string;
  asideTitle: string;
  aside: string;
  image?: string;
  imageAlt?: string;
  sections: SeoContentSection[];
  faqs?: SeoContentFaq[];
  relatedLinks: SeoContentLink[];
  service?: { name: string; description: string };
};

export const homePageMetadata = {
  title: "Nimsara Liyanage | Sri Lankan Entrepreneur, Digital Marketing, SEO & Social Media Recovery",
  description:
    "Official website of Nimsara Liyanage — Sri Lankan digital entrepreneur offering social media account recovery assistance, SEO services, digital marketing, Next.js web development, e-commerce consulting, and personal branding.",
};

export const blogPageMetadata = {
  title: "Digital Journal & Insights | Nimsara Liyanage, Sri Lanka",
  description:
    "Practical perspectives on social media security, digital marketing, search optimization, branding and web development from Nimsara Liyanage.",
};

export const aboutPage: SeoContentPageData = {
  path: "/about",
  eyebrow: "THE PERSON BEHIND THE WORK",
  title: "More than a profession. A mindset.",
  metaTitle: "About Nimsara Liyanage | Entrepreneur & Digital Marketer",
  description:
    "Learn about Nimsara Liyanage, founder of Paxxmo and PC Center, and founder and CEO of Abegoda Holdings.",
  lead: "I’m Nimsara Liyanage, a Sri Lankan entrepreneur, digital marketer and technology enthusiast. I’m the founder of Paxxmo and PC Center, and the founder and CEO of Abegoda Holdings. I’m interested in how ideas, thoughtful strategy and technology can come together to create useful digital experiences.",
  asideTitle: "Curiosity, with purpose.",
  aside:
    "I’m drawn to learning by doing, exploring new possibilities and building things that can make a meaningful difference.",
  image: portrait,
  imageAlt: "Portrait of Nimsara Liyanage",
  sections: [
    {
      title: "A broad view of the digital world",
      paragraphs: [
        "My interests span entrepreneurship, digital marketing, technology, web development, branding and business strategy. I enjoy exploring how creativity and technology can help solve problems, create opportunities and turn an early idea into something useful.",
        "For me, the digital world is more than a collection of tools and platforms. It is an environment where ideas can become businesses, creativity can become strategy and technology can open up new ways of doing things.",
      ],
    },
    {
      title: "What keeps me curious",
      paragraphs: [
        "I enjoy experimenting with new technologies, developing digital projects, exploring business opportunities and continuously learning. Whether I’m working on a website, considering a marketing strategy or developing a new concept, curiosity and the desire to improve keep me moving.",
      ],
      points: [
        {
          title: "Entrepreneurship",
          description: "Ideas, ventures and business opportunities.",
        },
        {
          title: "Technology",
          description: "Digital systems, emerging tools and new possibilities.",
        },
        {
          title: "Digital marketing",
          description: "Strategy, growth, branding and digital visibility.",
        },
        {
          title: "Creative thinking",
          description: "Innovation and practical, creative problem-solving.",
        },
      ],
    },
    {
      title: "A journey still in progress",
      paragraphs: [
        "I believe in thinking beyond conventional boundaries, learning through experience and building with purpose. My journey is still evolving, and I see each project, challenge and new idea as an opportunity to grow.",
        "I’m not only interested in where technology is today. I’m interested in what we can build with it tomorrow.",
      ],
    },
  ],
  relatedLinks: [
    { label: "Social media recovery assistance", href: "/social-media-recovery-sri-lanka" },
    { label: "Digital marketing", href: "/digital-marketing-sri-lanka" },
    { label: "Read the journal", href: "/blog" },
    { label: "Get in touch", href: "/#contact" },
  ],
};

export const socialMediaRecoveryPage: SeoContentPageData = {
  path: "/social-media-recovery-sri-lanka",
  eyebrow: "ACCOUNT ACCESS & SECURITY",
  title: "Social media recovery assistance in Sri Lanka",
  metaTitle: "Social Media Recovery Sri Lanka | Nimsara Liyanage",
  description:
    "Explore social media account recovery assistance in Sri Lanka, account security guidance and practical next steps. Recovery is never guaranteed.",
  lead: "Losing access to an account can be stressful, especially when it represents a business or community. I offer case assessment and practical guidance for navigating legitimate platform recovery processes.",
  asideTitle: "A clear, careful process.",
  aside:
    "Support is based on the information you provide and the options each platform makes available. Platform decisions remain outside my control.",
  service: {
    name: "Social Media Recovery Assistance",
    description:
      "Case assessment and guidance for social media account access, security and platform recovery procedures. Account recovery is not guaranteed.",
  },
  sections: [
    {
      title: "What recovery assistance can involve",
      paragraphs: [
        "Every account issue is different. Depending on the case, assistance may include reviewing the reported access problem, organizing relevant account information, identifying official recovery options and preparing clear, accurate information for a platform request.",
        "The service is guidance and case support. It does not provide access to a platform’s internal systems and cannot override its security checks, moderation decisions or recovery process.",
      ],
    },
    {
      title: "Common access problems",
      paragraphs: [
        "People may lose access after a password or contact detail changes, a suspected compromise, a device or authentication issue, or a platform restriction. The available next step depends on the platform’s current process and the account’s circumstances.",
      ],
      points: [
        {
          title: "Suspected compromise",
          description:
            "Secure the email account and devices connected to the profile, then use the platform’s official recovery steps.",
        },
        {
          title: "Login or verification trouble",
          description:
            "Review the recovery methods you control and gather accurate information about the account before contacting the platform.",
        },
        {
          title: "Restricted or suspended accounts",
          description:
            "Use the platform’s appeal or review options where available. Decisions and timelines are determined by that platform.",
        },
      ],
    },
    {
      title: "How the support process works",
      paragraphs: [
        "Start with a short description of the platform, the access problem and the steps already taken. We can discuss whether the case fits the service before any order is placed. If it does, the next steps and required information are explained before work begins.",
        "Only share information that is reasonably needed to understand the case. Requests should be truthful and made by the account owner or someone authorized to act for them.",
      ],
    },
    {
      title: "Protect your credentials and personal information",
      paragraphs: [
        "Never send passwords, one-time verification codes, backup codes or payment card details through ordinary email, social messages or public forms. A legitimate recovery process should not require you to hand over control of your account.",
        "Keep screenshots and relevant correspondence secure. If you suspect a compromise, secure your primary email, review active sessions and enable stronger authentication on accounts you still control.",
      ],
    },
    {
      title: "Official recovery options",
      paragraphs: [
        "You can begin with the platform’s own recovery process. These links lead to official account-recovery resources; the platform controls the checks and final outcome.",
      ],
      resources: [
        { label: "Instagram hacked account help", href: "https://www.instagram.com/hacked/" },
        { label: "Facebook hacked account help", href: "https://www.facebook.com/hacked" },
        {
          label: "Google Account recovery for YouTube access",
          href: "https://accounts.google.com/signin/recovery",
        },
      ],
    },
    {
      title: "Limits and important terms",
      paragraphs: [
        "No recovery, reinstatement, unlock or response time is guaranteed. Final decisions about access and restrictions are made by the relevant platform. This is an independent assistance service and is not affiliated with or endorsed by Meta, Instagram, Facebook, YouTube, Google or another platform.",
        "Before ordering, review the service terms, privacy policy and refund policy. You must own the account or have lawful authority to request assistance.",
      ],
    },
  ],
  faqs: [
    {
      question: "Can you guarantee that my account will be recovered?",
      answer:
        "No. The relevant platform controls its recovery and enforcement decisions. The service provides professional assessment and assistance, not a guaranteed outcome.",
    },
    {
      question: "Will you need my password or verification code?",
      answer:
        "Do not send passwords, one-time codes or backup codes through ordinary contact channels. These credentials should remain under your control.",
    },
    {
      question: "Are you officially connected to Instagram, Facebook or YouTube?",
      answer:
        "No. This is an independent assistance service and is not affiliated with or endorsed by those platforms.",
    },
    {
      question: "What should I share when I first get in touch?",
      answer:
        "Share the platform, a brief description of the issue and the steps already tried. Do not include passwords, verification codes or payment card information.",
    },
  ],
  relatedLinks: [
    {
      label: "Hacked account recovery checklist",
      href: "/blog/recover-hacked-social-media-account",
    },
    { label: "Privacy policy", href: "/privacy-policy" },
    { label: "Terms and conditions", href: "/terms-and-conditions" },
    { label: "Refund policy", href: "/refund-policy" },
  ],
};

export const digitalMarketingPage: SeoContentPageData = {
  path: "/digital-marketing-sri-lanka",
  eyebrow: "STRATEGY & DIGITAL GROWTH",
  title: "Build a more intentional digital presence.",
  metaTitle: "Digital Marketing Services Sri Lanka | Nimsara Liyanage",
  description:
    "Explore digital marketing in Sri Lanka through practical strategy, social media, content, SEO and branding support for stronger online visibility.",
  lead: "Digital marketing works best when the message, audience and channel fit together. I help businesses think through their online presence and the practical steps that can support it.",
  asideTitle: "Start with the business goal.",
  aside:
    "A useful plan begins with what the business needs—not with a promise of instant reach, rankings or sales.",
  service: {
    name: "Digital Marketing",
    description:
      "Digital marketing support covering search engine optimization, search engine marketing, content strategy and online brand growth.",
  },
  sections: [
    {
      title: "Strategy before activity",
      paragraphs: [
        "A digital marketing plan should connect what a business offers with the people it is trying to reach. That means clarifying the audience, the message, the desired action and the channels that make sense for the work.",
        "The right scope depends on the business, its current digital presence and the time and resources available. Priorities can be discussed before work begins.",
      ],
    },
    {
      title: "Content and social media",
      paragraphs: [
        "Consistent content can help a business explain its offer, answer common questions and make its point of view easier to recognize. Social media activity should serve a defined purpose rather than simply adding more posts.",
      ],
      points: [
        {
          title: "Content direction",
          description:
            "Plan useful themes and messages around real audience needs and the business’s services.",
        },
        {
          title: "Social media marketing",
          description:
            "Connect platform choices and publishing activity to the wider marketing objective.",
        },
        {
          title: "Brand consistency",
          description:
            "Keep the voice, visual direction and calls to action coherent across digital touchpoints.",
        },
      ],
    },
    {
      title: "Search and digital visibility",
      paragraphs: [
        "Search engine optimization, search engine marketing and content strategy are part of the digital marketing service offering. The specific work is scoped to the website and goals; no search position, traffic level or commercial result is guaranteed.",
      ],
      resources: [
        { label: "Explore SEO services", href: "/seo-sri-lanka" },
        { label: "Explore branding and creative strategy", href: "/branding" },
      ],
    },
    {
      title: "A practical, reviewable approach",
      paragraphs: [
        "Work can begin with a conversation about the current website, content and priorities. From there, the proposed scope, deliverables and next steps can be agreed clearly, with results reviewed in context rather than presented as guaranteed outcomes.",
      ],
    },
  ],
  faqs: [
    {
      question: "What does digital marketing support include?",
      answer:
        "The current service covers search engine optimization, search engine marketing, content strategy and online brand growth. The exact scope is discussed before work begins.",
    },
    {
      question: "Can you guarantee more traffic or sales?",
      answer:
        "No. Marketing outcomes depend on many factors, including competition, platforms, budgets, timing and the offer itself. No traffic, ranking or sales result is guaranteed.",
    },
    {
      question: "Can I discuss a project before ordering?",
      answer:
        "Yes. Use the contact section to describe the business and the outcome you are working toward so the scope can be discussed.",
    },
  ],
  relatedLinks: [
    { label: "SEO services in Sri Lanka", href: "/seo-sri-lanka" },
    { label: "Branding and creative strategy", href: "/branding" },
    { label: "Web development", href: "/web-development-sri-lanka" },
    { label: "Read digital insights", href: "/blog" },
  ],
};

export const seoServicesPage: SeoContentPageData = {
  path: "/seo-sri-lanka",
  eyebrow: "SEARCH VISIBILITY",
  title: "Search visibility starts with a useful website.",
  metaTitle: "SEO Sri Lanka | Search Optimization | Nimsara Liyanage",
  description:
    "Explore SEO services in Sri Lanka, including search intent, technical foundations, content optimization and internal linking. No ranking guarantees.",
  lead: "SEO is the ongoing work of making a website easier to crawl, understand and use. I offer search optimization as part of digital marketing, with scope based on the site and its needs.",
  asideTitle: "No ranking promises.",
  aside:
    "Search engines make their own decisions. SEO work can improve clarity and technical foundations, but cannot guarantee rankings or traffic.",
  service: {
    name: "Search Engine Optimization",
    description:
      "SEO support as part of digital marketing, including technical and on-page review, keyword intent, content structure and internal linking.",
  },
  sections: [
    {
      title: "Technical foundations",
      paragraphs: [
        "Before content can perform, a site needs accessible public pages, consistent URLs and crawlable page content. A review can look for broken routes, duplicate metadata, indexing controls, page speed concerns and other technical issues that affect usability or discovery.",
        "Recommendations should be prioritized by user impact and implementation effort, not by a checklist score alone.",
      ],
    },
    {
      title: "Search intent and content",
      paragraphs: [
        "Keyword research is most useful when it clarifies what a searcher is trying to do. Each important page should answer a distinct need with specific, accurate content instead of repeating phrases across multiple pages.",
      ],
      points: [
        {
          title: "Page mapping",
          description:
            "Give each page a clear purpose and primary search intent to reduce overlap.",
        },
        {
          title: "On-page structure",
          description:
            "Use descriptive titles, headings, links and image descriptions that help people understand the page.",
        },
        {
          title: "Content improvement",
          description:
            "Make existing information clearer, more complete and more helpful before adding new pages.",
        },
      ],
    },
    {
      title: "Internal links and structured data",
      paragraphs: [
        "Descriptive internal links help visitors move between related services and articles. Structured data can also clarify entities and page types when it accurately reflects visible content; it does not guarantee enhanced search results.",
      ],
      resources: [
        {
          label: "Google Search Central: structured data guidelines",
          href: "https://developers.google.com/search/docs/appearance/structured-data/sd-policies",
        },
      ],
    },
    {
      title: "Measurement and realistic expectations",
      paragraphs: [
        "Search Console can show which queries and pages are receiving impressions and clicks after the site is verified. That data helps inform future work, but performance varies with competition, site history, content quality and many other factors.",
      ],
    },
  ],
  faqs: [
    {
      question: "Do you guarantee first-page Google rankings?",
      answer:
        "No. Search rankings are determined by search engines and change over time. SEO work cannot guarantee a position, traffic volume or timeline.",
    },
    {
      question: "What can an SEO review cover?",
      answer:
        "A scoped review may cover crawlability, indexing, metadata, URL consistency, search intent, page content, internal links, structured data and performance concerns.",
    },
    {
      question: "Is SEO a separate service?",
      answer:
        "SEO is included in the Digital Marketing service offering. The specific scope and deliverables should be discussed before ordering.",
    },
  ],
  relatedLinks: [
    { label: "Digital marketing services", href: "/digital-marketing-sri-lanka" },
    { label: "Web development", href: "/web-development-sri-lanka" },
    { label: "Journal and insights", href: "/blog" },
    { label: "Contact Nimsara", href: "/#contact" },
  ],
};

export const webDevelopmentPage: SeoContentPageData = {
  path: "/web-development-sri-lanka",
  eyebrow: "WEBSITES & DIGITAL PRODUCTS",
  title: "Websites built for people, purpose and performance.",
  metaTitle: "Web Development Services Sri Lanka | Nimsara Liyanage",
  description:
    "Explore web development in Sri Lanka, including responsive websites, web applications, mobile solutions and custom e-commerce platforms for businesses.",
  lead: "A website should make it easy to understand an offer and take the next step. I work on websites and digital products with attention to structure, usability and the needs behind the brief.",
  asideTitle: "Discuss the scope first.",
  aside:
    "Web and app development is a contact-first service. Requirements, timeline and scope are discussed before an order is placed.",
  service: {
    name: "Web & App Development",
    description:
      "Custom web development covering modern websites, web applications, mobile solutions and e-commerce platforms.",
  },
  sections: [
    {
      title: "Start with the user and the task",
      paragraphs: [
        "The first step is understanding what the website or application needs to help people do. That includes the audience, essential content, required functionality and how the project fits into the wider business.",
        "A clear structure makes it easier to plan navigation, page content and the path from an initial visit to a useful action.",
      ],
    },
    {
      title: "Responsive experiences",
      paragraphs: [
        "Responsive design helps pages adapt to different screen sizes and input methods. Layout, typography, navigation, forms and touch interactions all need to remain usable on mobile as well as desktop.",
      ],
      points: [
        {
          title: "Website development",
          description:
            "Plan and build the pages and functions required by the agreed project scope.",
        },
        {
          title: "Web applications",
          description:
            "Discuss interactive web application requirements and the workflows they need to support.",
        },
        {
          title: "E-commerce",
          description:
            "Explore custom e-commerce platforms and online store experiences where they fit the brief.",
        },
      ],
    },
    {
      title: "Performance and search foundations",
      paragraphs: [
        "Fast, accessible pages are easier to use. The project can account for image sizing, clear headings, crawlable page content and technical foundations that support search visibility, without promising specific rankings.",
      ],
      resources: [
        {
          label: "Read about website performance",
          href: "/blog/why-your-business-needs-a-fast-website",
        },
        { label: "Explore SEO services", href: "/seo-sri-lanka" },
      ],
    },
    {
      title: "Scope, delivery and next steps",
      paragraphs: [
        "Project requirements, the work included and the expected timeline should be discussed before placing an order. For custom development, contact me with a short brief so the right scope can be considered.",
      ],
    },
  ],
  faqs: [
    {
      question: "What kinds of web projects do you work on?",
      answer:
        "The current service includes modern websites, web applications, mobile solutions and custom e-commerce platforms. Project fit and scope are discussed before ordering.",
    },
    {
      question: "Can I place an order immediately?",
      answer:
        "Web and app development is contact-first. Get in touch to discuss the brief, scope and timeline before placing an order.",
    },
    {
      question: "Will a new website guarantee search rankings?",
      answer:
        "No. A website can be built with sound technical and content foundations, but search rankings depend on many factors and cannot be guaranteed.",
    },
  ],
  relatedLinks: [
    { label: "Digital marketing", href: "/digital-marketing-sri-lanka" },
    { label: "SEO services", href: "/seo-sri-lanka" },
    { label: "Branding and creative strategy", href: "/branding" },
    { label: "Contact about a project", href: "/#contact" },
  ],
};

export const brandingPage: SeoContentPageData = {
  path: "/branding",
  eyebrow: "POSITIONING & CREATIVE STRATEGY",
  title: "A brand is more than what people see.",
  metaTitle: "Branding & Creative Strategy Sri Lanka | Nimsara Liyanage",
  description:
    "Explore branding in Sri Lanka through brand positioning, creative direction, visual identity and digital communication strategy for businesses.",
  lead: "A strong brand starts with a clear idea of who it is for and what it wants to communicate. Visual choices matter, but they work best when they grow from a thoughtful strategy.",
  asideTitle: "Clarity before decoration.",
  aside:
    "Branding work begins by understanding the business, its audience and the impression it wants its digital presence to leave.",
  service: {
    name: "Branding & Creative Strategy",
    description:
      "Branding support covering brand positioning, visual identity, creative direction and digital communication.",
  },
  sections: [
    {
      title: "Positioning gives a brand direction",
      paragraphs: [
        "Positioning helps a business explain who it serves, what it offers and why that offer matters. This clarity can guide the language and creative decisions that follow.",
        "The work should be grounded in the actual business and its audience—not in invented claims about market leadership or customer results.",
      ],
    },
    {
      title: "Build a coherent identity",
      paragraphs: [
        "Visual identity and creative direction help make a brand recognizable across its digital touchpoints. The goal is a considered system that supports the message and can be used consistently.",
      ],
      points: [
        {
          title: "Brand strategy",
          description: "Clarify positioning, audience, message and the role of the brand.",
        },
        {
          title: "Visual identity",
          description:
            "Explore visual direction that reflects the agreed positioning and communication needs.",
        },
        {
          title: "Digital communication",
          description:
            "Apply a coherent brand voice and creative direction across online channels.",
        },
      ],
    },
    {
      title: "Creative choices with purpose",
      paragraphs: [
        "A logo is one part of a brand, not a substitute for strategy. Naming, messaging, typography, imagery and the way a business communicates all shape how people experience it.",
      ],
      resources: [
        { label: "Read why branding is more than a logo", href: "/blog/branding-beyond-the-logo" },
        { label: "Explore digital marketing", href: "/digital-marketing-sri-lanka" },
      ],
    },
    {
      title: "Discuss the brief",
      paragraphs: [
        "Share what the business does, who it serves and what needs to change. From there, we can discuss whether the branding and creative strategy service is a fit and agree a clear scope.",
      ],
    },
  ],
  faqs: [
    {
      question: "What is included in branding and creative strategy?",
      answer:
        "The current service includes brand positioning, visual identity, creative direction and digital communication. The scope is discussed for each project.",
    },
    {
      question: "Is branding only about designing a logo?",
      answer:
        "No. A logo is one visual element. Brand strategy also considers positioning, audience, messaging and how the identity is applied across digital touchpoints.",
    },
    {
      question: "Can branding guarantee more customers?",
      answer:
        "No. Branding can help a business communicate more clearly, but commercial outcomes depend on many factors and are not guaranteed.",
    },
  ],
  relatedLinks: [
    { label: "Digital marketing", href: "/digital-marketing-sri-lanka" },
    { label: "Web development", href: "/web-development-sri-lanka" },
    { label: "Journal and insights", href: "/blog" },
    { label: "Contact about a brand project", href: "/#contact" },
  ],
};

export const ecommerceConsultingPage: SeoContentPageData = {
  path: "/ecommerce-consulting-sri-lanka",
  eyebrow: "ONLINE BUSINESS & COMMERCE",
  title: "Make the online store work for the business.",
  metaTitle: "E-commerce Consulting Services Sri Lanka | Nimsara Liyanage",
  description:
    "Explore e-commerce consulting in Sri Lanka, from online business strategy and store experience to digital commerce priorities for growing businesses.",
  lead: "An online store is part of a wider business. Useful e-commerce planning connects the offer, customer journey and day-to-day operations instead of treating a website as the whole solution.",
  asideTitle: "Start with the customer journey.",
  aside:
    "The right priorities depend on the products, audience, operating model and resources available to the business.",
  service: {
    name: "E-commerce Consulting",
    description:
      "Consulting for online business development, e-commerce strategy, store experiences and digital commerce solutions.",
  },
  sections: [
    {
      title: "Clarify the offer and the business model",
      paragraphs: [
        "Before choosing tools or adding features, clarify what the business sells, who it serves and what customers need to understand before purchasing. Product range, pricing, delivery, returns and customer support all shape the online experience.",
        "A clear brief helps prioritize what the store needs now and what can wait until the business has learned more.",
      ],
    },
    {
      title: "Plan a useful store experience",
      paragraphs: [
        "Customers should be able to find relevant products, understand the details and move through the purchase process with confidence. Navigation, product information, mobile layouts and checkout steps all contribute to that journey.",
      ],
      points: [
        {
          title: "Store structure",
          description:
            "Organize categories and product information around how customers look for items.",
        },
        {
          title: "Purchase journey",
          description:
            "Review the steps from product discovery through checkout and post-purchase support.",
        },
        {
          title: "Mobile usability",
          description:
            "Consider how browsing, forms and checkout work on smaller screens and touch devices.",
        },
      ],
    },
    {
      title: "Connect commerce with the wider business",
      paragraphs: [
        "An online store needs to fit the business’s practical operations. Payment choices, delivery arrangements, stock handling and customer communication should be considered alongside the customer-facing design.",
        "The appropriate platform, integrations and delivery scope depend on the specific requirements and should be discussed before implementation.",
      ],
    },
    {
      title: "Build visibility without promising outcomes",
      paragraphs: [
        "Useful product information, clear page structure and a consistent brand can support discovery and trust. Search visibility and sales depend on many factors, so no ranking, traffic or revenue result is guaranteed.",
      ],
      resources: [
        { label: "Explore digital marketing", href: "/digital-marketing-sri-lanka" },
        { label: "Explore web development", href: "/web-development-sri-lanka" },
        { label: "Explore branding", href: "/branding" },
      ],
    },
  ],
  faqs: [
    {
      question: "What does e-commerce consulting cover?",
      answer:
        "The service covers online business development, e-commerce strategy, store experiences and digital commerce solutions. Scope depends on the business and is discussed before work begins.",
    },
    {
      question: "Can you guarantee sales or revenue growth?",
      answer:
        "No. Sales and revenue depend on the offer, market, pricing, operations, customer demand and other factors. No commercial outcome is guaranteed.",
    },
    {
      question: "Does consulting include building the store?",
      answer:
        "Consulting and development are distinct scopes. Custom e-commerce development is also part of the web and app development offering and can be discussed separately.",
    },
  ],
  relatedLinks: [
    { label: "Web and app development", href: "/web-development-sri-lanka" },
    { label: "Digital marketing", href: "/digital-marketing-sri-lanka" },
    { label: "Branding and creative strategy", href: "/branding" },
    { label: "Contact about a project", href: "/#contact" },
  ],
};

export const seoContentPaths = [
  "/about",
  "/social-media-recovery-sri-lanka",
  "/digital-marketing-sri-lanka",
  "/seo-sri-lanka",
  "/web-development-sri-lanka",
  "/branding",
  "/ecommerce-consulting-sri-lanka",
] as const;

export const sitemapStaticPaths = [
  "/",
  ...seoContentPaths,
  "/blog",
  "/privacy-policy",
  "/terms-and-conditions",
  "/refund-policy",
] as const;
