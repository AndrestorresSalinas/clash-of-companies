import { ACHIEVEMENT_BY_ID } from "@/engine/achievements";
import { CHALLENGES } from "@/engine/challenges";
import { INDUSTRIES, UPGRADE_BY_ID } from "@/engine/data";
import { overallScore } from "@/engine/scoring";
import type { GameState } from "@/engine/types";
import { prisma } from "./db";

/** Server-side sanity validation of a client save. Rejects impossible values. */
export function validateState(s: unknown): { ok: true; state: GameState } | { ok: false; error: string } {
  const st = s as GameState;
  if (!st || typeof st !== "object") return { ok: false, error: "Missing state" };
  if (typeof st.id !== "string" || !/^co_[a-z0-9_-]+$/i.test(st.id)) return { ok: false, error: "Invalid id" };
  if (!st.company?.name || st.company.name.length > 40) return { ok: false, error: "Invalid company name" };
  if (!st.player?.name || st.player.name.length > 40) return { ok: false, error: "Invalid player name" };
  if (!(st.company.industry in INDUSTRIES)) return { ok: false, error: "Invalid industry" };
  if (!Number.isFinite(st.capital) || st.capital < 0) return { ok: false, error: "Capital cannot be negative" };
  if (!Number.isInteger(st.round) || st.round < 1 || st.round > 8) return { ok: false, error: "Invalid round" };
  if (st.reputation < 0 || st.reputation > 100) return { ok: false, error: "Invalid reputation" };
  if (st.workforce < 0 || st.productionCapacity < 0 || st.energyCapacity < 0) return { ok: false, error: "Negative resources" };
  if (!Array.isArray(st.history) || st.history.length > 8) return { ok: false, error: "Invalid history" };
  for (const q of st.history) {
    for (const v of [q.esgScore, q.financialScore, q.overallScore]) if (!(v >= 0 && v <= 100)) return { ok: false, error: "Score out of range" };
    if (q.overallScore !== overallScore(q.financialScore, q.esgScore)) return { ok: false, error: "Score mismatch" };
  }
  if (!Number.isFinite(st.greenCredits) || st.greenCredits < 0) return { ok: false, error: "Invalid credits" };
  if (!st.structures || Object.values(st.structures).some((l) => !(Number.isInteger(l) && l >= 0 && l <= 3))) return { ok: false, error: "Invalid structures" };
  if (!st.practice || !(st.practice.xp >= 0) || Object.values(st.practice.best ?? {}).some((b) => !(b >= 0 && b <= 3))) return { ok: false, error: "Invalid practice progress" };
  if (!Array.isArray(st.audits) || st.audits.some((a) => !(a.stars >= 0 && a.stars <= 3))) return { ok: false, error: "Invalid audits" };
  if (!Array.isArray(st.upgrades) || st.upgrades.some((u) => !UPGRADE_BY_ID[u.id])) return { ok: false, error: "Invalid upgrades" };
  return { ok: true, state: st };
}

export async function saveGame(state: GameState) {
  const last = state.history.at(-1);
  const userId = `u_${state.id}`;
  const company = {
    name: state.company.name,
    industry: state.company.industry,
    logo: state.player.logo,
    capital: state.capital,
    revenue: last?.revenue ?? 0,
    profit: last?.profit ?? 0,
    esgScore: last?.esgScore ?? 50,
    financialScore: last?.financialScore ?? 50,
    reputation: state.reputation,
    overallScore: last?.overallScore ?? 50,
    round: state.round,
    phase: state.phase,
    seed: state.seed,
    stateJson: JSON.stringify(state),
  };
  await prisma.$transaction(async (tx) => {
    await tx.user.upsert({
      where: { id: userId },
      create: { id: userId, name: state.player.name, university: state.player.university, squad: state.player.squad || "Solo" },
      update: { name: state.player.name, university: state.player.university, squad: state.player.squad || "Solo" },
    });
    await tx.company.upsert({ where: { id: state.id }, create: { id: state.id, ownerId: userId, ...company }, update: company });
    const resources = {
      energy: state.energyCapacity,
      materials: last?.costs.materials ?? 0,
      workforce: state.workforce,
      productionCapacity: state.productionCapacity,
    };
    await tx.companyResources.upsert({ where: { companyId: state.id }, create: { companyId: state.id, ...resources }, update: resources });
    for (const q of state.history) {
      const data = {
        revenue: q.revenue, expenses: q.operatingCosts, profit: q.profit, emissions: q.metrics.emissions, esgScore: q.esgScore,
        decisions: JSON.stringify({ ...q.decisions, event: q.eventId, choice: q.eventChoice }),
      };
      await tx.gameRound.upsert({
        where: { companyId_roundNumber: { companyId: state.id, roundNumber: q.round } },
        create: { companyId: state.id, roundNumber: q.round, ...data },
        update: data,
      });
    }
    for (const u of state.upgrades) {
      const def = UPGRADE_BY_ID[u.id];
      const data = { name: def.name, category: def.branch, cost: def.cost, benefits: `${def.financialBenefit} · ${def.esgBenefit}`, unlocked: u.roundsLeft === 0, roundsLeft: u.roundsLeft };
      await tx.upgrade.upsert({ where: { companyId_key: { companyId: state.id, key: u.id } }, create: { companyId: state.id, key: u.id, ...data }, update: data });
    }
    for (const a of state.achievements) {
      const def = ACHIEVEMENT_BY_ID[a.id];
      if (!def) continue;
      await tx.achievement.upsert({
        where: { playerId_key: { playerId: userId, key: a.id } },
        create: { playerId: userId, key: a.id, title: def.title, description: def.description },
        update: {},
      });
    }
    for (const a of state.audits ?? []) {
      await tx.audit.upsert({
        where: { id: a.id },
        create: { id: a.id, auditorId: state.id, targetId: a.targetId, targetName: a.targetName, round: a.round, stars: a.stars, credits: a.credits, findings: JSON.stringify(a.findings) },
        update: {},
      });
    }
    for (const ch of CHALLENGES) {
      const done = state.completedChallenges.find((c) => c.id === ch.id);
      const data = { title: ch.title, description: ch.description, reward: `$${ch.reward.capital / 1000}k + ${ch.reward.reputation} reputation`, completed: !!done, completedAt: done ? new Date() : null };
      await tx.challenge.upsert({ where: { companyId_key: { companyId: state.id, key: ch.id } }, create: { companyId: state.id, key: ch.id, ...data }, update: { completed: !!done } });
    }
  });
}
