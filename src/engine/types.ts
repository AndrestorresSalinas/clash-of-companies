// Core strongly-typed data model for the Clash of Companies simulation.
// All game logic is deterministic: the same seed + same decisions => the same results.

export type IndustryId = "technology" | "fashion" | "manufacturing" | "food" | "logistics" | "energy";
export type PricePosition = "budget" | "standard" | "premium";
export type EnergyMix = "fossil" | "grid" | "renewable";
export type WagePolicy = "low" | "market" | "high";
export type SupplierPolicy = "cheapest" | "certified";
export type UpgradeBranch = "energy" | "circular" | "logistics" | "bio";
export type Phase = "event" | "decide" | "report" | "finished";

export interface Industry {
  id: IndustryId;
  name: string;
  tagline: string;
  emoji: string;
  /** Revenue per production unit at "standard" price. */
  unitPrice: number;
  /** Material cost per unit. */
  materialCost: number;
  /** MWh of energy required per unit. */
  energyPerUnit: number;
  /** Direct process emissions (tCO2) per unit. */
  processEmissions: number;
  /** Logistics emissions (tCO2) per unit. */
  logisticsEmissions: number;
  /** Logistics cost per unit. */
  logisticsCost: number;
  /** Waste (tonnes) per unit. */
  wastePerUnit: number;
  /** Water (megalitres) per unit. */
  waterPerUnit: number;
  /** How much customers reward ESG (multiplier on green demand effect). */
  greenSensitivity: number;
  /** Base demand growth per quarter. */
  growth: number;
}

export interface Decisions {
  price: PricePosition;
  /** Production utilisation in percent of capacity (50–120). */
  utilisation: number;
  energyMix: EnergyMix;
  wages: WagePolicy;
  suppliers: SupplierPolicy;
  /** Marketing spend this quarter in $. */
  marketing: number;
  /** Community & training investment in $. */
  community: number;
}

export interface UpgradeEffects {
  selfGenMWh?: number; // renewable self generation per quarter
  energyIntensityMult?: number; // multiplies MWh per unit
  energyCapacity?: number; // adds energy capacity units
  processEmissionMult?: number;
  logisticsEmissionMult?: number;
  logisticsCostMult?: number;
  materialCostMult?: number;
  wasteMult?: number;
  recycledPct?: number; // adds recycled share points
  waterMult?: number;
  supplierBonus?: number; // supplier responsibility points
  demandMult?: number; // green product demand boost
  priceMult?: number; // eco premium on price
  energyPriceMult?: number; // smart management lowers bought energy price
}

export interface Upgrade {
  id: string;
  branch: UpgradeBranch;
  tier: number;
  name: string;
  description: string;
  cost: number;
  /** Quarters until the upgrade becomes active. */
  buildTime: number;
  requires: string[];
  effects: UpgradeEffects;
  financialBenefit: string;
  esgBenefit: string;
}

export interface OwnedUpgrade {
  id: string;
  purchasedRound: number;
  roundsLeft: number; // 0 => active
}

export interface Modifier {
  id: string;
  label: string;
  roundsLeft: number;
  carbonTaxAdd?: number; // $ per tonne
  energyPriceMult?: number;
  fossilPriceMult?: number;
  demandMult?: number;
  greenDemandMult?: number; // multiplies the ESG demand effect
  materialCostMult?: number;
  waterMult?: number;
  priceMult?: number;
  productionMult?: number;
  esgBonus?: number;
  welfareBonus?: number;
  wageMult?: number;
}

export type EventModifier = Omit<Modifier, "id">;

export interface EventEffect {
  capital?: number;
  reputation?: number;
  esgBonus?: number; // one-quarter bonus applied via modifier
  modifier?: EventModifier | EventModifier[];
  grantUpgrade?: string; // installs an upgrade instantly (still requires cost via capital effect)
  workforce?: number;
  utilisationCap?: number;
}

export interface EventOption {
  id: string;
  label: string;
  description: string;
  effect: EventEffect;
  /** Minimum capital needed to choose this option. */
  requiresCapital?: number;
  /** Text preview of consequences (generated from effect). */
}

export interface GameEvent {
  id: string;
  title: string;
  kind: "crisis" | "opportunity" | "market";
  headline: string;
  description: string;
  options: EventOption[];
}

export interface EsgMetrics {
  emissions: number; // tCO2 per quarter
  carbonIntensity: number; // tCO2 per $M revenue
  energyUsedMWh: number;
  energyEfficiency: number; // 0-100 score
  renewablePct: number; // 0-100
  wasteTonnes: number;
  recycledPct: number; // 0-100
  waterML: number;
  workforceWelfare: number; // 0-100
  supplierResponsibility: number; // 0-100
}

export interface EsgSubscores {
  carbon: number;
  renewables: number;
  efficiency: number;
  circularity: number;
  water: number;
  welfare: number;
  suppliers: number;
}

export interface QuarterResult {
  round: number;
  decisions: Decisions;
  unitsProduced: number;
  unitsSold: number;
  demand: number;
  revenue: number;
  costs: {
    materials: number;
    labour: number;
    energy: number;
    logistics: number;
    overhead: number;
    marketing: number;
    community: number;
    carbonTax: number;
    maintenance: number;
  };
  operatingCosts: number;
  capex: number; // spent during the quarter on upgrades/expansions/events
  preTaxProfit: number;
  tax: number;
  profit: number;
  cashFlow: number;
  capitalEnd: number;
  metrics: EsgMetrics;
  esgSub: EsgSubscores;
  esgScore: number;
  financialScore: number;
  overallScore: number;
  reputation: number;
  eventId?: string;
  eventChoice?: string;
  carbonTaxRate: number;
  debtInterest: number;
  netWorth: number;
  notes: string[];
}

export interface Player {
  name: string;
  university: string;
  squad: string;
  logo: string; // logo id
}

export interface CompanyInfo {
  name: string;
  industry: IndustryId;
}

export interface NewsItem {
  round: number;
  kind: "news" | "alert" | "event" | "achievement" | "info";
  text: string;
}

export interface GameState {
  version: number;
  id: string;
  seed: number;
  createdAt: string;
  player: Player;
  company: CompanyInfo;
  round: number; // current quarter (1..TOTAL_ROUNDS)
  phase: Phase;
  capital: number;
  reputation: number;
  workforce: number;
  productionCapacity: number;
  energyCapacity: number;
  decisions: Decisions;
  upgrades: OwnedUpgrade[];
  modifiers: Modifier[];
  pendingEvent: string | null; // event id
  eventHistory: { round: number; eventId: string; optionId: string }[];
  capexThisRound: number;
  capexLog: { round: number; label: string; amount: number }[];
  history: QuarterResult[];
  completedChallenges: { id: string; round: number }[];
  achievements: { id: string; round: number }[];
  news: NewsItem[];
  pitch: Pitch | null;
  debt: number;
  /** Green Credits — the second resource, produced by collectors and spent on audits. */
  greenCredits: number;
  /** Credits waiting in each collector building, tap to collect. */
  uncollected: Record<string, number>;
  /** Audits this company has carried out on other companies. */
  audits: AuditRecord[];
  /** Eco structures built with credits: structure id → level (1–3). */
  structures: Record<string, number>;
  /** Practice Academy progress. */
  practice: PracticeState;
}

export interface PracticeState {
  xp: number;
  best: Record<string, number>; // lesson id → best stars (0–3)
  streak: number; // consecutive days with a passed lesson
  lastDay: string | null; // YYYY-MM-DD
}

export interface Pitch {
  overview: string;
  businessModel: string;
  financial: string;
  sustainability: string;
  decisions: string;
  growth: string;
  submittedAt: string;
}

export interface Competitor {
  id: string;
  name: string;
  university: string;
  squad: string;
  industry: IndustryId;
  archetype: string;
  logo: string;
  financialScore: number;
  esgScore: number;
  overallScore: number;
  simulated: true;
}

export type AuditArea = "carbon" | "renewables" | "circularity" | "water" | "welfare" | "suppliers";
export type FindingLevel = "major" | "minor" | "clean";

export interface AuditFinding {
  area: AuditArea;
  targetScore: number;
  yourScore: number;
  result: FindingLevel;
  learned: boolean; // target is clearly better than you => best practice learned
}

export interface AuditRecord {
  id: string;
  round: number;
  targetId: string;
  targetName: string;
  simulated: boolean;
  findings: AuditFinding[];
  stars: number; // 0..3
  credits: number; // bounty earned
  cost: number;
}
