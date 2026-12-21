import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getAuthorBySlug } from "@/lib/queries";

export const metadata: Metadata = { robots: { index: false } };

export default async function AuthorRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const author = await getAuthorBySlug(slug);
  if (!author) notFound();
  redirect(`/author/${slug}`);
}