import { createFileRoute } from "@tanstack/react-router";
import { SeoContentPage } from "@/components/SeoContentPage";
import { webDevelopmentPage } from "@/lib/seo-content";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/web-development-sri-lanka")({
  head: () =>
    createSeoHead({
      title: webDevelopmentPage.metaTitle,
      description: webDevelopmentPage.description,
      path: webDevelopmentPage.path,
    }),
  component: () => <SeoContentPage page={webDevelopmentPage} />,
});
