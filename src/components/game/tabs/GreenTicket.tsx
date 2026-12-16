"use client";

import JoinIsepCard from "@/components/JoinIsepCard";
import { motion } from "framer-motion";
import { Download, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { ACHIEVEMENT_BY_ID } from "@/engine/achievements";
import { CHALLENGE_BY_ID } from "@/engine/challenges";
import { EVENT_BY_ID, INDUSTRIES, TOTAL_ROUNDS, UPGRADE_BY_ID } from "@/engine/data";
import { GREEN_TICKET_SCORE, greenTicketEligibility, submitPitch } from "@/engine/game";
import type { GameState, Pitch } from "@/engine/types";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";
import { Button, Panel, ScoreRing } from "../../ui";
import type { TabId } from "../Shell";

type Fields = Omit<Pitch, "submittedAt">;
const FIELDS: { k: keyof Fields; label: string; hint: string }[] = [
  { k: "overview", label: "1 · Company overview", hint: "Who you are, what you sell, your mission." },
  { k: "businessModel", label: "2 · Business model", hint: "How you create and capture value. Pricing, customers, costs." },
  { k: "financial", label: "3 · Financial performance", hint: "Revenue, profit, margins and growth over 8 quarters." },
  { k: "sustainability", label: "4 · Sustainability achievements", hint: "Emissions cut, renewables, circularity, people." },
  { k: "decisions", label: "5 · Key strategic decisions", hint: "The big calls you made — and why." },
  { k: "growth", label: "6 · Future growth plan", hint: "Where you'd take the company next." },
];

function facts(s: GameState): Fields {
  const h = s.history;
  const first = h[0];
  const last = h.at(-1)!;
  const totalProfit = h.reduce((a, q) => a + q.profit, 0);
  const ind = INDUSTRIES[s.company.industry];
  const ups = s.upgrades.filter((u) => u.roundsLeft === 0).map((u) => UPGRADE_BY_ID[u.id].name);
  const emCut = first ? Math.round((1 - last.metrics.emissions / first.metrics.emissions) * 100) : 0;
  return {
    overview: `${s.company.name} is a ${ind.name.toLowerCase()} company led by CEO ${s.player.name} (${s.player.university}).`,
    businessModel: `We sell at a ${s.decisions.price} price point, run at ${s.decisions.utilisation}% utilisation, pay ${s.decisions.wages} wages and source from ${s.decisions.suppliers} suppliers.`,
    financial: `Over ${h.length} quarters we generated ${fmtMoney(h.reduce((a, q) => a + q.revenue, 0))} revenue and ${fmtMoney(totalProfit)} cumulative profit. Final-quarter margin: ${((last.profit / Math.max(1, last.revenue)) * 100).toFixed(1)}%. Financial score: ${last.financialScore}/100.`,
    sustainability: `ESG score ${first?.esgScore ?? 50} → ${last.esgScore}. Emissions ${emCut >= 0 ? "cut" : "up"} ${Math.abs(emCut)}% vs Q1; ${Math.round(last.metrics.renewablePct)}% renewable energy; ${Math.round(last.metrics.recycledPct)}% recycled inputs. Technologies: ${ups.join(", ") || "none"}.`,
    decisions: s.eventHistory.map((e) => `Q${e.round} ${EVENT_BY_ID[e.eventId].title}: ${EVENT_BY_ID[e.eventId].options.find((o) => o.id === e.optionId)?.label}`).join("; ") || "",
    growth: "",
  };
}

function Confetti() {
  const pieces = useMemo(() => Array.from({ length: 60 }).map((_, i) => ({ x: (i * 37) % 100, d: (i % 10) * 0.15, c: ["#6FDC1E", "#B06BFF", "#FF8A2F", "#2ED3E6", "#FBF8F1"][i % 5], r: (i * 47) % 360 })), []);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((p, i) => (
        <motion.span key={i} className="absolute top-0 h-3 w-2 rounded-sm" style={{ left: `${p.x}%`, background: p.c, rotate: p.r }}
          initial={{ y: -20, opacity: 1 }} animate={{ y: 600, opacity: 0, rotate: p.r + 360 }} transition={{ duration: 3, delay: p.d, repeat: Infinity, repeatDelay: 1.5 }} />
      ))}
    </div>
  );
}

export default function GreenTicket({ go }: { go: (t: TabId) => void }) {
  const { state, act, reset, sfx } = useGame();
  const [form, setForm] = useState<Fields>(() => ({ overview: "", businessModel: "", financial: "", sustainability: "", decisions: "", growth: "" }));
  const elig = useMemo(() => (state ? greenTicketEligibility(state) : null), [state]);
  useEffect(() => {
    if (state?.pitch) setForm(state.pitch);
  }, [state?.pitch]);
  if (!state || !elig) return null;
  if (state.phase !== "finished") {
    return <Panel title="The Green Ticket"><p className="text-sm">Opens after Quarter {TOTAL_ROUNDS}.</p></Panel>;
  }
  const last = state.history.at(-1)!;
  const chart = state.history.map((q) => ({ q: `Q${q.round}`, Financial: q.financialScore, ESG: q.esgScore, Overall: q.overallScore }));
  const credentials = state.achievements.map((a) => ACHIEVEMENT_BY_ID[a.id]).filter(Boolean);

  const summary = (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
      <Panel title="Final scorecard">
        <div className="grid grid-cols-3 gap-2">
          <ScoreRing value={last.financialScore} label="Financial" color="#FF8A2F" />
          <ScoreRing value={last.esgScore} label="ESG" color="#2ED3E6" />
          <ScoreRing value={last.overallScore} label="Overall" color="#6FDC1E" />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl bg-ink p-2"><div className="text-cream/55">Global rank</div><div className="font-display text-lg text-lime">#{elig.rank}</div></div>
          <div className="rounded-xl bg-ink p-2"><div className="text-cream/55">Challenges</div><div className="font-display text-lg text-orange">{state.completedChallenges.length}</div></div>
          <div className="rounded-xl bg-ink p-2"><div className="text-cream/55">Badges</div><div className="font-display text-lg text-sky">{credentials.length}</div></div>
        </div>
      </Panel>
      <Panel title="Your 8-quarter journey" accent="#2ED3E6">
        <div className="h-52">
          <ResponsiveContainer>
            <LineChart data={chart}>
              <CartesianGrid stroke="#ffffff14" vertical={false} />
              <XAxis dataKey="q" stroke="#FBF8F1" fontSize={12} />
              <YAxis domain={[0, 100]} stroke="#FBF8F1" fontSize={12} />
              <Tooltip contentStyle={{ background: "#FBF8F1", border: "3px solid #0E1A2B", borderRadius: 12, color: "#0E1A2B", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line dataKey="Financial" stroke="#FF8A2F" strokeWidth={2} />
              <Line dataKey="ESG" stroke="#2ED3E6" strokeWidth={2} />
              <Line dataKey="Overall" stroke="#6FDC1E" strokeWidth={4} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </div>
  );

  if (!elig.eligible) {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border-[3px] border-midnight bg-orange p-6 text-midnight shadow-retro-purple">
          <div className="font-display text-xs uppercase tracking-[0.3em]">Season over</div>
          <h1 className="font-groovy text-4xl">So close!</h1>
          <p className="mt-1">The Green Ticket goes to the top 3 companies or anyone scoring {GREEN_TICKET_SCORE}+. You finished <b>#{elig.rank}</b> with <b>{elig.overall}</b>. Balance profit and planet a little more next time.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="cream" onClick={reset}><RotateCcw size={16} /> Play again</Button>
            <Button variant="purple" onClick={() => go("leaderboard")}>View leaderboard</Button>
          </div>
        </div>
        <JoinIsepCard />
        {summary}
      </div>
    );
  }

  if (state.pitch) {
    const md = `# ${state.company.name} — Green Ticket pitch\n\n${FIELDS.map((f) => `## ${f.label.slice(4)}\n\n${state.pitch![f.k]}`).join("\n\n")}\n\n---\nFinal score ${last.overallScore} (Financial ${last.financialScore} / ESG ${last.esgScore}) · Rank #${elig.rank}\n`;
    return (
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-3xl border-4 border-midnight bg-forest p-8 text-center shadow-retro-lime">
          <Confetti />
          <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 140 }}
            className="relative mx-auto flex h-36 w-36 items-center justify-center rounded-full border-[5px] border-midnight bg-lime pulse-glow">
            <Trophy size={80} className="text-midnight" />
          </motion.div>
          <h1 className="relative mt-4 font-groovy text-4xl text-lime sm:text-5xl">Pitch submitted!</h1>
          <p className="relative mx-auto mt-2 max-w-xl text-cream/85">
            {state.company.name} is a Green Ticket finalist. In a live campaign, finalists would present this pitch to ISEP and corporate partners at The Green Ticket event, and the top 3 would win a free month of ISEP membership.
          </p>
          <div className="relative mt-4 flex flex-wrap justify-center gap-2">
            {credentials.map((c) => <span key={c.id} className="rounded-full border-2 border-midnight px-3 py-1 text-xs font-bold text-midnight" style={{ background: c.color }}>{c.icon} {c.title}</span>)}
          </div>
          <div className="relative mt-5 flex flex-wrap justify-center gap-2">
            <Button onClick={() => { const u = URL.createObjectURL(new Blob([md], { type: "text/markdown" })); const a = document.createElement("a"); a.href = u; a.download = "green-ticket-pitch.md"; a.click(); }}><Download size={16} /> Download pitch</Button>
            <Button variant="purple" onClick={() => go("career")}>ISEP Career Hub</Button>
            <Button variant="ghost" onClick={reset}><RotateCcw size={16} /> New season</Button>
          </div>
        </div>
        <JoinIsepCard />
        {summary}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl border-4 border-midnight bg-lime p-6 text-center text-midnight shadow-retro-purple sm:p-10">
        <Confetti />
        <div className="sunburst absolute inset-0" />
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring" }} className="relative">
          <div className="text-6xl">🎟️</div>
          <h1 className="font-display text-3xl leading-tight sm:text-5xl">You made it to<br />The Green Ticket!</h1>
          <p className="mx-auto mt-3 max-w-xl font-semibold">Final score {last.overallScore} · Global rank #{elig.rank}. Prepare your final pitch — the bridge from virtual competition to a real-world pitch event with ISEP and corporate partners.</p>
        </motion.div>
      </div>
      {summary}
      <Panel title="Final pitch submission" accent="#6FDC1E" right={
        <Button size="sm" variant="sky" onClick={() => { const f = facts(state); setForm((cur) => Object.fromEntries(FIELDS.map(({ k }) => [k, cur[k] || f[k]])) as Fields); sfx("click"); }}>
          <Sparkles size={14} /> Insert my game facts
        </Button>
      }>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); act((s) => submitPitch(s, form), { sfx: "fanfare", success: "Pitch submitted!" }); }}>
          {FIELDS.map((f) => (
            <label key={f.k} className="block">
              <span className="font-display text-sm text-lime">{f.label}</span>
              <span className="block text-xs text-cream/55">{f.hint}</span>
              <textarea value={form[f.k]} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} rows={4} maxLength={1200} required minLength={10}
                className="mt-1 w-full rounded-xl border-2 border-cream/20 bg-ink p-2 text-sm outline-none focus:border-lime" />
              <span className="text-[10px] text-cream/40">{form[f.k].length}/1200</span>
            </label>
          ))}
          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" size="lg"><Trophy /> Submit pitch</Button>
          </div>
        </form>
        <p className="mt-2 text-xs text-cream/50">Completed challenges: {state.completedChallenges.map((c) => CHALLENGE_BY_ID[c.id].title).join(", ") || "none"}.</p>
      </Panel>
    </div>
  );
}
