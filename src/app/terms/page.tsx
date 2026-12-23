import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Terms & Conditions — BrainReps",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 hover:text-orange-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <div className="mt-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="text-xs font-bold uppercase tracking-wider text-orange-600">Legal</p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-stone-900">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-xs font-medium text-stone-500">
          Effective Date: December 23, 2026
        </p>

        <div className="mt-6 space-y-5 text-sm leading-7 text-stone-600">
          <section>
            <h2 className="text-base font-bold text-stone-900">1. Acceptance of Terms</h2>
            <p className="mt-1">
              By creating an account or browsing BrainReps, you agree to comply with these Terms
              &amp; Conditions and our{" "}
              <Link href="/privacy" className="font-semibold text-orange-600 hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-stone-900">2. Learner Accounts</h2>
            <p className="mt-1">
              You are responsible for maintaining accurate account information and keeping your
              sign-in credentials secure. Guest sessions are temporary and intended for evaluation
              before full registration.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-stone-900">3. Course Content &amp; Usage</h2>
            <p className="mt-1">
              All BrainReps syllabi, track materials, and course descriptions are provided for
              personal career upskilling and may not be redistributed or resold without written
              permission.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-stone-900">4. Questions</h2>
            <p className="mt-1">
              If you have questions about these terms, contact us at{" "}
              <a
                href="mailto:info@brainreps.com"
                className="font-semibold text-orange-600 hover:underline"
              >
                info@brainreps.com
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
