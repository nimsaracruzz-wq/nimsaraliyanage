import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";
import { privacyPolicy } from "@/lib/legal-policies";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Nimsara Liyanage" },
      {
        name: "description",
        content:
          "Learn how Nimsara Liyanage collects, uses, stores, and protects personal information.",
      },
      { name: "robots", content: "index, follow" },
    ],
    links: [{ rel: "canonical", href: "https://nimsaraliyanage.com/privacy-policy" }],
  }),
  component: () => <LegalPage policy={privacyPolicy} />,
});
