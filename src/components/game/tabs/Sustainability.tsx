"use client";

import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { ESG_LABELS, ESG_WEIGHTS } from "@/engine/esg";
import { simulateQuarter } from "@/engine/finance";
import type { EsgSubscores, GameState } from "@/engine/types";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";
import { Panel, ScoreRing, Term } from "../../ui";
import { projection } from "../derive";

const tooltipStyle = { background: "#FBF8F1", border: "3px solid #0E1A2B", borderRadius: 12, color: "#0E1A2B", fontSize: 12 };

function scenarios(s: GameState) {
  const base = { ...s, phase: "decide" as const };
  const withSolar = s.upgrades.some((u) => u.id === "solar_panels") ? base : { ...base, upgrades: [...s.upgrades, { id: "solar_panels", purchasedRound: s.round, roundsLeft: 0 }] };
  const rows = [
    { name: "Fossil contract", sub: "cheapest power", q: simulateQuarter({ ...base, decisions: { ...s.decisions, energyMix: "fossil" } }), extra: 0 },
    { name: "Grid mix", sub: "status quo", q: simulateQuarter({ ...base, decisions: { ...s.decisions, energyMix: "grid" } }), extra: 0 },
    { name: "Green PPA", sub: "100% renewable contract", q: simulateQuarter({ ...base, decisions: { ...s.decisions, energyMix: "renewable" } }), extra: 0 },
    { name: "Grid + own solar", sub: s.upgrades.some((u) => u.id === "solar_panels") ? "you own solar" : "after a $220k investment", q: simulateQuarter({ ...withSolar, decisions: { ...s.decisions, energyMix: "grid" } }), extra: 220_000 },
  ];
  return rows;
}

export default function Sustainability() {
  const { state } = useGame();
  const p = useMemo(() => (state ? projection(state) : null), [state]);
  const sc = useMemo(() => (state ? scenarios(state) : []), [state]);
  if (!state || !p) return null;
  const last = state.history.at(-1);
  const q = last ?? p;
  const radar = (Object.keys(ESG_LABELS) as (keyof EsgSubscores)[]).map((k) => ({ k: ESG_LABELS[k], You: Math.round(q.esgSub[k]), Forecast: Math.round(p.esgSub[k]) }));
  const trend = state.history.map((h) => ({ q: `Q${h.round}`, Emissions: Math.round(h.metrics.emissions), ESG: h.esgScore, Renewable: Math.round(h.metrics.renewablePct) }));
  const m = q.metrics;
  const cards = [
    { l: "Carbon emissions", v: `${Math.round(m.emissions)} tCO₂`, s: `${Math.round(m.carbonIntensity)} t per $1M revenue`, t: "Carbon intensity", c: "#FF8A2F" },
    { l: "Energy efficiency", v: `${Math.round(m.energyEfficiency)}/100`, s: `${Math.round(m.energyUsedMWh)} MWh used`, t: "Energy efficiency", c: "#6FDC1E" },
    { l: "Renewable energy", v: `${Math.round(m.renewablePct)}%`, s: "of all energy used", t: "Renewable %", c: "#6FDC1E" },
    { l: "Waste generated", v: `${Math.round(m.wasteTonnes)} t`, s: "per quarter", t: "Circularity", c: "#B06BFF" },
    { l: "Recycled materials", v: `${Math.round(m.recycledPct)}%`, s: "of material inputs", t: "Circularity", c: "#2ED3E6" },
    { l: "Water consumption", v: `${Math.round(m.waterML)} ML`, s: "megalitres", t: "Water stewardship", c: "#2ED3E6" },
    { l: "Workforce welfare", v: `${Math.round(m.workforceWelfare)}/100`, s: "pay, conditions, training", t: "Workforce welfare", c: "#B06BFF" },
    { l: "Supplier responsibility", v: `${Math.round(m.supplierResponsibility)}/100`, s: "ethical & low-carbon supply", t: "Supplier responsibility", c: "#FF8A2F" },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl text-lime sm:text-3xl">Sustainability dashboard</h1>
        <p className="text-sm text-cream/70">Half of your final score. Every decision moves these indicators.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Panel title={<Term k="ESG score">ESG score</Term>} accent="#2ED3E6">
          <div className="flex items-center gap-4">
            <ScoreRing value={q.esgScore} label={last ? `Q${last.round}` : "Forecast"} color="#2ED3E6" size={120} />
            <ul className="flex-1 space-y-1 text-xs">
              {(Object.keys(ESG_WEIGHTS) as (keyof EsgSubscores)[]).map((k) => (
                <li key={k} className="flex justify-between gap-2"><span className="text-cream/70">{ESG_LABELS[k]} <span className="text-cream/40">×{Math.round(ESG_WEIGHTS[k] * 100)}%</span></span><b>{Math.round(q.esgSub[k])}</b></li>
              ))}
            </ul>
          </div>
        </Panel>
        <Panel title="ESG fingerprint" accent="#6FDC1E">
          <div className="h-64">
            <ResponsiveContainer>
              <RadarChart data={radar} outerRadius="72%">
                <PolarGrid stroke="#ffffff30" />
                <PolarAngleAxis dataKey="k" tick={{ fill: "#FBF8F1", fontSize: 10 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name={last ? "Last quarter" : "Now"} dataKey="You" stroke="#2ED3E6" fill="#2ED3E6" fillOpacity={0.35} />
                <Radar name="This quarter's plan" dataKey="Forecast" stroke="#6FDC1E" fill="#6FDC1E" fillOpacity={0.15} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.l} className="rounded-2xl border-2 border-cream/10 bg-panel p-3">
            <div className="text-[11px] uppercase tracking-wider text-cream/60"><Term k={c.t}>{c.l}</Term></div>
            <div className="font-display text-xl" style={{ color: c.c }}>{c.v}</div>
            <div className="text-[11px] text-cream/50">{c.s}</div>
          </div>
        ))}
      </div>

      <Panel title="Consequences lab · energy choices this quarter" accent="#FF8A2F" right={<span className="text-[10px] uppercase text-cream/50">engine-calculated what-ifs</span>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-cream/55">
                <th className="py-1">Option</th><th>Energy cost</th><th>Emissions</th><th><Term k="Carbon tax">Carbon tax</Term></th><th>Profit</th><th>ESG</th><th>Overall</th>
              </tr>
            </thead>
            <tbody>
              {sc.map((r) => {
                const cur = r.name === "Grid mix" ? state.decisions.energyMix === "grid" : r.name === "Fossil contract" ? state.decisions.energyMix === "fossil" : r.name === "Green PPA" ? state.decisions.energyMix === "renewable" : false;
                return (
                  <tr key={r.name} className={`border-t border-cream/10 ${cur ? "bg-lime/10" : ""}`}>
                    <td className="py-2"><b>{r.name}</b>{cur && <span className="ml-1 text-[10px] text-lime">CURRENT</span>}<div className="text-[11px] text-cream/50">{r.sub}</div></td>
                    <td>{fmtMoney(r.q.costs.energy)}</td>
                    <td>{Math.round(r.q.metrics.emissions)} t</td>
                    <td>{fmtMoney(r.q.costs.carbonTax)}</td>
                    <td className={r.q.profit < 0 ? "text-orange" : "text-lime"}>{fmtMoney(r.q.profit)}</td>
                    <td className="text-sky">{r.q.esgScore}</td>
                    <td className="font-display">{r.q.overallScore}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-cream/60">Fossil energy lowers today&apos;s bill but raises emissions, carbon-tax exposure and drags ESG. Owning solar costs more upfront but cuts long-term energy costs and emissions.</p>
      </Panel>

      <Panel title="Impact over time" accent="#B06BFF">
        {trend.length ? (
          <div className="h-60">
            <ResponsiveContainer>
              <LineChart data={trend}>
                <CartesianGrid stroke="#ffffff14" vertical={false} />
                <XAxis dataKey="q" stroke="#FBF8F1" fontSize={12} />
                <YAxis yAxisId="l" stroke="#FF8A2F" fontSize={12} />
                <YAxis yAxisId="r" orientation="right" domain={[0, 100]} stroke="#2ED3E6" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line yAxisId="l" type="monotone" dataKey="Emissions" stroke="#FF8A2F" strokeWidth={3} dot={{ r: 4 }} />
                <Line yAxisId="r" type="monotone" dataKey="ESG" stroke="#2ED3E6" strokeWidth={3} dot={{ r: 4 }} />
                <Line yAxisId="r" type="monotone" dataKey="Renewable" name="Renewable %" stroke="#6FDC1E" strokeWidth={2} strokeDasharray="5 4" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : <p className="py-10 text-center text-sm text-cream/50">Complete your first quarter to see trends.</p>}
      </Panel>
    </div>
  );
}
