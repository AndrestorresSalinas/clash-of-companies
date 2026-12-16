"use client";

import { ACHIEVEMENTS } from "@/engine/achievements";
import { CHALLENGES, challengeProgress, ISEP_MEMBERSHIP_THRESHOLD } from "@/engine/challenges";
import { useGame } from "@/lib/store";
import { Bar, Panel } from "../../ui";

export default function Challenges() {
  const { state } = useGame();
  if (!state) return null;
  const done = state.completedChallenges.length;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl text-orange sm:text-3xl">Weekly challenges</h1>
        <p className="text-sm text-cream/70">
          Sustainability business challenges checked automatically at the end of every quarter. Rewards pay out instantly.
          Complete <b className="text-lime">{ISEP_MEMBERSHIP_THRESHOLD}</b> to unlock ISEP membership eligibility in the Career Hub ({done}/{ISEP_MEMBERSHIP_THRESHOLD}).
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {CHALLENGES.map((c) => {
          const comp = state.completedChallenges.find((x) => x.id === c.id);
          const prog = challengeProgress(state, c.id);
          return (
            <div key={c.id} className={`relative overflow-hidden rounded-2xl border-[3px] p-4 ${comp ? "border-midnight bg-lime text-midnight shadow-retro" : "border-cream/15 bg-panel"}`}>
              <div className="flex items-start gap-3">
                <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-[3px] text-3xl ${comp ? "border-midnight bg-cream" : "border-cream/20 bg-ink grayscale"}`}>{c.badge}</div>
                <div className="flex-1">
                  <div className={`text-[10px] font-bold uppercase tracking-[0.2em] ${comp ? "text-midnight/60" : "text-orange"}`}>Week {c.week}</div>
                  <div className="font-display text-lg leading-tight">{c.title}</div>
                  <p className={`text-sm ${comp ? "text-midnight/80" : "text-cream/75"}`}>{c.description}</p>
                </div>
              </div>
              <div className={`mt-3 rounded-xl p-2 text-xs ${comp ? "bg-midnight/10" : "bg-ink"}`}>
                <b>Objective:</b> {c.objective}
              </div>
              <div className="mt-3 flex items-center gap-3">
                <Bar value={prog * 100} color={comp ? "#0E1A2B" : "#FF8A2F"} />
                <span className="w-10 text-right text-xs font-bold">{Math.round(prog * 100)}%</span>
              </div>
              <div className="mt-2 flex justify-between text-xs">
                <span>🎁 +${c.reward.capital / 1000}k capital · +{c.reward.reputation} reputation · badge</span>
                {comp && <b>✓ Completed Q{comp.round}</b>}
              </div>
            </div>
          );
        })}
      </div>

      <Panel title="Achievement badges" accent="#B06BFF">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {ACHIEVEMENTS.map((a) => {
            const got = state.achievements.find((x) => x.id === a.id);
            return (
              <div key={a.id} className={`rounded-2xl border-2 p-3 text-center ${got ? "border-midnight text-midnight" : "border-cream/10 bg-ink opacity-60"}`} style={got ? { background: a.color } : undefined}>
                <div className={`text-3xl ${got ? "" : "grayscale"}`}>{a.icon}</div>
                <div className="mt-1 font-display text-[11px] leading-tight">{a.title}</div>
                <div className={`mt-1 text-[10px] ${got ? "text-midnight/70" : "text-cream/50"}`}>{a.description}</div>
                {a.credential && <div className="mt-1 text-[9px] font-bold uppercase tracking-wider">Credential</div>}
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
