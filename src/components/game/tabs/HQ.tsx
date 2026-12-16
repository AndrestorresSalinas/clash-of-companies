"use client";

import { Hammer, Play, ScanSearch, Wrench, X } from "lucide-react";
import Base from "@/components/base/Base";
import { buildStructure, canBuildStructure, MAX_STRUCTURE_LEVEL, nextStructureCost, STRUCTURE_BY_ID, STRUCTURES, type StructureId } from "@/engine/structures";
import { collect, creditStorage, type CollectorId } from "@/engine/base";
import { BUILD_CREWS } from "@/engine/upgrades";
import { useMemo, useState } from "react";
import type { CityZone } from "@/components/City";
import { INDUSTRIES, UPGRADE_BY_ID } from "@/engine/data";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";
import { Button, Delta, Panel, Term } from "../../ui";
import { cityVisual, projection } from "../derive";
import RightPanel from "../RightPanel";
import type { TabId } from "../Shell";

const ZONE_TAB: Record<CityZone, TabId> = {
  hq: "finance", factory: "operations", energy: "technology", circular: "technology", logistics: "technology", bio: "technology", people: "sustainability",
};

export default function HQ({ go, onEndQuarter }: { go: (t: TabId) => void; onEndQuarter: () => void }) {
  const { state, act } = useGame();
  const [buildMode, setBuildMode] = useState(false);
  const [picked, setPicked] = useState<StructureId | null>(null);
  const p = useMemo(() => (state ? projection(state) : null), [state]);
  if (!state || !p) return null;
  const last = state.history.at(-1);
  const building = state.upgrades.filter((u) => u.roundsLeft > 0);
  const ind = INDUSTRIES[state.company.industry];
  const decide = state.phase === "decide";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-cream/55">{ind.emoji} {ind.name} · {state.player.university}</div>
          <h1 className="font-display text-2xl text-lime sm:text-3xl">Company Headquarters</h1>
        </div>
        <p className="text-xs text-cream/60">Your 3D campus. Every decision changes it.</p>
      </div>

      <div className="relative">
        <Base
          v={cityVisual(state)}
          structures={state.structures}
          uncollected={state.uncollected}
          onCollect={(id) => act((s) => collect(s, id as CollectorId), { sfx: "buy" })}
          onSelect={(z) => go(ZONE_TAB[z])}
          onPlot={buildMode ? (id) => setPicked(id) : undefined}
          plotCosts={Object.fromEntries(STRUCTURES.map((d) => [d.id, nextStructureCost(state, d.id)]))}
          className="h-[78vh] min-h-[420px] shadow-retro-purple sm:h-[72vh] sm:min-h-[560px]"
        />
        <button onClick={() => { setBuildMode((b) => !b); setPicked(null); }}
          className={`absolute bottom-2 right-2 flex h-16 w-16 flex-col items-center justify-center rounded-3xl font-display text-xs ring-[3px] ring-midnight transition active:translate-y-[6px] active:shadow-none sm:bottom-3 sm:right-3 sm:h-24 sm:w-24 sm:text-base ${buildMode ? "bg-gradient-to-b from-[#8af24a] to-lime text-midnight shadow-[0_6px_0_0_#3f8f0c]" : "bg-gradient-to-b from-[#ffe07a] to-gold text-midnight shadow-[0_6px_0_0_#b8860b]"}`}>
          <Hammer size={28} /> {buildMode ? "DONE" : "BUILD"}
        </button>
        {buildMode && !picked && (
          <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center sm:top-20">
            <div className="rounded-full bg-midnight/85 px-4 py-1.5 text-xs font-bold text-cream ring-2 ring-gold">Build mode · tap a plot to build or upgrade an eco structure</div>
          </div>
        )}
        {picked && <StructureSheet id={picked} onClose={() => setPicked(null)} />}
        <div className="absolute right-2 top-2 w-36 space-y-2 sm:right-3 sm:top-3 sm:w-60">
          <ResBar icon="💰" label="Capital" value={`$${Math.round(state.capital / 1000).toLocaleString()}k`} pct={Math.min(100, (state.capital / 3_000_000) * 100)} color="#FFC233" />
          <ResBar icon="🌿" label="Green Credits" value={`${Math.floor(state.greenCredits)} / ${creditStorage(state)}`} pct={(state.greenCredits / creditStorage(state)) * 100} color="#6FDC1E" />
        </div>
        <div className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-cream px-2 py-1 text-[10px] ring-[3px] ring-midnight sm:left-3 sm:top-3 sm:px-3 sm:text-xs font-bold text-midnight shadow-retro">
          <Wrench size={14} /> Build crews {BUILD_CREWS - building.length}/{BUILD_CREWS}
        </div>
        <button onClick={() => go("audits")} className="absolute bottom-2 left-2 flex h-16 w-16 flex-col items-center justify-center rounded-3xl bg-gradient-to-b from-[#ffb057] to-orange font-display text-xs ring-[3px] ring-midnight sm:bottom-3 sm:left-3 sm:text-base text-midnight shadow-[0_6px_0_0_#c4561a] transition hover:brightness-110 active:translate-y-[6px] active:shadow-none sm:h-24 sm:w-24">
          <ScanSearch size={30} /> AUDIT!
        </button>
        <div className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 rounded-xl bg-midnight/80 px-3 py-1 text-[11px] text-cream/80 sm:block">Drag to rotate · scroll to zoom · right-drag to pan · tap 🌿 to collect</div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <Panel title={`Quarter ${state.round} forecast`} right={<span className="text-[10px] uppercase text-cream/50">live projection · based on your current plan</span>}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Proj label="Revenue" term="Revenue" v={fmtMoney(p.revenue)} d={last ? p.revenue - last.revenue : 0} money />
            <Proj label="Profit" term="Profit" v={fmtMoney(p.profit)} d={last ? p.profit - last.profit : 0} money color={p.profit < 0 ? "#FF8A2F" : "#6FDC1E"} />
            <Proj label="ESG" term="ESG score" v={`${p.esgScore}`} d={p.esgScore - (last?.esgScore ?? 50)} color="#2ED3E6" />
            <Proj label="Overall" term="Overall score" v={`${p.overallScore}`} d={p.overallScore - (last?.overallScore ?? 50)} color="#FF8A2F" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-cream/70">
            <div>🏭 {p.unitsProduced} units · demand {p.demand}</div>
            <div>🌫️ {Math.round(p.metrics.emissions)} tCO₂</div>
            <div>⚡ {Math.round(p.metrics.renewablePct)}% renewable</div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="sky" size="sm" onClick={() => go("operations")}>Adjust strategy</Button>
            <Button variant="purple" size="sm" onClick={() => go("technology")}>Invest in tech</Button>
            {decide && <Button size="sm" onClick={onEndQuarter}><Play size={14} /> End quarter {state.round}</Button>}
          </div>
        </Panel>

        <Panel title={<><Hammer size={14} /> Construction & assets</>} accent="#B06BFF">
          <ul className="space-y-1.5 text-sm">
            <li className="flex justify-between"><span className="text-cream/70">Production capacity</span><b>{state.productionCapacity}</b></li>
            <li className="flex justify-between"><span className="text-cream/70">Workforce</span><b>{state.workforce}</b></li>
            <li className="flex justify-between"><span className="text-cream/70">Energy capacity</span><b>{state.energyCapacity}</b></li>
            <li className="flex justify-between"><span className="text-cream/70">Technologies online</span><b>{state.upgrades.filter((u) => u.roundsLeft === 0).length}/16</b></li>
          </ul>
          <div className="mt-3 text-xs uppercase tracking-wider text-cream/50">Under construction</div>
          {building.length ? (
            <ul className="mt-1 space-y-1 text-sm">
              {building.map((b) => (
                <li key={b.id} className="flex justify-between"><span>🏗️ {UPGRADE_BY_ID[b.id].name}</span><span className="text-orange">{b.roundsLeft}Q</span></li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-cream/50">Nothing yet — visit Technology.</p>
          )}
        </Panel>
      </div>

      <div className="xl:hidden">
        <RightPanel go={go} />
      </div>
    </div>
  );
}

function StructureSheet({ id, onClose }: { id: StructureId; onClose: () => void }) {
  const { state, act } = useGame();
  if (!state) return null;
  const def = STRUCTURE_BY_ID[id];
  const lv = state.structures[id] ?? 0;
  const cost = nextStructureCost(state, id);
  const chk = canBuildStructure(state, id);
  return (
    <div className="absolute inset-x-2 bottom-20 z-20 sm:inset-x-auto sm:bottom-auto sm:right-3 sm:top-24 sm:w-80">
      <div className="glass rounded-3xl border-2 border-white/15 p-4 shadow-[0_8px_0_0_rgba(4,10,20,0.55)]">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-2xl shadow-[0_3px_0_0_#b8b0a0]">{def.icon}</div>
            <div>
              <div className="font-display text-lg leading-tight text-cream">{def.name}</div>
              <div className="text-xs text-cream/60">{lv ? `Level ${lv} / ${MAX_STRUCTURE_LEVEL}` : "Not built yet"}</div>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-cream/70 hover:bg-white/10"><X size={18} /></button>
        </div>
        <p className="mt-2 text-sm text-cream/80">{def.description}</p>
        <div className="mt-2 flex gap-1">
          {Array.from({ length: MAX_STRUCTURE_LEVEL }).map((_, i) => <div key={i} className={`h-2 flex-1 rounded-full ${i < lv ? "bg-lime" : "bg-white/10"}`} />)}
        </div>
        <div className="mt-3 rounded-2xl bg-ink/70 p-2.5 text-sm"><span className="text-cream/60">Each level:</span> <b className="text-lime">{def.effect}</b></div>
        {cost !== null ? (
          <Button className="mt-3 w-full" disabled={!chk.ok} onClick={() => act((s) => buildStructure(s, id), { sfx: "buy" })}>
            {lv ? "Upgrade" : "Build"} · {cost} 🌿
          </Button>
        ) : (
          <div className="mt-3 rounded-2xl bg-lime/15 p-2 text-center font-display text-sm text-lime">Max level reached</div>
        )}
        {!chk.ok && cost !== null && <p className="mt-2 text-center text-xs text-orange">{chk.reason} — collect credits or pass Practice lessons.</p>}
      </div>
    </div>
  );
}

function ResBar({ icon, label, value, pct, color }: { icon: string; label: string; value: string; pct: number; color: string }) {
  return (
    <div className="relative pr-5" title={label}>
      <div className="relative h-7 overflow-hidden rounded-full bg-midnight/70 ring-2 ring-midnight sm:h-8">
        <div className="absolute inset-y-0 left-0 rounded-full transition-all" style={{ width: `${Math.max(6, Math.min(100, pct))}%`, background: `linear-gradient(180deg, ${color}, ${color}cc)`, boxShadow: "inset 0 3px 0 rgba(255,255,255,0.35)" }} />
        <div className="relative flex h-full items-center justify-end pr-6 font-display text-sm text-white text-outline [-webkit-text-stroke:2px_#0e1a2b] [text-shadow:none] sm:text-base">{value}</div>
      </div>
      <div className="absolute -right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-cream text-xl ring-[3px] ring-midnight shadow-[0_3px_0_0_rgba(4,10,20,0.6)] sm:h-11 sm:w-11">{icon}</div>
    </div>
  );
}

function Proj({ label, v, d, color = "#FBF8F1", money = false, term }: { label: string; v: string; d: number; color?: string; money?: boolean; term: string }) {
  return (
    <div className="rounded-xl bg-ink p-3">
      <div className="text-[10px] uppercase tracking-wider text-cream/55"><Term k={term}>{label}</Term></div>
      <div className="font-display text-xl" style={{ color }}>{v}</div>
      <div className="text-xs">{money ? <span className={d >= 0 ? "text-lime" : "text-orange"}>{d >= 0 ? "▲" : "▼"} {fmtMoney(Math.abs(d))}</span> : <Delta v={d} />}</div>
    </div>
  );
}
