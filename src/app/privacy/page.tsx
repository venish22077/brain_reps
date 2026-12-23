import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy — BrainReps",
};

export default function PrivacyPolicyPage() {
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
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs font-medium text-stone-500">
          Effective Date: December 23, 2026
        </p>

        <div className="mt-6 space-y-5 text-sm leading-7 text-stone-600">
          <section>
            <h2 className="text-base font-bold text-stone-900">1. Information We Collect</h2>
            <p className="mt-1">
              When you register or sign in to BrainReps (including via Email/Password, Google
              Sign-In, or Guest Mode), we collect the account details you provide such as your
              name, email address, target career track, optional profile photo, headline, bio, and
              course enrollments.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-stone-900">2. How We Use Your Data</h2>
            <p className="mt-1">
              Your data is used to authenticate sessions securely via `HttpOnly` cookies,
              personalize course recommendations, track enrolled programs, and maintain your learner
              profile. Client-side preferences such as recent search queries and module progress
              checklists are stored locally in your browser.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-stone-900">3. Storage &amp; Security</h2>
            <p className="mt-1">
              Account, session, and enrollment records are persisted in encrypted PostgreSQL
              storage, and authentication tokens are verified cryptographically via Firebase Auth. We
              never sell your personal data to third parties.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-stone-900">4. Contact Us</h2>
            <p className="mt-1">
              For privacy inquiries or account deletion requests, reach us at{" "}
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
