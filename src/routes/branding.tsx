import { createFileRoute } from "@tanstack/react-router";
import { SeoContentPage } from "@/components/SeoContentPage";
import { brandingPage } from "@/lib/seo-content";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/branding")({
  head: () =>
    createSeoHead({
      title: brandingPage.metaTitle,
      description: brandingPage.description,
      path: brandingPage.path,
    }),
  component: () => <SeoContentPage page={brandingPage} />,
});
