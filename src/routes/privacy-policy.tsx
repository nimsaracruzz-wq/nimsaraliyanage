import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";
import { privacyPolicy } from "@/lib/legal-policies";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/privacy-policy")({
  head: () =>
    createSeoHead({
      title: "Privacy & Data Protection Policy | Nimsara Liyanage",
      description:
        "Learn what information Nimsara Liyanage collects, how it is used and protected, and what privacy rights apply when you visit the website or request services.",
      path: "/privacy-policy",
    }),
  component: () => <LegalPage policy={privacyPolicy} />,
});
