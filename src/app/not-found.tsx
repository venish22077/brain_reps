import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import {
  HeroStaggerItem,
  MagneticWrap,
  MaskedHeadline,
} from "@/components/motion-primitives";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-3 py-16 text-center">
      <HeroStaggerItem delay={0.02}>
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 shadow-sm ring-1 ring-orange-200/70">
          <Compass className="h-7 w-7" />
        </span>
      </HeroStaggerItem>
      <MaskedHeadline
        text="Page or course not found"
        className="mt-5 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl"
        delay={0.08}
      />
      <HeroStaggerItem delay={0.24}>
        <p className="mt-2 text-sm text-stone-600">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>
      </HeroStaggerItem>
      <HeroStaggerItem delay={0.34} className="mt-6">
        <MagneticWrap>
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse All Courses
          </Link>
        </MagneticWrap>
      </HeroStaggerItem>
    </div>
  );
}
