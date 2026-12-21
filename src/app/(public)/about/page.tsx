import type { Metadata } from "next";
import { StaticPage } from "@/components/public/static-page";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "About",
  description: "BUZZROOM is a next-generation digital magazine covering internet culture, tech, business and lifestyle.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const settings = await getSiteSettings();
  return (
    <StaticPage
      title="About BUZZROOM"
      kicker="Who we are"
      intro={settings.description}
    >
      <h2>Our mission</h2>
      <p>
        {settings.siteName} exists for the people who live online — the chronically curious, the terminally
        online, and everyone building what comes next. We cover the internet the way it actually feels:
        fast, loud, weird, and occasionally brilliant.
      </p>

      <h2>What we cover</h2>
      <p>
        Seven sections, one obsession: the culture moving at the speed of the feed — technology, business,
        entertainment, street style, the internet&apos;s weird corners, and the games people play.
      </p>

      <h2>Demonstration notice</h2>
      <p>
        This publication is a demonstration platform. Every story, person, quote and statistic on the site is
        fictional sample material created to showcase the publishing system — clearly identified as
        demonstration content, not real reporting.
      </p>

      <h2>Work with us</h2>
      <p>
        Want to write for us, partner with us, or just say hi? Head over to the{" "}
        <a href="/contact">contact page</a> — the editors read everything.
      </p>
    </StaticPage>
  );
}
