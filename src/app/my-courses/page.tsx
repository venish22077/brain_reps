import { MyCoursesView } from "@/components/my-courses-view";
import { HeroStaggerItem, MaskedHeadline } from "@/components/motion-primitives";

export const dynamic = "force-dynamic";

export default function MyCoursesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <MaskedHeadline
          text="My Courses"
          className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl"
          delay={0.04}
        />
        <HeroStaggerItem delay={0.16}>
          <p className="mt-2 text-sm text-stone-600 sm:text-base">
            Keep track of the courses you&apos;ve enrolled in and revisit their syllabi anytime.
          </p>
        </HeroStaggerItem>
      </div>

      <MyCoursesView />
    </div>
  );
}
