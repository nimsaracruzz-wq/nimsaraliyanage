import { Link } from "@tanstack/react-router";
import { EMAIL, Footer, Nav } from "@/components/site";
import type { LegalBlock, LegalPolicy } from "@/lib/legal-policies";

function renderBlock(block: LegalBlock, index: number) {
  if (block.type === "list") {
    return (
      <ul
        key={index}
        className="list-disc space-y-2 pl-6 text-sm leading-relaxed text-muted-foreground sm:text-base"
      >
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }

  const parts = block.text.split(EMAIL);
  return (
    <p key={index} className="text-sm leading-relaxed text-muted-foreground sm:text-base">
      {parts.map((part, partIndex) => (
        <span key={partIndex}>
          {part}
          {partIndex < parts.length - 1 && (
            <a
              href={`mailto:${EMAIL}`}
              className="text-foreground underline decoration-primary/50 underline-offset-4 hover:text-primary"
            >
              {EMAIL}
            </a>
          )}
        </span>
      ))}
    </p>
  );
}

export function LegalPage({ policy }: { policy: LegalPolicy }) {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="grain pointer-events-none fixed inset-0 z-0 opacity-40" />
      <Nav />

      <section className="relative z-10 px-4 pb-20 pt-36 sm:px-6 sm:pb-24">
        <div className="mx-auto max-w-3xl">
          <nav
            aria-label="Breadcrumb"
            className="mb-8 flex items-center gap-2 text-xs text-muted-foreground"
          >
            <Link to="/" className="transition hover:text-foreground">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">{policy.title}</span>
          </nav>

          <header className="mb-10 border-b border-border pb-8 sm:mb-12 sm:pb-10">
            <p className="font-mono text-xs tracking-[0.2em] text-primary">
              NIMSARA LIYANAGE · LEGAL
            </p>
            <h1 className="mt-4 font-display text-5xl leading-[0.95] sm:text-7xl">
              {policy.title}
            </h1>
            <p className="mt-5 text-xs text-muted-foreground">Last updated: November 30, 2026</p>
          </header>

          <div className="space-y-10">
            {policy.sections.map((section) => (
              <section
                key={section.title}
                aria-labelledby={`section-${section.title.slice(0, 1)}-${section.title}`}
              >
                <h2
                  id={`section-${section.title.slice(0, 1)}-${section.title}`}
                  className="mb-4 font-display text-2xl leading-tight sm:text-3xl"
                >
                  {section.title}
                </h2>
                <div className="space-y-4">{section.blocks.map(renderBlock)}</div>
                {section.subsections?.map((subsection) => (
                  <div key={subsection.title} className="mt-6 space-y-4">
                    <h3 className="font-display text-xl sm:text-2xl">{subsection.title}</h3>
                    <div className="space-y-4">{subsection.blocks.map(renderBlock)}</div>
                  </div>
                ))}
              </section>
            ))}
          </div>

          <aside className="mt-14 rounded-[1.75rem] border border-border bg-card p-6 sm:p-8">
            <p className="font-mono text-[10px] tracking-[0.18em] text-primary">QUESTIONS?</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Contact us at{" "}
              <a
                href={`mailto:${EMAIL}`}
                className="text-foreground underline decoration-primary/50 underline-offset-4 hover:text-primary"
              >
                {EMAIL}
              </a>
              .
            </p>
          </aside>
        </div>
      </section>

      <Footer />
    </main>
  );
}
