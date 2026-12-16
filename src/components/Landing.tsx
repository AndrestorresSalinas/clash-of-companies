"use client";

import { CAMPAIGN, PILLARS, PRIZE } from "@/engine/campaign";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Building2, Check, Flame, Gift, HelpCircle, Leaf, ScanSearch, Trophy, Users, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Base, { structuresFromScore, visualFromScores } from "./base/Base";
import { Button } from "./ui";
import { useGame } from "@/lib/store";

const SHOWCASE = visualFromScores("Showcase", 82, 74);
const SHOWCASE_STRUCTURES = structuresFromScore(90);

const TICKER = [
  "🌍 EVERY BUSINESS IS A SUSTAINABILITY BUSINESS",
  "🎁 TOP 3 WIN A FREE MONTH OF ISEP MEMBERSHIP",
  "⚡ CARBON TAX SHOCK HITS FOSSIL GIANTS",
  "☀️ SOLAR COSTS FALL AGAIN",
  "♻️ CIRCULAR ECONOMY BOOM",
  "🎟️ THE GREEN TICKET IS OPEN",
  "🎓 ISEP GETS YOU READY FOR YOURS",
  "📈 PROFIT × PLANET = 50/50",
];

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "/play", label: "Build your base" },
  { href: "/play?tab=practice", label: "Daily practice" },
  { href: "/play?tab=career", label: "Career Hub" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/join", label: "Why ISEP" },
];

export function Logo({ size = "lg" }: { size?: "lg" | "sm" }) {
  if (size === "sm") {
    return (
      <span className="font-display text-lg leading-none">
        <span className="text-lime">CLASH</span> <span className="text-cream/70 text-xs">OF</span> <span className="text-orange">COMPANIES</span>
      </span>
    );
  }
  return (
    <h1 className="select-none text-center leading-[0.85]">
      <span className="block font-display text-[16vw] text-lime text-outline drop-shadow-[6px_6px_0_#B06BFF] sm:text-[120px]">CLASH</span>
      <span className="my-1 inline-block rotate-[-4deg] rounded-full border-[3px] border-midnight bg-cream px-4 font-groovy text-3xl text-purple sm:text-4xl">of</span>
      <span className="block font-display text-[11vw] text-orange text-outline drop-shadow-[6px_6px_0_#2ED3E6] sm:text-[84px]">COMPANIES</span>
    </h1>
  );
}

/** Mini practice question: playable right on the landing page. */
const QUEST = {
  q: "How can an office cut its Scope 3 emissions?",
  options: [
    { t: "Switch the lights off at night", ok: false, why: "That's Scope 2: purchased electricity." },
    { t: "Optimise its supply chain", ok: true, why: "Scope 3 is your value chain: suppliers, travel, products in use." },
    { t: "Buy a bigger server", ok: false, why: "More hardware usually means more emissions, not fewer." },
  ],
};

function QuestCard() {
  const [pick, setPick] = useState<number | null>(null);
  const chosen = pick !== null ? QUEST.options[pick] : null;
  return (
    <div className="w-[260px] rounded-2xl border border-white/10 bg-[#0f2036]/90 p-3 text-cream shadow-2xl backdrop-blur-md">
      <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-lime">
        <BookOpen size={14} /> Daily practice
      </div>
      <p className="mt-1 text-sm font-bold leading-snug">{QUEST.q}</p>
      <div className="mt-2 space-y-1.5">
        {QUEST.options.map((o, i) => {
          const state = pick === null ? "idle" : o.ok ? "right" : pick === i ? "wrong" : "idle";
          return (
            <button key={o.t} disabled={pick !== null} onClick={() => setPick(i)}
              className={`flex w-full items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs font-bold transition ${
                state === "right" ? "border-lime bg-lime/15 text-lime" : state === "wrong" ? "border-orange bg-orange/15 text-orange" : "border-white/15 bg-white/5 hover:border-sky hover:bg-sky/10"}`}>
              <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${state === "right" ? "border-lime bg-lime text-midnight" : state === "wrong" ? "border-orange bg-orange text-midnight" : "border-white/40"}`}>
                {state === "right" && <Check size={11} strokeWidth={4} />}{state === "wrong" && <X size={11} strokeWidth={4} />}
              </span>
              <span className="flex-1">{o.t}</span>
              {state === "right" && <span className="whitespace-nowrap text-[10px] text-lime">+15 XP</span>}
            </button>
          );
        })}
      </div>
      {chosen && (
        <div className="mt-2 text-[11px] leading-snug text-cream/80">
          {chosen.ok ? "Correct! " : "Not quite. "}{QUEST.options.find((o) => o.ok)!.why}{" "}
          <Link href="/play?tab=practice" className="font-extrabold text-sky hover:underline">More lessons →</Link>
        </div>
      )}
    </div>
  );
}

function Chip({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex items-center gap-2 rounded-xl border border-white/10 bg-[#0f2036]/85 px-3 py-1.5 text-sm font-extrabold text-cream shadow-xl backdrop-blur-md ${className}`}>{children}</div>;
}

/**
 * The floating island starts in the hero's right column and, as you scroll, sinks to the bottom
 * of the screen where it stays as the "ground" under the rest of the page.
 */
function useSinkingIsland() {
  const anchor = useRef<HTMLDivElement>(null);
  const island = useRef<HTMLDivElement>(null);
  const extras = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    let base = { left: 0, top: 0, w: 0, h: 0 };
    const measure = () => {
      const a = anchor.current;
      if (!a) return;
      const r = a.getBoundingClientRect();
      base = { left: r.left + window.scrollX, top: r.top + window.scrollY, w: r.width, h: r.height };
      if (island.current) { island.current.style.width = `${base.w}px`; island.current.style.height = `${base.h}px`; }
      update();
    };
    const update = () => {
      raf = 0;
      const el = island.current;
      if (!el || !base.w) return;
      const vw = window.innerWidth, vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, window.scrollY / (vh * 0.85)));
      const e = p * p * (3 - 2 * p);
      const endScale = Math.min(1.45, (vw * 0.98) / base.w);
      const startCx = base.left + base.w / 2, startCy = base.top + base.h / 2;
      const endCx = vw / 2, endCy = vh + base.h * endScale * 0.08;
      const s = 1 + (endScale - 1) * e;
      const cx = startCx + (endCx - startCx) * e, cy = startCy + (endCy - startCy) * e;
      el.style.transform = `translate3d(${cx - base.w / 2}px, ${cy - base.h / 2}px, 0) scale(${s})`;
      el.style.opacity = "1";
      if (extras.current) {
        const o = Math.max(0, 1 - e * 3);
        extras.current.style.opacity = String(o);
        extras.current.style.pointerEvents = o > 0.4 ? "auto" : "none";
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    measure();
    const ro = new ResizeObserver(measure);
    if (anchor.current) ro.observe(anchor.current);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", measure); };
  }, []);
  return { anchor, island, extras };
}

const STEPS = [
  { n: 1, icon: Building2, color: "#6FDC1E", title: "Build your sustainable base", text: "Run a company in any sector for 8 quarters. Add solar, recycling, EV fleets and green labs: every choice changes your 3D campus and your numbers." },
  { n: 2, icon: BookOpen, color: "#FFC233", title: "Master daily practice", text: "Bite-sized lessons on carbon, circularity, ESG and green finance. Keep your streak, earn XP and Green Credits to build with." },
  { n: 3, icon: Trophy, color: "#2ED3E6", title: "Climb the leaderboard", text: `Score on profit and planet, 50/50. The top ${PRIZE.winners} real players win ${PRIZE.reward.replace("1 ", "a ")}.` },
];

export default function Landing() {
  const { state, hydrated, sound, toggleSound } = useGame();
  const hasSave = hydrated && !!state;
  const { anchor, island, extras } = useSinkingIsland();

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#0f2036] text-cream">
      {/* page sky */}
      <div className="pointer-events-none fixed inset-0 island-sky" />

      {/* the floating island (fixed; driven by scroll) */}
      <div ref={island} className="pointer-events-none fixed left-0 top-0 z-0 origin-center opacity-0 will-change-transform" style={{ width: 0, height: 0 }}>
        <Base v={SHOWCASE} structures={SHOWCASE_STRUCTURES} showcase className="h-full w-full" />
        <div ref={extras} className="absolute inset-0">
          <div className="absolute left-[4%] top-[6%] space-y-2">
            <Chip><span className="text-gold">📈</span> Profit 82</Chip>
            <Chip><span className="text-lime">🌍</span> ESG 74</Chip>
            <Chip><span className="text-sky">⚡</span> 10 eco structures</Chip>
          </div>
          <div className="absolute bottom-[6%] right-0 hidden sm:block">
            <QuestCard />
          </div>
        </div>
      </div>

      {/* nav */}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#0f2036]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3">
          <Link href="/" className="mr-auto flex items-center gap-2 lg:mr-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-[#8af24a] to-lime text-midnight shadow-[0_3px_0_0_#3f8f0c]"><Leaf size={20} /></span>
            <Logo size="sm" />
          </Link>
          <nav className="ml-auto hidden items-center gap-5 text-sm font-bold text-cream/80 lg:flex">
            {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-lime">{n.label}</Link>)}
          </nav>
          <button onClick={toggleSound} aria-label={sound ? "Mute sound" : "Unmute sound"} className="ml-auto hidden rounded-full p-2 text-cream/70 hover:text-lime sm:block lg:ml-0">
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <Button href="/play" size="sm">{hasSave ? "Continue" : "Play free"}</Button>
        </div>
        <div className="mx-auto flex max-w-7xl flex-wrap justify-center gap-2 px-5 pb-2 text-xs font-bold text-cream/80">
          {hasSave && state ? (
            <>
              <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1"><Flame size={13} className="text-orange" /> {state.practice.streak}-day streak</span>
              <span className="rounded-full bg-white/5 px-3 py-1">🌿 {Math.floor(state.greenCredits)} Green Credits</span>
              <span className="rounded-full bg-white/5 px-3 py-1">🏢 {state.company.name} · Q{Math.min(state.round, 8)}/8</span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1"><Flame size={13} className="text-orange" /> Daily practice streaks</span>
              <span className="rounded-full bg-white/5 px-3 py-1">🌿 Earn Green Credits</span>
              <span className="rounded-full bg-white/5 px-3 py-1">🎁 Top {PRIZE.winners} win a free ISEP month</span>
            </>
          )}
        </div>
      </header>

      {/* hero */}
      <section className="pointer-events-none relative z-10 mx-auto grid max-w-7xl items-center gap-6 px-5 pt-8 lg:grid-cols-[1fr_1.15fr] lg:pt-12">
        <motion.div className="pointer-events-auto" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-lime">
            🎓 Base-building strategy × daily lessons · a campaign for ISEP
          </div>
          <h1 className="mt-4 font-display text-[2.6rem] leading-[0.95] min-[400px]:text-5xl sm:text-6xl xl:text-7xl">
            <span className="bg-gradient-to-r from-lime via-[#9be84a] to-sky bg-clip-text text-transparent">Every business</span>
            <br />is a sustainability business.
          </h1>
          <p className="mt-3 font-display text-2xl text-sky sm:text-3xl">{CAMPAIGN.promise}</p>
          <p className="mt-4 max-w-xl text-base text-cream/75 sm:text-lg">
            Build a green company base, learn sustainability in five-minute lessons, audit your classmates and climb the leaderboard.
            Whatever sector you go into, you&apos;ll know how to make better decisions.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href="/play" size="lg" className="pulse-glow">{hasSave ? "Continue building" : "Start building for free"} <ArrowRight /></Button>
            <Button href="/how-to-play" size="lg" variant="purple"><HelpCircle /> How to play</Button>
          </div>
          <Link href="/join#competition" className="mt-5 inline-flex items-center gap-3 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-2 text-sm font-bold text-cream hover:bg-gold/15">
            <Gift className="text-gold" size={18} />
            <span>Top {PRIZE.winners} real players win <b className="text-gold">{PRIZE.reward}</b></span>
            <ArrowRight size={14} className="text-gold" />
          </Link>
        </motion.div>
        {/* placeholder that positions the fixed island at the top of the page */}
        <div ref={anchor} className="relative h-[380px] sm:h-[480px] lg:h-[600px]" aria-hidden="true" />
      </section>

      {/* how it works */}
      <section id="how" className="relative z-10 mx-auto max-w-7xl scroll-mt-28 px-5 pt-16">
        <h2 className="font-display text-3xl sm:text-4xl">How Clash of Companies works</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="flex gap-4 rounded-2xl border border-white/10 bg-[#12263d]/90 p-5 backdrop-blur-md">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${s.color}22`, color: s.color, boxShadow: `inset 0 0 0 2px ${s.color}55` }}>
                <s.icon size={28} />
              </div>
              <div>
                <h3 className="font-display text-xl">{s.n}. {s.title}</h3>
                <p className="mt-1 text-sm text-cream/70">{s.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[1.6fr_1fr]">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-gradient-to-br from-[#2a1d4d]/95 to-[#12263d]/95 p-5 backdrop-blur-md sm:flex-row sm:items-center">
            <div className="flex gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange/15 text-orange ring-2 ring-orange/40"><ScanSearch size={28} /></div>
              <div>
                <h3 className="font-display text-xl text-orange">Audits &amp; squads</h3>
                <p className="mt-1 text-sm text-cream/70">Instead of attacking, you audit. Scan another student&apos;s company, spot greenwashing, earn credits, and compete as a university squad.</p>
              </div>
            </div>
            <Button href="/play?tab=audits" variant="orange"><Users size={16} /> Go audit</Button>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#12263d]/90 p-5 backdrop-blur-md">
            <h3 className="font-display text-lg text-cream/90">Built on ISEP&apos;s three benefits</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {PILLARS.map((p) => (
                <Link key={p.id} href={`/play?tab=${p.tab}`} className="flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold" style={{ background: `${p.color}1f`, color: p.color, boxShadow: `inset 0 0 0 1.5px ${p.color}66` }}>
                  {p.icon} {p.title}
                </Link>
              ))}
            </div>
            <p className="mt-3 text-xs text-cream/60">Game credentials, not accredited qualifications. Simulated rivals are marked SIM.</p>
          </div>
        </div>
      </section>

      {/* pillars */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 pt-16">
        <h2 className="font-display text-3xl sm:text-4xl">What you get</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {PILLARS.map((p) => (
            <div key={p.id} className="rounded-2xl border border-white/10 bg-[#12263d]/90 p-5 backdrop-blur-md" style={{ boxShadow: `inset 0 3px 0 0 ${p.color}` }}>
              <div className="font-display text-2xl" style={{ color: p.color }}>{p.icon} {p.title}</div>
              <p className="mt-1 font-extrabold">{p.feel}</p>
              <p className="mt-2 text-sm text-cream/70">{p.value}</p>
              <p className="mt-3 rounded-xl bg-white/5 p-2.5 text-xs text-cream/75">🎮 {p.inGame}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 pb-[46vh] pt-16">
        <div className="rounded-3xl border border-lime/30 bg-[#0f2036]/92 p-6 text-center backdrop-blur-md sm:p-10">
          <Gift className="mx-auto text-gold" size={34} />
          <h2 className="mt-2 font-display text-3xl sm:text-5xl">{CAMPAIGN.message}</h2>
          <p className="mt-2 font-display text-xl text-lime sm:text-2xl">{CAMPAIGN.promise}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button href="/play" size="lg">{hasSave ? "Continue" : "Play free"} <ArrowRight /></Button>
            <Button href="/join" size="lg" variant="sky"><Gift /> Why join ISEP</Button>
            <Button href="/leaderboard" size="lg" variant="orange"><Trophy /> Leaderboard</Button>
          </div>
          <p className="mt-4 text-xs text-cream/50">{CAMPAIGN.client}. Not an official ISEP page. {CAMPAIGN.hashtag}</p>
        </div>
      </section>

      <div className="relative z-10 overflow-hidden border-y-[3px] border-midnight bg-lime py-2 text-midnight">
        <div className="marquee flex w-max gap-10 whitespace-nowrap font-display text-sm">
          {[...TICKER, ...TICKER].map((t, i) => <span key={i}>{t}</span>)}
        </div>
      </div>
    </main>
  );
}
