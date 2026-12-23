import { redirect } from "next/navigation";
import { getServerSessionUser } from "@/server/session-rsc";
import { ProfileEditor } from "@/components/profile-editor";
import { HeroStaggerItem, MaskedHeadline } from "@/components/motion-primitives";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getServerSessionUser();
  if (!user) {
    redirect("/login?next=/profile");
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-6">
        <MaskedHeadline
          text="Your Profile"
          className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl"
          delay={0.04}
        />
        <HeroStaggerItem delay={0.14}>
          <p className="mt-2 text-sm text-stone-600 sm:text-base">
            Update your display name, profile picture, target career track, and bio.
          </p>
        </HeroStaggerItem>
      </div>

      <ProfileEditor initialUser={user} />
    </div>
  );
}
