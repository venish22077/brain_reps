import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { BrainRepsLogo } from "./brainreps-logo";
import { FooterNewsletter } from "./footer-newsletter";

const exploreLinks = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "All Courses" },
  { href: "/pricing", label: "Pricing & Plans" },
  { href: "/courses?sort=popular", label: "Most Popular" },
  { href: "/courses?sort=newest", label: "Newest Releases" },
  { href: "/my-courses", label: "My Courses" },
];

const trackLinks = [
  { href: "/courses?category=data-ai-engineering", label: "Data & AI Engineering" },
  { href: "/courses?category=software-engineering", label: "Software Engineering" },
  { href: "/courses?category=cloud-devops", label: "Cloud & DevOps" },
  { href: "/courses?category=product-management", label: "Product Management" },
  { href: "/courses?category=business-finance-analytics", label: "Business & Finance Analytics" },
];

const accountLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/login", label: "Sign In" },
  { href: "/register", label: "Create Account" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#faq", label: "FAQ" },
];

export function Footer() {
  return (
    <footer className="mt-8 border-t border-stone-800 bg-stone-950 text-stone-300">
      <div className="mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand + Newsletter */}
          <div className="lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              <BrainRepsLogo size="md" className="ring-white/15" />
              <div className="leading-tight">
                <span className="block text-base font-bold tracking-tight">BrainReps</span>
                <span className="block text-[11px] font-medium text-stone-400">
                  Career Upskilling
                </span>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-stone-400">
              Focused, practitioner-led upskilling programs built for graduates ready to move into
              high-impact engineering, data, cloud, product, and analytics roles.
            </p>

            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-300">
                Stay updated on new tracks
              </p>
              <FooterNewsletter />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-stone-400">
              <a
                href="mailto:info@brainreps.com"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-amber-300"
              >
                <Mail className="h-3.5 w-3.5 text-orange-400" />
                info@brainreps.com
              </a>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-orange-400" />
                Remote-first learning
              </span>
            </div>
          </div>

          {/* Explore */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {exploreLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-stone-400 transition-colors hover:text-amber-300"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Career Tracks */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Career Tracks
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {trackLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-stone-400 transition-colors hover:text-amber-300"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account & Help */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Account &amp; Help
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {accountLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-stone-400 transition-colors hover:text-amber-300"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-8 flex flex-col gap-3 border-t border-stone-800 pt-5 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} BrainReps. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy" className="transition-colors hover:text-stone-300">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-stone-300">
              Terms &amp; Conditions
            </Link>
            <Link href="/courses" className="transition-colors hover:text-stone-300">
              Catalog
            </Link>
            <Link href="/#faq" className="transition-colors hover:text-stone-300">
              FAQ
            </Link>
            <Link href="/login" className="transition-colors hover:text-stone-300">
              Sign In
            </Link>
            <Link href="/register" className="transition-colors hover:text-stone-300">
              Register
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
