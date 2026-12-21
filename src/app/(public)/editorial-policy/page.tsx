import type { Metadata } from "next";
import { StaticPage } from "@/components/public/static-page";

export const metadata: Metadata = {
  title: "Editorial Policy",
  description: "How BUZZROOM reports, reviews and publishes stories.",
  alternates: { canonical: "/editorial-policy" },
};

export default function EditorialPolicyPage() {
  return (
    <StaticPage
      title="Editorial Policy"
      kicker="How we work"
      intro="Every BUZZROOM story passes through a structured editorial workflow before it reaches you."
    >
      <h2>The workflow</h2>
      <ul>
        <li><strong>Draft</strong> — an author writes and saves privately.</li>
        <li><strong>Pending review</strong> — the author submits the piece; editors are notified.</li>
        <li><strong>Review</strong> — an editor checks accuracy, sourcing and craft, then approves or requests revisions.</li>
        <li><strong>Publish</strong> — approved stories go live immediately or on schedule.</li>
        <li><strong>Corrections</strong> — published stories are updated transparently, with changes noted.</li>
      </ul>
      <h2>Standards</h2>
      <p>
        We label opinion clearly, correct mistakes fast, and never publish under fake bylines. Sponsored or
        partnered content is always disclosed.
      </p>
      <h2>Fictional content notice</h2>
      <p>
        BUZZROOM is currently running as a demonstration platform: all stories, authors, quotes and data are
        fictional sample material generated to showcase the editorial system.
      </p>
      <h2>Corrections & tips</h2>
      <p>Spotted an error? Send it to us through the <a href="/contact">contact form</a> — corrections are published with the story they fix.</p>
    </StaticPage>
  );
}
