"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  Compass,
  CreditCard,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { BrainRepsLogo } from "./brainreps-logo";
import { UserAvatar } from "./user-avatar";
import { SignOutDialog } from "./sign-out-dialog";
import { useAuth } from "./auth-provider";
import { Navbar } from "./navbar";
import { ProfileCompletionBanner } from "./profile-completion-banner";
import { Footer } from "./footer";
import { DebouncedSearchBar } from "./debounced-search-bar";
import { cn } from "@/lib/utils";

const sidebarLinks = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/my-courses", label: "My Courses", icon: BookOpen },
  { href: "/courses", label: "Explore Courses", icon: Compass },
  { href: "/pricing", label: "Pricing", icon: CreditCard },
];

const SIDEBAR_STORAGE_KEY = "brainreps:sidebar-collapsed";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, enrolledCount, isLoading, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1") {
        setSidebarCollapsed(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleDesktopSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleLogout = async () => {
    setIsSigningOut(true);
    try {
      await logout();
      setConfirmSignOut(false);
      setDrawerOpen(false);
      if (pathname !== "/") {
        router.push("/");
      }
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  const isAuthRoute = pathname === "/login" || pathname === "/register";
  // Industry standard: full marketing footer only on public discovery pages (logged out),
  // never on auth screens or inside authenticated app/dashboard workspace views.
  const showPublicFooter =
    pathname === "/" ||
    pathname === "/courses" ||
    pathname.startsWith("/courses/") ||
    pathname === "/pricing" ||
    pathname === "/privacy" ||
    pathname === "/terms";

  // Logged-out view keeps the classic top navbar layout
  if (isLoading || !user) {
    return (
      <div
        className={cn(
          "flex flex-col",
          isAuthRoute ? "h-dvh overflow-hidden" : "min-h-screen"
        )}
      >
        <Navbar />
        <ProfileCompletionBanner />
        <main className={cn("min-h-0 flex-1", isAuthRoute && "overflow-hidden")}>
          {children}
        </main>
        {showPublicFooter && <Footer />}
      </div>
    );
  }

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand */}
      <div
        className={cn(
          "flex h-16 items-center border-b border-stone-200/80 transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          collapsed ? "justify-center px-2" : "justify-between px-5"
        )}
      >
        <Link
          href="/"
          onClick={() => setDrawerOpen(false)}
          title="BrainReps"
          aria-label="BrainReps Home"
          className="flex items-center gap-2.5 text-stone-900 transition-opacity hover:opacity-85"
        >
          <BrainRepsLogo size="md" />
          {!collapsed && (
            <span className="whitespace-nowrap text-base font-bold tracking-tight">
              BrainReps
            </span>
          )}
        </Link>

        {!collapsed && (
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* User Card */}
      <div
        className={cn(
          "border-b border-stone-100 transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          collapsed ? "p-2.5" : "p-4"
        )}
      >
        <Link
          href="/profile"
          onClick={() => setDrawerOpen(false)}
          title={`${user.name} — Profile`}
          aria-label={`${user.name} profile`}
          className={cn(
            "flex items-center rounded-xl bg-orange-50/75 ring-1 ring-orange-200/70 transition-colors hover:bg-orange-100/75 hover:ring-orange-300",
            collapsed ? "justify-center p-1.5" : "gap-3 p-3"
          )}
        >
          <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="md" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-stone-900">{user.name}</p>
              <p className="truncate text-xs text-stone-600">
                {user.authProvider === "guest" ? "Guest Session" : user.major}
              </p>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation Links */}
      <nav
        className={cn("flex-1 space-y-1", collapsed ? "p-2.5" : "p-3")}
        aria-label="Dashboard navigation"
      >
        {sidebarLinks.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              title={item.label}
              aria-label={item.label}
              className={cn(
                "relative flex items-center rounded-xl text-sm font-semibold transition-colors",
                collapsed ? "justify-center p-2.5" : "justify-between px-3.5 py-2.5",
                active
                  ? "bg-orange-600 text-white shadow-sm"
                  : "text-stone-600 hover:bg-orange-50 hover:text-orange-700"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
              </span>
              {item.href === "/my-courses" && enrolledCount > 0 && (
                <span
                  className={cn(
                    "inline-flex items-center justify-center rounded-full font-bold",
                    collapsed
                      ? "absolute -right-0.5 -top-0.5 h-4 min-w-4 px-1 text-[10px]"
                      : "h-5 min-w-5 px-1.5 text-[11px]",
                    active
                      ? collapsed
                        ? "bg-stone-900 text-white ring-2 ring-white"
                        : "bg-white/25 text-white"
                      : "bg-orange-600 text-white"
                  )}
                >
                  {enrolledCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Sign Out (icon only) */}
      <div
        className={cn(
          "border-t border-stone-200/80",
          collapsed ? "p-2.5" : "p-3"
        )}
      >
        <button
          type="button"
          onClick={() => setConfirmSignOut(true)}
          title="Sign out"
          aria-label="Sign out"
          className={cn(
            "flex w-full items-center rounded-xl text-stone-600 transition-colors hover:bg-rose-50 hover:text-rose-700",
            collapsed ? "justify-center p-2.5" : "justify-start px-3.5 py-2.5"
          )}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        "flex bg-[var(--surface-muted)]",
        isAuthRoute ? "h-dvh overflow-hidden" : "min-h-screen"
      )}
    >
      {/* Desktop Sticky Left Sidebar (full w-64 or icon-only rail w-[72px]) */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 overflow-hidden border-r border-stone-200/90 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:block",
          sidebarCollapsed ? "w-[72px]" : "w-64"
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Slide-In Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-stone-950/40 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-stone-200 shadow-2xl lg:hidden"
            >
              {renderSidebarContent(false)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Top Bar for Search & Mobile Menu */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-stone-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open sidebar navigation"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={toggleDesktopSidebar}
              aria-label={sidebarCollapsed ? "Expand sidebar panel" : "Collapse sidebar panel"}
              aria-expanded={!sidebarCollapsed}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition-colors hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 lg:inline-flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <div className="flex min-w-0 flex-1 justify-start">
              <div className="w-full min-w-0 max-w-full sm:max-w-sm lg:ml-4 lg:max-w-[28rem]">
                <DebouncedSearchBar />
              </div>
            </div>
          </div>
        </header>

        <ProfileCompletionBanner />
        <main className="flex-1 pb-8">{children}</main>
      </div>

      <SignOutDialog
        open={confirmSignOut}
        isSigningOut={isSigningOut}
        onCancel={() => setConfirmSignOut(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
}
