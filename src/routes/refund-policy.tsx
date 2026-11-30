import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";
import { refundPolicy } from "@/lib/legal-policies";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/refund-policy")({
  head: () =>
    createSeoHead({
      title: "Refund & Cancellation Policy for Services | Nimsara Liyanage",
      description:
        "Review refund and cancellation terms for Nimsara Liyanage's services, including when a refund may be considered and what happens once case work begins.",
      path: "/refund-policy",
    }),
  component: () => <LegalPage policy={refundPolicy} />,
});
