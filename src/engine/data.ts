import type { Industry, IndustryId, Upgrade, GameEvent } from "./types";

export const TOTAL_ROUNDS = 8;

export const STARTING = {
  capital: 1_000_000,
  productionCapacity: 100,
  workforce: 100,
  reputation: 50,
  esgScore: 50,
  energyCapacity: 100,
} as const;

/** Economic constants used by the finance engine. */
export const ECON = {
  wagePerEmployee: { low: 7_500, market: 9_000, high: 10_500 },
  overheadBase: 300_000,
  energyPrice: { fossil: 110, grid: 140, renewable: 175 }, // $ per MWh bought
  selfGenCost: 25, // $ per MWh O&M of own renewables
  emissionFactor: { fossil: 0.85, grid: 0.45, renewable: 0.02 }, // tCO2 per MWh
  gridRenewableShare: 0.3,
  carbonTaxBase: 25, // $ per tonne
  supplierCostMult: { cheapest: 1.0, certified: 1.1 },
  priceMult: { budget: 0.85, standard: 1.0, premium: 1.12 },
  priceDemand: { budget: 1.3, standard: 1.0, premium: 0.75 },
  corporateTax: 0.2,
  maintenanceRate: 0.02,
  debtInterest: 0.06,
  overtimePremium: 1.5,
  baseDemand: 100,
  expansion: { capacity: { amount: 20, cost: 220_000 }, energy: { amount: 20, cost: 90_000 }, hire: { amount: 10, cost: 15_000 }, layoff: { amount: 10, cost: 40_000 } },
} as const;

export const INDUSTRIES: Record<IndustryId, Industry> = {
  technology: {
    id: "technology", name: "Technology", emoji: "💾", tagline: "Chips, clouds & code. Energy-hungry data centres.",
    unitPrice: 25_300, materialCost: 8_000, energyPerUnit: 14, processEmissions: 1.0, logisticsEmissions: 0.6,
    logisticsCost: 600, wastePerUnit: 1.2, waterPerUnit: 0.8, greenSensitivity: 1.0, growth: 0.04,
  },
  fashion: {
    id: "fashion", name: "Fashion & Retail", emoji: "🧵", tagline: "Fast trends, faster waste. Gen-Z is watching.",
    unitPrice: 27_300, materialCost: 9_500, energyPerUnit: 8, processEmissions: 2.0, logisticsEmissions: 2.4,
    logisticsCost: 1_800, wastePerUnit: 3.0, waterPerUnit: 4.0, greenSensitivity: 1.4, growth: 0.03,
  },
  manufacturing: {
    id: "manufacturing", name: "Manufacturing", emoji: "⚙️", tagline: "Heavy industry, heavy footprint, huge upside.",
    unitPrice: 29_400, materialCost: 10_500, energyPerUnit: 16, processEmissions: 4.5, logisticsEmissions: 2.0,
    logisticsCost: 1_500, wastePerUnit: 4.0, waterPerUnit: 2.0, greenSensitivity: 0.8, growth: 0.025,
  },
  food: {
    id: "food", name: "Food & Beverage", emoji: "🥤", tagline: "Feed the city. Mind the water and the packaging.",
    unitPrice: 26_200, materialCost: 8_500, energyPerUnit: 9, processEmissions: 2.5, logisticsEmissions: 2.2,
    logisticsCost: 1_600, wastePerUnit: 3.5, waterPerUnit: 6.0, greenSensitivity: 1.2, growth: 0.03,
  },
  logistics: {
    id: "logistics", name: "Logistics & Transport", emoji: "🚚", tagline: "Move the world. Fleets are your footprint.",
    unitPrice: 25_800, materialCost: 5_000, energyPerUnit: 10, processEmissions: 1.0, logisticsEmissions: 6.5,
    logisticsCost: 4_500, wastePerUnit: 1.5, waterPerUnit: 0.6, greenSensitivity: 1.0, growth: 0.03,
  },
  energy: {
    id: "energy", name: "Energy", emoji: "⚡", tagline: "Power the transition — or get left behind by it.",
    unitPrice: 23_400, materialCost: 7_000, energyPerUnit: 6, processEmissions: 7.0, logisticsEmissions: 1.0,
    logisticsCost: 900, wastePerUnit: 2.0, waterPerUnit: 3.0, greenSensitivity: 1.1, growth: 0.035,
  },
};

export const UNIVERSITIES = [
  "Hult International Business School",
  "Hult — London Campus",
  "Hult — Boston Campus",
  "Hult — Dubai Campus",
  "Hult — San Francisco Campus",
  "Other University",
];

export const LOGOS = [
  { id: "leaf", label: "Leaf" },
  { id: "bolt", label: "Bolt" },
  { id: "sun", label: "Sun" },
  { id: "wave", label: "Wave" },
  { id: "mountain", label: "Peak" },
  { id: "atom", label: "Atom" },
  { id: "rocket", label: "Rocket" },
  { id: "flower", label: "Bloom" },
] as const;

export const DEMO_SQUADS = ["Team Photosynthesis", "Carbon Crushers", "The Circular Collective", "Net Zero Heroes"];

export const UPGRADES: Upgrade[] = [
  // A. GREEN ENERGY
  { id: "solar_panels", branch: "energy", tier: 1, name: "Solar Panels", cost: 220_000, buildTime: 1, requires: [],
    description: "Rooftop and car-park solar arrays generate your own clean electricity.",
    effects: { selfGenMWh: 350 }, financialBenefit: "350 MWh/qtr at $25 instead of buying from the grid", esgBenefit: "Higher renewable %, lower carbon" },
  { id: "smart_grid", branch: "energy", tier: 2, name: "Smart Electricity Management", cost: 150_000, buildTime: 1, requires: ["solar_panels"],
    description: "AI-driven load balancing cuts waste and shifts demand to cheap hours.",
    effects: { energyIntensityMult: 0.85, energyPriceMult: 0.9 }, financialBenefit: "-15% energy per unit, -10% bought energy price", esgBenefit: "Energy efficiency ↑" },
  { id: "wind_turbines", branch: "energy", tier: 2, name: "Wind Turbines", cost: 320_000, buildTime: 2, requires: ["solar_panels"],
    description: "A small on-site wind farm. Big upfront cost, near-zero running cost.",
    effects: { selfGenMWh: 500 }, financialBenefit: "500 MWh/qtr of near-free power", esgBenefit: "Renewable % ↑↑, carbon ↓↓" },
  { id: "energy_storage", branch: "energy", tier: 3, name: "Energy Storage", cost: 260_000, buildTime: 1, requires: ["wind_turbines", "smart_grid"],
    description: "Battery banks capture surplus renewables for night shifts.",
    effects: { selfGenMWh: 200, energyCapacity: 20 }, financialBenefit: "+200 MWh usable renewables, +20 energy capacity", esgBenefit: "Renewable % ↑" },
  // B. CIRCULAR ECONOMY
  { id: "recycling_infra", branch: "circular", tier: 1, name: "Recycling Infrastructure", cost: 180_000, buildTime: 1, requires: [],
    description: "Sorting lines and collection points for production scrap.",
    effects: { recycledPct: 25, wasteMult: 0.8 }, financialBenefit: "Lower waste handling", esgBenefit: "+25 pts recycled materials, -20% waste" },
  { id: "material_recovery", branch: "circular", tier: 2, name: "Material Recovery", cost: 240_000, buildTime: 2, requires: ["recycling_infra"],
    description: "Recover valuable inputs from returned and end-of-life products.",
    effects: { materialCostMult: 0.92, recycledPct: 20 }, financialBenefit: "-8% material costs", esgBenefit: "+20 pts recycled materials" },
  { id: "waste_reduction", branch: "circular", tier: 2, name: "Waste Reduction Program", cost: 140_000, buildTime: 1, requires: ["recycling_infra"],
    description: "Lean, zero-waste production with water re-use loops.",
    effects: { wasteMult: 0.7, waterMult: 0.85 }, financialBenefit: "Less scrap, lower water bills", esgBenefit: "-30% waste, -15% water" },
  { id: "reusable_packaging", branch: "circular", tier: 3, name: "Reusable Packaging", cost: 160_000, buildTime: 1, requires: ["waste_reduction"],
    description: "Returnable crates and refill systems customers love.",
    effects: { wasteMult: 0.85, logisticsCostMult: 0.95, demandMult: 1.04 }, financialBenefit: "+4% demand, -5% logistics cost", esgBenefit: "-15% waste" },
  // C. SUSTAINABLE LOGISTICS
  { id: "route_optimisation", branch: "logistics", tier: 1, name: "Optimised Transport Routes", cost: 90_000, buildTime: 1, requires: [],
    description: "Route-planning software: fewer empty trucks, fewer kilometres.",
    effects: { logisticsCostMult: 0.85, logisticsEmissionMult: 0.85 }, financialBenefit: "-15% logistics cost", esgBenefit: "-15% transport emissions" },
  { id: "ev_fleet", branch: "logistics", tier: 2, name: "Electric Delivery Vehicles", cost: 280_000, buildTime: 2, requires: ["route_optimisation"],
    description: "Swap diesel vans for an electric fleet.",
    effects: { logisticsEmissionMult: 0.45, logisticsCostMult: 0.9 }, financialBenefit: "-10% logistics cost", esgBenefit: "-55% transport emissions" },
  { id: "sustainable_suppliers", branch: "logistics", tier: 2, name: "Sustainable Suppliers", cost: 150_000, buildTime: 1, requires: ["route_optimisation"],
    description: "Audit and onboard suppliers with fair labour and low-carbon practices.",
    effects: { supplierBonus: 20, processEmissionMult: 0.92, materialCostMult: 1.03 }, financialBenefit: "+3% material cost (the price of responsibility)", esgBenefit: "+20 supplier responsibility, -8% process emissions" },
  { id: "low_carbon_distribution", branch: "logistics", tier: 3, name: "Low-Carbon Distribution", cost: 220_000, buildTime: 1, requires: ["ev_fleet"],
    description: "Micro-hubs, cargo bikes and rail for the last mile.",
    effects: { logisticsEmissionMult: 0.7, demandMult: 1.03 }, financialBenefit: "+3% demand from faster green delivery", esgBenefit: "-30% transport emissions" },
  // D. BIO-INNOVATION
  { id: "sustainable_design", branch: "bio", tier: 1, name: "Sustainable Product Design", cost: 130_000, buildTime: 1, requires: [],
    description: "Design for durability, repair and disassembly.",
    effects: { wasteMult: 0.9, energyIntensityMult: 0.95, priceMult: 1.03 }, financialBenefit: "+3% price premium", esgBenefit: "-10% waste, -5% energy" },
  { id: "biodegradable_materials", branch: "bio", tier: 2, name: "Biodegradable Materials", cost: 200_000, buildTime: 2, requires: ["sustainable_design"],
    description: "Plant-based inputs that return safely to nature.",
    effects: { processEmissionMult: 0.85, wasteMult: 0.85, demandMult: 1.05, materialCostMult: 1.04 }, financialBenefit: "+5% demand, +4% material cost", esgBenefit: "-15% process emissions, -15% waste" },
  { id: "alternative_materials", branch: "bio", tier: 2, name: "Alternative Materials", cost: 230_000, buildTime: 2, requires: ["sustainable_design"],
    description: "Mycelium, algae and recycled composites replace virgin inputs.",
    effects: { materialCostMult: 0.93, processEmissionMult: 0.85, supplierBonus: 5 }, financialBenefit: "-7% material costs", esgBenefit: "-15% process emissions" },
  { id: "green_manufacturing", branch: "bio", tier: 3, name: "Green Manufacturing", cost: 380_000, buildTime: 2, requires: ["biodegradable_materials", "alternative_materials"],
    description: "Electrified, closed-loop production lines. The flagship upgrade.",
    effects: { energyIntensityMult: 0.8, processEmissionMult: 0.7, waterMult: 0.75 }, financialBenefit: "-20% energy per unit", esgBenefit: "-30% process emissions, -25% water" },
];

export const UPGRADE_BY_ID: Record<string, Upgrade> = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

export const BRANCHES = {
  energy: { name: "Green Energy", color: "#6FDC1E" },
  circular: { name: "Circular Economy", color: "#2ED3E6" },
  logistics: { name: "Sustainable Logistics", color: "#FF8A2F" },
  bio: { name: "Bio-Innovation", color: "#B06BFF" },
} as const;

export const EVENTS: GameEvent[] = [
  {
    id: "carbon_tax", title: "Carbon Tax Shock", kind: "crisis", headline: "Government slaps +$50/tonne on CO₂ for the next 4 quarters",
    description: "A new carbon tax lands. Every tonne you emit now costs $50 more. The dirtier your operations, the harder this bites.",
    options: [
      { id: "pay", label: "Pay the tax", description: "Absorb the cost and keep operating as normal.", effect: { modifier: { label: "Carbon tax +$50/t", roundsLeft: 4, carbonTaxAdd: 50 } } },
      { id: "invest", label: "Invest in renewable energy", description: "Fast-track solar panels now (−$220k, active immediately). The tax still applies, but you emit far less.", requiresCapital: 220_000,
        effect: { capital: -220_000, grantUpgrade: "solar_panels", reputation: 3, modifier: { label: "Carbon tax +$50/t", roundsLeft: 4, carbonTaxAdd: 50 } } },
      { id: "reduce", label: "Reduce production", description: "Run 20% fewer units for 2 quarters to cut emissions — and revenue.",
        effect: { esgBonus: 0, modifier: [{ label: "Carbon tax +$50/t", roundsLeft: 4, carbonTaxAdd: 50 }, { label: "Output cut −20%", roundsLeft: 2, productionMult: 0.8, esgBonus: 1 }] } },
    ],
  },
  {
    id: "energy_crisis", title: "Global Energy Crisis", kind: "crisis", headline: "Wholesale power prices spike 60% for 3 quarters",
    description: "Geopolitical turmoil sends energy markets into chaos. Every MWh you buy costs 60% more. Self-generated renewables are immune.",
    options: [
      { id: "ride", label: "Ride it out", description: "Pay market prices and hope it passes.", effect: { modifier: { label: "Energy prices +60%", roundsLeft: 3, energyPriceMult: 1.6 } } },
      { id: "hedge", label: "Buy a fixed-price hedge", description: "Pay $100k now to cap the increase at +15%.", requiresCapital: 100_000,
        effect: { capital: -100_000, modifier: { label: "Hedged energy prices +15%", roundsLeft: 3, energyPriceMult: 1.15 } } },
    ],
  },
  {
    id: "boycott", title: "Consumer Sustainability Boycott", kind: "crisis", headline: "#BoycottBrown trends — students target high-emitting brands",
    description: "A viral campaign calls out companies with weak climate records. Customers are watching what you do next.",
    options: [
      { id: "ignore", label: "Ignore it", description: "It will blow over… right?", effect: { reputation: -8, modifier: { label: "Boycott: demand −20%", roundsLeft: 2, demandMult: 0.8 } } },
      { id: "pledge", label: "Publish a transparent climate plan", description: "−$60k for an audited sustainability report.", requiresCapital: 60_000,
        effect: { capital: -60_000, reputation: 4, modifier: { label: "Transparency boost", roundsLeft: 2, esgBonus: 3, demandMult: 0.95 } } },
      { id: "greenwash", label: "Run a slick 'eco' ad campaign", description: "−$40k on glossy ads with no real change. Greenwashing gets caught.", requiresCapital: 40_000,
        effect: { capital: -40_000, reputation: -15, modifier: { label: "Greenwashing exposed", roundsLeft: 2, esgBonus: -5 } } },
    ],
  },
  {
    id: "supply_chain", title: "Supply Chain Disruption", kind: "crisis", headline: "Port closures choke global shipping",
    description: "Your main overseas suppliers can't deliver. Material costs jump and lead times explode.",
    options: [
      { id: "premium", label: "Pay emergency premiums", description: "Materials cost 25% more for 2 quarters.", effect: { modifier: { label: "Materials +25%", roundsLeft: 2, materialCostMult: 1.25 } } },
      { id: "cut", label: "Cut production", description: "Produce 25% less next quarter.", effect: { modifier: { label: "Output −25%", roundsLeft: 1, productionMult: 0.75 } } },
      { id: "local", label: "Switch to local certified suppliers", description: "−$90k onboarding; materials +10% but supply chain gets greener.", requiresCapital: 90_000,
        effect: { capital: -90_000, reputation: 3, modifier: { label: "Local suppliers", roundsLeft: 2, materialCostMult: 1.1, esgBonus: 3 } } },
    ],
  },
  {
    id: "renewable_breakthrough", title: "Renewable Energy Breakthrough", kind: "opportunity", headline: "Turbine makers slash prices 40%",
    description: "A manufacturing breakthrough makes wind turbines dramatically cheaper — for one quarter only.",
    options: [
      { id: "buy", label: "Install discounted wind turbines", description: "Get Wind Turbines for $190k (normally $320k), active immediately, no prerequisites.", requiresCapital: 190_000,
        effect: { capital: -190_000, grantUpgrade: "wind_turbines", reputation: 2 } },
      { id: "pass", label: "Pass", description: "Keep your cash.", effect: {} },
    ],
  },
  {
    id: "legislation", title: "New Environmental Legislation", kind: "market", headline: "Mandatory ESG disclosure + waste fees for all large companies",
    description: "Regulators require audited ESG reporting and introduce landfill fees. How seriously will you take it?",
    options: [
      { id: "comply", label: "Comply fully & go beyond", description: "−$100k for systems and audits. Investors notice.", requiresCapital: 100_000,
        effect: { capital: -100_000, reputation: 4, modifier: { label: "Best-in-class disclosure", roundsLeft: 3, esgBonus: 4 } } },
      { id: "minimum", label: "Bare-minimum compliance", description: "No spend now. Tick the boxes and hope regulators don't look closely.",
        effect: { reputation: -2, modifier: { label: "Box-ticking compliance", roundsLeft: 3, esgBonus: -3 } } },
      { id: "lobby", label: "Lobby against it", description: "−$50k to lobbyists. The press finds out.", requiresCapital: 50_000,
        effect: { capital: -50_000, reputation: -10, modifier: { label: "Anti-climate lobbying", roundsLeft: 3, esgBonus: -4 } } },
    ],
  },
  {
    id: "price_war", title: "Competitor Price War", kind: "market", headline: "A rival cuts prices 15% to steal market share",
    description: "A low-cost competitor is undercutting everyone. Do you fight on price or on purpose?",
    options: [
      { id: "match", label: "Match their prices", description: "Prices −15% for 2 quarters to defend volume.", effect: { modifier: { label: "Price war: prices −15%", roundsLeft: 2, priceMult: 0.85, demandMult: 1.05 } } },
      { id: "purpose", label: "Hold price, sell sustainability", description: "Lose some volume, but green customers become 50% more loyal.", effect: { modifier: { label: "Purpose positioning", roundsLeft: 2, demandMult: 0.9, greenDemandMult: 1.5 } } },
      { id: "blitz", label: "Marketing blitz", description: "−$120k to out-shout them.", requiresCapital: 120_000, effect: { capital: -120_000, modifier: { label: "Marketing blitz", roundsLeft: 2, demandMult: 1.03 } } },
    ],
  },
  {
    id: "green_boom", title: "Sustainable Product Boom", kind: "opportunity", headline: "Eco-products are the #1 trend of the year",
    description: "Customers are flocking to sustainable brands. Companies with strong ESG scores sell much more.",
    options: [
      { id: "launch", label: "Launch an eco product line", description: "−$150k launch: green demand ×2 and +8% price for 3 quarters.", requiresCapital: 150_000,
        effect: { capital: -150_000, modifier: { label: "Eco line launched", roundsLeft: 3, greenDemandMult: 2, priceMult: 1.08 } } },
      { id: "bau", label: "Business as usual", description: "The trend still lifts ESG-strong companies (green demand ×1.5).", effect: { modifier: { label: "Green trend", roundsLeft: 3, greenDemandMult: 1.5 } } },
    ],
  },
  {
    id: "strike", title: "Labour Strike", kind: "crisis", headline: "Workers walk out over pay and conditions",
    description: "Your workforce demands fair wages and better conditions. Production is at risk.",
    options: [
      { id: "negotiate", label: "Negotiate a fair deal", description: "Wages +8% for 3 quarters. Morale soars.", effect: { reputation: 3, modifier: { label: "Fair wage deal", roundsLeft: 3, wageMult: 1.08, welfareBonus: 12 } } },
      { id: "refuse", label: "Refuse demands", description: "Output −30% next quarter; welfare and reputation suffer.", effect: { reputation: -8, modifier: { label: "Strike: output −30%", roundsLeft: 1, productionMult: 0.7, welfareBonus: -15 } } },
      { id: "temps", label: "Bring in temp workers", description: "−$50k agency fees, output −10%, workers furious.", requiresCapital: 50_000,
        effect: { capital: -50_000, reputation: -10, modifier: { label: "Strike-breaking temps", roundsLeft: 2, productionMult: 0.9, welfareBonus: -20 } } },
    ],
  },
  {
    id: "water_shortage", title: "Water Shortage", kind: "crisis", headline: "Drought triggers industrial water restrictions",
    description: "Reservoirs are at record lows. Industrial users face restrictions and price hikes.",
    options: [
      { id: "tariff", label: "Pay emergency water tariffs", description: "−$80k this quarter.", requiresCapital: 80_000, effect: { capital: -80_000, reputation: -2 } },
      { id: "cut", label: "Cut production", description: "Output −20% next quarter.", effect: { modifier: { label: "Water restriction: output −20%", roundsLeft: 1, productionMult: 0.8 } } },
      { id: "recycle", label: "Install water recycling", description: "−$120k: water use −30% for the rest of the game.", requiresCapital: 120_000,
        effect: { capital: -120_000, reputation: 3, modifier: { label: "Water recycling loop", roundsLeft: 99, waterMult: 0.7 } } },
    ],
  },
  {
    id: "green_investor", title: "Green Investor Opportunity", kind: "opportunity", headline: "Impact fund seeks ESG-ready companies",
    description: "An impact investor offers growth capital — but only to companies with an ESG score of 55 or higher.",
    options: [
      { id: "accept", label: "Accept the green investment", description: "+$350k capital and +5 reputation. Requires ESG ≥ 55.", effect: { capital: 350_000, reputation: 5 } },
      { id: "conventional", label: "Take a conventional investor", description: "+$200k, but they push for short-term profit.", effect: { capital: 200_000, reputation: -2 } },
    ],
  },
  {
    id: "recycled_drop", title: "Recycled Material Price Drop", kind: "opportunity", headline: "Recycled inputs now cheaper than virgin materials",
    description: "Recycling volumes have exploded. Recycled feedstock is suddenly a bargain.",
    options: [
      { id: "switch", label: "Switch to recycled inputs", description: "−$40k retooling; materials −8% and ESG +3 for 4 quarters.", requiresCapital: 40_000,
        effect: { capital: -40_000, modifier: { label: "Recycled inputs", roundsLeft: 4, materialCostMult: 0.92, esgBonus: 3 } } },
      { id: "stay", label: "Stick with virgin materials", description: "No change.", effect: {} },
    ],
  },
  {
    id: "extreme_weather", title: "Extreme Weather Event", kind: "crisis", headline: "Record storm floods your logistics hub",
    description: "Climate risk is business risk. Your warehouse is damaged and needs rebuilding.",
    options: [
      { id: "repair", label: "Repair as before", description: "−$150k.", requiresCapital: 150_000, effect: { capital: -150_000 } },
      { id: "resilient", label: "Climate-resilient rebuild", description: "−$230k; ESG +3 for 3 quarters and +4 reputation.", requiresCapital: 230_000,
        effect: { capital: -230_000, reputation: 4, modifier: { label: "Climate-resilient sites", roundsLeft: 3, esgBonus: 3 } } },
      { id: "delay", label: "Delay repairs", description: "Output −25% next quarter.", effect: { modifier: { label: "Damaged hub: output −25%", roundsLeft: 1, productionMult: 0.75 } } },
    ],
  },
];

export const EVENT_BY_ID: Record<string, GameEvent> = Object.fromEntries(EVENTS.map((e) => [e.id, e]));

/** Event options that require a minimum ESG score. */
export const OPTION_ESG_REQUIREMENT: Record<string, number> = { "green_investor:accept": 55 };

export const MENTORS = [
  { id: "m1", name: "Dr. Amara Osei", role: "Sustainability Consultant", focus: "Net-zero transition strategy", years: 12, tags: ["Decarbonisation", "Strategy"], color: "#6FDC1E" },
  { id: "m2", name: "Lucas Ferreira", role: "ESG Analyst", focus: "ESG ratings & disclosure frameworks", years: 7, tags: ["ESG data", "Reporting"], color: "#2ED3E6" },
  { id: "m3", name: "Priya Raman", role: "Sustainable Finance Professional", focus: "Green bonds & impact investing", years: 10, tags: ["Green finance", "Investing"], color: "#B06BFF" },
  { id: "m4", name: "Jonas Becker", role: "Corporate Sustainability Manager", focus: "Circular supply chains in retail", years: 9, tags: ["Circularity", "Supply chain"], color: "#FF8A2F" },
  { id: "m5", name: "Mei-Ling Zhou", role: "Climate Risk Specialist", focus: "Physical & transition climate risk", years: 8, tags: ["Risk", "Scenario analysis"], color: "#FBF8F1" },
  { id: "m6", name: "Sofia Alvarez", role: "Sustainability Consultant", focus: "Social impact & fair labour", years: 6, tags: ["Social", "Human rights"], color: "#6FDC1E" },
];
