import { ArrowLeft, ArrowRight, ExternalLink, Gamepad2, Gift, Trophy } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/Landing";
import { Button } from "@/components/ui";
import { CAMPAIGN, MEMBERSHIP_FACTS, PILLARS, PRIZE } from "@/engine/campaign";
import { INDUSTRIES } from "@/engine/data";

export const metadata = { title: `Join ISEP — ${CAMPAIGN.message}` };

const SECTOR_LINES: Record<string, string> = {
  technology: "Data centres run on energy. Someone has to decide where it comes from.",
  fashion: "Waste, water and workers' rights sit inside every garment.",
  manufacturing: "The biggest footprints have the biggest wins.",
  food: "Packaging, water and farms decide what ends up on the shelf.",
  logistics: "Fleets, routes and suppliers are a carbon decision.",
  energy: "The transition is the business plan.",
};

const FEELINGS = [
  { icon: "💪", t: "More confident", d: "You know how sustainability shows up in real business decisions." },
  { icon: "🤝", t: "More connected", d: "You meet students and professionals who care about the same things." },
  { icon: "🔍", t: "Better equipped to question", d: "You can ask “is there a better way?” and back it up." },
  { icon: "🌍", t: "Proud", d: "You show you care about the world beyond your own studies." },
];

const JOURNEY = [
  { n: "01", t: "Play", promise: "See what your decisions really cost.", cta: "Start your company", href: "/play" },
  { n: "02", t: "Learn", promise: "Turn curiosity into knowledge in 5-minute lessons.", cta: "Open the Practice Academy", href: "/play" },
  { n: "03", t: "Compete", promise: "Climb the leaderboard. The top 3 win a free ISEP month.", cta: "See the leaderboard", href: "/leaderboard" },
  { n: "04", t: "Join", promise: "Make it official and keep growing with ISEP.", cta: "Join ISEP as a student", href: CAMPAIGN.joinUrl, external: true },
];

function JoinButton({ className = "" }: { className?: string }) {
  return (
    <a href={CAMPAIGN.joinUrl} target="_blank" rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-lime px-7 py-4 font-display text-lg uppercase tracking-wide text-midnight shadow-[0_5px_0_0_#3f8f0c] transition hover:brightness-110 active:translate-y-[5px] active:shadow-none ${className}`}>
      Join ISEP as a student <ExternalLink size={18} />
    </a>
  );
}

export default function JoinPage() {
  return (
    <main className="min-h-screen">
      <div className="relative mx-auto max-w-5xl px-4 py-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1 text-sm text-cream/70 hover:text-lime"><ArrowLeft size={16} /> <Logo size="sm" /></Link>
          <Button href="/play" size="sm"><Gamepad2 size={14} /> Play</Button>
        </div>

        {/* HERO: the one message */}
        <section className="mt-10 text-center">
          <div className="text-xs font-extrabold uppercase tracking-[0.3em] text-sky">For students in every discipline</div>
          <h1 className="mx-auto mt-3 max-w-4xl font-display text-5xl leading-[0.95] text-cream text-outline sm:text-7xl">{CAMPAIGN.message}</h1>
          <p className="mt-5 font-display text-2xl text-lime sm:text-3xl">{CAMPAIGN.promise}</p>
          <p className="mx-auto mt-4 max-w-2xl text-cream/80">
            Whether you go into tech, fashion, food, finance or energy, environmental choices will be part of your job. ISEP, the Institute of Sustainability and Environmental Professionals, helps you turn interest into knowledge, connections and action.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <JoinButton />
            <Button href="/play" size="lg" variant="ghost"><Gamepad2 /> Try it in the game first</Button>
          </div>
        </section>

        {/* EVERY SECTOR */}
        <section className="mt-16">
          <h2 className="text-center font-display text-3xl text-cream">Whatever you build, it&apos;s a sustainability business</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.values(INDUSTRIES).map((ind) => (
              <div key={ind.id} className="glass rounded-2xl border-2 border-white/10 p-4">
                <div className="font-display text-lg text-cream">{ind.emoji} {ind.name}</div>
                <p className="mt-1 text-sm text-cream/75">{SECTOR_LINES[ind.id]}</p>
              </div>
            ))}
          </div>
        </section>

        {/* THREE BENEFITS */}
        <section className="mt-16">
          <h2 className="text-center font-display text-3xl text-cream">What you get</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {PILLARS.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-3xl bg-cream text-midnight" style={{ boxShadow: `0 6px 0 0 ${p.color}` }}>
                <div className="px-5 pt-5">
                  <div className="text-4xl">{p.icon}</div>
                  <div className="mt-2 font-display text-3xl" style={{ color: p.color, WebkitTextStroke: "1px #0E1A2B" }}>{p.title}</div>
                  <p className="mt-1 font-display text-lg">{p.feel}</p>
                  <p className="mt-2 text-sm font-semibold text-midnight/80">{p.value}</p>
                </div>
                <div className="mt-4 bg-midnight/5 px-5 py-3 text-xs font-bold text-midnight/70">🎮 In Clash of Companies: {p.inGame}</div>
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT FEELS */}
        <section className="mt-16">
          <h2 className="text-center font-display text-3xl text-cream">How it feels</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FEELINGS.map((f) => (
              <div key={f.t} className="glass rounded-2xl border-2 border-white/10 p-4 text-center">
                <div className="text-3xl">{f.icon}</div>
                <div className="mt-1 font-display text-lg text-lime">{f.t}</div>
                <p className="mt-1 text-sm text-cream/75">{f.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* COMPETITION */}
        <section id="competition" className="mt-16 scroll-mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-gold to-orange p-6 text-midnight shadow-[0_8px_0_0_#b8860b] sm:p-8">
          <div className="flex flex-wrap items-start gap-6">
            <div className="text-6xl">🎁</div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold uppercase tracking-widest">The competition</div>
              <h2 className="font-display text-3xl sm:text-4xl">Top {PRIZE.winners} win {PRIZE.reward}</h2>
              <ul className="mt-3 space-y-1 text-sm font-semibold">
                {PRIZE.rules.map((r) => <li key={r}>• {r}</li>)}
              </ul>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button href="/play" variant="cream"><Gamepad2 size={16} /> Play to win</Button>
                <Button href="/leaderboard" variant="ghost" className="!border-midnight/40 !text-midnight"><Trophy size={16} /> Live leaderboard</Button>
              </div>
            </div>
          </div>
        </section>

        {/* RATIONAL VALUE */}
        <section className="mt-16 grid gap-6 md:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="font-display text-3xl text-cream">Student membership in numbers</h2>
            <p className="mt-2 text-sm text-cream/70">Clear, simple and open to everyone studying, not just environmental degrees.</p>
            <JoinButton className="mt-5" />
            <p className="mt-3 text-xs text-cream/50">Fees and eligibility can change. Check the ISEP website for the latest.</p>
          </div>
          <div className="glass divide-y divide-white/10 rounded-3xl border-2 border-white/10">
            {MEMBERSHIP_FACTS.map((f) => (
              <div key={f.label} className="flex gap-4 px-5 py-4">
                <div className="w-28 shrink-0 text-xs font-extrabold uppercase tracking-wider text-sky">{f.label}</div>
                <div className="text-sm font-semibold text-cream">{f.value}</div>
              </div>
            ))}
          </div>
        </section>

        {/* JOURNEY: promise + call to action at each stage */}
        <section className="mt-16">
          <h2 className="text-center font-display text-3xl text-cream">From game to membership</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-4">
            {JOURNEY.map((j, i) => (
              <div key={j.n} className="glass relative flex flex-col rounded-3xl border-2 border-white/10 p-5">
                <div className="font-display text-3xl text-gold">{j.n}</div>
                <div className="font-display text-xl text-cream">{j.t}</div>
                <p className="mt-1 flex-1 text-sm text-cream/75">{j.promise}</p>
                {j.external ? (
                  <a href={j.href} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-extrabold text-lime hover:underline">{j.cta} <ExternalLink size={14} /></a>
                ) : (
                  <Link href={j.href} className="mt-4 inline-flex items-center gap-1 text-sm font-extrabold text-lime hover:underline">{j.cta} <ArrowRight size={14} /></Link>
                )}
                {i < JOURNEY.length - 1 && <ArrowRight className="absolute -right-4 top-1/2 hidden text-cream/30 md:block" />}
              </div>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mb-10 mt-16 rounded-3xl bg-midnight/70 p-8 text-center ring-2 ring-lime/40">
          <Gift className="mx-auto text-lime" size={36} />
          <h2 className="mt-2 font-display text-4xl text-cream">{CAMPAIGN.message}</h2>
          <p className="mt-2 font-display text-2xl text-lime">{CAMPAIGN.promise}</p>
          <div className="mt-6"><JoinButton /></div>
          <p className="mt-6 text-[11px] text-cream/40">{CAMPAIGN.client}. Not an official ISEP page. {CAMPAIGN.hashtag}</p>
        </section>
      </div>
    </main>
  );
}
