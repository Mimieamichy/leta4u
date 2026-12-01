"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Disc3,
  Images,
  LogOut,
  Settings,
  Users,
} from "lucide-react";
import { useDemo } from "@/components/DemoProvider";
import { useAuth } from "@/components/AuthProvider";
import { SignOutConfirmModal } from "@/components/auth/SignOutConfirmModal";

const NAV_ITEMS = [
  { href: "/journal", label: "My Journals", icon: BookOpen },
  { href: "/shared", label: "Shared With Me", icon: Users },
  { href: "/photos", label: "Photos", icon: Images },
  { href: "/voice-notes", label: "Voice Notes", icon: Disc3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

const MOBILE_NAV_ITEMS = NAV_ITEMS;

export function AppShell({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, users, switchUser } = useDemo();
  const { user: authUser, isSupabaseAuth, signOut } = useAuth();
  const [signOutOpen, setSignOutOpen] = useState(false);
  const isAuthenticated = isSupabaseAuth && Boolean(authUser);

  const authDisplayName =
    (authUser?.user_metadata?.full_name as string | undefined) ||
    (authUser?.user_metadata?.name as string | undefined) ||
    authUser?.email?.split("@")[0] ||
    "Member";

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-dvh flex flex-col md:flex-row bg-[#F0E5DB] text-[#474329]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-[#474329] focus:px-4 focus:py-2 focus:text-sm focus:text-[#F0E5DB]"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 border-r border-[#474329]/10 bg-[#E6D9CC]/70 px-5 py-6 justify-between">
        <div>
          <div className="flex items-center justify-between px-2">
            <Link
              href={isAuthenticated ? "/journal" : "/"}
              className="font-serif italic text-3xl text-[#474329] tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#474329] rounded"
            >
              leta4u
            </Link>
            {!isAuthenticated ? (
              <span className="rounded-full bg-[#474329]/8 px-2.5 py-1 text-[11px] font-medium text-[#595438]">
                Demo
              </span>
            ) : null}
          </div>

          <nav aria-label="Main navigation" className="mt-8 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 min-h-[44px] px-3.5 rounded-xl text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329] ${
                    active
                      ? "bg-[#474329] text-[#F0E5DB] font-medium shadow-sm border-l-4 border-[#FC75B4]"
                      : "text-[#595438] hover:bg-[#474329]/8 hover:text-[#474329]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Account / Demo user switcher */}
        <div className="space-y-3 pt-6 border-t border-[#474329]/10">
          {isAuthenticated && authUser ? (
            <div className="rounded-xl bg-[#F0E5DB] border border-[#474329]/10 p-3.5 space-y-3">
              <div>
                <p className="text-sm font-medium text-[#474329] truncate">
                  {authDisplayName}
                </p>
                <p className="text-xs text-[#6E694C] truncate">
                  {authUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSignOutOpen(true)}
                className="w-full flex items-center justify-center gap-2 min-h-[42px] rounded-full bg-[#FC75B4] px-4 text-xs font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-[#F0E5DB] border border-[#474329]/10 p-3">
              <p className="text-[11px] uppercase tracking-wider text-[#6E694C] font-medium">
                Demo View
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {users.map((user) => {
                  const selected = user.id === currentUser.id;
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => switchUser(user.id)}
                      aria-pressed={selected}
                      className={`min-h-[38px] rounded-lg px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329] ${
                        selected
                          ? "bg-[#474329] text-[#F0E5DB]"
                          : "bg-[#E6D9CC] text-[#595438] hover:bg-[#474329]/10"
                      }`}
                    >
                      {user.displayName}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-[#6E694C] leading-snug">
                Local browser preview · switch users to verify private journal
                isolation.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 bg-[#F0E5DB]/90 backdrop-blur-md border-b border-[#474329]/10 px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href={isAuthenticated ? "/journal" : "/"}
            className="font-serif italic text-2xl text-[#474329] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329] rounded"
          >
            leta4u
          </Link>
          {!isAuthenticated ? (
            <span className="rounded-full bg-[#474329]/8 px-2 py-0.5 text-[10px] font-medium text-[#595438]">
              Demo
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => setSignOutOpen(true)}
              aria-label="Sign out"
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#FC75B4] px-3.5 text-xs font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                const next = users.find((u) => u.id !== currentUser.id);
                if (next) switchUser(next.id);
              }}
              aria-label={`Viewing as ${currentUser.displayName}. Tap to switch demo user.`}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-[#E6D9CC] border border-[#474329]/12 px-3 text-xs font-medium text-[#474329] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#474329] text-[#F0E5DB] text-[10px]">
                {currentUser.initials}
              </span>
              <span>{currentUser.displayName}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1 md:pl-64 lg:pl-72 pb-24 md:pb-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-8 pt-6 sm:pt-10">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-[#474329]/10">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#474329] tracking-tight">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-1.5 text-sm sm:text-base text-[#6E694C] max-w-2xl">
                  {subtitle}
                </p>
              ) : null}
            </div>
            {action ? <div className="shrink-0">{action}</div> : null}
          </div>

          <div className="mt-6 sm:mt-8">{children}</div>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F0E5DB]/95 backdrop-blur-md border-t border-[#474329]/10 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <ul className="grid grid-cols-5 gap-1">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329] ${
                    active
                      ? "text-[#474329] font-semibold bg-[#474329]/8"
                      : "text-[#6E694C] hover:text-[#474329]"
                  }`}
                >
                  <Icon className="h-4 w-4 mb-0.5" aria-hidden="true" />
                  <span className="truncate max-w-full px-1">
                    {item.label === "My Journals"
                      ? "Journals"
                      : item.label === "Shared With Me"
                        ? "Shared"
                        : item.label === "Voice Notes"
                          ? "Voices"
                          : item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <SignOutConfirmModal
        open={signOutOpen}
        onCancel={() => setSignOutOpen(false)}
        onConfirm={async () => {
          setSignOutOpen(false);
          await signOut();
          router.push("/");
          router.refresh();
        }}
      />
    </div>
  );
}
