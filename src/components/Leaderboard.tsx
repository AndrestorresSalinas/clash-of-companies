"use client";

import { motion } from "framer-motion";
import { API_ENABLED } from "@/lib/api";
import { Crown, Globe, GraduationCap, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar as RBar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { buildLeaderboard, type LeaderboardEntry } from "@/engine/game";
import { INDUSTRIES } from "@/engine/data";
import type { GameState } from "@/engine/types";
import { useRemoteEntries } from "@/lib/store";
import { PRIZE, prizeZone } from "@/engine/campaign";
import Link from "next/link";
import { LogoMark, Panel } from "./ui";

type View = "global" | "university" | "squad";
interface Group { name: string; overall: number; financial: number; esg: number; members: number; hasPlayer: boolean; simulatedOnly: boolean }

function group(entries: LeaderboardEntry[], key: "university" | "squad"): Group[] {
  const map = new Map<string, LeaderboardEntry[]>();
  for (const e of entries) {
    const k = e[key] || "Solo";
    if (key === "squad" && k === "Solo") continue;
    map.set(k, [...(map.get(k) ?? []), e]);
  }
  return [...map.entries()]
    .map(([name, es]) => ({
      name,
      overall: Math.round(es.reduce((s, e) => s + e.overallScore, 0) / es.length),
      financial: Math.round(es.reduce((s, e) => s + e.financialScore, 0) / es.length),
      esg: Math.round(es.reduce((s, e) => s + e.esgScore, 0) / es.length),
      members: es.length,
      hasPlayer: es.some((e) => e.isPlayer),
      simulatedOnly: es.every((e) => e.simulated),
    }))
    .sort((a, b) => b.overall - a.overall);
}

const tooltipStyle = { background: "#FBF8F1", border: "3px solid #0E1A2B", borderRadius: 12, color: "#0E1A2B", fontSize: 12 };
const MEDAL = ["#6FDC1E", "#2ED3E6", "#FF8A2F"];

export default function Leaderboard({ state }: { state: GameState | null }) {
  const [view, setView] = useState<View>("global");
  const { entries: remote, status } = useRemoteEntries();
  const board = useMemo(() => buildLeaderboard(state, remote), [state, remote]);
  const groups = view === "global" ? null : group(board, view);
  const zone = useMemo(() => prizeZone(board), [board]);
  const myPrize = board.find((e) => e.isPlayer && zone.has(e.id));
  const apex = board.find((e) => e.id === "apex");
  const verdant = board.find((e) => e.id === "verdant");
  const me = board.find((e) => e.isPlayer);
  const compare = [apex, verdant, me].filter(Boolean).map((e) => ({
    name: e!.isPlayer ? "You" : e!.name.split(" ")[0], Financial: Math.round(e!.financialScore * 0.5), ESG: Math.round(e!.esgScore * 0.5),
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {([["global", "Global", Globe], ["university", "University", GraduationCap], ["squad", "Squad", Users]] as const).map(([v, l, I]) => (
          <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
            className={`flex items-center gap-2 rounded-xl border-[3px] px-4 py-2 font-display text-sm uppercase ${view === v ? "border-midnight bg-sky text-midnight shadow-retro" : "border-cream/20 text-cream/70"}`}>
            <I size={16} /> {l}
          </button>
        ))}
        <span className="ml-auto self-center text-[11px] text-cream/50">
          {state ? `Standings after Q${Math.max(1, state.history.length)}` : "Final standings"} · <span className="rounded bg-purple/30 px-1">SIM</span> = simulated demo competitor
          {status === "offline" && (API_ENABLED ? " · database offline" : " · online version: your score is saved in this browser")}
        </span>
      </div>

      {view === "global" && (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-gradient-to-r from-gold to-orange px-4 py-3 text-midnight shadow-[0_5px_0_0_#b8860b]">
            <span className="text-3xl">🎁</span>
            <div className="min-w-0 flex-1">
              <div className="font-display text-lg leading-tight">Top {PRIZE.winners} real players win {PRIZE.reward}</div>
              <div className="text-xs font-bold opacity-80">
                {myPrize ? `You're in the prize zone (#${zone.get(myPrize.id)} of ${PRIZE.winners}) — hold on until the season closes!` : "Final standings when the season closes · all 8 quarters played · SIM companies can't win."}
              </div>
            </div>
            <Link href="/join#competition" className="rounded-xl bg-midnight px-3 py-1.5 text-xs font-extrabold text-cream hover:bg-midnight/80">Rules & ISEP benefits</Link>
          </div>
          <div className="grid grid-cols-3 items-end gap-2 sm:gap-4">
            {[1, 0, 2].map((i) => {
              const e = board[i];
              if (!e) return <div key={i} />;
              const h = i === 0 ? "h-40" : i === 1 ? "h-28" : "h-20";
              return (
                <motion.div key={e.id} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 * (2 - i) }} className="flex flex-col items-center text-center">
                  {i === 0 && <Crown className="mb-1 text-lime" />}
                  <LogoMark id={e.logo} size={i === 0 ? 64 : 48} />
                  <div className="mt-1 line-clamp-1 font-display text-xs sm:text-sm">{e.name}</div>
                  <div className="text-[10px] text-cream/60">{e.simulated ? "SIM · " : ""}{e.overallScore} pts</div>
                  {zone.has(e.id) && <div className="mt-0.5 rounded-full bg-gold px-2 text-[10px] font-extrabold text-midnight">🎁 {PRIZE.short}</div>}
                  <div className={`mt-2 flex w-full items-start justify-center rounded-t-2xl border-[3px] border-midnight pt-2 font-display text-3xl text-midnight ${h}`} style={{ background: MEDAL[i] }}>
                    {i + 1}
                  </div>
                </motion.div>
              );
            })}
          </div>
          <div className="overflow-hidden rounded-2xl border-2 border-cream/10">
            <div className="grid grid-cols-[40px_1fr_70px] gap-2 bg-ink px-3 py-2 text-[10px] uppercase tracking-wider text-cream/50 sm:grid-cols-[48px_1.6fr_1fr_1fr_1fr_80px]">
              <span>#</span><span>Company</span><span className="hidden sm:block">Financial</span><span className="hidden sm:block">ESG</span><span className="hidden sm:block">University</span><span className="text-right">Score</span>
            </div>
            {board.map((e, i) => (
              <motion.div key={e.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                className={`grid grid-cols-[40px_1fr_70px] items-center gap-2 border-t border-cream/5 px-3 py-2.5 sm:grid-cols-[48px_1.6fr_1fr_1fr_1fr_80px] ${e.isPlayer ? "bg-lime text-midnight" : i % 2 ? "bg-panel/60" : "bg-panel"}`}>
                <span className="font-display text-lg">{i + 1}</span>
                <span className="flex min-w-0 items-center gap-2">
                  <LogoMark id={e.logo} size={30} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {e.name} {e.isPlayer && "(you)"}
                      {zone.has(e.id) && <span className="ml-1.5 rounded-full bg-gold px-1.5 py-0.5 align-middle text-[9px] font-extrabold text-midnight" title={PRIZE.reward}>🎁 {PRIZE.short}</span>}
                    </span>
                    <span className={`block truncate text-[11px] ${e.isPlayer ? "text-midnight/70" : "text-cream/50"}`}>
                      {e.simulated && <span className="mr-1 rounded bg-purple/40 px-1 text-[9px] font-bold text-cream">SIM</span>}
                      {INDUSTRIES[e.industry as keyof typeof INDUSTRIES]?.name ?? e.industry}{e.archetype ? ` · ${e.archetype}` : ""}
                    </span>
                  </span>
                </span>
                <span className="hidden sm:block"><MiniBar v={e.financialScore} c="#FF8A2F" dark={e.isPlayer} /></span>
                <span className="hidden sm:block"><MiniBar v={e.esgScore} c="#2ED3E6" dark={e.isPlayer} /></span>
                <span className={`hidden truncate text-xs sm:block ${e.isPlayer ? "" : "text-cream/60"}`}>{e.university.replace("Hult — ", "")}</span>
                <span className="text-right font-display text-xl">{e.overallScore}</span>
              </motion.div>
            ))}
          </div>
        </>
      )}

      {groups && (
        <div className="overflow-hidden rounded-2xl border-2 border-cream/10">
          {groups.map((g, i) => (
            <div key={g.name} className={`grid grid-cols-[40px_1fr_80px] items-center gap-2 border-t border-cream/5 px-3 py-3 sm:grid-cols-[48px_1.6fr_1fr_1fr_80px] ${g.hasPlayer ? "bg-lime text-midnight" : "bg-panel"}`}>
              <span className="font-display text-lg">{i + 1}</span>
              <span>
                <span className="block font-semibold">{g.name}</span>
                <span className={`text-[11px] ${g.hasPlayer ? "text-midnight/70" : "text-cream/50"}`}>{g.members} compan{g.members === 1 ? "y" : "ies"}{g.simulatedOnly ? " · simulated" : ""}{g.hasPlayer ? " · your team" : ""}</span>
              </span>
              <span className="hidden sm:block"><MiniBar v={g.financial} c="#FF8A2F" dark={g.hasPlayer} /></span>
              <span className="hidden sm:block"><MiniBar v={g.esg} c="#2ED3E6" dark={g.hasPlayer} /></span>
              <span className="text-right font-display text-xl">{g.overall}</span>
            </div>
          ))}
          {!groups.length && <p className="p-6 text-center text-sm text-cream/50">No squads yet.</p>}
        </div>
      )}

      {compare.length >= 2 && (
        <Panel title="Why profit alone doesn't win" accent="#FF8A2F">
          <div className="grid items-center gap-4 md:grid-cols-[1.2fr_1fr]">
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart data={compare} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid stroke="#ffffff14" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} stroke="#FBF8F1" fontSize={11} />
                  <YAxis type="category" dataKey="name" stroke="#FBF8F1" fontSize={12} width={70} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#ffffff10" }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <RBar dataKey="Financial" name="Financial × 50%" stackId="a" fill="#FF8A2F" />
                  <RBar dataKey="ESG" name="ESG × 50%" stackId="a" fill="#2ED3E6" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-sm text-cream/80">
              <b className="text-orange">{apex?.name}</b> has the highest financial score ({apex?.financialScore}) — but its ESG of {apex?.esgScore} drags its total to <b>{apex?.overallScore}</b>.
              {" "}<b className="text-sky">{verdant?.name}</b> balances both ({verdant?.financialScore} / {verdant?.esgScore}) and scores <b>{verdant?.overallScore}</b>.
              With a 50/50 score, every ESG point is worth exactly as much as every financial point.
            </p>
          </div>
        </Panel>
      )}
    </div>
  );
}

function MiniBar({ v, c, dark }: { v: number; c: string; dark?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`h-2 flex-1 overflow-hidden rounded-full ${dark ? "bg-midnight/20" : "bg-ink"}`}><span className="block h-full rounded-full" style={{ width: `${v}%`, background: dark ? "#0E1A2B" : c }} /></span>
      <span className="w-6 text-xs font-bold">{v}</span>
    </span>
  );
}
