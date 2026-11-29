import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Nav, Footer, Reveal, ease } from "@/components/site";
import { getPublicBlogDataFn } from "@/lib/blog-fn";

export const Route = createFileRoute("/blog/")({
  loader: () => getPublicBlogDataFn(),
  head: ({ loaderData }) => {
    const siteSeo = loaderData?.siteSeo;
    const base = (siteSeo?.canonicalBaseUrl || "https://nimsaraliyanage.com").replace(/\/+$/, "");
    const title = `Journal & Insights — ${siteSeo?.authorName || "Nimsara Liyanage"}`;
    const description =
      siteSeo?.siteDescription ||
      "Articles on social media recovery, digital marketing, SEO, branding, and modern web development in Sri Lanka.";
    const ogImage = siteSeo?.defaultOgImage || "";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        ...(siteSeo?.siteKeywords ? [{ name: "keywords", content: siteSeo.siteKeywords }] : []),
        { name: "robots", content: "index, follow, max-image-preview:large" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: `${base}/blog` },
        ...(ogImage ? [{ property: "og:image", content: ogImage }] : []),
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: `${base}/blog` }],
    };
  },
  component: Blog,
});

function Blog() {
  const { posts, siteSeo } = Route.useLoaderData();
  const [activeTag, setActiveTag] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const tags = useMemo(() => {
    const uniq = Array.from(new Set(posts.map((p) => p.tag).filter(Boolean)));
    return ["ALL", ...uniq];
  }, [posts]);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      const matchesTag = activeTag === "ALL" || p.tag === activeTag;
      const matchesSearch =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.excerpt.toLowerCase().includes(query) ||
        p.tag.toLowerCase().includes(query) ||
        (p.seo.focusKeyword ?? "").toLowerCase().includes(query);
      return matchesTag && matchesSearch;
    });
  }, [posts, activeTag, searchQuery]);

  const base = (siteSeo.canonicalBaseUrl || "https://nimsaraliyanage.com").replace(/\/+$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: `${siteSeo.authorName} — Journal & Insights`,
    description: siteSeo.siteDescription,
    url: `${base}/blog`,
    blogPost: posts.slice(0, 12).map((p) => ({
      "@type": "BlogPosting",
      headline: p.seo.metaTitle || p.title,
      description: p.seo.metaDescription || p.excerpt,
      url: `${base}/blog/${encodeURIComponent(p.slug)}`,
      datePublished: p.publishedAtIso,
      dateModified: p.updatedAtIso,
      author: { "@type": "Person", name: p.authorName || siteSeo.authorName },
    })),
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
      <Nav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="relative z-10 px-4 pt-36 pb-20 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-xs tracking-[0.2em] text-primary">EDITORIAL JOURNAL</p>
              <motion.h1
                initial={{ opacity: 0, y: 40, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 1, ease }}
                className="mt-3 font-display text-6xl leading-[0.9] sm:text-8xl"
              >
                The <span className="italic text-primary">journal</span>
              </motion.h1>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Practical guides on social media account security, brand strategy, Google SEO, and modern web architecture.
            </p>
          </div>

          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {tags.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setActiveTag(tag)}
                    className={`rounded-full border px-4 py-1.5 text-xs transition ${
                      activeTag === tag
                        ? "border-secondary bg-secondary text-secondary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tag === "ALL" ? `All articles (${posts.length})` : tag}
                  </button>
                ))}
              </div>
            )}
            <label className="relative block sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <span className="sr-only">Search articles</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search the journal"
                className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-4 text-sm outline-none transition focus:border-primary"
              />
            </label>
          </div>

          {searchQuery && (
            <p className="mb-6 text-xs text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? "article" : "articles"} found
            </p>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-[2rem] border border-border bg-card p-12 text-center shadow-soft">
              <p className="font-display text-3xl">No articles match your search.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveTag("ALL");
                }}
                className="mt-5 rounded-full bg-secondary px-5 py-2.5 text-sm text-secondary-foreground"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((p, i) => (
                <Reveal key={p.id || p.slug} delay={Math.min(i * 0.08, 0.3)}>
                  <Link to="/blog/$slug" params={{ slug: p.slug }} className="group block h-full">
                    <motion.article
                      whileHover={{ y: -8 }}
                      transition={{ type: "spring", stiffness: 200, damping: 20 }}
                      className={`flex h-full min-h-[360px] flex-col overflow-hidden rounded-[2rem] shadow-soft ${
                        i === 0 && activeTag === "ALL" ? "bg-secondary text-secondary-foreground" : "border border-border bg-card"
                      }`}
                    >
                      {p.coverImage ? (
                        <img
                          src={p.coverImage}
                          alt={p.coverAlt || p.title}
                          className="h-44 w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-44 items-center justify-center bg-muted/70">
                          <span className="font-display text-6xl italic text-primary/40">N</span>
                        </div>
                      )}
                      <div className="flex flex-1 flex-col justify-between p-7">
                        <div className="flex items-center justify-between text-xs opacity-75">
                          <span className="rounded-full border border-current/20 px-3 py-1">{p.tag}</span>
                          <span>
                            {p.date} · {p.read}
                          </span>
                        </div>
                        <div className="mt-7">
                          <h2 className="mb-3 font-display text-3xl leading-tight">{p.title}</h2>
                          <p className="mb-6 line-clamp-3 text-sm opacity-75">{p.excerpt}</p>
                          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-500 group-hover:rotate-45">
                            ↗
                          </span>
                        </div>
                      </div>
                    </motion.article>
                  </Link>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>
      <Footer />
    </main>
  );
}
