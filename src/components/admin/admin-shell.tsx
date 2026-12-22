"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Newspaper,
  Image as ImageIcon,
  FolderTree,
  Tags,
  Users,
  Home,
  Mail,
  Inbox,
  Settings,
  ScrollText,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Zap,
  StickyNote,
  AtSign,
  Gamepad2,
  CalendarDays,
  Video as VideoIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ShellUser {
  name: string;
  email: string;
  roleLabel: string;
  isAdmin: boolean;
}

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, perm: "all" },
  { href: "/admin/articles", label: "Articles", icon: Newspaper, perm: "all" },
  { href: "/admin/microblogs", label: "Quick Reads", icon: StickyNote, perm: "all" },
  { href: "/admin/quizzes", label: "Playground", icon: Gamepad2, perm: "all" },
  { href: "/admin/events", label: "Events", icon: CalendarDays, perm: "all" },
  { href: "/admin/videos", label: "Videos", icon: VideoIcon, perm: "all" },
  { href: "/admin/media", label: "Media", icon: ImageIcon, perm: "all" },
  { href: "/admin/social", label: "Social", icon: AtSign, perm: "all" },
  { href: "/admin/homepage", label: "Homepage", icon: Home, perm: "homepage" },
  { href: "/admin/categories", label: "Categories", icon: FolderTree, perm: "admin" },
  { href: "/admin/tags", label: "Tags", icon: Tags, perm: "admin" },
  { href: "/admin/authors", label: "Authors", icon: Users, perm: "admin" },
  { href: "/admin/newsletter", label: "Newsletter", icon: Mail, perm: "admin" },
  { href: "/admin/inbox", label: "Inbox", icon: Inbox, perm: "admin" },
  { href: "/admin/users", label: "Users", icon: Users, perm: "super" },
  { href: "/admin/settings", label: "Settings", icon: Settings, perm: "super" },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText, perm: "admin" },
] as const;

export function AdminShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visible = NAV.filter((item) => {
    if (item.perm === "all") return true;
    if (item.perm === "admin") return user.isAdmin;
    if (item.perm === "super") return user.isAdmin; // server pages double-check super admin
    if (item.perm === "homepage") return true; // editors can manage homepage
    return true;
  });

  async function logout() {
    // NextAuth v5 beta's client signOut() mishandles CSRF — call the endpoint directly
    // with a fresh CSRF token, then navigate (its Set-Cookie clears both cookie prefixes)
    try {
      const csrf = await fetch("/api/auth/csrf").then((r) => r.json());
      await fetch("/api/auth/signout", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ csrfToken: csrf.csrfToken, json: "true" }),
      });
    } finally {
      window.location.href = "/admin/login";
    }
  }

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col bg-night text-night-text lg:flex">
        <Brand />
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4 scroll-slim" aria-label="Admin navigation">
          {visible.map((item) => {
            const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                  active ? "bg-accent text-white" : "text-night-text/70 hover:bg-white/10 hover:text-white",
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <Link
            href="/"
            target="_blank"
            className="mb-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-night-text/60 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" /> View public site
          </Link>
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-purple font-heavy text-sm text-white">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-[11px] text-night-text/50">{user.roleLabel}</p>
            </div>
            <button
              onClick={logout}
              aria-label="Log out"
              className="grid h-8 w-8 place-items-center rounded-lg text-night-text/60 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile topbar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-night px-4 text-night-text lg:hidden">
        <Brand compact />
        <div className="flex items-center gap-2">
          <button
            onClick={logout}
            aria-label="Log out"
            className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
          </button>
          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 lg:hidden">
          <button className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} aria-label="Close menu" />
          <nav className="absolute inset-x-3 top-16 space-y-1 rounded-2xl bg-night p-3 text-night-text shadow-2xl">
            {visible.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold",
                  pathname === item.href ? "bg-accent text-white" : "text-night-text/80",
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 lg:pl-60">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-20 sm:px-6 lg:pt-8">{children}</div>
      </div>
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/admin" className={cn("flex items-center gap-2", compact ? "" : "px-5 pt-5")}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-purple font-heavy text-sm text-white">
        <Zap className="h-4 w-4" />
      </span>
      <span className="font-heavy tracking-tight">
        BUZZROOM <span className="text-lime">STUDIO</span>
      </span>
    </Link>
  );
}
