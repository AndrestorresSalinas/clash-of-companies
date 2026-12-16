"use client";

import dynamic from "next/dynamic";
import type { Base3DProps } from "./Base3D";

const Base3D = dynamic(() => import("./Base3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full animate-pulse items-center justify-center rounded-3xl island-sky font-display text-lg text-white text-outline">
      Building your campus…
    </div>
  ),
});

/** 3D company campus (client-only). */
export default function Base(props: Base3DProps) {
  return <Base3D {...props} />;
}

export { AREA_SLOT, visualFromScores, structuresFromScore, type BaseSlot, type Marker } from "./shared";
