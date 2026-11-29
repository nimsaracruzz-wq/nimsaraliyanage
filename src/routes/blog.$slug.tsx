import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useState } from "react";
import { Nav, Footer, Reveal, ease } from "@/components/site";
import { getPublicBlogPostFn } from "@/lib/blog-fn";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const res = await getPublicBlogPostFn({ data: params.slug });
    if (!res.post) throw notFound();
    return res;
  },
  head: ({ loaderData }) => {
    if (!loaderData?.post) {
      return {
        meta: [{ title: "Article not found" }, { name: "robots", content: "noindex" }],
      };
    }
    const { post, siteSeo } = loaderData;
    const base = (siteSeo.canonicalBaseUrl || "https://nimsaraliyanage.com").replace(/\/+$/, "");
    const pageUrl = post.seo.canonicalUrl || `${base}/blog/${encodeURIComponent(post.slug)}`;
    const metaTitle = post.seo.metaTitle || `${post.title} — ${siteSeo.authorName}`;
    const metaDescription = post.seo.metaDescription || post.excerpt;
    const image = post.coverImage || siteSeo.defaultOgImage || "";
    const robots = post.seo.noIndex ? "noindex, nofollow" : "index, follow, max-image-preview:large";

    return {
      meta: [
        { title: metaTitle },
        { name: "description", content: metaDescription },
        ...(post.seo.focusKeyword ? [{ name: "keywords", content: `${post.seo.focusKeyword}, ${post.tag}, ${siteSeo.authorName}` }] : []),
        { name: "robots", content: robots },
        { name: "author", content: post.authorName || siteSeo.authorName },
        { property: "og:title", content: metaTitle },
        { property: "og:description", content: metaDescription },
        { property: "og:type", content: "article" },
        { property: "og:url", content: pageUrl },
        ...(image ? [{ property: "og:image", content: image }] : []),
        { property: "article:published_time", content: post.publishedAtIso },
        { property: "article:modified_time", content: post.updatedAtIso },
        { property: "article:section", content: post.tag },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: metaTitle },
        { name: "twitter:description", content: metaDescription },
        ...(image ? [{ name: "twitter:image", content: image }] : []),
      ],
      links: [{ rel: "canonical", href: pageUrl }],
    };
  },
  component: PostPage,
});

function renderArticleBlock(block: string, idx: number) {
  const trimmed = block.trim();
  if (trimmed.startsWith("### ")) {
    const title = trimmed.replace(/^###\s+/, "");
    const id = `section-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${idx}`;
    return (
      <h3 id={id} key={idx} className="scroll-mt-28 pt-4 font-display text-2xl text-foreground sm:text-3xl">
        {title}
      </h3>
    );
  }
  if (trimmed.startsWith("## ")) {
    const title = trimmed.replace(/^##\s+/, "");
    const id = `section-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${idx}`;
    return (
      <h2 id={id} key={idx} className="scroll-mt-28 pt-6 font-display text-3xl text-foreground sm:text-4xl">
        {title}
      </h2>
    );
  }
  const lines = trimmed.split("\n").map((l) => l.trim());
  if (lines.every((l) => l.startsWith("- ") || l.startsWith("* "))) {
    return (
      <ul key={idx} className="list-disc space-y-2 pl-6 text-lg leading-relaxed text-muted-foreground">
        {lines.map((item, j) => (
          <li key={j}>{item.replace(/^[-*]\s+/, "")}</li>
        ))}
      </ul>
    );
  }
  if (lines.every((l) => /^\d+\.\s/.test(l))) {
    return (
      <ol key={idx} className="list-decimal space-y-2 pl-6 text-lg leading-relaxed text-muted-foreground">
        {lines.map((item, j) => (
          <li key={j}>{item.replace(/^\d+\.\s/, "")}</li>
        ))}
      </ol>
    );
  }
  return (
    <p key={idx} className="text-lg leading-relaxed text-muted-foreground">
      {trimmed}
    </p>
  );
}

function PostPage() {
  const { post: p, relatedPosts, siteSeo } = Route.useLoaderData();
  const [copied, setCopied] = useState(false);
  const base = (siteSeo.canonicalBaseUrl || "https://nimsaraliyanage.com").replace(/\/+$/, "");
  const pageUrl = p.seo.canonicalUrl || `${base}/blog/${encodeURIComponent(p.slug)}`;
  const sections = p.body
    .map((block, idx) => {
      const heading = block.trim().match(/^#{2,3}\s+(.+)$/);
      if (!heading) return null;
      const title = heading[1];
      const id = `section-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${idx}`;
      return { title, id };
    })
    .filter((section): section is { title: string; id: string } => Boolean(section));

  async function shareArticle() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: p.title, text: p.excerpt, url: window.location.href });
        return;
      } catch {
        return;
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
    headline: p.seo.metaTitle || p.title,
    description: p.seo.metaDescription || p.excerpt,
    ...(p.coverImage || siteSeo.defaultOgImage ? { image: p.coverImage || siteSeo.defaultOgImage } : {}),
    datePublished: p.publishedAtIso,
    dateModified: p.updatedAtIso,
    articleSection: p.tag,
    keywords: p.seo.focusKeyword || p.tag,
    author: { "@type": "Person", name: p.authorName || siteSeo.authorName, url: base },
    publisher: { "@type": "Person", name: siteSeo.authorName, url: base },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${base}/blog` },
      { "@type": "ListItem", position: 3, name: p.title, item: pageUrl },
    ],
  };

  const faqSchema =
    p.seo.faqs && p.seo.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: p.seo.faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }
      : null;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
      <Nav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      {faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      )}

      <article className="relative z-10 px-4 pt-36 pb-24 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">Home</Link>
            <span>/</span>
            <Link to="/blog" className="hover:text-foreground">Journal</Link>
            <span>/</span>
            <span className="truncate text-foreground">{p.tag}</span>
          </nav>

          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease }}>
            <div className="mb-6 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="rounded-full bg-muted px-3 py-1 font-medium text-foreground">{p.tag}</span>
              <time dateTime={p.publishedAtIso}>{p.date}</time>
              <span>· {p.read} read</span>
              <span>· By {p.authorName || siteSeo.authorName}</span>
            </div>
            <h1 className="mb-6 font-display text-5xl leading-[0.95] sm:text-7xl">{p.title}</h1>
            <p className="mb-10 text-xl leading-relaxed text-foreground/80">{p.excerpt}</p>
            <button
              type="button"
              onClick={shareArticle}
              className="mb-10 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
            >
              <span aria-hidden="true">↗</span>
              {copied ? "Link copied" : "Share article"}
            </button>
          </motion.div>

          {sections.length > 0 && (
            <nav aria-label="On this page" className="mb-10 rounded-[1.5rem] border border-border bg-card p-5 sm:p-6">
              <p className="font-mono text-[10px] tracking-[0.18em] text-primary">ON THIS PAGE</p>
              <ol className="mt-3 grid gap-2 sm:grid-cols-2">
                {sections.map((section, idx) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block rounded-lg px-2 py-1.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                      <span className="mr-2 font-mono text-[10px] text-primary">{String(idx + 1).padStart(2, "0")}</span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {p.coverImage && (
            <figure className="mb-10 overflow-hidden rounded-[2rem] border border-border bg-card shadow-soft">
              <img
                src={p.coverImage}
                alt={p.coverAlt || p.title}
                className="h-auto max-h-[440px] w-full object-cover"
              />
            </figure>
          )}

          <div className="space-y-6">
            {p.body.map((para, i) => (
              <Reveal key={i}>{renderArticleBlock(para, i)}</Reveal>
            ))}
          </div>

          {p.seo.faqs && p.seo.faqs.length > 0 && (
            <Reveal className="mt-14 rounded-[2rem] border border-border bg-card p-6 shadow-soft sm:p-8">
              <p className="font-mono text-xs tracking-wider text-primary">FREQUENTLY ASKED QUESTIONS</p>
              <h2 className="mt-2 font-display text-3xl">Quick Answers</h2>
              <div className="mt-6 space-y-5 divide-y divide-border/70">
                {p.seo.faqs.map((f, idx) => (
                  <div key={idx} className={idx > 0 ? "pt-5" : ""}>
                    <h3 className="text-base font-medium text-foreground">{f.q}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          )}

          {relatedPosts.length > 0 && (
            <Reveal className="mt-14">
              <p className="font-mono text-xs tracking-wider text-primary">CONTINUE READING</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {relatedPosts.map((rel) => (
                  <Link
                    key={rel.slug}
                    to="/blog/$slug"
                    params={{ slug: rel.slug }}
                    className="group rounded-2xl border border-border bg-card p-5 transition hover:border-primary/40"
                  >
                    <p className="font-mono text-[10px] text-primary">{rel.tag}</p>
                    <h3 className="mt-2 font-display text-2xl leading-snug text-foreground group-hover:text-primary">
                      {rel.title} ↗
                    </h3>
                  </Link>
                ))}
              </div>
            </Reveal>
          )}

          <Reveal className="mt-14 rounded-[2rem] bg-secondary p-8 text-secondary-foreground sm:p-10">
            <p className="font-mono text-xs text-primary">WORK WITH NIMSARA</p>
            <p className="mt-2 font-display text-3xl sm:text-4xl">Need direct help with this?</p>
            <p className="mt-2 max-w-md text-sm text-secondary-foreground/75">
              Explore transparent packages or reach out directly to scope your project.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="/#services" className="inline-flex rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground">
                View services ↗
              </a>
              <a href="/#contact" className="inline-flex rounded-full border border-secondary-foreground/25 px-6 py-3 text-sm font-medium">
                Inquire now
              </a>
            </div>
          </Reveal>
        </div>
      </article>
      <Footer />
    </main>
  );
}
