"use client";

import Leaderboard from "@/components/Leaderboard";
import { useGame } from "@/lib/store";

export default function LeaderboardTab() {
  const { state } = useGame();
  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-extrabold uppercase tracking-[0.25em] text-gold">🤝 Connection · compete with your university</div>
        <h1 className="font-display text-2xl text-sky sm:text-3xl">The Arena</h1>
        <p className="text-sm text-cream/70">Rankings update after every quarter. Score = Financial × 50% + ESG × 50%.</p>
      </div>
      <Leaderboard state={state} />
    </div>
  );
}
