import { ArrowUpRight } from "lucide-react";
import { Footer, Nav, Reveal } from "@/components/site";
import { JsonLd } from "@/components/JsonLd";
import {
  breadcrumbSchema,
  faqPageSchema,
  jsonLdGraph,
  personSchema,
  professionalServiceSchema,
  profilePageSchema,
  serviceSchema,
  websiteSchema,
  webPageSchema,
  SITE_URL,
} from "@/lib/seo";
import type { SeoContentPageData } from "@/lib/seo-content";

export function SeoContentPage({ page }: { page: SeoContentPageData }) {
  const isAbout = page.path === "/about";
  const schemaNodes: object[] = [
    websiteSchema,
    personSchema,
    professionalServiceSchema,
    isAbout
      ? profilePageSchema({ name: page.metaTitle, description: page.description, path: page.path })
      : webPageSchema({ name: page.metaTitle, description: page.description, path: page.path }),
    breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: page.title, path: page.path },
    ]),
    ...(page.service ? [serviceSchema({ ...page.service, path: page.path })] : []),
    ...(page.faqs && page.faqs.length > 0 ? [faqPageSchema(page.faqs, page.path)] : []),
  ];
  const graph = jsonLdGraph(...schemaNodes);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
      <Nav />
      <JsonLd data={graph} />

      <section className="relative z-10 px-4 pb-20 pt-36 sm:px-6 sm:pb-24">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="mb-10 text-xs text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <a href="/" className="hover:text-foreground">
                  Home
                </a>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-foreground">
                {page.title}
              </li>
            </ol>
          </nav>

          <header className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-16">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-primary">{page.eyebrow}</p>
              <h1 className="mt-4 max-w-4xl font-display text-5xl leading-[0.94] sm:text-7xl">
                {page.title}
              </h1>
              <p className="aeo-lead mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
                {page.lead}
              </p>
            </div>

            {page.image ? (
              <Reveal className="overflow-hidden rounded-[2rem] border border-border bg-card shadow-soft">
                <img
                  src={page.image}
                  alt={page.imageAlt ?? ""}
                  className="h-auto w-full object-contain"
                  loading="eager"
                />
              </Reveal>
            ) : (
              <Reveal className="rounded-[2rem] bg-secondary p-7 text-secondary-foreground shadow-soft sm:p-9">
                <p className="font-mono text-[10px] tracking-[0.18em] text-primary">
                  A THOUGHTFUL APPROACH
                </p>
                <h2 className="mt-8 font-display text-3xl leading-tight sm:text-4xl">
                  {page.asideTitle}
                </h2>
                <p className="mt-4 max-w-lg leading-relaxed text-secondary-foreground/75">
                  {page.aside}
                </p>
              </Reveal>
            )}
          </header>

          {page.image && (
            <Reveal className="mt-8 max-w-2xl border-l border-primary/50 pl-5 text-lg leading-relaxed text-muted-foreground sm:pl-7">
              <p>{page.aside}</p>
            </Reveal>
          )}

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:mt-20">
            {page.sections.map((section, index) => (
              <Reveal
                key={section.title}
                delay={Math.min(index * 0.06, 0.24)}
                className="rounded-[1.75rem] border border-border bg-card p-6 shadow-soft sm:p-8"
              >
                <p className="font-mono text-xs text-primary">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h2 className="mt-5 font-display text-3xl leading-tight sm:text-4xl">
                  {section.title}
                </h2>
                <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                {section.points && (
                  <ul className="mt-6 space-y-4">
                    {section.points.map((point) => (
                      <li key={point.title} className="border-t border-border pt-4">
                        <h3 className="font-medium text-foreground">{point.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {point.description}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                {section.resources && (
                  <ul className="mt-6 space-y-2 border-t border-border pt-4">
                    {section.resources.map((resource) => {
                      const external = new URL(resource.href, `${SITE_URL}/`).origin !== SITE_URL;
                      return (
                        <li key={resource.href}>
                          <a
                            href={resource.href}
                            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                            className="inline-flex items-center gap-1 text-sm font-medium text-foreground underline decoration-primary/50 underline-offset-4 hover:text-primary"
                          >
                            {resource.label}
                            {external ? <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Reveal>
            ))}
          </div>

          {page.faqs && (
            <section aria-labelledby="questions-heading" className="mt-16 sm:mt-20">
              <div className="max-w-3xl">
                <p className="font-mono text-[10px] tracking-[0.18em] text-primary">
                  COMMON QUESTIONS
                </p>
                <h2 id="questions-heading" className="mt-3 font-display text-4xl sm:text-5xl">
                  A few things to know
                </h2>
              </div>
              <div className="mt-6 divide-y divide-border border-y border-border">
                {page.faqs.map((faq) => (
                  <details key={faq.question} className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium marker:hidden">
                      {faq.question}
                      <span
                        aria-hidden="true"
                        className="text-primary transition-transform group-open:rotate-45"
                      >
                        +
                      </span>
                    </summary>
                    <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          )}

          <nav aria-label="Related pages" className="mt-14 sm:mt-16">
            <p className="font-mono text-[10px] tracking-[0.18em] text-primary">EXPLORE FURTHER</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {page.relatedLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {link.label}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <Reveal className="mt-14 grid gap-5 rounded-[2rem] bg-secondary p-7 text-secondary-foreground sm:mt-20 sm:grid-cols-[1fr_auto] sm:items-center sm:p-10">
            <div>
              <p className="font-mono text-[10px] tracking-[0.18em] text-primary">
                START A CONVERSATION
              </p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl">
                Have a question about your project?
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-secondary-foreground/70">
                Share a little about what you need, and we can discuss whether the service is a fit.
              </p>
            </div>
            <a
              href="/#contact"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Contact Nimsara
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </Reveal>
        </div>
      </section>
      <Footer />
    </main>
  );
}
