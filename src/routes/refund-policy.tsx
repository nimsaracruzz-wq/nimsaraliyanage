import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";
import { refundPolicy } from "@/lib/legal-policies";

export const Route = createFileRoute("/refund-policy")({
  head: () => ({
    meta: [
      { title: "Refund Policy — Nimsara Liyanage" },
      {
        name: "description",
        content:
          "Review the refund and cancellation policy for services provided by Nimsara Liyanage.",
      },
      { name: "robots", content: "index, follow" },
    ],
    links: [{ rel: "canonical", href: "https://nimsaraliyanage.com/refund-policy" }],
  }),
  component: () => <LegalPage policy={refundPolicy} />,
});
