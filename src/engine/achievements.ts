import { UPGRADES } from "./data";
import { isActive } from "./upgrades";
import type { GameState, QuarterResult } from "./types";

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  /** Digital game credential shown in the ISEP Career Hub (not an accredited qualification). */
  credential: boolean;
  check: (s: GameState, q: QuarterResult) => boolean;
}

const branchActive = (s: GameState, b: string) => UPGRADES.filter((u) => u.branch === b && isActive(s, u.id)).length;

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "sustainable_finance_strategist", title: "Sustainable Finance Strategist", icon: "📈", color: "#6FDC1E", credential: true,
    description: "Financial score ≥ 65 with an ESG score ≥ 60 in the same quarter.",
    check: (_s, q) => q.financialScore >= 65 && q.esgScore >= 60,
  },
  {
    id: "circular_economy_innovator", title: "Circular Economy Innovator", icon: "♻️", color: "#2ED3E6", credential: true,
    description: "Run 3 or more Circular Economy technologies.",
    check: (s) => branchActive(s, "circular") >= 3,
  },
  {
    id: "carbon_management_champion", title: "Carbon Management Champion", icon: "🌍", color: "#B06BFF", credential: true,
    description: "Cut quarterly emissions by 40% versus your first quarter.",
    check: (s, q) => !!s.history[0] && q.round > 1 && q.metrics.emissions <= s.history[0].metrics.emissions * 0.6,
  },
  {
    id: "responsible_supply_chain_leader", title: "Responsible Supply Chain Leader", icon: "🔗", color: "#FF8A2F", credential: true,
    description: "Supplier responsibility ≥ 80 and workforce welfare ≥ 70.",
    check: (_s, q) => q.metrics.supplierResponsibility >= 80 && q.metrics.workforceWelfare >= 70,
  },
  {
    id: "open_for_business", title: "Open for Business", icon: "🏢", color: "#FBF8F1", credential: false,
    description: "Complete your first quarter as CEO.",
    check: () => true,
  },
  {
    id: "first_light", title: "First Light", icon: "☀️", color: "#6FDC1E", credential: false,
    description: "Bring your first renewable energy installation online.",
    check: (s) => branchActive(s, "energy") >= 1,
  },
  {
    id: "tech_tycoon", title: "Tech Tree Tycoon", icon: "🌳", color: "#B06BFF", credential: false,
    description: "Own 8 or more technologies.",
    check: (s) => s.upgrades.length >= 8,
  },
  {
    id: "millionaire_mindset", title: "Cash Machine", icon: "💰", color: "#FF8A2F", credential: false,
    description: "Earn $400k+ profit in a single quarter.",
    check: (_s, q) => q.profit >= 400_000,
  },
  {
    id: "green_ticket", title: "Green Ticket Finalist", icon: "🎟️", color: "#6FDC1E", credential: false,
    description: "Qualify for The Green Ticket final pitch.",
    check: () => false, // awarded by the game engine at the end of Quarter 8
  },
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
