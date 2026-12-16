/**
 * The ISEP campaign in one place: the message used everywhere, the leaderboard
 * prize rules and the published membership facts. Change copy here, not in pages.
 */
import type { LeaderboardEntry } from "./game";

export const CAMPAIGN = {
  /** The one message. */
  message: "Every business is a sustainability business.",
  /** The promise that follows it everywhere. */
  promise: "ISEP gets you ready for yours.",
  /** Game tagline (secondary). */
  tagline: "Build smarter. Grow greener. Win bigger.",
  hashtag: "#EveryBusiness",
  client: "A student campaign concept for ISEP",
  joinUrl: "https://www.isepglobal.org/membership/student/",
} as const;

/** The three human benefits from the brief, each with an emotive promise and rational value. */
export const PILLARS = [
  {
    id: "knowledge", title: "Knowledge", icon: "🧠", color: "#2ED3E6",
    feel: "Feel confident about your future.",
    value: "Learn the environmental challenges, current thinking and practical ways to make better business decisions — whatever sector you enter.",
    inGame: "Every decision shows its real impact, and the Practice Academy turns it into skills.",
    tab: "practice",
  },
  {
    id: "connection", title: "Connection", icon: "🤝", color: "#FFC233",
    feel: "Feel part of something bigger.",
    value: "Meet people who share your interests, learn from professionals and discover opportunities in a global community.",
    inGame: "Compete with classmates, audit each other and climb university and squad leaderboards.",
    tab: "leaderboard",
  },
  {
    id: "purpose", title: "Purpose", icon: "🌱", color: "#6FDC1E",
    feel: "Feel proud to show you care.",
    value: "Demonstrate your interest in sustainability and start building the knowledge to contribute to positive change.",
    inGame: "Earn credentials, pitch at the Green Ticket and win a free month of ISEP membership.",
    tab: "career",
  },
] as const;

/** Published student membership facts (from the ISEP brief). Always point people to the website for the latest. */
export const MEMBERSHIP_FACTS = [
  { label: "Who can join", value: "Students anywhere in the world, from any discipline, who can show they are students." },
  { label: "Free route", value: "Students on ISEP-approved courses may qualify for free membership." },
  { label: "Otherwise", value: "£33 for the application and first year." },
  { label: "Renewal", value: "£33 per year." },
] as const;

/** Leaderboard competition: proposed campaign reward, not yet confirmed by ISEP. */
export const PRIZE = {
  winners: 3,
  reward: "1 free month of ISEP student membership",
  short: "Free ISEP month",
  rules: [
    "The top 3 real players on the global leaderboard when the season closes win the prize.",
    "You must have played all 8 quarters.",
    "Simulated (SIM) companies can't win; if one is in the top 3, the prize passes down to the next real player.",
    "One prize per student. Winners still need to meet ISEP's student eligibility.",
    "Proposed campaign reward — subject to ISEP's approval.",
  ],
} as const;

/** Prize position (1-based) for each real player currently in the prize zone. */
export function prizeZone(board: LeaderboardEntry[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of board) {
    if (e.simulated) continue;
    out.set(e.id, out.size + 1);
    if (out.size >= PRIZE.winners) break;
  }
  return out;
}
