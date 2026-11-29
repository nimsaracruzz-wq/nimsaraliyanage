import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";
import { termsPolicy } from "@/lib/legal-policies";

export const Route = createFileRoute("/terms-and-conditions")({
  head: () => ({
    meta: [
      { title: "Terms and Conditions — Nimsara Liyanage" },
      {
        name: "description",
        content: "Read the terms that apply when using the Nimsara Liyanage website and services.",
      },
      { name: "robots", content: "index, follow" },
    ],
    links: [{ rel: "canonical", href: "https://nimsaraliyanage.com/terms-and-conditions" }],
  }),
  component: () => <LegalPage policy={termsPolicy} />,
});
