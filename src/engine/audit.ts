/**
 * Audits — instead of attacking other villages, players send audit teams to inspect
 * specific parts of other students' companies. Fully deterministic.
 *
 * Each audited area earns one star if it either uncovers a finding (target scores < 60)
 * or teaches you a best practice (target beats you by 10+ points).
 */
import { competitorsAtRound } from "./competitors";
import type { LeaderboardEntry } from "./game";
import type { AuditArea, AuditFinding, AuditRecord, EsgSubscores, GameState, Modifier } from "./types";
import { clamp, hashString } from "./util";

export const AUDIT_AREAS: Record<AuditArea, { name: string; icon: string; color: string; checks: string }> = {
  carbon: { name: "Carbon books", icon: "🌫️", color: "#FF8A2F", checks: "Emissions per $ of revenue" },
  renewables: { name: "Energy contracts", icon: "⚡", color: "#6FDC1E", checks: "Share of renewable power" },
  circularity: { name: "Waste & recycling", icon: "♻️", color: "#2ED3E6", checks: "Recycled inputs and waste" },
  water: { name: "Water use", icon: "💧", color: "#2ED3E6", checks: "Water per unit produced" },
  welfare: { name: "Labour practices", icon: "🤝", color: "#B06BFF", checks: "Pay, overtime and conditions" },
  suppliers: { name: "Supply chain", icon: "🔗", color: "#FF8A2F", checks: "Supplier ethics and sourcing" },
};

export const AUDIT_COST_PER_AREA = 15;
export const MAX_AUDIT_AREAS = 3;
export const AUDITS_PER_QUARTER = 2;
const BOUNTY = { major: 30, minor: 15, clean: 0 } as const;

export interface AuditTarget {
  id: string;
  name: string;
  logo: string;
  industry: string;
  simulated: boolean;
  esgScore: number;
  overallScore: number;
  sub: Record<AuditArea, number>;
}

/** Simulated competitors: sub-scores scatter deterministically around their ESG score. */
export function simulatedTargets(round: number): AuditTarget[] {
  return competitorsAtRound(round).map((c) => ({
    id: c.id, name: c.name, logo: c.logo, industry: c.industry, simulated: true, esgScore: c.esgScore, overallScore: c.overallScore,
    sub: Object.fromEntries((Object.keys(AUDIT_AREAS) as AuditArea[]).map((a) => [a, Math.round(clamp(c.esgScore + ((hashString(c.id + a) % 31) - 15)))])) as Record<AuditArea, number>,
  }));
}

/** Real players from the database (their latest quarter's sub-scores). */
export function playerTarget(e: LeaderboardEntry & { esgSub?: Partial<EsgSubscores> }): AuditTarget | null {
  if (!e.esgSub) return null;
  const sub = Object.fromEntries((Object.keys(AUDIT_AREAS) as AuditArea[]).map((a) => [a, Math.round(e.esgSub?.[a] ?? e.esgScore)])) as Record<AuditArea, number>;
  return { id: e.id, name: e.name, logo: e.logo, industry: e.industry, simulated: false, esgScore: e.esgScore, overallScore: e.overallScore, sub };
}

export function auditsThisQuarter(s: GameState) {
  return s.audits.filter((a) => a.round === s.round);
}

export function yourSubscores(s: GameState): Record<AuditArea, number> {
  const q = s.history.at(-1);
  return Object.fromEntries((Object.keys(AUDIT_AREAS) as AuditArea[]).map((a) => [a, Math.round(q?.esgSub[a] ?? 50)])) as Record<AuditArea, number>;
}

export function canAudit(s: GameState, target: AuditTarget, areas: AuditArea[]): { ok: boolean; reason?: string } {
  if (s.phase !== "decide") return { ok: false, reason: "Audits happen during the decision phase" };
  if (target.id === s.id) return { ok: false, reason: "You can't audit your own company" };
  if (!areas.length) return { ok: false, reason: "Pick at least one area to audit" };
  if (areas.length > MAX_AUDIT_AREAS) return { ok: false, reason: `Max ${MAX_AUDIT_AREAS} areas per audit` };
  if (new Set(areas).size !== areas.length || areas.some((a) => !(a in AUDIT_AREAS))) return { ok: false, reason: "Invalid areas" };
  if (auditsThisQuarter(s).length >= AUDITS_PER_QUARTER) return { ok: false, reason: `Only ${AUDITS_PER_QUARTER} audits per quarter` };
  if (auditsThisQuarter(s).some((a) => a.targetId === target.id)) return { ok: false, reason: "Already audited this company this quarter" };
  if (s.greenCredits < areas.length * AUDIT_COST_PER_AREA) return { ok: false, reason: "Not enough Green Credits" };
  return { ok: true };
}

export function evaluateAudit(s: GameState, target: AuditTarget, areas: AuditArea[]): AuditFinding[] {
  const you = yourSubscores(s);
  return areas.map((area) => {
    const t = target.sub[area];
    return { area, targetScore: t, yourScore: you[area], result: t < 40 ? "major" : t < 60 ? "minor" : "clean", learned: t >= you[area] + 10 };
  });
}

export function performAudit(s: GameState, target: AuditTarget, areas: AuditArea[]) {
  const check = canAudit(s, target, areas);
  if (!check.ok) return { ok: false as const, state: s, error: check.reason! };
  const findings = evaluateAudit(s, target, areas);
  const stars = findings.filter((f) => f.result !== "clean" || f.learned).length;
  const credits = findings.reduce((sum, f) => sum + BOUNTY[f.result], 0);
  const cost = areas.length * AUDIT_COST_PER_AREA;
  const learned = findings.filter((f) => f.learned);
  const record: AuditRecord = {
    id: `${s.id}_a${s.audits.length + 1}`, round: s.round, targetId: target.id, targetName: target.name, simulated: target.simulated,
    findings, stars, credits, cost,
  };
  const mods: Modifier[] = learned.length
    ? [{ id: `bp_${record.id}`, label: `Best practice from ${target.name}`, roundsLeft: 1, esgBonus: Math.min(3, learned.length) }]
    : [];
  const state: GameState = {
    ...s,
    greenCredits: s.greenCredits - cost + credits,
    reputation: clamp(s.reputation + stars),
    modifiers: [...s.modifiers, ...mods],
    audits: [...s.audits, record],
    news: [...s.news, { round: s.round, kind: "event", text: `Audit of ${target.name}: ${"★".repeat(stars)}${"☆".repeat(areas.length - stars)} · ${findings.filter((f) => f.result !== "clean").length} finding(s), ${learned.length} best practice(s).` }],
  };
  return { ok: true as const, state, record };
}
