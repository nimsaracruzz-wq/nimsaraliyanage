import { createFileRoute } from "@tanstack/react-router";
import { SeoContentPage } from "@/components/SeoContentPage";
import { createSeoHead } from "@/lib/seo";
import { ecommerceConsultingPage } from "@/lib/seo-content";

export const Route = createFileRoute("/ecommerce-consulting-sri-lanka")({
  head: () =>
    createSeoHead({
      title: ecommerceConsultingPage.metaTitle,
      description: ecommerceConsultingPage.description,
      path: ecommerceConsultingPage.path,
    }),
  component: () => <SeoContentPage page={ecommerceConsultingPage} />,
});
