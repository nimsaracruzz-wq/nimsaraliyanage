import { useMemo, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  analyzePostSeo,
  buildOptimizedPostSeo,
  slugifyBlogTitle,
  type BlogFaqItem,
  type BlogPost,
  type SiteSeoConfig,
} from "@/lib/posts";

export type AdminBlogPostItem = BlogPost & {
  seoAnalysis?: ReturnType<typeof analyzePostSeo>;
};

const EMPTY_DRAFT = (): {
  id: string | null;
  title: string;
  slug: string;
  tag: string;
  status: "PUBLISHED" | "DRAFT";
  excerpt: string;
  coverImage: string;
  coverAlt: string;
  bodyText: string;
  focusKeyword: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  noIndex: boolean;
  faqs: BlogFaqItem[];
} => ({
  id: null,
  title: "",
  slug: "",
  tag: "Digital Marketing",
  status: "PUBLISHED",
  excerpt: "",
  coverImage: "",
  coverAlt: "",
  bodyText: "## Key Insight\n\nWrite your opening paragraph including your focus keyword naturally.\n\n## Actionable Steps\n\n- Share specific recommendations\n- Link to relevant services or contact",
  focusKeyword: "",
  metaTitle: "",
  metaDescription: "",
  canonicalUrl: "",
  noIndex: false,
  faqs: [],
});

export function BlogSeoTab({
  posts,
  siteSeo,
  onRefresh,
}: {
  posts: AdminBlogPostItem[];
  siteSeo: SiteSeoConfig;
  onRefresh: () => void;
}) {
  const [subTab, setSubTab] = useState<"posts" | "site_seo">("posts");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [savingPost, setSavingPost] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [postNotice, setPostNotice] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverUploadError, setCoverUploadError] = useState<string | null>(null);

  // Global SEO form state
  const [seoForm, setSeoForm] = useState<SiteSeoConfig>(siteSeo);
  const [savingSeo, setSavingSeo] = useState(false);
  const [seoNotice, setSeoNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const parsedBody = useMemo(
    () =>
      draft.bodyText
        .split(/\n{2,}/)
        .map((s) => s.trim())
        .filter(Boolean),
    [draft.bodyText],
  );

  const liveSeoAnalysis = useMemo(
    () =>
      analyzePostSeo({
        title: draft.title,
        slug: draft.slug || slugifyBlogTitle(draft.title),
        excerpt: draft.excerpt,
        body: parsedBody,
        seo: {
          focusKeyword: draft.focusKeyword,
          metaTitle: draft.metaTitle,
          metaDescription: draft.metaDescription,
        },
      }),
    [draft.title, draft.slug, draft.excerpt, parsedBody, draft.focusKeyword, draft.metaTitle, draft.metaDescription],
  );

  const resolvedOrigin =
    typeof window !== "undefined" ? window.location.origin : seoForm.canonicalBaseUrl || "https://nimsaraliyanage.com";
  const displayBase = (seoForm.canonicalBaseUrl || resolvedOrigin).replace(/^https?:\/\//, "");
  const effectiveSlug = draft.slug || slugifyBlogTitle(draft.title) || "your-post-slug";
  const previewTitle = (draft.metaTitle || draft.title || "Your SEO Article Title").slice(0, 62);
  const previewDesc = (
    draft.metaDescription ||
    draft.excerpt ||
    "Write a concise 120–160 character meta description to maximize Google click-through rates."
  ).slice(0, 160);

  function startNewPost() {
    setDraft(EMPTY_DRAFT());
    setPostError(null);
    setPostNotice(null);
    setCoverUploadError(null);
    setEditing(true);
  }

  function startEditPost(p: AdminBlogPostItem) {
    setDraft({
      id: p.id,
      title: p.title,
      slug: p.slug,
      tag: p.tag,
      status: p.status,
      excerpt: p.excerpt,
      coverImage: p.coverImage ?? "",
      coverAlt: p.coverAlt ?? "",
      bodyText: p.body.join("\n\n"),
      focusKeyword: p.seo.focusKeyword ?? "",
      metaTitle: p.seo.metaTitle ?? "",
      metaDescription: p.seo.metaDescription ?? "",
      canonicalUrl: p.seo.canonicalUrl ?? "",
      noIndex: Boolean(p.seo.noIndex),
      faqs: p.seo.faqs ?? [],
    });
    setPostError(null);
    setPostNotice(null);
    setCoverUploadError(null);
    setEditing(true);
  }

  function applyAutoOptimize() {
    const optimized = buildOptimizedPostSeo({
      title: draft.title,
      slug: draft.slug,
      excerpt: draft.excerpt,
      body: parsedBody,
      seo: {
        focusKeyword: draft.focusKeyword,
        metaTitle: draft.metaTitle,
        metaDescription: draft.metaDescription,
      },
    });
    setDraft((prev) => ({
      ...prev,
      slug: prev.slug || optimized.slug,
      focusKeyword: prev.focusKeyword || optimized.seo.focusKeyword,
      metaTitle: optimized.seo.metaTitle,
      metaDescription: optimized.seo.metaDescription,
    }));
  }

  async function uploadCoverImage(file: File | undefined) {
    if (!file) return;
    setUploadingCover(true);
    setCoverUploadError(null);

    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/admin/blog/upload", {
      method: "POST",
      body: formData,
    });
    const body = await res.json().catch(() => ({}));
    setUploadingCover(false);

    if (!res.ok) {
      setCoverUploadError(body.error ?? "Could not upload the cover image.");
      return;
    }
    setDraft((prev) => ({
      ...prev,
      coverImage: body.url,
      coverAlt: prev.coverAlt || prev.title,
    }));
  }

  async function savePost(e: FormEvent, openAfter = false) {
    e.preventDefault();
    setSavingPost(true);
    setPostError(null);
    setPostNotice(null);

    const payload = {
      title: draft.title,
      slug: draft.slug || slugifyBlogTitle(draft.title),
      excerpt: draft.excerpt,
      tag: draft.tag,
      status: draft.status,
      ...(draft.coverImage.trim() ? { coverImage: draft.coverImage.trim() } : {}),
      ...(draft.coverAlt.trim() ? { coverAlt: draft.coverAlt.trim() } : {}),
      body: parsedBody,
      seo: {
        focusKeyword: draft.focusKeyword,
        metaTitle: draft.metaTitle || draft.title,
        metaDescription: draft.metaDescription || draft.excerpt,
        ...(draft.canonicalUrl.trim() ? { canonicalUrl: draft.canonicalUrl.trim() } : {}),
        noIndex: draft.noIndex,
        faqs: draft.faqs.filter((f) => f.q.trim() && f.a.trim()),
      },
    };

    const url = draft.id ? `/api/admin/blog/posts/${draft.id}` : "/api/admin/blog/posts";
    const method = draft.id ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    setSavingPost(false);
    if (!res.ok) {
      setPostError(body.error ?? "Failed to save article.");
      return;
    }

    const saved = body.post as AdminBlogPostItem;
    setDraft((prev) => ({ ...prev, id: saved.id, slug: saved.slug }));
    setPostNotice(
      saved.status === "PUBLISHED"
        ? `Published at /blog/${saved.slug} (${saved.seoAnalysis?.score ?? liveSeoAnalysis.score}% SEO)`
        : "Saved as draft.",
    );
    onRefresh();

    if (openAfter && saved.status === "PUBLISHED") {
      window.open(`/blog/${encodeURIComponent(saved.slug)}`, "_blank", "noopener,noreferrer");
    }
  }

  async function deletePost(p: AdminBlogPostItem) {
    if (!confirm(`Delete article "${p.title}"?`)) return;
    await fetch(`/api/admin/blog/posts/${p.id}`, { method: "DELETE" });
    if (draft.id === p.id) setEditing(false);
    onRefresh();
  }

  async function saveGlobalSeo(e: FormEvent) {
    e.preventDefault();
    setSavingSeo(true);
    setSeoNotice(null);
    const res = await fetch("/api/admin/blog/seo", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(seoForm),
    });
    const body = await res.json().catch(() => ({}));
    setSavingSeo(false);
    if (!res.ok) {
      setSeoNotice({ ok: false, text: body.error ?? "Could not save SEO settings." });
      return;
    }
    setSeoForm(body.siteSeo);
    setSeoNotice({ ok: true, text: "Global SEO settings, meta tags & sitemap URL saved." });
    onRefresh();
  }

  const inputClass =
    "mt-1 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground outline-none focus:border-primary";

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="inline-flex rounded-full bg-muted p-1">
          <button
            type="button"
            onClick={() => setSubTab("posts")}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              subTab === "posts" ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Blog Posts ({posts.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("site_seo")}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              subTab === "site_seo"
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Site SEO &amp; Sitemap
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/blog"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-2 text-xs font-medium hover:bg-muted"
          >
            Open /blog <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-2 font-mono text-xs hover:bg-muted"
          >
            sitemap.xml <ExternalLink className="h-3 w-3" />
          </a>
          {subTab === "posts" && (
            <button
              type="button"
              onClick={startNewPost}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
            >
              <Plus className="h-3.5 w-3.5" /> New Article
            </button>
          )}
        </div>
      </div>

      {subTab === "site_seo" ? (
        <form onSubmit={saveGlobalSeo} className="rounded-2xl border border-border bg-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-primary" />
              <div>
                <h2 className="font-display text-2xl text-foreground">Global Google &amp; Site SEO</h2>
                <p className="text-xs text-muted-foreground">
                  Controls SSR meta tags, canonical domain URLs, OpenGraph defaults, and dynamic XML Sitemap generation.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-border px-3 py-1.5 font-mono text-xs hover:bg-muted"
              >
                robots.txt ↗
              </a>
              <a
                href="/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-border px-3 py-1.5 font-mono text-xs hover:bg-muted"
              >
                llms.txt ↗
              </a>
              <a
                href={`https://search.google.com/test/rich-results?url=${encodeURIComponent(seoForm.canonicalBaseUrl + "/")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-border px-3 py-1.5 text-xs hover:bg-muted"
              >
                Google Rich Results ↗
              </a>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-medium text-muted-foreground">
              Site Title ({seoForm.siteTitle.length}/60 recommended)
              <input
                required
                value={seoForm.siteTitle}
                onChange={(e) => setSeoForm({ ...seoForm, siteTitle: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Canonical Domain URL
              <input
                required
                type="url"
                value={seoForm.canonicalBaseUrl}
                onChange={(e) => setSeoForm({ ...seoForm, canonicalBaseUrl: e.target.value })}
                placeholder="https://nimsaraliyanage.com"
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground sm:col-span-2">
              Site Meta Description ({seoForm.siteDescription.length}/160)
              <textarea
                rows={2}
                required
                value={seoForm.siteDescription}
                onChange={(e) => setSeoForm({ ...seoForm, siteDescription: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground sm:col-span-2">
              Primary Keywords (comma-separated)
              <input
                value={seoForm.siteKeywords}
                onChange={(e) => setSeoForm({ ...seoForm, siteKeywords: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Default Author Name
              <input
                required
                value={seoForm.authorName}
                onChange={(e) => setSeoForm({ ...seoForm, authorName: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Google Search Console Verification Code
              <input
                value={seoForm.googleSiteVerification}
                onChange={(e) => setSeoForm({ ...seoForm, googleSiteVerification: e.target.value })}
                placeholder="content value of google-site-verification"
                className={`${inputClass} font-mono`}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Default OG Image URL (optional)
              <input
                value={seoForm.defaultOgImage}
                onChange={(e) => setSeoForm({ ...seoForm, defaultOgImage: e.target.value })}
                placeholder="https://nimsaraliyanage.com/og-cover.jpg"
                className={inputClass}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Twitter / X Handle (optional)
              <input
                value={seoForm.twitterHandle}
                onChange={(e) => setSeoForm({ ...seoForm, twitterHandle: e.target.value })}
                placeholder="@nimsaraliyanage"
                className={inputClass}
              />
            </label>
          </div>

          {seoNotice && (
            <p className={`text-xs ${seoNotice.ok ? "text-emerald-700" : "text-destructive"}`}>
              {seoNotice.text}
            </p>
          )}

          <div className="flex justify-end">
            <button
              disabled={savingSeo}
              className="rounded-full bg-secondary px-6 py-2.5 text-xs font-medium text-secondary-foreground"
            >
              {savingSeo ? "Saving…" : "Save Global SEO Settings"}
            </button>
          </div>
        </form>
      ) : editing ? (
        /* Split Blog Editor + Live 100% SEO Studio */
        <form onSubmit={(e) => savePost(e, false)} className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Left Column: Article Content */}
          <div className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <h2 className="font-display text-2xl text-foreground">
                  {draft.id ? "Edit Article" : "Write New Article"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-full border border-border px-3 py-1 text-xs hover:bg-muted"
              >
                ← Back to posts
              </button>
            </div>

            <label className="block text-xs font-medium text-muted-foreground">
              Article Title (H1)
              <input
                required
                value={draft.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    title,
                    slug: prev.id ? prev.slug : slugifyBlogTitle(title),
                  }));
                }}
                placeholder="Hacked Social Media Account Recovery: First-Hour Action Checklist"
                className={inputClass}
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs font-medium text-muted-foreground sm:col-span-2">
                URL Slug (/blog/…)
                <input
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: slugifyBlogTitle(e.target.value) })}
                  placeholder="auto-generated-from-title"
                  className={`${inputClass} font-mono text-xs`}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                Status
                <select
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value as "PUBLISHED" | "DRAFT" })}
                  className={inputClass}
                >
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="DRAFT">DRAFT</option>
                </select>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-muted-foreground">
                Category Tag
                <input
                  required
                  value={draft.tag}
                  onChange={(e) => setDraft({ ...draft, tag: e.target.value })}
                  placeholder="Recovery, Branding, SEO, Web Development"
                  className={inputClass}
                />
              </label>
              <div className="text-xs font-medium text-muted-foreground">
                <span>Cover Image (optional)</span>
                <label className="mt-1 flex h-[38px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-primary/35 bg-background px-3 text-xs font-medium text-foreground transition hover:border-primary hover:bg-primary/5">
                  {uploadingCover ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {uploadingCover ? "Uploading…" : draft.coverImage ? "Replace uploaded image" : "Upload cover image"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    className="sr-only"
                    onChange={(event) => uploadCoverImage(event.target.files?.[0])}
                    disabled={uploadingCover}
                  />
                </label>
              </div>
            </div>

            {draft.coverImage && (
              <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                <img
                  src={draft.coverImage}
                  alt={draft.coverAlt || draft.title || "Blog cover preview"}
                  className="h-28 w-full rounded-xl border border-border object-cover"
                />
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-muted-foreground">
                    Cover image alt text
                    <input
                      value={draft.coverAlt}
                      onChange={(e) => setDraft({ ...draft, coverAlt: e.target.value })}
                      placeholder="Describe the cover image"
                      className={inputClass}
                    />
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      value={draft.coverImage}
                      readOnly
                      aria-label="Uploaded cover image URL"
                      className="min-w-0 flex-1 rounded-lg border border-border bg-muted px-2.5 py-1.5 font-mono text-[10px] text-muted-foreground"
                    />
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, coverImage: "", coverAlt: "" }))}
                      className="rounded-lg border border-border px-2 py-1.5 text-[11px] text-destructive hover:bg-destructive/10"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            )}
            {coverUploadError && (
              <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{coverUploadError}</p>
            )}

            <label className="block text-xs font-medium text-muted-foreground">
              Short Excerpt / Card Summary
              <textarea
                required
                rows={2}
                value={draft.excerpt}
                onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
                placeholder="Concise summary shown on /blog cards and social previews…"
                className={inputClass}
              />
            </label>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Article Body ({liveSeoAnalysis.wordCount} words · {liveSeoAnalysis.estimatedRead} read)
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({ ...p, bodyText: `${p.bodyText.trim()}\n\n## Section Heading\n\nWrite details here.` }))
                    }
                    className="rounded-lg border border-border px-2 py-1 text-[11px] hover:bg-muted"
                  >
                    + H2 Section
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({ ...p, bodyText: `${p.bodyText.trim()}\n\n- Key takeaway 1\n- Key takeaway 2` }))
                    }
                    className="rounded-lg border border-border px-2 py-1 text-[11px] hover:bg-muted"
                  >
                    + Bullet List
                  </button>
                </div>
              </div>
              <textarea
                required
                rows={11}
                value={draft.bodyText}
                onChange={(e) => setDraft({ ...draft, bodyText: e.target.value })}
                placeholder="Separate paragraphs with a blank line. Prefix headings with ## and list items with -"
                className={`${inputClass} font-sans leading-relaxed`}
              />
            </div>

            {/* Optional Google FAQ Rich Result Builder */}
            <div className="rounded-xl border border-border bg-background p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-foreground">FAQ Schema (Google Rich Results)</p>
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, faqs: [...p.faqs, { q: "", a: "" }] }))}
                  className="rounded-full border border-border px-2.5 py-1 text-[11px] hover:bg-muted"
                >
                  + Add FAQ
                </button>
              </div>
              {draft.faqs.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  {draft.faqs.map((faq, idx) => (
                    <div key={idx} className="grid gap-2 rounded-lg border border-border bg-card p-2.5">
                      <input
                        value={faq.q}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            faqs: p.faqs.map((item, i) => (i === idx ? { ...item, q: e.target.value } : item)),
                          }))
                        }
                        placeholder="Question shown on Google FAQ snippet"
                        className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs outline-none"
                      />
                      <div className="flex gap-2">
                        <input
                          value={faq.a}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              faqs: p.faqs.map((item, i) => (i === idx ? { ...item, a: e.target.value } : item)),
                            }))
                          }
                          placeholder="Clear, concise answer"
                          className="flex-1 rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({ ...p, faqs: p.faqs.filter((_, i) => i !== idx) }))
                          }
                          className="rounded-lg border border-border px-2 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live 100% SEO Analyzer & SERP Tool */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-primary" />
                  <h3 className="font-display text-2xl text-foreground">Live SEO Tool</h3>
                </div>
                <span
                  className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${
                    liveSeoAnalysis.score >= 90
                      ? "bg-emerald-500/15 text-emerald-800"
                      : liveSeoAnalysis.score >= 60
                        ? "bg-amber-500/15 text-amber-800"
                        : "bg-destructive/12 text-destructive"
                  }`}
                >
                  {liveSeoAnalysis.score}% SEO
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full transition-all duration-300 ${
                    liveSeoAnalysis.score >= 90
                      ? "bg-emerald-600"
                      : liveSeoAnalysis.score >= 60
                        ? "bg-amber-500"
                        : "bg-destructive"
                  }`}
                  style={{ width: `${liveSeoAnalysis.score}%` }}
                />
              </div>

              <button
                type="button"
                onClick={applyAutoOptimize}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-primary/30 bg-primary/8 py-2 text-xs font-medium text-primary hover:bg-primary/15"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Auto-Generate Optimal SEO Title, Slug &amp; Meta
              </button>

              <label className="block text-xs font-medium text-muted-foreground">
                Target Focus Keyword
                <input
                  value={draft.focusKeyword}
                  onChange={(e) => setDraft({ ...draft, focusKeyword: e.target.value })}
                  placeholder="e.g. hacked social media account recovery"
                  className={inputClass}
                />
              </label>

              <label className="block text-xs font-medium text-muted-foreground">
                SEO Meta Title ({(draft.metaTitle || draft.title).length}/60 chars)
                <input
                  value={draft.metaTitle}
                  onChange={(e) => setDraft({ ...draft, metaTitle: e.target.value })}
                  placeholder="Optimal Google title tag (35–60 chars)"
                  className={inputClass}
                />
              </label>

              <label className="block text-xs font-medium text-muted-foreground">
                SEO Meta Description ({(draft.metaDescription || draft.excerpt).length}/160 chars)
                <textarea
                  rows={3}
                  value={draft.metaDescription}
                  onChange={(e) => setDraft({ ...draft, metaDescription: e.target.value })}
                  placeholder="Compelling Google snippet summary (115–160 chars)"
                  className={inputClass}
                />
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={!draft.noIndex}
                  onChange={(e) => setDraft({ ...draft, noIndex: !e.target.checked })}
                  className="accent-primary"
                />
                Allow Google Search indexing (`index, follow`)
              </label>

              {/* Live Google SERP Preview */}
              <div className="rounded-xl border border-border bg-white p-4 text-left shadow-sm">
                <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                  Google Search Preview (opens in new tab)
                </p>
                <p className="truncate text-xs text-neutral-600">
                  {displayBase} › blog › {effectiveSlug}
                </p>
                <a
                  href={`/blog/${encodeURIComponent(effectiveSlug)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 block truncate text-base font-medium text-[#1a0dab] hover:underline"
                >
                  {previewTitle}
                </a>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#4d5156]">{previewDesc}</p>
              </div>

              {/* 10-Point Audit Checklist */}
              <div className="space-y-1.5 border-t border-border pt-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  100% On-Page SEO Audit
                </p>
                {liveSeoAnalysis.checks.map((c) => (
                  <div key={c.id} className="flex items-start gap-2 text-xs">
                    {c.pass ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    )}
                    <div>
                      <span className={c.pass ? "text-foreground" : "font-medium text-foreground"}>
                        {c.label}
                      </span>
                      {!c.pass && <p className="text-[11px] text-muted-foreground">{c.tip}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {postError && (
              <p className="rounded-xl bg-destructive/10 px-4 py-2.5 text-xs text-destructive">{postError}</p>
            )}
            {postNotice && (
              <p className="rounded-xl bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-800">{postNotice}</p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={savingPost}
                className="flex-1 rounded-full bg-secondary py-3 text-xs font-medium text-secondary-foreground"
              >
                {savingPost ? "Saving…" : draft.id ? "Save Changes" : "Publish Article"}
              </button>
              <button
                type="button"
                disabled={savingPost}
                onClick={(e) => savePost(e as unknown as FormEvent, true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-3 text-xs font-medium text-primary-foreground"
              >
                Save &amp; Open New Tab <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </form>
      ) : (
        /* Blog Articles Directory */
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => {
            const seo = p.seoAnalysis ?? analyzePostSeo(p);
            return (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition hover:border-primary/40"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium ${
                        p.status === "PUBLISHED"
                          ? "bg-emerald-500/12 text-emerald-800"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {p.status}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                        seo.score >= 90
                          ? "bg-emerald-500/12 text-emerald-800"
                          : seo.score >= 60
                            ? "bg-amber-500/15 text-amber-800"
                            : "bg-destructive/12 text-destructive"
                      }`}
                    >
                      {seo.score}% SEO
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-2xl leading-tight text-foreground">{p.title}</h3>
                  <p className="mt-1 font-mono text-[11px] text-primary">/blog/{p.slug}</p>
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{p.excerpt}</p>
                  {p.seo.focusKeyword && (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Keyword: <strong className="text-foreground">{p.seo.focusKeyword}</strong>
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <a
                    href={`/blog/${encodeURIComponent(p.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open in new tab <ExternalLink className="h-3 w-3" />
                  </a>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEditPost(p)}
                      className="rounded-lg border border-border bg-background px-3 py-1 text-xs font-medium hover:bg-muted"
                    >
                      Edit &amp; SEO
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePost(p)}
                      aria-label={`Delete ${p.title}`}
                      className="rounded-lg border border-border bg-background p-1.5 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
