import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID } from "./achievements";
import { CHALLENGES } from "./challenges";
import { competitorsAtRound } from "./competitors";
import { ECON, EVENT_BY_ID, STARTING, TOTAL_ROUNDS, UPGRADE_BY_ID } from "./data";
import { eventForRound, optionAvailability } from "./events";
import { simulateQuarter } from "./finance";
import { canBuyUpgrade } from "./upgrades";
import type { CompanyInfo, Decisions, EventModifier, GameState, Modifier, Pitch, Player } from "./types";
import { clamp } from "./util";
import { accrueCredits, STARTING_CREDITS } from "./base";

export const STATE_VERSION = 4;

export type ActionResult = { ok: true; state: GameState; message?: string } | { ok: false; state: GameState; error: string };
const fail = (state: GameState, error: string): ActionResult => ({ ok: false, state, error });

export const DEFAULT_DECISIONS: Decisions = {
  price: "standard", utilisation: 100, energyMix: "grid", wages: "market", suppliers: "cheapest", marketing: 50_000, community: 0,
};

export function createGame(player: Player, company: CompanyInfo, seed = Date.now() % 2_147_483_647): GameState {
  const name = company.name.trim();
  if (!player.name.trim()) throw new Error("Player name is required");
  if (!name) throw new Error("Company name is required");
  return {
    version: STATE_VERSION,
    id: `co_${seed.toString(36)}_${Math.abs(hashLite(name)).toString(36)}`,
    seed,
    createdAt: new Date().toISOString(),
    player: { ...player, name: player.name.trim() },
    company: { ...company, name },
    round: 1,
    phase: "decide",
    capital: STARTING.capital,
    reputation: STARTING.reputation,
    workforce: STARTING.workforce,
    productionCapacity: STARTING.productionCapacity,
    energyCapacity: STARTING.energyCapacity,
    decisions: { ...DEFAULT_DECISIONS },
    upgrades: [],
    modifiers: [],
    pendingEvent: null,
    eventHistory: [],
    capexThisRound: 0,
    capexLog: [],
    history: [],
    completedChallenges: [],
    achievements: [],
    news: [
      { round: 1, kind: "info", text: `Welcome, CEO ${player.name.trim()}! ${name} opens for business with $1M in capital.` },
      { round: 1, kind: "news", text: "Analysts: 'Investors increasingly reward companies that balance profit and planet.'" },
    ],
    pitch: null,
    debt: 0,
    greenCredits: STARTING_CREDITS,
    uncollected: {},
    audits: [],
    structures: {},
    practice: { xp: 0, best: {}, streak: 0, lastDay: null },
  };
}

function hashLite(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return h;
}

export function setDecisions(state: GameState, patch: Partial<Decisions>): ActionResult {
  if (state.phase !== "decide") return fail(state, "Decisions are locked outside the decision phase");
  const d = { ...state.decisions, ...patch };
  d.utilisation = Math.round(clamp(d.utilisation, 50, 120));
  d.marketing = Math.round(clamp(d.marketing, 0, 300_000));
  d.community = Math.round(clamp(d.community, 0, 150_000));
  const committed = d.marketing + d.community;
  // Marketing and community spend are paid during the quarter: they must be affordable.
  if (committed > state.capital) return fail(state, "You can't commit more marketing & community spend than your available capital");
  return { ok: true, state: { ...state, decisions: d } };
}

function spend(state: GameState, amount: number, label: string): GameState {
  return {
    ...state,
    capital: state.capital - amount,
    capexThisRound: state.capexThisRound + amount,
    capexLog: [...state.capexLog, { round: state.round, label, amount }],
  };
}

export function buyUpgrade(state: GameState, id: string): ActionResult {
  const check = canBuyUpgrade(state, id);
  if (!check.ok) return fail(state, check.reason!);
  const up = UPGRADE_BY_ID[id];
  let s = spend(state, up.cost, `Upgrade: ${up.name}`);
  s = {
    ...s,
    upgrades: [...s.upgrades, { id, purchasedRound: state.round, roundsLeft: up.buildTime }],
    news: [...s.news, { round: state.round, kind: "info", text: `Construction started: ${up.name} (online in ${up.buildTime}Q).` }],
  };
  return { ok: true, state: s, message: `${up.name} purchased!` };
}

export type OperationId = "expand_capacity" | "expand_energy" | "hire" | "layoff";

export const OPERATIONS: Record<OperationId, { label: string; cost: number; description: string }> = {
  expand_capacity: { label: "Expand production +20", cost: ECON.expansion.capacity.cost, description: "Build a new production line (+20 capacity). Raises overhead slightly." },
  expand_energy: { label: "Expand energy capacity +20", cost: ECON.expansion.energy.cost, description: "Bigger grid connection and substations (+20 energy capacity)." },
  hire: { label: "Hire 10 employees", cost: ECON.expansion.hire.cost, description: "Recruitment costs now; wages every quarter." },
  layoff: { label: "Lay off 10 employees", cost: ECON.expansion.layoff.cost, description: "Severance now, lower wages later. Hurts welfare and reputation." },
};

export function operate(state: GameState, op: OperationId): ActionResult {
  if (state.phase !== "decide") return fail(state, "Operations are only possible during the decision phase");
  const o = OPERATIONS[op];
  if (state.capital < o.cost) return fail(state, "Not enough capital");
  switch (op) {
    case "expand_capacity": {
      if (state.productionCapacity >= 200) return fail(state, "Maximum capacity reached (200)");
      const s = spend(state, o.cost, "Expand production capacity");
      return { ok: true, state: { ...s, productionCapacity: s.productionCapacity + ECON.expansion.capacity.amount }, message: "Production capacity +20" };
    }
    case "expand_energy": {
      if (state.energyCapacity >= 200) return fail(state, "Maximum energy capacity reached (200)");
      const s = spend(state, o.cost, "Expand energy capacity");
      return { ok: true, state: { ...s, energyCapacity: s.energyCapacity + ECON.expansion.energy.amount }, message: "Energy capacity +20" };
    }
    case "hire": {
      if (state.workforce >= 220) return fail(state, "Maximum workforce reached (220)");
      const s = spend(state, o.cost, "Hiring");
      return { ok: true, state: { ...s, workforce: s.workforce + ECON.expansion.hire.amount }, message: "+10 employees" };
    }
    case "layoff": {
      if (state.workforce <= 40) return fail(state, "Workforce cannot go below 40");
      const s = spend(state, o.cost, "Layoffs (severance)");
      const mod: Modifier = { id: `layoff_${state.round}_${s.modifiers.length}`, label: "Layoff morale hit", roundsLeft: 2, welfareBonus: -10 };
      return {
        ok: true,
        state: { ...s, workforce: s.workforce - ECON.expansion.layoff.amount, reputation: clamp(s.reputation - 3), modifiers: [...s.modifiers, mod] },
        message: "−10 employees",
      };
    }
  }
}

export function resolveEvent(state: GameState, optionId: string): ActionResult {
  if (state.phase !== "event" || !state.pendingEvent) return fail(state, "No event to resolve");
  const ev = EVENT_BY_ID[state.pendingEvent];
  const opt = ev.options.find((o) => o.id === optionId);
  if (!opt) return fail(state, "Unknown option");
  const avail = optionAvailability(state, ev, opt);
  if (!avail.ok) return fail(state, avail.reason!);
  const e = opt.effect;
  let s: GameState = { ...state };
  if (e.capital) {
    if (e.capital < 0) s = spend(s, -e.capital, `Event: ${ev.title}`);
    else s = { ...s, capital: s.capital + e.capital };
  }
  if (e.reputation) s.reputation = clamp(s.reputation + e.reputation);
  if (e.workforce) s.workforce = Math.max(40, s.workforce + e.workforce);
  const mods: EventModifier[] = e.modifier ? (Array.isArray(e.modifier) ? e.modifier : [e.modifier]) : [];
  if (e.esgBonus) mods.push({ label: `${ev.title}`, roundsLeft: 1, esgBonus: e.esgBonus });
  s.modifiers = [...s.modifiers, ...mods.map((m, i) => ({ ...m, id: `${ev.id}_${state.round}_${i}` }))];
  if (e.grantUpgrade) {
    const existing = s.upgrades.find((u) => u.id === e.grantUpgrade);
    if (existing) s.upgrades = s.upgrades.map((u) => (u.id === e.grantUpgrade ? { ...u, roundsLeft: 0 } : u));
    else s.upgrades = [...s.upgrades, { id: e.grantUpgrade, purchasedRound: state.round, roundsLeft: 0 }];
  }
  s.eventHistory = [...s.eventHistory, { round: state.round, eventId: ev.id, optionId }];
  s.pendingEvent = null;
  s.phase = "decide";
  s.news = [...s.news, { round: state.round, kind: "event", text: `${ev.title}: you chose “${opt.label}”.` }];
  return { ok: true, state: s, message: opt.label };
}

/** Close the quarter: run the simulation, apply results, tick timers, award challenges & achievements. */
export function endQuarter(state: GameState): ActionResult {
  if (state.phase !== "decide") return fail(state, "Resolve the current event first");
  const q = simulateQuarter(state);
  const ev = state.eventHistory.find((e) => e.round === state.round);
  if (ev) {
    q.eventId = ev.eventId;
    q.eventChoice = ev.optionId;
  }
  let capital = q.capitalEnd;
  let debt = state.debt;
  const news = [...state.news];
  if (capital < 0) {
    const loan = -capital * 1.1;
    debt += loan;
    capital = 0;
    news.push({ round: state.round, kind: "alert", text: `Cash ran out! Emergency bridge loan of $${Math.round(loan / 1000)}k at 6%/quarter.` });
  } else if (debt > 0 && capital > 300_000) {
    const repay = Math.min(debt, capital - 300_000);
    debt -= repay;
    capital -= repay;
    news.push({ round: state.round, kind: "info", text: `Repaid $${Math.round(repay / 1000)}k of debt.` });
  }

  let s: GameState = {
    ...state,
    capital,
    debt,
    reputation: q.reputation,
    history: [...state.history, q],
    capexThisRound: 0,
    news,
  };

  // Challenges (evaluated with the new history)
  for (const ch of CHALLENGES) {
    if (s.completedChallenges.some((c) => c.id === ch.id)) continue;
    if (ch.progress(s, q) >= 1) {
      s = {
        ...s,
        capital: s.capital + ch.reward.capital,
        reputation: clamp(s.reputation + ch.reward.reputation),
        completedChallenges: [...s.completedChallenges, { id: ch.id, round: state.round }],
        news: [...s.news, { round: state.round, kind: "achievement", text: `Challenge complete: ${ch.title}! +$${ch.reward.capital / 1000}k` }],
      };
    }
  }
  // Achievements
  for (const a of ACHIEVEMENTS) {
    if (s.achievements.some((x) => x.id === a.id)) continue;
    if (a.check(s, q)) {
      s = {
        ...s,
        achievements: [...s.achievements, { id: a.id, round: state.round }],
        news: [...s.news, { round: state.round, kind: "achievement", text: `Achievement unlocked: ${a.title}` }],
      };
    }
  }

  // Collectors produce Green Credits from the upgrades that ran this quarter
  s = accrueCredits(s, q.esgScore);

  // Tick construction and modifiers
  const upgrades = s.upgrades.map((u) => (u.roundsLeft > 0 ? { ...u, roundsLeft: u.roundsLeft - 1 } : u));
  for (const u of upgrades) {
    const before = s.upgrades.find((x) => x.id === u.id);
    if (before && before.roundsLeft > 0 && u.roundsLeft === 0) {
      s.news = [...s.news, { round: state.round + 1, kind: "info", text: `${UPGRADE_BY_ID[u.id].name} is now online!` }];
    }
  }
  const modifiers = s.modifiers.map((m) => ({ ...m, roundsLeft: m.roundsLeft - 1 })).filter((m) => m.roundsLeft > 0);
  s = { ...s, upgrades, modifiers, phase: "report" };
  return { ok: true, state: s };
}

/** After viewing the quarterly report: move to next quarter (and its event) or finish the game. */
export function advance(state: GameState): ActionResult {
  if (state.phase !== "report") return fail(state, "Nothing to advance");
  if (state.round >= TOTAL_ROUNDS) {
    let s: GameState = { ...state, phase: "finished" };
    if (greenTicketEligibility(s).eligible && !s.achievements.some((a) => a.id === "green_ticket")) {
      s = { ...s, achievements: [...s.achievements, { id: "green_ticket", round: state.round }] };
    }
    return { ok: true, state: s };
  }
  const round = state.round + 1;
  const ev = eventForRound(state.seed, round);
  const s: GameState = {
    ...state,
    round,
    phase: ev ? "event" : "decide",
    pendingEvent: ev?.id ?? null,
    news: ev ? [...state.news, { round, kind: "alert", text: `BREAKING: ${ev.headline}` }] : state.news,
  };
  return { ok: true, state: s };
}

export function currentScores(state: GameState) {
  const q = state.history.at(-1);
  return {
    financial: q?.financialScore ?? 50,
    esg: q?.esgScore ?? 50,
    overall: q?.overallScore ?? 50,
  };
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  university: string;
  squad: string;
  industry: string;
  logo: string;
  financialScore: number;
  esgScore: number;
  overallScore: number;
  simulated: boolean;
  isPlayer: boolean;
  archetype?: string;
  round?: number;
  esgSub?: Partial<import("./types").EsgSubscores>;
}

export function buildLeaderboard(state: GameState | null, others: LeaderboardEntry[] = []): LeaderboardEntry[] {
  const round = state ? Math.max(1, state.history.length) : 8;
  const comps: LeaderboardEntry[] = competitorsAtRound(round).map((c) => ({ ...c, isPlayer: false }));
  const entries = [...comps, ...others.filter((o) => o.id !== state?.id)];
  if (state) {
    const sc = currentScores(state);
    entries.push({
      id: state.id, name: state.company.name, university: state.player.university, squad: state.player.squad, industry: state.company.industry,
      logo: state.player.logo, financialScore: sc.financial, esgScore: sc.esg, overallScore: sc.overall, simulated: false, isPlayer: true, round: state.history.length,
    });
  }
  return entries.sort((a, b) => b.overallScore - a.overallScore || b.esgScore - a.esgScore);
}

export const GREEN_TICKET_SCORE = 65;

export function greenTicketEligibility(state: GameState) {
  const board = buildLeaderboard(state);
  const rank = board.findIndex((e) => e.isPlayer) + 1;
  const { overall } = currentScores(state);
  const eligible = state.round >= TOTAL_ROUNDS && state.history.length >= TOTAL_ROUNDS && (rank <= 3 || overall >= GREEN_TICKET_SCORE);
  return { eligible, rank, overall };
}

export function submitPitch(state: GameState, pitch: Omit<Pitch, "submittedAt">): ActionResult {
  if (state.phase !== "finished") return fail(state, "The Green Ticket opens after Quarter 8");
  if (!greenTicketEligibility(state).eligible) return fail(state, "Your company did not qualify for the Green Ticket");
  const fields = Object.values(pitch);
  if (fields.some((f) => f.trim().length < 10)) return fail(state, "Each pitch section needs at least 10 characters");
  return { ok: true, state: { ...state, pitch: { ...pitch, submittedAt: new Date().toISOString() } } };
}

export { ACHIEVEMENT_BY_ID };
