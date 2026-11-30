import { createFileRoute } from "@tanstack/react-router";
import { SeoContentPage } from "@/components/SeoContentPage";
import { digitalMarketingPage } from "@/lib/seo-content";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/digital-marketing-sri-lanka")({
  head: () =>
    createSeoHead({
      title: digitalMarketingPage.metaTitle,
      description: digitalMarketingPage.description,
      path: digitalMarketingPage.path,
    }),
  component: () => <SeoContentPage page={digitalMarketingPage} />,
});
