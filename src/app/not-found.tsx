import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[70vh] place-items-center px-4">
      <div className="text-center">
        <p className="font-heavy text-[7rem] leading-none text-accent sm:text-[10rem]">404</p>
        <h1 className="mt-2 font-heavy text-3xl tracking-tight">This page buzzed off.</h1>
        <p className="mt-3 text-muted">The story you&apos;re looking for doesn&apos;t exist or was unpublished.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="rounded-full bg-accent px-6 py-3 font-display font-bold text-white">
            Back home
          </Link>
          <Link href="/search" className="rounded-full border border-line px-6 py-3 font-display font-bold">
            Search stories
          </Link>
        </div>
      </div>
    </div>
  );
}
