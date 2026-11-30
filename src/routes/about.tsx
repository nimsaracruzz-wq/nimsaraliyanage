import { createFileRoute } from "@tanstack/react-router";
import { SeoContentPage } from "@/components/SeoContentPage";
import { aboutPage } from "@/lib/seo-content";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    createSeoHead({
      title: aboutPage.metaTitle,
      description: aboutPage.description,
      path: aboutPage.path,
    }),
  component: () => <SeoContentPage page={aboutPage} />,
});
