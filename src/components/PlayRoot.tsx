"use client";

import { useGame } from "@/lib/store";
import Register from "./Register";
import Shell from "./game/Shell";
import { Toaster } from "./ui";

export default function PlayRoot() {
  const { state, hydrated } = useGame();
  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="font-display text-2xl text-lime animate-pulse">Loading city…</div>
      </div>
    );
  }
  if (!state) {
    return (
      <>
        <Register />
        <Toaster />
      </>
    );
  }
  return <Shell />;
}
