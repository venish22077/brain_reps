"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, LogOut, Menu, User, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "./auth-provider";
import { DebouncedSearchBar } from "./debounced-search-bar";
import { BrainRepsLogo } from "./brainreps-logo";
import { UserAvatar } from "./user-avatar";
import { SignOutDialog } from "./sign-out-dialog";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Explore Courses" },
  { href: "/pricing", label: "Pricing" },
  { href: "/my-courses", label: "My Courses" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, enrolledCount, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);

  const visibleNavItems = navItems.filter((item) => item.href !== "/my-courses" || Boolean(user));

  const handleLogout = async () => {
    setIsSigningOut(true);
    try {
      await logout();
      setConfirmSignOut(false);
      setMobileOpen(false);
      if (pathname !== "/") {
        router.push("/");
      }
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-6 lg:px-8">
        {/* Left group: Brand + Search */}
        <div className="flex min-w-0 flex-1 items-center gap-5 lg:gap-6">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-stone-900 transition-opacity hover:opacity-85"
          >
            <BrainRepsLogo size="md" />
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight">BrainReps</span>
              <span className="hidden text-[11px] font-medium text-stone-500 sm:block">
                Career Upskilling
              </span>
            </div>
          </Link>

          <div
            className={cn(
              "hidden min-w-0 flex-1 transition-[max-width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:block",
              searchExpanded ? "max-w-[28rem]" : "max-w-[16rem]"
            )}
          >
            <DebouncedSearchBar onExpandedChange={setSearchExpanded} />
          </div>
        </div>

        {/* Right group: Navigation links + Divider + Auth/Account actions */}
        <div className="hidden shrink-0 items-center whitespace-nowrap md:flex">
          <nav className="flex items-center gap-1" aria-label="Main navigation">
            {visibleNavItems.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-orange-50 text-orange-700"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  )}
                >
                  {item.label}
                  {item.href === "/my-courses" && enrolledCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-600 px-1.5 text-[11px] font-semibold text-white">
                      {enrolledCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <span className="mx-3 h-5 w-px bg-stone-200" aria-hidden="true" />

          <div className="flex items-center gap-2">
            {isLoading ? (
              <div className="h-9 w-24 animate-pulse rounded-lg bg-stone-100" />
            ) : user ? (
              <>
                <Link
                  href="/my-courses"
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100"
                >
                  <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="sm" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmSignOut(true)}
                  title="Sign out"
                  aria-label="Sign out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition-colors hover:border-stone-300 hover:bg-stone-100 hover:text-stone-900"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-orange-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700"
                >
                  <User className="h-4 w-4" />
                  Register
                </Link>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-stone-200 text-stone-700 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-stone-200 bg-white px-4 pb-4 pt-3 md:hidden">
          <DebouncedSearchBar
            className="mb-3"
            expandInline
            onNavigate={() => setMobileOpen(false)}
          />
          <nav className="flex flex-col gap-1">
            {visibleNavItems.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium",
                    active
                      ? "bg-orange-50 text-orange-700"
                      : "text-stone-700 hover:bg-stone-100"
                  )}
                >
                  <span className="flex items-center gap-2">
                    {item.href === "/my-courses" && <BookOpen className="h-4 w-4" />}
                    {item.label}
                  </span>
                  {item.href === "/my-courses" && enrolledCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-600 px-1.5 text-[11px] font-semibold text-white">
                      {enrolledCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 border-t border-stone-100 pt-3">
            {user ? (
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-stone-900">{user.name}</p>
                  <p className="truncate text-xs text-stone-500">{user.major}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmSignOut(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <User className="h-4 w-4" />
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
      <SignOutDialog
        open={confirmSignOut}
        isSigningOut={isSigningOut}
        onCancel={() => setConfirmSignOut(false)}
        onConfirm={handleLogout}
      />
    </header>
  );
}
