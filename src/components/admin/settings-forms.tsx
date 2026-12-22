"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { Button, Card, Field, Input, Textarea, Select, Toast } from "./ui";
import { MediaSelectField, type MediaAssetDTO } from "./media-picker";
import { saveGeneralSettings, saveBrandSettings, saveSeoSettings, saveEditorialSettings } from "@/lib/actions/admin";

export interface SettingsBundle {
  general: {
    siteName: string;
    tagline: string;
    description: string;
    siteUrl: string;
    contactEmail: string;
    contactPhone: string;
    address: string;
  };
  brand: {
    twitter: string;
    instagram: string;
    tiktok: string;
    youtube: string;
    linkedin: string;
    defaultTheme: string;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    socialImageMediaId: string | null;
    indexSite: boolean;
  };
  editorial: {
    defaultAuthorId: string | null;
    articlesPerPage: number;
    showReadingTime: boolean;
    showViewCounts: boolean;
  };
}

export function SettingsForms({ bundle, authors }: { bundle: SettingsBundle; authors: Array<{ id: string; name: string }> }) {
  const [general, setGeneral] = useState(bundle.general);
  const [brand, setBrand] = useState(bundle.brand);
  const [seo, setSeo] = useState(bundle.seo);
  const [editorial, setEditorial] = useState(bundle.editorial);
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" }>({ message: "", tone: "success" });

  const showToast = (message: string, tone: "success" | "error") => {
    setToast({ message, tone });
    setTimeout(() => setToast({ message, tone }), 3500);
  };

  async function run(key: string, fn: () => Promise<{ ok: boolean; message?: string }>) {
    setBusy(key);
    const res = await fn();
    setBusy("");
    showToast(res.message ?? (res.ok ? "Saved" : "Failed"), res.ok ? "success" : "error");
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Card>
        <h3 className="mb-4 font-heavy text-lg tracking-tight">General</h3>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Website name"><Input value={general.siteName} onChange={(e) => setGeneral((g) => ({ ...g, siteName: e.target.value }))} /></Field>
            <Field label="Tagline"><Input value={general.tagline} onChange={(e) => setGeneral((g) => ({ ...g, tagline: e.target.value }))} /></Field>
          </div>
          <Field label="Description"><Textarea rows={3} value={general.description} onChange={(e) => setGeneral((g) => ({ ...g, description: e.target.value }))} /></Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Website URL" hint="Used for canonical URLs and sitemap"><Input value={general.siteUrl} onChange={(e) => setGeneral((g) => ({ ...g, siteUrl: e.target.value }))} placeholder="https://buzzroom.com" /></Field>
            <Field label="Contact email"><Input type="email" value={general.contactEmail} onChange={(e) => setGeneral((g) => ({ ...g, contactEmail: e.target.value }))} /></Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Contact phone"><Input value={general.contactPhone} onChange={(e) => setGeneral((g) => ({ ...g, contactPhone: e.target.value }))} /></Field>
            <Field label="Address"><Input value={general.address} onChange={(e) => setGeneral((g) => ({ ...g, address: e.target.value }))} /></Field>
          </div>
          <Button loading={busy === "general"} onClick={() => run("general", () => saveGeneralSettings(general))}>
            <Save className="h-4 w-4" /> Save general
          </Button>
        </div>
      </Card>

      <Card>
        <h3 className="mb-4 font-heavy text-lg tracking-tight">Brand & social</h3>
        <div className="space-y-4">
          {(["twitter", "instagram", "tiktok", "youtube", "linkedin"] as const).map((key) => (
            <Field key={key} label={key} hint="Full URL, empty to hide">
              <Input value={brand[key]} onChange={(e) => setBrand((b) => ({ ...b, [key]: e.target.value }))} placeholder={`https://${key === "twitter" ? "x.com/buzzroom" : key + ".com/buzzroom"}`} />
            </Field>
          ))}
          <Field label="Default theme for new visitors">
            <Select value={brand.defaultTheme} onChange={(e) => setBrand((b) => ({ ...b, defaultTheme: e.target.value }))}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">Follow system</option>
            </Select>
          </Field>
          <Button loading={busy === "brand"} onClick={() => run("brand", () => saveBrandSettings({ socials: { twitter: brand.twitter, instagram: brand.instagram, tiktok: brand.tiktok, youtube: brand.youtube, linkedin: brand.linkedin }, defaultTheme: brand.defaultTheme as "light" | "dark" | "system" }))}>
            <Save className="h-4 w-4" /> Save brand
          </Button>
        </div>
      </Card>

      <Card>
        <h3 className="mb-4 font-heavy text-lg tracking-tight">SEO</h3>
        <div className="space-y-4">
          <Field label="Default meta title" hint="Overrides template for pages without their own"><Input maxLength={70} value={seo.defaultTitle} onChange={(e) => setSeo((s) => ({ ...s, defaultTitle: e.target.value }))} /></Field>
          <Field label="Default meta description"><Textarea rows={2} maxLength={300} value={seo.defaultDescription} onChange={(e) => setSeo((s) => ({ ...s, defaultDescription: e.target.value }))} /></Field>
          <MediaSelectField
            label="Default social image"
            value={seo.socialImageMediaId}
            onChange={(asset: MediaAssetDTO | null) => setSeo((s) => ({ ...s, socialImageMediaId: asset?.id ?? null }))}
          />
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={seo.indexSite} onChange={(e) => setSeo((s) => ({ ...s, indexSite: e.target.checked }))} className="h-4 w-4 accent-[#FF5A36]" />
            Allow search engines to index the site
          </label>
          <Button loading={busy === "seo"} onClick={() => run("seo", () => saveSeoSettings(seo))}>
            <Save className="h-4 w-4" /> Save SEO
          </Button>
        </div>
      </Card>

      <Card>
        <h3 className="mb-4 font-heavy text-lg tracking-tight">Editorial</h3>
        <div className="space-y-4">
          <Field label="Default author" hint="Used when an article's author is left unassigned">
            <Select value={editorial.defaultAuthorId ?? ""} onChange={(e) => setEditorial((s) => ({ ...s, defaultAuthorId: e.target.value || null }))}>
              <option value="">None</option>
              {authors.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Articles per page (public feeds)">
            <Input type="number" min={6} max={48} value={editorial.articlesPerPage} onChange={(e) => setEditorial((s) => ({ ...s, articlesPerPage: Number(e.target.value) }))} />
          </Field>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={editorial.showReadingTime} onChange={(e) => setEditorial((s) => ({ ...s, showReadingTime: e.target.checked }))} className="h-4 w-4 accent-[#FF5A36]" />
            Show reading time publicly
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={editorial.showViewCounts} onChange={(e) => setEditorial((s) => ({ ...s, showViewCounts: e.target.checked }))} className="h-4 w-4 accent-[#FF5A36]" />
            Show view counts publicly
          </label>
          <Button loading={busy === "editorial"} onClick={() => run("editorial", () => saveEditorialSettings(editorial))}>
            <Save className="h-4 w-4" /> Save editorial
          </Button>
        </div>
      </Card>

      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}
