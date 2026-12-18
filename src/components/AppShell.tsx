"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRightLeft,
  Award,
  BadgeIndianRupee,
  Bell,
  Bot,
  Briefcase,
  Building2,
  ClipboardList,
  Coins,
  Compass,
  Dna,
  FileText,
  Flame,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PieChart,
  Plus,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { LaunchLoopLogo } from "@/components/LaunchLoopLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { createClient } from "@/lib/supabase/client";
import { cn, safeInitials } from "@/lib/utils";
import type { Profile, Project } from "@/types/launchloop";

export function AppShell({
  profile,
  activeProject,
  unreadNotifications = 0,
  children,
}: {
  profile: Profile | null;
  activeProject?: Project | null;
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/discover", label: "Discover", icon: Search },
    { href: "/projects", label: "Projects & Teams", icon: Briefcase },
    { href: "/startup-engine", label: "AI Startup Engine", icon: Flame },
    { href: "/journey", label: "Startup Journey", icon: Compass },
    { href: "/registration", label: "Registration", icon: Building2 },
    { href: "/skillproof", label: "SkillProof", icon: Award },
    { href: "/profile", label: "Individual DNA", icon: Dna },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/notifications", label: "Notifications", icon: Bell, badge: unreadNotifications },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  if (profile?.primary_role === "admin" || profile?.verified_roles?.includes("admin")) {
    navItems.push({ href: "/admin", label: "Admin", icon: Shield });
  }

  const capitalNavItems = [
    { href: "/capital?tab=discover", label: "Discover Businesses", icon: Landmark },
    { href: "/capital?tab=high_tier", label: "High-Tier Investment", icon: BadgeIndianRupee },
    { href: "/capital?tab=community", label: "Community Investment", icon: Users },
    { href: "/capital?tab=equity", label: "Equity Opportunities", icon: PieChart },
    { href: "/capital?tab=profit_sharing", label: "Profit-Sharing Opportunities", icon: Coins },
    { href: "/capital?tab=my_investments", label: "My Investments", icon: ShieldCheck },
    { href: "/capital?tab=ownership", label: "Ownership Records", icon: ArrowRightLeft },
  ];

  const formationNavItems = [
    { href: "/formation?tab=start", label: "Start a Business", icon: Plus },
    { href: "/formation?tab=assistant", label: "AI Registration Assistant", icon: Bot },
    { href: "/formation?tab=documents", label: "Document Centre", icon: FileText },
    { href: "/formation?tab=tracker", label: "Application Tracker", icon: ClipboardList },
    { href: "/formation?tab=compliance", label: "Compliance Dashboard", icon: ShieldCheck },
  ];

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/auth/login");
    router.refresh();
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/discover?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/discover");
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center justify-between px-2">
          <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
            <LaunchLoopLogo size="md" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1 text-[var(--text-secondary)] lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-[var(--bg-surface-hover)] text-[var(--text-primary)] border border-[var(--border-emerald)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon size={17} className={active ? "text-emerald-400" : ""} />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-[#03140d]">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}

          <div className="pt-4 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            LaunchLoop Capital
          </div>
          {capitalNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition",
                  pathname.startsWith("/capital")
                    ? "text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
                )}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-4 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            Business Formation
          </div>
          {formationNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition",
                  pathname.startsWith("/formation")
                    ? "text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
                )}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 pt-4">
        {activeProject ? (
          <Link
            href={`/projects/${activeProject.id}`}
            className="block rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 transition hover:border-[var(--border-emerald)]"
          >
            <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {activeProject.title}
            </div>
            <div className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
              {activeProject.stage} · {activeProject.industry}
            </div>
            <span className="mt-2 inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              Trust {activeProject.trust_score}
            </span>
          </Link>
        ) : (
          <Link
            href="/startup-engine"
            className="block rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 transition hover:border-[var(--border-emerald)]"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Sparkles size={14} />
              <span>AI Startup Engine</span>
            </div>
            <div className="mt-1 text-xs text-[var(--text-secondary)]">
              Run ANGEL, JUDGE &amp; GUIDE on your idea
            </div>
          </Link>
        )}

        {profile && (
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-elevated)] hover:text-rose-300"
          >
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-xl lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-4 py-3 backdrop-blur-xl md:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] lg:hidden"
                aria-label="Open menu"
              >
                <Menu size={18} />
              </button>

              <form onSubmit={handleSearch} className="relative flex-1 max-w-xl">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search startups, students, mentors, investors, skills..."
                  className="ll-input w-full rounded-full py-2 pl-10 pr-4 text-sm"
                />
              </form>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                href="/notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] transition hover:border-[var(--border-emerald)] hover:text-[var(--text-primary)]"
                aria-label="Notifications"
              >
                <Bell size={16} />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400" />
                )}
              </Link>
              <ThemeToggle />
              <Link
                href="/profile"
                className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--border-emerald)] bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300"
                title={profile?.full_name || profile?.email || "Profile"}
              >
                <span>{safeInitials(profile?.full_name || profile?.email)}</span>
                {profile?.primary_role && (
                  <span className="hidden capitalize text-[var(--text-secondary)] sm:inline">
                    · {profile.primary_role}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
