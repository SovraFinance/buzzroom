import type { Metadata } from "next";
import { StaticPage } from "@/components/public/static-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How BUZZROOM handles your data.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <StaticPage title="Privacy Policy" kicker="Your data" intro="Plain-language answers about what we collect and why.">
      <h2>What we collect</h2>
      <p>
        When you subscribe to the newsletter we store your email address (and your name if you share it).
        When you contact us we store your name, email, subject and message. We keep basic, anonymized
        engagement metrics (article view counts) to understand what stories resonate.
      </p>
      <h2>What we don&apos;t do</h2>
      <p>We do not sell your data, run third-party ad trackers, or require an account to read stories.</p>
      <h2>Cookies</h2>
      <p>
        We use minimal local storage: your light/dark theme preference and a session marker to avoid
        counting the same article view twice. No advertising cookies.
      </p>
      <h2>Newsletter emails</h2>
      <p>
        Every newsletter email contains an unsubscribe link. Unsubscribing removes you from all future sends.
      </p>
      <h2>Demonstration notice</h2>
      <p>
        This platform is a demonstration project. Data submitted through this demo is stored in the demo
        database only and is not used for marketing.
      </p>
      <h2>Contact</h2>
      <p>Questions about privacy? Use the <a href="/contact">contact form</a>.</p>
    </StaticPage>
  );
}
