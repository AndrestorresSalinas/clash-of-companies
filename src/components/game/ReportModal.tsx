"use client";

import { motion } from "framer-motion";
import { ArrowRight, Flag } from "lucide-react";
import { TOTAL_ROUNDS } from "@/engine/data";
import { advance, buildLeaderboard } from "@/engine/game";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";
import { Button, Delta, ScoreRing } from "../ui";

export default function ReportModal() {
  const { state, act } = useGame();
  if (!state) return null;
  const q = state.history.at(-1)!;
  const prev = state.history.at(-2);
  const rank = buildLeaderboard(state).findIndex((e) => e.isPlayer) + 1;
  const last = state.round >= TOTAL_ROUNDS;
  const costRows: [string, number][] = [
    ["Materials", q.costs.materials], ["Labour", q.costs.labour], ["Energy", q.costs.energy], ["Logistics", q.costs.logistics],
    ["Overhead", q.costs.overhead], ["Marketing", q.costs.marketing], ["Community", q.costs.community], ["Carbon tax", q.costs.carbonTax],
    ["Maintenance", q.costs.maintenance], ...(q.debtInterest > 0 ? ([["Debt interest", q.debtInterest]] as [string, number][]) : []), ["Corporate tax", q.tax],
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-midnight/85 p-3 backdrop-blur-sm sm:items-center">
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 170, damping: 18 }}
        className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl border-4 border-midnight bg-panel shadow-retro-lime"
        role="dialog" aria-modal="true" aria-labelledby="report-title"
      >
        <div className="psy-stripes h-3 rounded-t-[20px]" />
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="font-display text-xs uppercase tracking-[0.3em] text-cream/60">Quarterly report</div>
              <h2 id="report-title" className="font-groovy text-4xl text-lime">Quarter {q.round} results</h2>
            </div>
            <div className="rounded-xl border-[3px] border-midnight bg-orange px-4 py-2 text-center text-midnight shadow-retro">
              <div className="text-[10px] font-bold uppercase">Global rank</div>
              <div className="font-display text-2xl">#{rank}</div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <ScoreRing value={q.financialScore} label={<>Financial <Delta v={q.financialScore - (prev?.financialScore ?? 50)} /></>} color="#FF8A2F" />
            <ScoreRing value={q.esgScore} label={<>ESG <Delta v={q.esgScore - (prev?.esgScore ?? 50)} /></>} color="#2ED3E6" />
            <ScoreRing value={q.overallScore} label={<>Overall <Delta v={q.overallScore - (prev?.overallScore ?? 50)} /></>} color="#6FDC1E" />
          </div>
          <p className="mt-2 text-center text-xs text-cream/60">Overall = Financial × 50% + ESG × 50%</p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border-2 border-cream/10 bg-ink p-4">
              <div className="font-display text-sm text-orange">Income statement</div>
              <div className="mt-2 flex justify-between text-sm"><span>Revenue ({q.unitsSold} units sold / {q.demand} demand)</span><b className="text-lime">{fmtMoney(q.revenue)}</b></div>
              <div className="mt-1 space-y-0.5 text-xs text-cream/70">
                {costRows.filter(([, v]) => v > 0).map(([l, v]) => (
                  <div key={l} className="flex justify-between"><span>{l}</span><span>−{fmtMoney(v)}</span></div>
                ))}
              </div>
              <div className="mt-2 flex justify-between border-t border-cream/20 pt-2 font-display text-sm">
                <span>Net profit</span><span className={q.profit >= 0 ? "text-lime" : "text-orange"}>{fmtMoney(q.profit)}</span>
              </div>
              <div className="mt-1 flex justify-between text-xs text-cream/70"><span>Invested this quarter (capex)</span><span>−{fmtMoney(q.capex)}</span></div>
              <div className="flex justify-between text-xs text-cream/70"><span>Cash flow</span><span>{fmtMoney(q.cashFlow)}</span></div>
            </div>
            <div className="rounded-2xl border-2 border-cream/10 bg-ink p-4">
              <div className="font-display text-sm text-sky">Impact report</div>
              <div className="mt-2 space-y-1.5 text-sm">
                <Row l="Emissions" v={`${Math.round(q.metrics.emissions)} tCO₂`} d={prev ? q.metrics.emissions - prev.metrics.emissions : 0} invert />
                <Row l="Renewable energy" v={`${Math.round(q.metrics.renewablePct)}%`} d={prev ? q.metrics.renewablePct - prev.metrics.renewablePct : 0} />
                <Row l="Recycled materials" v={`${Math.round(q.metrics.recycledPct)}%`} d={prev ? q.metrics.recycledPct - prev.metrics.recycledPct : 0} />
                <Row l="Waste" v={`${Math.round(q.metrics.wasteTonnes)} t`} d={prev ? q.metrics.wasteTonnes - prev.metrics.wasteTonnes : 0} invert />
                <Row l="Water" v={`${Math.round(q.metrics.waterML)} ML`} d={prev ? q.metrics.waterML - prev.metrics.waterML : 0} invert />
                <Row l="Workforce welfare" v={`${Math.round(q.metrics.workforceWelfare)}`} d={prev ? q.metrics.workforceWelfare - prev.metrics.workforceWelfare : 0} />
                <Row l="Reputation" v={`${q.reputation}`} d={q.reputation - (prev?.reputation ?? 50)} />
              </div>
            </div>
          </div>

          {q.notes.length > 0 && (
            <ul className="mt-4 space-y-1 rounded-2xl border-2 border-purple/50 bg-purple/10 p-3 text-sm">
              {q.notes.map((n) => <li key={n}>💡 {n}</li>)}
            </ul>
          )}

          <div className="mt-6 flex justify-end">
            <Button size="lg" onClick={() => act(advance, { sfx: last ? "fanfare" : "click" })}>
              {last ? <><Flag /> See final results</> : <>Start Q{q.round + 1} <ArrowRight /></>}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Row({ l, v, d, invert = false }: { l: string; v: string; d: number; invert?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-cream/75">{l}</span>
      <span className="flex items-center gap-2 font-semibold">{v} <span className="text-xs"><Delta v={d} invert={invert} /></span></span>
    </div>
  );
}
