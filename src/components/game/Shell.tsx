"use client";

import { CAMPAIGN } from "@/engine/campaign";
import { API_ENABLED } from "@/lib/api";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2, BookOpen, Coins, ScanSearch, Cog, Leaf, Cpu, Target, Trophy, GraduationCap, Ticket, Volume2, VolumeX, Play, RotateCcw, Home, Cloud, CloudOff,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TOTAL_ROUNDS } from "@/engine/data";
import { endQuarter } from "@/engine/game";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";
import { Button, Celebrations, LogoMark, Term, Toaster } from "../ui";
import EventModal from "./EventModal";
import ReportModal from "./ReportModal";
import RightPanel from "./RightPanel";
import HQ from "./tabs/HQ";
import Finance from "./tabs/Finance";
import Operations from "./tabs/Operations";
import Sustainability from "./tabs/Sustainability";
import TechTree from "./tabs/TechTree";
import Challenges from "./tabs/Challenges";
import LeaderboardTab from "./tabs/LeaderboardTab";
import CareerHub from "./tabs/CareerHub";
import GreenTicket from "./tabs/GreenTicket";
import Audits from "./tabs/Audits";
import Practice from "./tabs/Practice";

export type TabId = "practice" | "audits" | "hq" | "finance" | "operations" | "sustainability" | "technology" | "challenges" | "leaderboard" | "career" | "ticket";

const NAV: { id: TabId; label: string; icon: typeof Home; color: string }[] = [
  { id: "hq", label: "Headquarters", icon: Building2, color: "#6FDC1E" },
  { id: "audits", label: "Audits", icon: ScanSearch, color: "#FF8A2F" },
  { id: "practice", label: "Practice Academy", icon: BookOpen, color: "#FFC233" },
  { id: "finance", label: "Finance", icon: Coins, color: "#FF8A2F" },
  { id: "operations", label: "Operations", icon: Cog, color: "#2ED3E6" },
  { id: "sustainability", label: "Sustainability", icon: Leaf, color: "#6FDC1E" },
  { id: "technology", label: "Technology", icon: Cpu, color: "#B06BFF" },
  { id: "challenges", label: "Challenges", icon: Target, color: "#FF8A2F" },
  { id: "leaderboard", label: "Leaderboard", icon: Trophy, color: "#2ED3E6" },
  { id: "career", label: "ISEP Career Hub", icon: GraduationCap, color: "#B06BFF" },
];

function Stat({ label, value, color = "#FBF8F1", term }: { label: string; value: string; color?: string; term?: string }) {
  return (
    <div className="min-w-[78px] rounded-2xl bg-ink/80 px-2.5 py-1 shadow-[inset_0_-3px_0_rgba(255,255,255,0.06)]">
      <div className="text-[10px] uppercase tracking-wider text-cream/55">{term ? <Term k={term}>{label}</Term> : label}</div>
      <div className="font-display text-sm leading-tight" style={{ color }}>{value}</div>
    </div>
  );
}

export default function Shell() {
  const { state, act, sound, toggleSound, reset, sync } = useGame();
  const [tab, setTab] = useState<TabId>("hq");
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (state?.phase === "finished") setTab("ticket");
  }, [state?.phase]);

  // Deep links from the landing page, e.g. /play?tab=practice
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("tab");
    if (want && NAV.some((n) => n.id === want)) setTab(want as TabId);
  }, []);

  if (!state) return null;
  const last = state.history.at(-1);
  const finished = state.phase === "finished";
  const nav = finished ? [...NAV, { id: "ticket" as TabId, label: "Green Ticket", icon: Ticket, color: "#6FDC1E" }] : NAV;

  const doEndQuarter = () => act(endQuarter, { sfx: "quarter" });

  return (
    <div className="flex min-h-screen flex-col">
      {/* TOP BAR */}
      <header className="sticky top-0 z-40 border-b-2 border-white/10 bg-midnight/75 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3 px-3 py-2">
          <Link href="/" className="flex items-center gap-2" aria-label="Home">
            <LogoMark id={state.player.logo} size={38} />
            <div className="leading-tight">
              <div className="max-w-[160px] truncate font-display text-sm text-cream">{state.company.name}</div>
              <div className="text-[10px] uppercase tracking-wider text-cream/60">CEO {state.player.name}</div>
            </div>
          </Link>
          <div className="scrollbar-thin flex flex-1 gap-2 overflow-x-auto">
            <Stat label="Capital" value={fmtMoney(state.capital)} color="#6FDC1E" term="Capex" />
            <Stat label="Credits" value={`🌿 ${Math.floor(state.greenCredits)}`} color="#6FDC1E" />
            <Stat label="Revenue" value={last ? fmtMoney(last.revenue) : "—"} term="Revenue" />
            <Stat label="Profit" value={last ? fmtMoney(last.profit) : "—"} color={last && last.profit < 0 ? "#FF8A2F" : "#6FDC1E"} term="Profit" />
            <Stat label="ESG" value={`${last?.esgScore ?? 50}`} color="#2ED3E6" term="ESG" />
            <Stat label="Reputation" value={`${state.reputation}`} color="#B06BFF" term="Reputation" />
            <Stat label="Score" value={`${last?.overallScore ?? 50}`} color="#FF8A2F" term="Overall score" />
            {state.debt > 0 && <Stat label="Debt" value={fmtMoney(state.debt)} color="#FF8A2F" />}
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-2xl bg-lime px-3 py-1 text-center text-midnight shadow-[0_4px_0_0_#3f8f0c]">
              <div className="text-[9px] font-bold uppercase">Quarter</div>
              <div className="font-display text-lg leading-none">{Math.min(state.round, TOTAL_ROUNDS)}<span className="text-xs">/{TOTAL_ROUNDS}</span></div>
            </div>
            <span title={sync === "offline" ? (API_ENABLED ? "Saved locally (database offline)" : "Saved in this browser") : "Progress saved"} className="text-cream/60">
              {sync === "offline" ? <CloudOff size={18} /> : <Cloud size={18} className={sync === "saving" ? "animate-pulse" : ""} />}
            </span>
            <button onClick={toggleSound} aria-label={sound ? "Mute" : "Unmute"} className="rounded-lg p-1.5 hover:bg-ink">{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
            <button onClick={() => setConfirmReset(true)} aria-label="Start over" className="rounded-lg p-1.5 hover:bg-ink"><RotateCcw size={18} /></button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* LEFT NAV (desktop) */}
        <nav className="sticky top-[62px] hidden h-[calc(100vh-62px)] w-56 shrink-0 flex-col gap-1 border-r-2 border-white/10 bg-midnight/55 p-3 backdrop-blur-md lg:flex">
          {nav.map((n) => (
            <button key={n.id} onClick={() => setTab(n.id)} aria-current={tab === n.id}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-extrabold transition ${tab === n.id ? "bg-sky/15 text-cream ring-2 ring-sky shadow-[0_0_18px_rgba(46,211,230,0.35)]" : "text-cream/75 hover:bg-white/5"}`}>
              <n.icon size={18} style={{ color: n.color }} />
              {n.label}
            </button>
          ))}
          <div className="mt-auto">
            {state.phase === "decide" && (
              <Button className="w-full" onClick={doEndQuarter}><Play size={16} /> End Q{state.round}</Button>
            )}
            <Link href="/join" className="mt-3 block rounded-2xl bg-cream/95 p-3 text-midnight shadow-[0_4px_0_0_#3f8f0c] transition hover:brightness-105">
              <div className="font-display text-sm leading-tight">{CAMPAIGN.message}</div>
              <div className="mt-1 text-[11px] font-extrabold text-[#3f8f0c]">Join ISEP · win a free month →</div>
            </Link>
            <p className="mt-3 text-center text-[10px] uppercase tracking-widest text-cream/40">Campaign concept for ISEP</p>
          </div>
        </nav>

        {/* MAIN */}
        <main className="min-w-0 flex-1 p-3 pb-28 sm:p-4 lg:pb-6">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              {tab === "hq" && <HQ go={setTab} onEndQuarter={doEndQuarter} />}
              {tab === "audits" && <Audits go={setTab} />}
              {tab === "practice" && <Practice />}
              {tab === "finance" && <Finance />}
              {tab === "operations" && <Operations />}
              {tab === "sustainability" && <Sustainability />}
              {tab === "technology" && <TechTree />}
              {tab === "challenges" && <Challenges />}
              {tab === "leaderboard" && <LeaderboardTab />}
              {tab === "career" && <CareerHub go={setTab} />}
              {tab === "ticket" && <GreenTicket go={setTab} />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* RIGHT PANEL */}
        <aside className="sticky top-[62px] hidden h-[calc(100vh-62px)] w-80 shrink-0 overflow-y-auto border-l-2 border-white/10 bg-midnight/55 p-3 backdrop-blur-md scrollbar-thin xl:block">
          <RightPanel go={setTab} />
        </aside>
      </div>

      {/* MOBILE NAV */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-white/10 bg-midnight/90 backdrop-blur-md lg:hidden">
        {state.phase === "decide" && (
          <div className="border-b-2 border-white/10 px-3 py-2">
            <Button className="w-full" onClick={doEndQuarter}><Play size={16} /> End Quarter {state.round}</Button>
          </div>
        )}
        <div className="scrollbar-thin flex overflow-x-auto">
          {nav.map((n) => (
            <button key={n.id} onClick={() => setTab(n.id)} className={`flex min-w-[76px] flex-col items-center gap-0.5 px-2 py-2 text-[10px] font-semibold ${tab === n.id ? "bg-sky/15 text-cream" : "text-cream/75"}`}>
              <n.icon size={18} style={{ color: n.color }} />
              {n.label.replace("ISEP ", "").replace("Practice Academy", "Practice")}
            </button>
          ))}
        </div>
      </nav>

      {state.phase === "event" && <EventModal />}
      {state.phase === "report" && <ReportModal />}
      <Celebrations />
      <Toaster />

      <AnimatePresence>
        {confirmReset && (
          <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-midnight/80 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="w-full max-w-sm rounded-2xl border-[3px] border-midnight bg-cream p-6 text-midnight shadow-retro-orange">
              <h2 className="font-display text-xl">Start over?</h2>
              <p className="mt-2 text-sm">This deletes <b>{state.company.name}</b> and all its progress from this device and the leaderboard. This can't be undone.</p>
              <div className="mt-5 flex justify-end gap-2">
                <button className="rounded-xl border-2 border-midnight px-4 py-2 text-sm font-semibold" onClick={() => setConfirmReset(false)}>Cancel</button>
                <button className="rounded-xl border-2 border-midnight bg-orange px-4 py-2 text-sm font-bold" onClick={() => { setConfirmReset(false); reset(); }}>Delete & restart</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
