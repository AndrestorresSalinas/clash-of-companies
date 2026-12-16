"use client";

import { ExternalLink, Gift } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { CAMPAIGN, PILLARS, PRIZE, prizeZone } from "@/engine/campaign";
import { buildLeaderboard } from "@/engine/game";
import { useGame, useRemoteEntries } from "@/lib/store";

/** The campaign call to action: one message, three benefits, prize status, and the real way to join. */
export default function JoinIsepCard({ compact = false }: { compact?: boolean }) {
  const { state } = useGame();
  const { entries } = useRemoteEntries();
  const board = useMemo(() => buildLeaderboard(state, entries), [state, entries]);
  const zone = useMemo(() => prizeZone(board), [board]);
  const me = board.find((e) => e.isPlayer);
  const pos = me ? zone.get(me.id) : undefined;

  return (
    <section className="overflow-hidden rounded-3xl bg-cream text-midnight shadow-[0_6px_0_0_#3f8f0c]">
      <div className="p-5 sm:p-6">
        <div className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-purple">Take it beyond the game</div>
        <h2 className="mt-1 font-display text-3xl leading-tight">{CAMPAIGN.message}</h2>
        <p className="font-display text-xl text-[#3f8f0c]">{CAMPAIGN.promise}</p>
        {!compact && (
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {PILLARS.map((p) => (
              <div key={p.id} className="rounded-2xl bg-midnight/5 p-3">
                <div className="font-display text-lg" style={{ color: p.color, WebkitTextStroke: "0.6px #0E1A2B" }}>{p.icon} {p.title}</div>
                <p className="text-xs font-semibold text-midnight/75">{p.feel}</p>
              </div>
            ))}
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={CAMPAIGN.joinUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-2xl bg-lime px-5 py-3 font-display uppercase text-midnight shadow-[0_5px_0_0_#3f8f0c] transition hover:brightness-110 active:translate-y-[5px] active:shadow-none">
            Join ISEP as a student <ExternalLink size={16} />
          </a>
          <Link href="/join" className="inline-flex items-center rounded-2xl bg-midnight px-5 py-3 font-display uppercase text-cream shadow-[0_5px_0_0_#000] active:translate-y-[5px] active:shadow-none">
            All benefits & fees
          </Link>
        </div>
      </div>
      <div className="flex items-center gap-3 bg-gradient-to-r from-gold to-orange px-5 py-3 text-sm font-bold">
        <Gift size={20} className="shrink-0" />
        {pos
          ? <span>You&apos;re #{pos} in the prize zone. The top {PRIZE.winners} at season close win {PRIZE.reward}.</span>
          : <span>The top {PRIZE.winners} real players at season close win {PRIZE.reward}. <Link href="/join#competition" className="underline">Rules</Link></span>}
      </div>
    </section>
  );
}
