import { ArrowLeft, Gamepad2 } from "lucide-react";
import { CAMPAIGN } from "@/engine/campaign";
import Link from "next/link";
import { Button } from "@/components/ui";
import { Logo } from "@/components/Landing";

export const metadata = { title: "How to play — Clash of Companies" };

const STEPS = [
  { n: "01", t: "Found your company", c: "#6FDC1E", d: "Pick an industry. Everyone starts equal: $1M capital, 100 production capacity, 100 employees, reputation 50, ESG 50, 100 energy capacity." },
  { n: "02", t: "Face the market", c: "#FF8A2F", d: "From Quarter 2, every quarter opens with a business event — carbon taxes, energy crises, boycotts, booms. Choose how to respond; the engine calculates the consequences." },
  { n: "03", t: "Make your plan", c: "#2ED3E6", d: "In Operations set price, utilisation, energy contract, wages, suppliers, marketing and community spend. The live forecast shows exactly what each choice does." },
  { n: "04", t: "Invest in technology", c: "#B06BFF", d: "16 upgrades across Green Energy, Circular Economy, Sustainable Logistics and Bio-Innovation. They cost capital and take time to build, then cut costs and emissions." },
  { n: "05", t: "Collect & audit", c: "#FF8A2F", d: "Your base's collectors fill with Green Credits every quarter. Spend them to audit chosen areas of other students' companies: uncover findings for a bounty, or learn best practices for an ESG boost. Max 2 audits per quarter, 2 build crews." },
  { n: "06", t: "End the quarter", c: "#6FDC1E", d: "Results are calculated: revenue, costs, profit, emissions, ESG. Challenges and achievements are checked. Rankings update." },
  { n: "07", t: "Win the Green Ticket", c: "#B06BFF", d: "After 8 quarters, the top 3 (or anyone scoring 65+) unlock The Green Ticket and submit a final pitch." },
];

export default function HowToPlay() {
  return (
    <main className="min-h-screen">
      <div className="sunburst fixed inset-0 opacity-60" />
      <div className="relative mx-auto max-w-5xl px-4 py-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1 text-sm text-cream/70 hover:text-lime"><ArrowLeft size={16} /> <Logo size="sm" /></Link>
          <Button href="/play" size="sm"><Gamepad2 size={14} /> Play now</Button>
        </div>
        <h1 className="mt-6 font-display text-4xl text-purple text-outline sm:text-6xl">How to play</h1>
        <p className="mt-2 max-w-2xl text-cream/80">You are the CEO. One round = one financial quarter. You have 8 quarters to prove that profit and planet can grow together.</p>
        <p className="mt-3 font-display text-xl text-lime">{CAMPAIGN.message} <span className="text-cream">{CAMPAIGN.promise}</span></p>

        <div className="mt-6 rounded-3xl border-[3px] border-midnight bg-cream p-6 text-center text-midnight shadow-retro-lime">
          <div className="font-display text-xs uppercase tracking-[0.3em] text-purple">The golden rule</div>
          <div className="mt-2 font-display text-xl sm:text-3xl">FINAL SCORE = FINANCIAL × 50% + ESG × 50%</div>
          <p className="mt-2 text-sm">Both scores run from 0–100. A company with 90 financial and 20 ESG scores 55 — and loses to a balanced company with 70 and 70.</p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="rounded-2xl border-[3px] border-midnight bg-panel p-5" style={{ boxShadow: `5px 5px 0 0 ${s.c}` }}>
              <div className="font-display text-3xl" style={{ color: s.c }}>{s.n}</div>
              <div className="font-display text-lg">{s.t}</div>
              <p className="mt-1 text-sm text-cream/75">{s.d}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border-2 border-cream/10 bg-panel p-5">
            <h2 className="font-display text-lg text-orange">Financial score</h2>
            <ul className="mt-2 space-y-1 text-sm text-cream/80">
              <li>• 40% profit margin</li><li>• 30% revenue growth vs your industry baseline</li><li>• 30% net-worth growth (cash − debt + asset value)</li>
            </ul>
          </div>
          <div className="rounded-2xl border-2 border-cream/10 bg-panel p-5">
            <h2 className="font-display text-lg text-sky">ESG score</h2>
            <ul className="mt-2 space-y-1 text-sm text-cream/80">
              <li>• Carbon intensity 22% · Renewables 13% · Efficiency 10%</li><li>• Circularity 13% · Water 10%</li><li>• Workforce welfare 16% · Supplier responsibility 16%</li>
            </ul>
          </div>
        </div>
        <div className="mt-4 rounded-2xl border-2 border-cream/10 bg-panel p-5 text-sm text-cream/80">
          <h2 className="font-display text-lg text-lime">Pro tips</h2>
          <ul className="mt-2 space-y-1">
            <li>• Don&apos;t overproduce: unsold units cost materials and create waste.</li>
            <li>• Cheap fossil power looks good in Q1 — until the carbon tax lands.</li>
            <li>• Upgrades take 1–2 quarters to build. Invest early so they pay back in time.</li>
            <li>• Premium pricing works best with a strong ESG score: green customers pay more.</li>
            <li>• Greenwashing gets caught. Real change beats slick ads.</li>
          </ul>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-4 pb-10">
          <Button href="/play" size="lg"><Gamepad2 /> Start your company</Button>
          <Button href="/join" size="lg" variant="ghost">Why join ISEP?</Button>
        </div>
      </div>
    </main>
  );
}
