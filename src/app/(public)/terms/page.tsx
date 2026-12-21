import type { Metadata } from "next";
import { StaticPage } from "@/components/public/static-page";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules of using BUZZROOM.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <StaticPage title="Terms of Service" kicker="The fine print" intro="The short, readable version.">
      <h2>Content</h2>
      <p>
        All stories on BUZZROOM are provided for information and entertainment. This demonstration site&apos;s
        content is fictional sample material and does not constitute real reporting, advice, or factual claims.
      </p>
      <h2>Acceptable use</h2>
      <ul>
        <li>Don&apos;t attempt to break, scrape abusively, or overload the platform.</li>
        <li>Don&apos;t submit content to the contact form or newsletter that is unlawful or abusive.</li>
        <li>Don&apos;t misrepresent your identity when contacting us.</li>
      </ul>
      <h2>Intellectual property</h2>
      <p>
        Brand, code and design of the platform belong to its creators. Demo article content is provided for
        demonstration purposes only.
      </p>
      <h2>Changes</h2>
      <p>These terms may be updated as the platform evolves. Continued use means acceptance of updates.</p>
    </StaticPage>
  );
}
