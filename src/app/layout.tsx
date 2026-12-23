import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { MotionRoot } from "@/components/motion-primitives";
import { LenisScrollProvider } from "@/components/lenis-scroll-provider";
import { ScrollProgressBar } from "@/components/scroll-progress-bar";

export const metadata: Metadata = {
  title: "BrainReps — Career Upskilling for Graduates",
  description:
    "Industry-focused upskilling courses for graduates advancing into Data & AI, Software Engineering, Cloud & DevOps, Product Management, and Finance Analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <MotionRoot>
          <LenisScrollProvider>
            <ScrollProgressBar />
            <AuthProvider>
              <AppShell>{children}</AppShell>
            </AuthProvider>
          </LenisScrollProvider>
        </MotionRoot>
      </body>
    </html>
  );
}
