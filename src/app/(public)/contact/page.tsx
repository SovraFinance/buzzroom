import type { Metadata } from "next";
import { StaticPage } from "@/components/public/static-page";
import { ContactForm } from "@/components/public/contact-form";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the BUZZROOM editorial team.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const settings = await getSiteSettings();
  return (
    <StaticPage title="Contact" kicker="Say hello" intro="Questions, tips, corrections, partnerships — the editors read everything.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { icon: Mail, label: "Email", value: settings.contactEmail || "hello@buzzroom.test" },
          { icon: MessageCircle, label: "Press", value: "press@buzzroom.test" },
          { icon: MapPin, label: "Studio", value: settings.address || "Everywhere the internet is" },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-line bg-surface p-5">
            <item.icon className="h-5 w-5 text-accent" />
            <p className="mt-3 text-xs font-bold uppercase tracking-widest text-muted">{item.label}</p>
            <p className="mt-1 text-sm font-semibold">{item.value}</p>
          </div>
        ))}
      </div>
      <div className="mt-10">
        <ContactForm />
      </div>
    </StaticPage>
  );
}
