"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Flame, Heart, Lock, Star, X, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { UNITS, type Exercise, type Lesson } from "@/engine/lessons";
import { completeLesson, isLessonUnlocked, LESSON_HEARTS, practiceProgress } from "@/engine/practice";
import { useGame } from "@/lib/store";
import { Button } from "../../ui";

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/* ============================ PATH ============================ */
export default function Practice() {
  const { state } = useGame();
  const [active, setActive] = useState<Lesson | null>(null);
  if (!state) return null;
  const p = state.practice;
  const prog = practiceProgress(p);
  const currentId = UNITS.flatMap((u) => u.lessons).find((l) => isLessonUnlocked(p, l.id) && !(p.best[l.id] > 0))?.id;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-cream/55">🧠 Knowledge · learn · practise · earn credits</div>
          <h1 className="font-display text-3xl text-lime">Practice Academy</h1>
          <p className="mt-1 max-w-xl text-sm text-cream/70">Bite-sized lessons on sustainable business. Pass a lesson to earn 🌿 Green Credits for your campus, keep your daily streak alive and climb to 3 stars.</p>
        </div>
        <div className="flex gap-2">
          <Chip icon={<Flame size={18} className="text-orange" />} value={p.streak} label="day streak" />
          <Chip icon={<Zap size={18} className="text-gold" />} value={p.xp} label="XP" />
          <Chip icon={<Star size={18} className="fill-gold text-gold" />} value={`${prog.stars}/${prog.total * 3}`} label="stars" />
        </div>
      </div>

      <div className="mx-auto max-w-xl space-y-8 pb-10">
        {UNITS.map((u, ui) => (
          <section key={u.id}>
            <div className="rounded-3xl p-4 text-midnight shadow-[0_6px_0_0_rgba(0,0,0,0.35)]" style={{ background: `linear-gradient(135deg, ${u.color}, ${u.color}cc)` }}>
              <div className="text-xs font-extrabold uppercase tracking-widest opacity-70">Unit {ui + 1}</div>
              <div className="font-display text-2xl">{u.title}</div>
              <div className="text-sm font-bold opacity-80">{u.subtitle}</div>
            </div>
            <div className="relative mt-6 flex flex-col items-center gap-7">
              {u.lessons.map((l, li) => {
                const unlocked = isLessonUnlocked(p, l.id);
                const stars = p.best[l.id] ?? 0;
                const isCurrent = l.id === currentId;
                const offset = Math.sin((li + ui) * 1.4) * 70;
                return (
                  <div key={l.id} className="relative flex flex-col items-center" style={{ transform: `translateX(${offset}px)` }}>
                    {isCurrent && (
                      <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}
                        className="absolute -top-9 whitespace-nowrap rounded-xl bg-cream px-3 py-1 font-display text-sm text-midnight shadow-[0_3px_0_0_#b8b0a0]">
                        START
                      </motion.div>
                    )}
                    <button
                      disabled={!unlocked}
                      onClick={() => setActive(l)}
                      aria-label={`${l.title}${unlocked ? "" : " (locked)"}`}
                      className={`relative flex h-20 w-20 items-center justify-center rounded-full text-3xl transition active:translate-y-[6px] active:shadow-none ${
                        !unlocked ? "cursor-not-allowed bg-[#37475a] text-cream/40 shadow-[0_6px_0_0_#232f3c]"
                          : stars > 0 ? "bg-gold shadow-[0_6px_0_0_#b8860b]"
                          : "shadow-[0_6px_0_0_rgba(0,0,0,0.45)]"
                      } ${isCurrent ? "ring-[6px] ring-white/25" : ""}`}
                      style={unlocked && !stars ? { background: u.color } : undefined}
                    >
                      {unlocked ? l.icon : <Lock size={28} />}
                    </button>
                    <div className="mt-2 text-center text-xs font-extrabold text-cream/85">{l.title}</div>
                    <div className="flex gap-0.5">
                      {[1, 2, 3].map((k) => <Star key={k} size={12} className={k <= stars ? "fill-gold text-gold" : "text-cream/25"} />)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <AnimatePresence>{active && <LessonPlayer key={active.id} lesson={active} onClose={() => setActive(null)} />}</AnimatePresence>
    </div>
  );
}

function Chip({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-ink/80 px-3 py-2 shadow-[0_4px_0_0_rgba(0,0,0,0.4)]">
      {icon}
      <div className="leading-tight"><div className="font-display text-lg text-cream">{value}</div><div className="text-[10px] uppercase tracking-wider text-cream/55">{label}</div></div>
    </div>
  );
}

/* ============================ PLAYER ============================ */
type Checker = () => { correct: boolean; solution: string };

function LessonPlayer({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const { act, sfx, state } = useGame();
  const [queue, setQueue] = useState<number[]>(() => lesson.exercises.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [hearts, setHearts] = useState(LESSON_HEARTS);
  const [firstTry, setFirstTry] = useState<Record<number, boolean>>({});
  const [checker, setChecker] = useState<Checker | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; solution: string } | null>(null);
  const [result, setResult] = useState<null | { xp: number; credits: number; stars: number; streak: number; failed: boolean }>(null);
  const idx = queue[pos];
  const ex = lesson.exercises[idx];
  const done = Object.values(firstTry).length;
  const pct = Math.round(((pos + (feedback?.correct ? 1 : 0)) / queue.length) * 100);

  const finish = (fails: number, first: Record<number, boolean>) => {
    const correct = Object.values(first).filter(Boolean).length;
    let out = { xp: 0, credits: 0, stars: 0, streak: state?.practice.streak ?? 0, failed: fails >= LESSON_HEARTS };
    act((s) => {
      const r = completeLesson(s, lesson.id, correct, fails, today());
      if (r.ok) out = { xp: r.xp, credits: r.credits, stars: r.stars, streak: r.streak, failed: r.stars === 0 };
      return r.ok ? { ok: true, state: r.state } : r;
    }, { sfx: fails >= LESSON_HEARTS ? "error" : "fanfare" });
    setResult(out);
  };

  const check = () => {
    if (!checker) return;
    const r = checker();
    setFeedback(r);
    sfx(r.correct ? "buy" : "error");
    if (!(idx in firstTry)) setFirstTry((f) => ({ ...f, [idx]: r.correct }));
    if (!r.correct) setHearts((h) => h - 1);
  };

  const next = () => {
    const wasCorrect = feedback?.correct;
    const first = idx in firstTry ? firstTry : { ...firstTry, [idx]: !!wasCorrect };
    const fails = LESSON_HEARTS - hearts;
    setFeedback(null);
    setChecker(null);
    if (hearts <= 0) return finish(LESSON_HEARTS, first);
    // a missed exercise comes back at the end, like a real language app
    const q = wasCorrect ? queue : [...queue, idx];
    if (pos + 1 >= q.length) return finish(fails, first);
    setQueue(q);
    setPos(pos + 1);
  };

  return (
    <motion.div className="fixed inset-0 z-[90] flex flex-col bg-midnight/97 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {result ? (
        <ResultScreen lesson={lesson} result={result} onClose={onClose} />
      ) : (
        <>
          <div className="mx-auto flex w-full max-w-3xl items-center gap-4 px-4 pt-5">
            <button onClick={onClose} aria-label="Quit lesson" className="rounded-xl p-1.5 text-cream/60 hover:bg-white/10"><X size={26} /></button>
            <div className="h-4 flex-1 overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full bg-lime shadow-[inset_0_-3px_0_rgba(0,0,0,0.15),inset_0_3px_0_rgba(255,255,255,0.35)]" animate={{ width: `${Math.max(4, pct)}%` }} />
            </div>
            <div className="flex items-center gap-1 font-display text-lg text-[#ff4b4b]">
              <Heart size={24} className="fill-[#ff4b4b]" /> {hearts}
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center overflow-y-auto px-5 py-6">
            <ExerciseView key={`${idx}-${pos}`} ex={ex} onReady={(c) => setChecker(() => c)} locked={!!feedback} />
          </div>

          <div className={`border-t-2 transition-colors ${feedback ? (feedback.correct ? "border-lime/40 bg-[#1f3a1a]" : "border-[#ff4b4b]/40 bg-[#3a1a1d]") : "border-white/10"}`}>
            <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 px-5 py-5">
              {feedback ? (
                <div className="flex max-w-xl items-start gap-3">
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${feedback.correct ? "bg-lime text-midnight" : "bg-[#ff4b4b] text-white"}`}>
                    {feedback.correct ? <Check size={28} strokeWidth={3} /> : <X size={28} strokeWidth={3} />}
                  </div>
                  <div>
                    <div className={`font-display text-xl ${feedback.correct ? "text-lime" : "text-[#ff6b6b]"}`}>{feedback.correct ? ["Nice!", "Great job!", "Spot on!", "Excellent!"][done % 4] : "Not quite"}</div>
                    {!feedback.correct && <div className="text-sm text-cream/90">Correct answer: <b>{feedback.solution}</b></div>}
                    <div className="text-sm text-cream/70">{ex.explain}</div>
                  </div>
                </div>
              ) : <span className="text-sm text-cream/50">{lesson.title}</span>}
              {feedback ? (
                <Button variant={feedback.correct ? "lime" : "orange"} size="lg" onClick={next}>Continue</Button>
              ) : (
                <Button size="lg" disabled={!checker} onClick={check}>Check</Button>
              )}
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}

function ResultScreen({ lesson, result, onClose }: { lesson: Lesson; result: { xp: number; credits: number; stars: number; streak: number; failed: boolean }; onClose: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
      <motion.div initial={{ scale: 0.4, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12 }} className="text-7xl">
        {result.failed ? "💔" : "🏆"}
      </motion.div>
      <h2 className="font-display text-4xl text-lime">{result.failed ? "Out of hearts" : "Lesson complete!"}</h2>
      <p className="max-w-md text-cream/75">{result.failed ? "No worries — mistakes are how you learn. Try again to unlock the next lesson." : `You finished “${lesson.title}”.`}</p>
      {!result.failed && (
        <div className="flex gap-1">
          {[1, 2, 3].map((k) => (
            <motion.div key={k} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.25 * k, type: "spring" }}>
              <Star size={48} className={k <= result.stars ? "fill-gold text-gold" : "text-cream/20"} />
            </motion.div>
          ))}
        </div>
      )}
      <div className="grid w-full max-w-md grid-cols-3 gap-3">
        <Reward color="#FFC233" label="XP" value={`+${result.xp}`} />
        <Reward color="#6FDC1E" label="Credits" value={`+${result.credits} 🌿`} />
        <Reward color="#FF8A2F" label="Streak" value={`🔥 ${result.streak}`} />
      </div>
      {result.credits === 0 && !result.failed && <p className="text-xs text-cream/50">Credits are paid for new progress only — beat your best stars to earn more.</p>}
      <Button size="lg" onClick={onClose}>Continue</Button>
    </div>
  );
}

function Reward({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="overflow-hidden rounded-2xl" style={{ background: color, boxShadow: "0 5px 0 rgba(0,0,0,0.35)" }}>
      <div className="py-1 text-[11px] font-extrabold uppercase tracking-wider text-midnight">{label}</div>
      <div className="m-0.5 rounded-xl bg-midnight py-2 font-display text-xl" style={{ color }}>{value}</div>
    </div>
  );
}

/* ============================ EXERCISES ============================ */
const choice = (sel: boolean, state?: "good" | "bad") =>
  `rounded-2xl border-2 px-4 py-3 text-left text-base font-bold transition active:translate-y-[3px] ${
    state === "good" ? "border-lime bg-lime/15 text-lime" : state === "bad" ? "border-[#ff4b4b] bg-[#ff4b4b]/15 text-[#ff8b8b]"
      : sel ? "border-sky bg-sky/15 text-sky shadow-[0_4px_0_0_#1595a6]" : "border-white/15 bg-white/[0.03] text-cream shadow-[0_4px_0_0_rgba(255,255,255,0.1)] hover:bg-white/[0.07]"
  }`;

function ExerciseView({ ex, onReady, locked }: { ex: Exercise; onReady: (c: Checker | null) => void; locked: boolean }) {
  switch (ex.type) {
    case "mc": return <MC ex={ex} onReady={onReady} locked={locked} />;
    case "tf": return <TF ex={ex} onReady={onReady} locked={locked} />;
    case "fill": return <Fill ex={ex} onReady={onReady} locked={locked} />;
    case "match": return <Match ex={ex} onReady={onReady} locked={locked} />;
    case "order": return <Order ex={ex} onReady={onReady} locked={locked} />;
  }
}

const Title = ({ kicker, text }: { kicker: string; text: string }) => (
  <div className="mb-6">
    <div className="text-xs font-extrabold uppercase tracking-widest text-purple">{kicker}</div>
    <h2 className="mt-1 font-display text-2xl leading-snug text-cream sm:text-3xl">{text}</h2>
  </div>
);

function MC({ ex, onReady, locked }: { ex: Extract<Exercise, { type: "mc" }>; onReady: (c: Checker | null) => void; locked: boolean }) {
  const order = useMemo(() => shuffle(ex.options.map((_, i) => i)), [ex]);
  const [sel, setSel] = useState<number | null>(null);
  const pick = (i: number) => {
    if (locked) return;
    setSel(i);
    onReady(() => ({ correct: i === ex.answer, solution: ex.options[ex.answer] }));
  };
  return (
    <div>
      <Title kicker="Select the correct answer" text={ex.prompt} />
      <div className="grid gap-3 sm:grid-cols-2">
        {order.map((i) => (
          <button key={i} onClick={() => pick(i)} className={choice(sel === i, locked ? (i === ex.answer ? "good" : sel === i ? "bad" : undefined) : undefined)}>{ex.options[i]}</button>
        ))}
      </div>
    </div>
  );
}

function TF({ ex, onReady, locked }: { ex: Extract<Exercise, { type: "tf" }>; onReady: (c: Checker | null) => void; locked: boolean }) {
  const [sel, setSel] = useState<boolean | null>(null);
  const pick = (v: boolean) => {
    if (locked) return;
    setSel(v);
    onReady(() => ({ correct: v === ex.answer, solution: ex.answer ? "True" : "False" }));
  };
  return (
    <div>
      <Title kicker="True or false?" text={ex.prompt} />
      <div className="grid grid-cols-2 gap-4">
        {[true, false].map((v) => (
          <button key={String(v)} onClick={() => pick(v)} className={`${choice(sel === v, locked ? (v === ex.answer ? "good" : sel === v ? "bad" : undefined) : undefined)} py-6 text-center font-display text-2xl`}>
            {v ? "👍 True" : "👎 False"}
          </button>
        ))}
      </div>
    </div>
  );
}

function Fill({ ex, onReady, locked }: { ex: Extract<Exercise, { type: "fill" }>; onReady: (c: Checker | null) => void; locked: boolean }) {
  const order = useMemo(() => shuffle(ex.options.map((_, i) => i)), [ex]);
  const [sel, setSel] = useState<number | null>(null);
  const pick = (i: number | null) => {
    if (locked) return;
    setSel(i);
    onReady(i === null ? null : () => ({ correct: i === ex.answer, solution: ex.options[ex.answer] }));
  };
  return (
    <div>
      <Title kicker="Complete the sentence" text="Fill in the blank" />
      <p className="text-xl font-bold leading-loose text-cream sm:text-2xl">
        {ex.before}{" "}
        <button onClick={() => pick(null)} className={`mx-1 inline-block min-w-[120px] border-b-[3px] px-2 text-center ${sel === null ? "border-cream/40 text-transparent" : "border-sky text-sky"}`}>
          {sel === null ? "____" : ex.options[sel]}
        </button>{" "}
        {ex.after}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        {order.map((i) => (
          <button key={i} disabled={sel === i} onClick={() => pick(i)} className={`${choice(false)} disabled:opacity-30`}>{ex.options[i]}</button>
        ))}
      </div>
    </div>
  );
}

function Match({ ex, onReady, locked }: { ex: Extract<Exercise, { type: "match" }>; onReady: (c: Checker | null) => void; locked: boolean }) {
  const left = useMemo(() => shuffle(ex.pairs.map((_, i) => i)), [ex]);
  const right = useMemo(() => shuffle(ex.pairs.map((_, i) => i)), [ex]);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrong, setWrong] = useState(0);
  const [flash, setFlash] = useState<[number, number] | null>(null);
  const [rightUsed, setRightUsed] = useState<number[]>([]);

  const attempt = (la: number | null, rb: number | null) => {
    if (la === null || rb === null) return;
    // pairs can share a right-hand value (e.g. two "Environmental"), so compare text
    const ok = ex.pairs[la][1] === ex.pairs[rb][1];
    if (ok) {
      const m = [...matched, la];
      const rm = rb;
      setMatched(m);
      setRightUsed((u) => [...u, rm]);
      if (m.length === ex.pairs.length) onReady(() => ({ correct: wrong === 0, solution: ex.pairs.map(([x, y]) => `${x} → ${y}`).join(" · ") }));
    } else {
      setWrong((w) => w + 1);
      setFlash([la, rb]);
      setTimeout(() => setFlash(null), 500);
    }
    setA(null); setB(null);
  };

  return (
    <div>
      <Title kicker="Tap the matching pairs" text={ex.prompt} />
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-3">
          {left.map((i) => (
            <button key={i} disabled={locked || matched.includes(i)} onClick={() => { setA(i); attempt(i, b); }}
              className={`w-full ${choice(a === i, matched.includes(i) ? "good" : flash?.[0] === i ? "bad" : undefined)} disabled:opacity-60`}>
              {ex.pairs[i][0]}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          {right.map((i) => (
            <button key={i} disabled={locked || rightUsed.includes(i)} onClick={() => { setB(i); attempt(a, i); }}
              className={`w-full ${choice(b === i, rightUsed.includes(i) ? "good" : flash?.[1] === i ? "bad" : undefined)} disabled:opacity-60`}>
              {ex.pairs[i][1]}
            </button>
          ))}
        </div>
      </div>
      {wrong > 0 && <p className="mt-3 text-sm text-[#ff8b8b]">{wrong} wrong {wrong === 1 ? "pair" : "pairs"} — finish matching to continue.</p>}
    </div>
  );
}

function Order({ ex, onReady, locked }: { ex: Extract<Exercise, { type: "order" }>; onReady: (c: Checker | null) => void; locked: boolean }) {
  const pool = useMemo(() => shuffle(ex.steps.map((_, i) => i)), [ex]);
  const [picked, setPicked] = useState<number[]>([]);
  const update = (next: number[]) => {
    if (locked) return;
    setPicked(next);
    onReady(next.length === ex.steps.length ? () => ({ correct: next.every((v, i) => v === i), solution: ex.steps.join(" → ") }) : null);
  };
  return (
    <div>
      <Title kicker="Put these in the right order" text={ex.prompt} />
      <div className="min-h-[140px] space-y-2 rounded-2xl border-2 border-dashed border-white/15 p-3">
        {picked.length === 0 && <p className="py-10 text-center text-sm text-cream/40">Tap the steps below in order</p>}
        {picked.map((i, k) => (
          <button key={i} onClick={() => update(picked.filter((x) => x !== i))} className={`flex w-full items-center gap-3 ${choice(true)}`}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky font-display text-sm text-midnight">{k + 1}</span>{ex.steps[i]}
          </button>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {pool.filter((i) => !picked.includes(i)).map((i) => (
          <button key={i} onClick={() => update([...picked, i])} className={choice(false)}>{ex.steps[i]}</button>
        ))}
      </div>
    </div>
  );
}
