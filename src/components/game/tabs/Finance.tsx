"use client";

import { useMemo } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { growthScore, marginScore, netWorth, wealthScore } from "@/engine/scoring";
import { ECON, INDUSTRIES } from "@/engine/data";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";
import { Panel, ScoreRing, Term } from "../../ui";
import { projection } from "../derive";

const tooltipStyle = { background: "#FBF8F1", border: "3px solid #0E1A2B", borderRadius: 12, color: "#0E1A2B", fontSize: 12 };

export default function Finance() {
  const { state } = useGame();
  const p = useMemo(() => (state ? projection(state) : null), [state]);
  if (!state || !p) return null;
  const h = state.history;
  const last = h.at(-1);
  const data = h.map((q) => ({
    q: `Q${q.round}`, Revenue: Math.round(q.revenue / 1000), Costs: Math.round((q.operatingCosts + q.tax) / 1000), Profit: Math.round(q.profit / 1000),
    Capex: Math.round(q.capex / 1000), Cash: Math.round(q.capitalEnd / 1000),
  }));
  const costData = (last ?? p) && [
    ["Materials", (last ?? p).costs.materials], ["Labour", (last ?? p).costs.labour], ["Energy", (last ?? p).costs.energy], ["Logistics", (last ?? p).costs.logistics],
    ["Overhead", (last ?? p).costs.overhead], ["Marketing", (last ?? p).costs.marketing], ["Carbon tax", (last ?? p).costs.carbonTax], ["Other", (last ?? p).costs.community + (last ?? p).costs.maintenance],
  ].map(([k, v]) => ({ k: k as string, v: Math.round((v as number) / 1000) }));
  const ind = INDUSTRIES[state.company.industry];
  const q = last ?? p;
  const margin = q.revenue > 0 ? q.profit / q.revenue : 0;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl text-orange sm:text-3xl">Finance</h1>
        <p className="text-sm text-cream/70">Track revenue, costs, profit and cash. You can never spend more capital than you have.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <Panel title={<Term k="Financial score">Financial score</Term>} accent="#FF8A2F">
          <div className="flex items-center gap-4">
            <ScoreRing value={q.financialScore} label={last ? `Q${last.round}` : "Forecast"} color="#FF8A2F" size={110} />
            <ul className="flex-1 space-y-2 text-sm">
              <li><div className="flex justify-between"><span>Profit margin (40%)</span><b>{(margin * 100).toFixed(1)}%</b></div><Sub v={marginScore(margin)} /></li>
              <li><div className="flex justify-between"><span>Revenue growth (30%)</span><b>{((q.revenue / (ECON.baseDemand * ind.unitPrice) - 1) * 100).toFixed(0)}%</b></div><Sub v={growthScore(q.revenue, ECON.baseDemand * ind.unitPrice)} /></li>
              <li><div className="flex justify-between"><span><Term k="Net worth">Net worth</Term> (30%)</span><b>{fmtMoney(q.netWorth)}</b></div><Sub v={wealthScore(q.netWorth, q.round)} /></li>
            </ul>
          </div>
        </Panel>
        <Panel title="Balance sheet" accent="#6FDC1E">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Box l="Cash" v={fmtMoney(state.capital)} c="#6FDC1E" />
            <Box l="Debt" v={fmtMoney(state.debt)} c={state.debt ? "#FF8A2F" : "#FBF8F1"} />
            <Box l="Net worth" v={fmtMoney(netWorth(state))} c="#2ED3E6" />
            <Box l="Invested (capex)" v={fmtMoney(state.capexLog.reduce((s, c) => s + c.amount, 0))} c="#B06BFF" />
          </div>
          <div className="mt-3 max-h-32 overflow-y-auto text-xs scrollbar-thin">
            {[...state.capexLog].reverse().map((c, i) => (
              <div key={i} className="flex justify-between border-b border-cream/5 py-1"><span className="text-cream/70">Q{c.round} · {c.label}</span><span>−{fmtMoney(c.amount)}</span></div>
            ))}
            {!state.capexLog.length && <p className="text-cream/50">No investments yet.</p>}
          </div>
        </Panel>
      </div>

      <Panel title="Revenue, costs & profit ($k)" accent="#2ED3E6">
        {data.length ? (
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={data}>
                <CartesianGrid stroke="#ffffff14" vertical={false} />
                <XAxis dataKey="q" stroke="#FBF8F1" fontSize={12} />
                <YAxis stroke="#FBF8F1" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#ffffff10" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Revenue" fill="#2ED3E6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Costs" fill="#FF8A2F" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Profit" fill="#6FDC1E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <Empty />}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={<Term k="Cash flow">Cash position & capex ($k)</Term>} accent="#6FDC1E">
          {data.length ? (
            <div className="h-56">
              <ResponsiveContainer>
                <AreaChart data={data}>
                  <CartesianGrid stroke="#ffffff14" vertical={false} />
                  <XAxis dataKey="q" stroke="#FBF8F1" fontSize={12} />
                  <YAxis stroke="#FBF8F1" fontSize={12} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="Cash" stroke="#6FDC1E" fill="#6FDC1E" fillOpacity={0.25} strokeWidth={3} />
                  <Area type="monotone" dataKey="Capex" stroke="#B06BFF" fill="#B06BFF" fillOpacity={0.25} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty />}
        </Panel>
        <Panel title={<Term k="Operating costs">{last ? `Cost breakdown · Q${last.round} ($k)` : "Cost breakdown · forecast ($k)"}</Term>} accent="#FF8A2F">
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={costData} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" stroke="#FBF8F1" fontSize={11} />
                <YAxis type="category" dataKey="k" stroke="#FBF8F1" fontSize={11} width={70} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#ffffff10" }} />
                <Bar dataKey="v" name="$k" fill="#FF8A2F" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  );
}

const Sub = ({ v }: { v: number }) => (
  <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-ink"><div className="h-full bg-orange" style={{ width: `${v}%` }} /></div>
);
const Box = ({ l, v, c }: { l: string; v: string; c: string }) => (
  <div className="rounded-xl bg-ink p-3"><div className="text-[10px] uppercase tracking-wider text-cream/55">{l}</div><div className="font-display text-lg" style={{ color: c }}>{v}</div></div>
);
const Empty = () => <p className="py-10 text-center text-sm text-cream/50">Complete your first quarter to see charts.</p>;
