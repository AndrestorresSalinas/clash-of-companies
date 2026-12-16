"use client";

import { useMemo, type ReactNode } from "react";
import { ECON, INDUSTRIES } from "@/engine/data";
import { productionLimits } from "@/engine/finance";
import { OPERATIONS, operate, setDecisions, type OperationId } from "@/engine/game";
import type { Decisions } from "@/engine/types";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";
import { Button, Panel, Term } from "../../ui";
import { projection } from "../derive";

function Choice<T extends string>({ value, options, onChange, disabled }: { value: T; options: { v: T; label: string; sub: ReactNode; color: string }[]; onChange: (v: T) => void; disabled: boolean }) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {options.map((o) => (
        <button key={o.v} disabled={disabled} onClick={() => onChange(o.v)} aria-pressed={value === o.v}
          className={`rounded-xl border-[3px] p-3 text-left text-sm transition disabled:opacity-50 ${value === o.v ? "border-midnight text-midnight shadow-retro" : "border-cream/15 bg-ink hover:border-cream/40"}`}
          style={value === o.v ? { background: o.color } : undefined}>
          <div className="font-display">{o.label}</div>
          <div className={`text-xs ${value === o.v ? "text-midnight/80" : "text-cream/60"}`}>{o.sub}</div>
        </button>
      ))}
    </div>
  );
}

export default function Operations() {
  const { state, act } = useGame();
  const p = useMemo(() => (state ? projection(state) : null), [state]);
  if (!state || !p) return null;
  const d = state.decisions;
  const disabled = state.phase !== "decide";
  const set = (patch: Partial<Decisions>) => act((s) => setDecisions(s, patch));
  const lim = productionLimits(state);
  const ind = INDUSTRIES[state.company.industry];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl text-sky sm:text-3xl">Operations</h1>
        <p className="text-sm text-cream/70">Set this quarter&apos;s strategy. The forecast updates instantly — every number comes from the simulation engine.</p>
      </div>

      <div className="sticky top-[64px] z-20 grid grid-cols-2 gap-2 rounded-2xl border-2 border-midnight bg-forest p-3 shadow-retro sm:grid-cols-5">
        <Mini l="Units" v={`${p.unitsProduced} / ${p.demand} demand`} />
        <Mini l="Revenue" v={fmtMoney(p.revenue)} />
        <Mini l="Profit" v={fmtMoney(p.profit)} c={p.profit < 0 ? "#FF8A2F" : "#6FDC1E"} />
        <Mini l="Emissions" v={`${Math.round(p.metrics.emissions)} t`} c="#FBF8F1" />
        <Mini l="ESG → Overall" v={`${p.esgScore} → ${p.overallScore}`} c="#2ED3E6" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Pricing" accent="#FF8A2F">
          <Choice value={d.price} disabled={disabled} onChange={(v) => set({ price: v })} options={[
            { v: "budget", label: "Budget", sub: `${fmtMoney(ind.unitPrice * ECON.priceMult.budget)}/unit · +30% demand`, color: "#FF8A2F" },
            { v: "standard", label: "Standard", sub: `${fmtMoney(ind.unitPrice)}/unit`, color: "#FBF8F1" },
            { v: "premium", label: "Premium", sub: `${fmtMoney(ind.unitPrice * ECON.priceMult.premium)}/unit · −25% demand, green buyers ×1.3`, color: "#B06BFF" },
          ]} />
        </Panel>

        <Panel title={<Term k="Utilisation">Production utilisation</Term>} accent="#2ED3E6">
          <div className="flex items-center gap-3">
            <input type="range" className="slider flex-1" min={50} max={120} step={5} value={d.utilisation} disabled={disabled}
              onChange={(e) => set({ utilisation: Number(e.target.value) })} aria-label="Utilisation" />
            <span className="w-14 text-right font-display text-xl text-sky">{d.utilisation}%</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-[11px] text-cream/70">
            <div className={lim.binding === "capacity" ? "text-lime" : ""}>Capacity limit: {Math.floor(lim.byCapacity)}</div>
            <div className={lim.binding === "workforce" ? "text-lime" : ""}>Workforce limit: {Math.floor(lim.byWorkforce)}</div>
            <div className={lim.binding === "energy" ? "text-lime" : ""}>Energy limit: {Math.floor(lim.byEnergy)}</div>
          </div>
          {d.utilisation > 100 && <p className="mt-2 text-xs text-orange">Overtime: +50% wage premium on extra units and −{d.utilisation - 100} welfare.</p>}
        </Panel>

        <Panel title="Energy contract" accent="#6FDC1E">
          <Choice value={d.energyMix} disabled={disabled} onChange={(v) => set({ energyMix: v })} options={[
            { v: "fossil", label: "Fossil", sub: `$${ECON.energyPrice.fossil}/MWh · ${ECON.emissionFactor.fossil} tCO₂/MWh · 0% renewable`, color: "#FF8A2F" },
            { v: "grid", label: "Grid mix", sub: `$${ECON.energyPrice.grid}/MWh · ${ECON.emissionFactor.grid} tCO₂/MWh · 30% renewable`, color: "#FBF8F1" },
            { v: "renewable", label: "Green PPA", sub: `$${ECON.energyPrice.renewable}/MWh · ~0 tCO₂ · 100% renewable`, color: "#6FDC1E" },
          ]} />
          <p className="mt-2 text-xs text-cream/60">Self-generated power from your own solar/wind (${ECON.selfGenCost}/MWh) is used first. You need {Math.round(p.metrics.energyUsedMWh)} MWh this quarter.</p>
        </Panel>

        <Panel title="People" accent="#B06BFF">
          <Choice value={d.wages} disabled={disabled} onChange={(v) => set({ wages: v })} options={[
            { v: "low", label: "Low pay", sub: `${fmtMoney(ECON.wagePerEmployee.low)}/employee/Q · welfare 25`, color: "#FF8A2F" },
            { v: "market", label: "Market", sub: `${fmtMoney(ECON.wagePerEmployee.market)} · welfare 55`, color: "#FBF8F1" },
            { v: "high", label: "Living wage+", sub: `${fmtMoney(ECON.wagePerEmployee.high)} · welfare 80`, color: "#6FDC1E" },
          ]} />
          <div className="mt-3 flex items-center gap-3 text-sm">
            <span className="w-40 text-cream/70">Community & training</span>
            <input type="range" className="slider flex-1" min={0} max={150_000} step={10_000} value={d.community} disabled={disabled}
              onChange={(e) => set({ community: Number(e.target.value) })} aria-label="Community investment" />
            <span className="w-16 text-right font-display text-purple">{fmtMoney(d.community)}</span>
          </div>
        </Panel>

        <Panel title={<Term k="Supplier responsibility">Suppliers</Term>} accent="#FF8A2F">
          <Choice value={d.suppliers} disabled={disabled} onChange={(v) => set({ suppliers: v })} options={[
            { v: "cheapest", label: "Cheapest", sub: "Lowest material cost · responsibility 40", color: "#FF8A2F" },
            { v: "certified", label: "Certified", sub: "+10% material cost · responsibility 75", color: "#6FDC1E" },
          ]} />
        </Panel>

        <Panel title="Marketing" accent="#2ED3E6">
          <div className="flex items-center gap-3">
            <input type="range" className="slider flex-1" min={0} max={300_000} step={25_000} value={d.marketing} disabled={disabled}
              onChange={(e) => set({ marketing: Number(e.target.value) })} aria-label="Marketing spend" />
            <span className="w-16 text-right font-display text-sky">{fmtMoney(d.marketing)}</span>
          </div>
          <p className="mt-2 text-xs text-cream/60">Diminishing returns: the first $50k lifts demand ~12%; $300k only ~34%.</p>
        </Panel>
      </div>

      <Panel title="Capital projects" accent="#6FDC1E" right={<span className="text-xs text-cream/60">Available: <b className="text-lime">{fmtMoney(state.capital)}</b></span>}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(OPERATIONS) as OperationId[]).map((id) => {
            const o = OPERATIONS[id];
            return (
              <div key={id} className="flex flex-col rounded-xl bg-ink p-3">
                <div className="font-display text-sm">{o.label}</div>
                <div className="flex-1 text-xs text-cream/60">{o.description}</div>
                <Button size="sm" variant={id === "layoff" ? "orange" : "lime"} className="mt-2" disabled={disabled || state.capital < o.cost}
                  onClick={() => act((s) => operate(s, id), { sfx: "buy" })}>
                  {fmtMoney(o.cost)}
                </Button>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

function Mini({ l, v, c = "#FBF8F1" }: { l: string; v: string; c?: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-cream/55">{l}</div>
      <div className="font-display text-sm" style={{ color: c }}>{v}</div>
    </div>
  );
}
