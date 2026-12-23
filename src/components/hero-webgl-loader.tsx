"use client";

import dynamic from "next/dynamic";

const HeroWebglScene = dynamic(() => import("./hero-webgl-scene"), {
  ssr: false,
  loading: () => null,
});

export function HeroWebglLoader() {
  return <HeroWebglScene />;
}
