import { createFileRoute } from "@tanstack/react-router";
import { SeoContentPage } from "@/components/SeoContentPage";
import { socialMediaRecoveryPage } from "@/lib/seo-content";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/social-media-recovery-sri-lanka")({
  head: () =>
    createSeoHead({
      title: socialMediaRecoveryPage.metaTitle,
      description: socialMediaRecoveryPage.description,
      path: socialMediaRecoveryPage.path,
    }),
  component: () => <SeoContentPage page={socialMediaRecoveryPage} />,
});
