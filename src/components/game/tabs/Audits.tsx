"use client";

import { AnimatePresence, motion } from "framer-motion";
import { API_ENABLED } from "@/lib/api";
import { ArrowLeft, ChevronRight, Search, ShieldAlert, Star } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Base, { AREA_SLOT, structuresFromScore, visualFromScores, type BaseSlot, type Marker } from "@/components/base/Base";
import {
  AUDIT_AREAS, AUDIT_COST_PER_AREA, AUDITS_PER_QUARTER, MAX_AUDIT_AREAS, auditsThisQuarter, canAudit, performAudit, playerTarget, simulatedTargets, type AuditTarget,
} from "@/engine/audit";
import { INDUSTRIES } from "@/engine/data";
import type { AuditArea, AuditFinding, AuditRecord } from "@/engine/types";
import { useGame, useRemoteEntries } from "@/lib/store";
import { Button, LogoMark, Panel } from "../../ui";
import type { TabId } from "../Shell";

const RESULT_STYLE = {
  major: { label: "MAJOR", color: "#FF8A2F" },
  minor: { label: "MINOR", color: "#FBF8F1" },
  clean: { label: "CLEAN", color: "#2ED3E6" },
};
const marker = (f: AuditFinding): Marker =>
  f.learned && f.result === "clean" ? { label: "★ LEARNED", color: "#6FDC1E" } : RESULT_STYLE[f.result];

interface Received { id: string; auditorName: string; auditorLogo: string; round: number; stars: number; findings: AuditFinding[] }

export default function Audits({ go }: { go: (t: TabId) => void }) {
  const { state, act, sfx } = useGame();
  const { entries } = useRemoteEntries();
  const [idx, setIdx] = useState(0);
  const [areas, setAreas] = useState<AuditArea[]>([]);
  const [run, setRun] = useState<{ record: AuditRecord; step: number } | null>(null);
  const [received, setReceived] = useState<Received[]>([]);

  const targets = useMemo<AuditTarget[]>(() => {
    if (!state) return [];
    const real = entries.filter((e) => e.id !== state.id).map(playerTarget).filter((t): t is AuditTarget => !!t);
    return [...real, ...simulatedTargets(Math.max(1, state.history.length))];
  }, [entries, state]);

  useEffect(() => {
    if (!state || !API_ENABLED) return;
    fetch(`/api/audits?target=${encodeURIComponent(state.id)}`).then((r) => r.json()).then((d) => setReceived(d.audits ?? [])).catch(() => {});
  }, [state?.id, state]);

  // step through the audit animation
  useEffect(() => {
    if (!run || run.step > run.record.findings.length) return;
    const t = setTimeout(() => {
      setRun((r) => (r ? { ...r, step: r.step + 1 } : r));
      if (run.step < run.record.findings.length) sfx(run.record.findings[run.step].result === "clean" && !run.record.findings[run.step].learned ? "click" : "buy");
      else sfx(run.record.stars >= 2 ? "fanfare" : "quarter");
    }, run.step === 0 ? 600 : 1000);
    return () => clearTimeout(t);
  }, [run, sfx]);

  if (!state) return null;
  const target = targets[idx % Math.max(1, targets.length)];
  const used = auditsThisQuarter(state).length;
  const cost = areas.length * AUDIT_COST_PER_AREA;
  const check = target ? canAudit(state, target, areas) : { ok: false, reason: "No targets" };

  const launch = () => {
    if (!target) return;
    let rec: AuditRecord | null = null;
    const ok = act((s) => {
      const r = performAudit(s, target, areas);
      if (!r.ok) return r;
      rec = r.record;
      return { ok: true, state: r.state };
    }, { sfx: "event" });
    if (ok && rec) setRun({ record: rec, step: 0 });
  };

  // ---------- RUNNING / RESULT ----------
  if (run && target) {
    const shown = run.record.findings.slice(0, run.step);
    const markers: Partial<Record<BaseSlot, Marker>> = Object.fromEntries(shown.map((f) => [AREA_SLOT[f.area], marker(f)]));
    const scanning = run.step < run.record.findings.length ? AREA_SLOT[run.record.findings[run.step].area] : null;
    const done = run.step > run.record.findings.length;
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl text-orange">Auditing {run.record.targetName}</h1>
          <div className="flex gap-1">{Array.from({ length: run.record.findings.length }).map((_, i) => (
            <Star key={i} size={30} className={i < Math.min(run.record.stars, shown.filter((f) => f.result !== "clean" || f.learned).length) ? "fill-lime text-midnight" : "text-cream/30"} />
          ))}</div>
        </div>
        <Base v={visualFromScores(target.name, target.esgScore, target.overallScore)} structures={structuresFromScore(target.esgScore)} markers={markers} scanning={scanning} labels={false} className="aspect-[16/10]" />
        <AnimatePresence>
          {done && (
            <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="rounded-3xl border-4 border-midnight bg-cream p-5 text-midnight shadow-retro-lime">
              <div className="text-center">
                <div className="font-display text-xs uppercase tracking-[0.3em] text-purple">Audit complete</div>
                <div className="my-2 flex justify-center gap-2">
                  {Array.from({ length: run.record.findings.length }).map((_, i) => (
                    <motion.div key={i} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: i * 0.25, type: "spring" }}>
                      <Star size={52} className={i < run.record.stars ? "fill-lime text-midnight" : "fill-midnight/10 text-midnight/30"} strokeWidth={2.5} />
                    </motion.div>
                  ))}
                </div>
                <div className="font-groovy text-3xl">{run.record.stars === run.record.findings.length ? "Flawless audit!" : run.record.stars > 0 ? "Solid audit" : "Nothing to report"}</div>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {run.record.findings.map((f) => (
                  <div key={f.area} className="rounded-xl border-2 border-midnight bg-white/60 p-3 text-sm">
                    <div className="font-display text-xs">{AUDIT_AREAS[f.area].icon} {AUDIT_AREAS[f.area].name}</div>
                    <div className="mt-1">Them <b>{f.targetScore}</b> · You <b>{f.yourScore}</b></div>
                    <div className="mt-1 text-xs">
                      {f.result === "major" && "Major non-compliance found. Bounty +30 🌿"}
                      {f.result === "minor" && "Minor issues found. Bounty +15 🌿"}
                      {f.result === "clean" && (f.learned ? "Clean — and better than you. Best practice learned: +ESG next quarter." : "Compliant. Nothing new learned.")}
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-center text-sm font-semibold">
                Spent {run.record.cost} 🌿 · Bounty +{run.record.credits} 🌿 · Reputation +{run.record.stars}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <Button onClick={() => { setRun(null); setAreas([]); setIdx((i) => i + 1); }}>Back to audits</Button>
                <Button variant="purple" onClick={() => go("hq")}>Return home</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ---------- SELECT & PLAN ----------
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <button onClick={() => go("hq")} className="flex items-center gap-1 text-xs text-cream/60 hover:text-lime"><ArrowLeft size={14} /> Home base</button>
          <div className="mt-1 text-xs font-extrabold uppercase tracking-[0.25em] text-gold">🤝 Connection · learn from each other</div>
          <h1 className="font-display text-2xl text-orange sm:text-3xl">Audit other companies</h1>
          <p className="max-w-2xl text-sm text-cream/70">
            Don&apos;t attack, audit. Send teams to inspect chosen parts of another student&apos;s company. Each area earns a ⭐ if you uncover a finding (bounty in Green Credits) or learn a best practice from someone who does it better (ESG boost next quarter).
          </p>
        </div>
        <div className="rounded-xl border-2 border-midnight bg-lime px-3 py-1.5 font-display text-sm text-midnight shadow-retro">🌿 {Math.floor(state.greenCredits)} · audits {used}/{AUDITS_PER_QUARTER} this Q</div>
      </div>

      {target && (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="relative">
            <Base v={visualFromScores(target.name, target.esgScore, target.overallScore)} structures={structuresFromScore(target.esgScore)} labels={false} className="aspect-[16/10]" />
            <div className="absolute left-3 top-3 flex items-center gap-2 rounded-2xl border-[3px] border-midnight bg-cream px-3 py-2 text-midnight shadow-retro">
              <LogoMark id={target.logo} size={36} />
              <div>
                <div className="font-display text-sm leading-tight">{target.name}</div>
                <div className="text-[11px]">{target.simulated ? "SIM · " : "Player · "}{INDUSTRIES[target.industry as keyof typeof INDUSTRIES]?.name ?? target.industry} · score {target.overallScore}</div>
              </div>
            </div>
            <button onClick={() => { setIdx((i) => i + 1); setAreas([]); sfx("click"); }}
              className="absolute bottom-3 right-3 flex items-center gap-1 rounded-2xl border-[3px] border-midnight bg-orange px-4 py-3 font-display text-sm text-midnight shadow-retro hover:-translate-y-0.5">
              Next <ChevronRight size={18} />
            </button>
          </div>

          <Panel title="Assemble audit teams" accent="#FF8A2F" right={<span className="text-xs text-cream/60">{AUDIT_COST_PER_AREA} 🌿 per team · max {MAX_AUDIT_AREAS}</span>}>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(AUDIT_AREAS) as AuditArea[]).map((a) => {
                const on = areas.includes(a);
                return (
                  <button key={a} aria-pressed={on}
                    onClick={() => setAreas((cur) => (on ? cur.filter((x) => x !== a) : cur.length < MAX_AUDIT_AREAS ? [...cur, a] : cur))}
                    className={`rounded-xl border-[3px] p-2.5 text-left transition ${on ? "border-midnight text-midnight shadow-retro" : "border-cream/15 bg-ink hover:border-cream/40"}`}
                    style={on ? { background: AUDIT_AREAS[a].color } : undefined}>
                    <div className="text-xl">{AUDIT_AREAS[a].icon}</div>
                    <div className="font-display text-xs">{AUDIT_AREAS[a].name}</div>
                    <div className={`text-[10px] ${on ? "text-midnight/70" : "text-cream/50"}`}>{AUDIT_AREAS[a].checks}</div>
                  </button>
                );
              })}
            </div>
            <Button className="mt-4 w-full" size="lg" variant="orange" disabled={!check.ok} onClick={launch}>
              <Search /> Launch audit · {cost} 🌿
            </Button>
            {!check.ok && <p className="mt-2 text-center text-xs text-orange">{check.reason}</p>}
            <p className="mt-2 text-[11px] text-cream/50">Results use the company&apos;s real ESG sub-scores from its latest quarter. Low score → finding. Much higher than yours → you learn from them.</p>
          </Panel>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Your audit log" accent="#6FDC1E">
          {state.audits.length ? (
            <ul className="space-y-2 text-sm">
              {[...state.audits].reverse().map((a) => (
                <li key={a.id} className="flex items-center justify-between rounded-xl bg-ink px-3 py-2">
                  <span><span className="text-cream/50">Q{a.round}</span> {a.targetName} {a.simulated && <span className="rounded bg-purple/40 px-1 text-[9px] font-bold">SIM</span>}
                    <span className="block text-[11px] text-cream/50">{a.findings.map((f) => `${AUDIT_AREAS[f.area].icon} ${f.result}${f.learned ? "+learned" : ""}`).join(" · ")}</span></span>
                  <span className="text-lime">{"★".repeat(a.stars)}<span className="text-cream/30">{"★".repeat(a.findings.length - a.stars)}</span></span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-cream/50">No audits yet. Pick a target above.</p>}
        </Panel>
        <Panel title={<><ShieldAlert size={14} /> Audits on your company</>} accent="#B06BFF">
          {received.length ? (
            <ul className="space-y-2 text-sm">
              {received.map((a) => (
                <li key={a.id} className="flex items-center justify-between rounded-xl bg-ink px-3 py-2">
                  <span className="flex items-center gap-2"><LogoMark id={a.auditorLogo} size={24} /> {a.auditorName}
                    <span className="text-[11px] text-cream/50">{a.findings.map((f) => `${AUDIT_AREAS[f.area].icon} ${f.result}`).join(" · ")}</span></span>
                  <span className="text-orange">{"★".repeat(a.stars)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-cream/50">No one has audited you yet. Other players on this server can audit your company once you&apos;ve finished a quarter — keep your weak spots fixed!</p>}
        </Panel>
      </div>
    </div>
  );
}
