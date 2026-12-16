"use client";

import { ArrowLeft, Gamepad2 } from "lucide-react";
import Link from "next/link";
import { useGame } from "@/lib/store";
import { Logo } from "./Landing";
import Leaderboard from "./Leaderboard";
import { Button } from "./ui";

export default function PublicLeaderboard() {
  const { state, hydrated } = useGame();
  return (
    <main className="min-h-screen">
      <div className="sunburst fixed inset-0 opacity-60" />
      <div className="relative mx-auto max-w-5xl px-4 py-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1 text-sm text-cream/70 hover:text-lime"><ArrowLeft size={16} /> <Logo size="sm" /></Link>
          <Button href="/play" size="sm"><Gamepad2 size={14} /> {state ? "Continue" : "Play now"}</Button>
        </div>
        <h1 className="mt-6 font-display text-4xl text-lime text-outline sm:text-6xl">The Arena</h1>
        <p className="mb-5 text-cream/75">Live standings. Financial × 50% + ESG × 50%. Real players are saved to the game database; simulated demo competitors are marked SIM.</p>
        {hydrated && <Leaderboard state={state} />}
      </div>
    </main>
  );
}
