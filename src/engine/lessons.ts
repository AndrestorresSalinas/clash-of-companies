/**
 * Practice Academy content: short bite-sized lessons on sustainable business.
 * Exercise types: multiple choice, true/false, fill-the-blank, match pairs, put in order.
 */

export type Exercise =
  | { type: "mc"; prompt: string; options: string[]; answer: number; explain: string }
  | { type: "tf"; prompt: string; answer: boolean; explain: string }
  | { type: "fill"; before: string; after: string; options: string[]; answer: number; explain: string }
  | { type: "match"; prompt: string; pairs: [string, string][]; explain: string }
  | { type: "order"; prompt: string; steps: string[]; explain: string }; // steps listed in the correct order

export interface Lesson { id: string; title: string; icon: string; exercises: Exercise[] }
export interface Unit { id: string; title: string; subtitle: string; color: string; lessons: Lesson[] }

export const UNITS: Unit[] = [
  {
    id: "u1", title: "ESG basics", subtitle: "What investors and customers look at", color: "#6FDC1E",
    lessons: [
      {
        id: "esg-1", title: "The three letters", icon: "🌍",
        exercises: [
          { type: "mc", prompt: "What does the \"S\" in ESG stand for?", options: ["Sales", "Social", "Strategy", "Supply"], answer: 1, explain: "ESG = Environmental, Social and Governance." },
          { type: "match", prompt: "Match each topic to its ESG pillar", pairs: [["Carbon emissions", "Environmental"], ["Fair wages", "Social"], ["Board independence", "Governance"], ["Water use", "Environmental"]], explain: "Environment is the planet, Social is people, Governance is how the company is run." },
          { type: "tf", prompt: "A company can have high profits and still a low ESG score.", answer: true, explain: "Profit and ESG are measured separately — that's why the game scores both 50/50." },
          { type: "fill", before: "Claiming to be greener than you really are is called", after: ".", options: ["greenwashing", "offsetting", "upcycling", "rebranding"], answer: 0, explain: "Greenwashing damages reputation once it is discovered." },
          { type: "mc", prompt: "In Clash of Companies, what is your final score made of?", options: ["100% profit", "50% financial + 50% ESG", "Only ESG", "Revenue × reputation"], answer: 1, explain: "Final score = Financial × 0.5 + ESG × 0.5." },
        ],
      },
      {
        id: "esg-2", title: "Stakeholders", icon: "🤝",
        exercises: [
          { type: "mc", prompt: "Which of these is NOT usually a stakeholder of a company?", options: ["Employees", "Local community", "Suppliers", "A random company in another industry you never deal with"], answer: 3, explain: "Stakeholders are people affected by, or able to affect, the business." },
          { type: "tf", prompt: "Shareholders are the only group a responsible company needs to consider.", answer: false, explain: "Stakeholder thinking includes employees, customers, suppliers, communities and the planet." },
          { type: "fill", before: "An independent check of a company's claims by an outside expert is an", after: ".", options: ["audit", "advert", "invoice", "merger"], answer: 0, explain: "That's exactly what you do in the Audits tab." },
          { type: "match", prompt: "Match the stakeholder to what they care about", pairs: [["Employees", "Safe, fair work"], ["Customers", "Good, honest products"], ["Community", "Clean air and jobs"], ["Investors", "Long-term returns"]], explain: "Balancing these interests is the CEO's job." },
          { type: "order", prompt: "Put a materiality assessment in order", steps: ["List possible ESG issues", "Ask stakeholders what matters", "Rank issues by impact", "Set targets for the top issues"], explain: "Materiality = focus on what matters most to your business and stakeholders." },
        ],
      },
    ],
  },
  {
    id: "u2", title: "Carbon & energy", subtitle: "Measure it, cut it, price it", color: "#2ED3E6",
    lessons: [
      {
        id: "co2-1", title: "Scopes 1, 2, 3", icon: "🏭",
        exercises: [
          { type: "match", prompt: "Match each emission to its scope", pairs: [["Gas burned in your own boiler", "Scope 1"], ["Electricity you buy", "Scope 2"], ["Your suppliers' factories", "Scope 3"], ["Your own diesel trucks", "Scope 1"]], explain: "Scope 1 = direct, Scope 2 = bought energy, Scope 3 = the rest of the value chain." },
          { type: "tf", prompt: "For most companies, Scope 3 is the largest share of emissions.", answer: true, explain: "Supply chains and product use usually dominate the footprint." },
          { type: "mc", prompt: "What does tCO₂e measure?", options: ["Tonnes of carbon-dioxide equivalent", "Total cost of energy", "Tax credits", "Trucks per quarter"], answer: 0, explain: "Other gases are converted to the warming effect of CO₂." },
          { type: "fill", before: "Switching to a green-energy contract mainly reduces Scope", after: " emissions.", options: ["2", "1", "3", "4"], answer: 0, explain: "Bought electricity is Scope 2." },
          { type: "mc", prompt: "Carbon intensity is…", options: ["Total emissions only", "Emissions per unit of revenue or output", "The price of carbon", "Number of factories"], answer: 1, explain: "Intensity lets you compare companies of different sizes." },
        ],
      },
      {
        id: "co2-2", title: "Carbon pricing", icon: "💶",
        exercises: [
          { type: "tf", prompt: "A carbon tax makes high-emission production more expensive.", answer: true, explain: "That's why fossil power looks cheap early in the game but hurts after the carbon tax event." },
          { type: "mc", prompt: "Your company emits 2,000 t and the tax is $50/t. What is the carbon bill?", options: ["$10,000", "$100,000", "$1,000,000", "$2,050"], answer: 1, explain: "2,000 × $50 = $100,000." },
          { type: "order", prompt: "Order these from most to least credible climate action", steps: ["Cut your own emissions", "Switch to renewable energy", "Engage suppliers to cut theirs", "Offset what you truly can't avoid"], explain: "Offsets come last: reduce first." },
          { type: "fill", before: "Generating your own solar power on site is called self-", after: ".", options: ["generation", "offsetting", "taxation", "auditing"], answer: 0, explain: "Solar Panels and the Solar Canopy add self-generation in the game." },
          { type: "mc", prompt: "Which upgrade cuts bought-energy price in the game?", options: ["Smart Electricity Management", "Compost Yard", "Visitor Centre", "Community Park"], answer: 0, explain: "Smart management shifts demand to cheaper hours." },
        ],
      },
    ],
  },
  {
    id: "u3", title: "Circular economy", subtitle: "Waste is a design flaw", color: "#B06BFF",
    lessons: [
      {
        id: "circ-1", title: "The waste hierarchy", icon: "♻️",
        exercises: [
          { type: "order", prompt: "Put the waste hierarchy in order (best first)", steps: ["Prevent", "Reuse", "Recycle", "Recover energy", "Dispose"], explain: "The best waste is the waste you never create." },
          { type: "tf", prompt: "Recycling is always better than reusing.", answer: false, explain: "Reuse keeps the product's value; recycling breaks it down and costs energy." },
          { type: "mc", prompt: "What is a linear economy?", options: ["Take → make → waste", "Make → reuse → repair", "Buy local only", "Selling in a straight line"], answer: 0, explain: "A circular economy keeps materials in use instead." },
          { type: "fill", before: "Overproducing units nobody buys increases", after: " and material cost.", options: ["waste", "reputation", "demand", "revenue"], answer: 0, explain: "In the game, unsold units cost materials and create waste." },
          { type: "match", prompt: "Match the circular idea to an example", pairs: [["Reuse", "Refillable bottles"], ["Repair", "Spare-parts service"], ["Recycle", "Melting old cans"], ["Redesign", "Mono-material packaging"]], explain: "Each loop keeps materials out of landfill." },
        ],
      },
      {
        id: "circ-2", title: "Design for loops", icon: "🧩",
        exercises: [
          { type: "mc", prompt: "Which design choice makes recycling easiest?", options: ["Mixing many glued materials", "Using a single material", "Adding more plastic layers", "Making it smaller"], answer: 1, explain: "Mono-material products are much easier to recycle." },
          { type: "tf", prompt: "Recycled inputs can lower both emissions and material costs.", answer: true, explain: "That's how Recycling Infrastructure pays back in the game." },
          { type: "fill", before: "A business model where you rent instead of sell is called product-as-a-", after: ".", options: ["service", "subsidy", "slogan", "share"], answer: 0, explain: "The company keeps ownership — so it wants products to last." },
          { type: "mc", prompt: "Biodegradable materials are best for…", options: ["Products that end up in nature or compost", "Products that must last 50 years", "Electronics", "Steel bridges"], answer: 0, explain: "Use the right material for the product's end of life." },
          { type: "order", prompt: "Order a product take-back scheme", steps: ["Customer returns used product", "Inspect and sort", "Repair or harvest parts", "Resell or use parts in new products"], explain: "Take-back closes the loop." },
        ],
      },
    ],
  },
  {
    id: "u4", title: "Money that lasts", subtitle: "Finance for green CEOs", color: "#FFC233",
    lessons: [
      {
        id: "fin-1", title: "Profit & margin", icon: "💰",
        exercises: [
          { type: "mc", prompt: "Revenue $1,000k, costs $900k. What is the profit margin?", options: ["10%", "90%", "1%", "100%"], answer: 0, explain: "Profit $100k ÷ revenue $1,000k = 10%." },
          { type: "match", prompt: "Match the term to its meaning", pairs: [["Revenue", "Money from sales"], ["Profit", "Revenue minus costs"], ["Capex", "Spending on long-term assets"], ["Opex", "Day-to-day running costs"]], explain: "Technology upgrades are capex; wages and energy are opex." },
          { type: "tf", prompt: "Selling more units always increases profit.", answer: false, explain: "Not if price is below unit cost — or if units go unsold." },
          { type: "fill", before: "The time it takes an investment to earn back its cost is the", after: " period.", options: ["payback", "holiday", "notice", "grace"], answer: 0, explain: "Invest early so upgrades pay back before Q8." },
          { type: "mc", prompt: "Why does a premium price work better with a high ESG score?", options: ["Green customers will pay more for credible products", "The tax is lower", "Competitors leave", "It doesn't"], answer: 0, explain: "In the engine, the eco premium depends on your ESG." },
        ],
      },
      {
        id: "fin-2", title: "Investing green", icon: "📈",
        exercises: [
          { type: "mc", prompt: "Solar costs $220k and saves $55k a year. Simple payback?", options: ["4 years", "2 years", "10 years", "55 years"], answer: 0, explain: "$220k ÷ $55k per year = 4 years." },
          { type: "tf", prompt: "Upkeep (maintenance) should be counted when comparing investments.", answer: true, explain: "In the game, upkeep is 2% of upgrade cost per quarter." },
          { type: "fill", before: "Cash minus debt plus the value of your assets is your net", after: ".", options: ["worth", "margin", "sales", "score"], answer: 0, explain: "Net-worth growth is 30% of the financial score." },
          { type: "order", prompt: "Order a smart investment decision", steps: ["Spot the problem (e.g. energy cost)", "Compare options and their payback", "Check you can afford it", "Invest and track the results"], explain: "Decide with numbers, not hype." },
          { type: "mc", prompt: "Taking an emergency loan in the game means…", options: ["You pay interest next quarters", "Free money", "Higher ESG", "More credits"], answer: 0, explain: "Debt keeps you alive but costs interest." },
        ],
      },
    ],
  },
  {
    id: "u5", title: "People & supply chain", subtitle: "The S in ESG", color: "#FF8A2F",
    lessons: [
      {
        id: "ppl-1", title: "Fair work", icon: "👷",
        exercises: [
          { type: "tf", prompt: "Paying above-market wages can reduce staff turnover.", answer: true, explain: "Lower turnover saves hiring and training costs." },
          { type: "mc", prompt: "A living wage is…", options: ["Enough to cover a decent standard of living", "The legal minimum only", "A bonus", "Pay for managers"], answer: 0, explain: "It can be higher than the legal minimum wage." },
          { type: "fill", before: "Checking suppliers for child labour and unsafe work is supplier due", after: ".", options: ["diligence", "date", "process", "payment"], answer: 0, explain: "Certified suppliers raise your supplier-responsibility score." },
          { type: "match", prompt: "Match the risk to a fix", pairs: [["Unsafe factory", "Safety audits"], ["Low pay", "Living-wage policy"], ["Opaque suppliers", "Supplier certification"], ["Burnout", "Fair working hours"]], explain: "Social risks are business risks." },
          { type: "tf", prompt: "Community spending can improve your reputation.", answer: true, explain: "Reputation lifts demand in the game." },
        ],
      },
      {
        id: "ppl-2", title: "Audit like a pro", icon: "🔍",
        exercises: [
          { type: "mc", prompt: "In an audit, a \"finding\" is…", options: ["An issue that doesn't meet the standard", "A prize", "A new customer", "A tax refund"], answer: 0, explain: "Findings earn you a bounty in the Audits tab." },
          { type: "order", prompt: "Order the audit process", steps: ["Choose the scope (what to check)", "Collect evidence", "Compare with the standard", "Report findings and good practice"], explain: "Same steps as your audit teams." },
          { type: "tf", prompt: "Good auditors also look for best practices to learn from.", answer: true, explain: "Learning a best practice gives you an ESG boost in the game." },
          { type: "fill", before: "An audit that is done by an independent outside firm is a", after: "-party audit.", options: ["third", "first", "zero", "half"], answer: 0, explain: "First-party = yourself, second = a customer, third = independent." },
          { type: "mc", prompt: "Which evidence is most reliable?", options: ["Metered data and invoices", "A marketing brochure", "A rumour", "The CEO's opinion"], answer: 0, explain: "Auditors trust data they can verify." },
        ],
      },
    ],
  },
];

export const LESSONS = UNITS.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u })));
export const LESSON_BY_ID = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
