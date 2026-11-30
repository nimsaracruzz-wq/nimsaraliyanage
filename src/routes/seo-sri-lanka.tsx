import { createFileRoute } from "@tanstack/react-router";
import { SeoContentPage } from "@/components/SeoContentPage";
import { seoServicesPage } from "@/lib/seo-content";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/seo-sri-lanka")({
  head: () =>
    createSeoHead({
      title: seoServicesPage.metaTitle,
      description: seoServicesPage.description,
      path: seoServicesPage.path,
    }),
  component: () => <SeoContentPage page={seoServicesPage} />,
});
