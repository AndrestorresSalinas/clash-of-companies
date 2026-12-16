"use client";

import { motion } from "framer-motion";
import { ArrowLeft, Rocket, Users, User } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DEMO_SQUADS, INDUSTRIES, LOGOS, STARTING, UNIVERSITIES } from "@/engine/data";
import type { IndustryId } from "@/engine/types";
import { fmtMoney } from "@/engine/util";
import { useGame } from "@/lib/store";
import { Button, LogoMark, Panel } from "./ui";

type SquadMode = "solo" | "create" | "join";

export default function Register() {
  const { start } = useGame();
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [logo, setLogo] = useState<string>("leaf");
  const [university, setUniversity] = useState(UNIVERSITIES[0]);
  const [industry, setIndustry] = useState<IndustryId>("technology");
  const [squadMode, setSquadMode] = useState<SquadMode>("solo");
  const [newSquad, setNewSquad] = useState("");
  const [joinSquad, setJoinSquad] = useState(DEMO_SQUADS[0]);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (name.trim().length < 2) return setError("Enter your name (2+ characters).");
    if (company.trim().length < 2) return setError("Give your company a name (2+ characters).");
    if (company.trim().length > 32) return setError("Company name must be 32 characters or fewer.");
    if (squadMode === "create" && newSquad.trim().length < 3) return setError("Squad name needs 3+ characters.");
    const squad = squadMode === "solo" ? "Solo" : squadMode === "create" ? newSquad.trim() : joinSquad;
    setError(null);
    start({ name: name.trim().slice(0, 32), university, squad, logo }, { name: company.trim(), industry });
  };

  return (
    <main className="min-h-screen bg-midnight psy-stripes/0">
      <div className="sunburst fixed inset-0 opacity-70" />
      <div className="relative mx-auto max-w-5xl px-4 py-8">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-cream/70 hover:text-lime"><ArrowLeft size={16} /> Back</Link>
        <motion.h1 initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-3 font-display text-4xl text-lime sm:text-5xl">
          Found your company
        </motion.h1>
        <p className="mt-2 text-cream/80">
          Every CEO starts equal: <b className="text-lime">{fmtMoney(STARTING.capital)}</b> capital · {STARTING.productionCapacity} production capacity · {STARTING.workforce} employees · reputation {STARTING.reputation} · ESG {STARTING.esgScore} · energy capacity {STARTING.energyCapacity}.
        </p>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <Panel title="1 · You & your company">
            <label className="block text-xs uppercase tracking-wider text-cream/60">Your name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={32} placeholder="e.g. Maya Chen"
              className="mt-1 w-full rounded-xl border-2 border-cream/30 bg-ink px-3 py-2.5 outline-none focus:border-lime" />
            <label className="mt-4 block text-xs uppercase tracking-wider text-cream/60">Company name</label>
            <input value={company} onChange={(e) => setCompany(e.target.value)} maxLength={32} placeholder="e.g. Solaris Threads"
              className="mt-1 w-full rounded-xl border-2 border-cream/30 bg-ink px-3 py-2.5 font-display text-lg outline-none focus:border-lime" />
            <label className="mt-4 block text-xs uppercase tracking-wider text-cream/60">University</label>
            <select value={university} onChange={(e) => setUniversity(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-cream/30 bg-ink px-3 py-2.5 outline-none focus:border-lime">
              {UNIVERSITIES.map((u) => <option key={u}>{u}</option>)}
            </select>
            <div className="mt-4 text-xs uppercase tracking-wider text-cream/60">Company logo</div>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {LOGOS.map((l) => (
                <button key={l.id} type="button" onClick={() => setLogo(l.id)} aria-label={l.label} aria-pressed={logo === l.id}
                  className={`mx-auto w-fit rounded-2xl p-1 transition ${logo === l.id ? "scale-110 ring-4 ring-lime" : "opacity-70 hover:opacity-100"}`}>
                  <LogoMark id={l.id} size={48} />
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="2 · Squad" accent="#2ED3E6">
            <div className="grid grid-cols-3 gap-2">
              {([["solo", "Solo", User], ["create", "Create squad", Users], ["join", "Join squad", Users]] as const).map(([m, label, Icon]) => (
                <button key={m} onClick={() => setSquadMode(m)} aria-pressed={squadMode === m}
                  className={`flex flex-col items-center gap-1 rounded-xl border-2 p-3 text-xs font-semibold ${squadMode === m ? "border-sky bg-sky/20 text-sky" : "border-cream/20 text-cream/70"}`}>
                  <Icon size={20} /> {label}
                </button>
              ))}
            </div>
            {squadMode === "create" && (
              <input value={newSquad} onChange={(e) => setNewSquad(e.target.value)} maxLength={28} placeholder="Squad name"
                className="mt-3 w-full rounded-xl border-2 border-cream/30 bg-ink px-3 py-2.5 outline-none focus:border-sky" />
            )}
            {squadMode === "join" && (
              <div className="mt-3 grid gap-2">
                {DEMO_SQUADS.map((s) => (
                  <button key={s} onClick={() => setJoinSquad(s)} className={`rounded-xl border-2 px-3 py-2 text-left text-sm ${joinSquad === s ? "border-sky text-sky" : "border-cream/20"}`}>
                    {s} <span className="text-xs text-cream/50">· demo squad</span>
                  </button>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-cream/60">Squads compete on the squad leaderboard by average score. In this prototype, existing squads contain simulated demo companies.</p>
          </Panel>
        </div>

        <Panel title="3 · Choose your industry" accent="#FF8A2F" className="mt-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.values(INDUSTRIES)).map((ind) => (
              <button key={ind.id} onClick={() => setIndustry(ind.id)} aria-pressed={industry === ind.id}
                className={`rounded-2xl border-[3px] p-4 text-left transition ${industry === ind.id ? "border-midnight bg-orange text-midnight shadow-retro-lime -translate-y-1" : "border-cream/15 bg-ink hover:border-orange"}`}>
                <div className="text-3xl">{ind.emoji}</div>
                <div className="mt-1 font-display text-lg">{ind.name}</div>
                <div className={`text-xs ${industry === ind.id ? "text-midnight/80" : "text-cream/60"}`}>{ind.tagline}</div>
                <div className={`mt-2 flex flex-wrap gap-2 text-[10px] font-semibold uppercase ${industry === ind.id ? "text-midnight/70" : "text-cream/50"}`}>
                  <span>⚡ {ind.energyPerUnit} MWh/unit</span><span>🏭 {(ind.processEmissions + ind.logisticsEmissions).toFixed(1)} tCO₂/unit</span><span>🌱 green-sensitivity ×{ind.greenSensitivity}</span>
                </div>
              </button>
            ))}
          </div>
        </Panel>

        {error && <p role="alert" className="mt-4 rounded-xl border-2 border-midnight bg-orange px-4 py-2 font-semibold text-midnight">{error}</p>}
        <div className="mt-6 flex justify-end">
          <Button size="lg" onClick={submit}><Rocket /> Launch company</Button>
        </div>
      </div>
    </main>
  );
}
