import { ECON, INDUSTRIES } from "./data";
import { computeEsgSubscores, weightedEsg } from "./esg";
import { aggregateModifiers } from "./modifiers";
import { financialScore, netWorth, overallScore } from "./scoring";
import { aggregateUpgradeEffects } from "./upgrades";
import type { EsgMetrics, GameState, QuarterResult } from "./types";
import { clamp } from "./util";

const RENEWABLE_SHARE = { fossil: 0, grid: ECON.gridRenewableShare, renewable: 1 } as const;
const WAGE_WELFARE = { low: 25, market: 55, high: 80 } as const;
const SUPPLIER_BASE = { cheapest: 40, certified: 75 } as const;

export function lastEsg(state: GameState) {
  return state.history.at(-1)?.esgScore ?? 50;
}

/** Demand for the quarter, before supply constraints. Fully deterministic. */
export function computeDemand(state: GameState) {
  const ind = INDUSTRIES[state.company.industry];
  const eff = aggregateUpgradeEffects(state);
  const mod = aggregateModifiers(state);
  const d = state.decisions;
  const market = ECON.baseDemand * Math.pow(1 + ind.growth, state.round - 1);
  const priceF = ECON.priceDemand[d.price];
  const repF = 0.85 + state.reputation * 0.003;
  const greenBoost = d.price === "premium" ? 1.3 : 1;
  const esgF = Math.max(0.5, 1 + ((lastEsg(state) - 50) / 100) * 0.4 * ind.greenSensitivity * greenBoost * mod.greenDemandMult);
  const mktF = 1 + 0.12 * Math.log2(1 + d.marketing / 50_000);
  return market * priceF * repF * esgF * mktF * mod.demandMult * eff.demandMult;
}

/** Maximum units the company can physically produce with its capacity, people and energy. */
export function productionLimits(state: GameState) {
  const eff = aggregateUpgradeEffects(state);
  const mod = aggregateModifiers(state);
  const byCapacity = (state.productionCapacity * state.decisions.utilisation) / 100;
  const byWorkforce = state.workforce * 1.2; // overtime allows up to +20%
  const byEnergy = (state.energyCapacity + eff.energyCapacity) / eff.energyIntensityMult;
  const units = Math.max(0, Math.floor(Math.min(byCapacity, byWorkforce, byEnergy) * mod.productionMult));
  const binding = byCapacity <= byWorkforce && byCapacity <= byEnergy ? "capacity" : byWorkforce <= byEnergy ? "workforce" : "energy";
  return { byCapacity, byWorkforce, byEnergy, units, binding };
}

/**
 * Simulate one financial quarter for the current state and decisions.
 * Pure function — does not mutate state.
 */
export function simulateQuarter(state: GameState): QuarterResult {
  const ind = INDUSTRIES[state.company.industry];
  const eff = aggregateUpgradeEffects(state);
  const mod = aggregateModifiers(state);
  const d = state.decisions;
  const notes: string[] = [];

  // --- Volume ---
  const { units, binding } = productionLimits(state);
  const demand = computeDemand(state);
  const sold = Math.min(units, Math.round(demand));
  const unsold = units - sold;
  if (demand > units * 1.15) notes.push(`Demand outstripped supply (limited by ${binding}). Consider expanding.`);
  if (unsold > 0) notes.push(`${unsold} units went unsold — overproduction creates waste.`);

  // --- Revenue ---
  const price = ind.unitPrice * ECON.priceMult[d.price] * eff.priceMult * mod.priceMult;
  const revenue = sold * price;

  // --- Costs ---
  const materials = units * ind.materialCost * ECON.supplierCostMult[d.suppliers] * eff.materialCostMult * mod.materialCostMult;
  const wage = ECON.wagePerEmployee[d.wages] * mod.wageMult;
  const overtimeUnits = Math.max(0, units - state.workforce);
  const labour = state.workforce * wage + overtimeUnits * wage * (ECON.overtimePremium - 1);

  const energyUsedMWh = units * ind.energyPerUnit * eff.energyIntensityMult;
  const selfGen = Math.min(eff.selfGenMWh, energyUsedMWh);
  const bought = energyUsedMWh - selfGen;
  const fossilMult = d.energyMix === "renewable" ? 1 : mod.fossilPriceMult;
  const boughtPrice = ECON.energyPrice[d.energyMix] * eff.energyPriceMult * mod.energyPriceMult * fossilMult;
  const energy = bought * boughtPrice + selfGen * ECON.selfGenCost;

  const logistics = sold * ind.logisticsCost * eff.logisticsCostMult;
  const overhead = ECON.overheadBase + 1_000 * Math.max(0, state.productionCapacity - 100);

  const emissionsEnergy = bought * ECON.emissionFactor[d.energyMix];
  const emissionsProcess = units * ind.processEmissions * eff.processEmissionMult;
  const emissionsLogistics = sold * ind.logisticsEmissions * eff.logisticsEmissionMult;
  const emissions = emissionsEnergy + emissionsProcess + emissionsLogistics;
  const carbonTaxRate = ECON.carbonTaxBase + mod.carbonTaxAdd;
  const carbonTax = emissions * carbonTaxRate;
  const maintenance = eff.maintenanceBase * ECON.maintenanceRate;
  const debtInterest = state.debt * ECON.debtInterest;

  const costs = {
    materials, labour, energy, logistics, overhead,
    marketing: d.marketing, community: d.community, carbonTax, maintenance,
  };
  const operatingCosts = Object.values(costs).reduce((a, b) => a + b, 0) + debtInterest;
  const preTaxProfit = revenue - operatingCosts;
  const tax = Math.max(0, preTaxProfit) * ECON.corporateTax;
  const profit = preTaxProfit - tax;
  const capitalEnd = state.capital + profit;

  // --- ESG metrics ---
  const renewablePct = energyUsedMWh > 0 ? ((selfGen + bought * RENEWABLE_SHARE[d.energyMix]) / energyUsedMWh) * 100 : 0;
  const recycledPct = clamp(15 + eff.recycledPct);
  const wasteTonnes = units * ind.wastePerUnit * eff.wasteMult + unsold * 0.5;
  const waterIntensityMult = eff.waterMult * mod.waterMult;
  const waterML = units * ind.waterPerUnit * waterIntensityMult;
  const overtimePenalty = Math.max(0, d.utilisation - 100) * 1.0;
  const workforceWelfare = clamp(WAGE_WELFARE[d.wages] + Math.min(15, d.community / 10_000) + mod.welfareBonus - overtimePenalty);
  const supplierResponsibility = clamp(SUPPLIER_BASE[d.suppliers] + eff.supplierBonus);
  const energyEfficiency = clamp(50 + (1 - eff.energyIntensityMult) * 125);
  const metrics: EsgMetrics = {
    emissions,
    carbonIntensity: revenue > 0 ? emissions / (revenue / 1_000_000) : emissions,
    energyUsedMWh,
    energyEfficiency,
    renewablePct,
    wasteTonnes,
    recycledPct,
    waterML,
    workforceWelfare,
    supplierResponsibility,
  };
  const esgSub = computeEsgSubscores({ metrics, industry: ind, wasteMult: eff.wasteMult, waterIntensityMult });
  const esgScore = weightedEsg(esgSub, mod.esgBonus);

  // --- Reputation drifts toward ESG performance; unmet demand hurts a bit ---
  let reputation = state.reputation + (esgScore - state.reputation) * 0.25;
  if (demand > units * 1.3) reputation -= 1;
  reputation = Math.round(clamp(reputation));

  // --- Scores ---
  const nw = netWorth(state, capitalEnd);
  const margin = revenue > 0 ? profit / revenue : -1;
  const fin = financialScore({ margin, revenue, baselineRevenue: ECON.baseDemand * ind.unitPrice, netWorth: nw, round: state.round });

  return {
    round: state.round,
    decisions: { ...d },
    unitsProduced: units,
    unitsSold: sold,
    demand: Math.round(demand),
    revenue,
    costs,
    operatingCosts,
    capex: state.capexThisRound,
    preTaxProfit,
    tax,
    profit,
    cashFlow: profit - state.capexThisRound,
    capitalEnd,
    metrics,
    esgSub,
    esgScore,
    financialScore: fin,
    overallScore: overallScore(fin, esgScore),
    reputation,
    carbonTaxRate,
    debtInterest,
    netWorth: nw,
    notes,
  };
}
