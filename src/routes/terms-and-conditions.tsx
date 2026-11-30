import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";
import { termsPolicy } from "@/lib/legal-policies";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/terms-and-conditions")({
  head: () =>
    createSeoHead({
      title: "Terms and Conditions for Services | Nimsara Liyanage",
      description:
        "Review the terms for using Nimsara Liyanage's website and services, including account authorization, client responsibilities, payments and service limits.",
      path: "/terms-and-conditions",
    }),
  component: () => <LegalPage policy={termsPolicy} />,
});
