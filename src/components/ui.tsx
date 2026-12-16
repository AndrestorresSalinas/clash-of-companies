"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Info } from "lucide-react";
import Link from "next/link";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { GLOSSARY } from "@/lib/glossary";
import { useGame } from "@/lib/store";

type Variant = "lime" | "purple" | "orange" | "sky" | "ghost" | "cream";
const VARIANTS: Record<Variant, string> = {
  lime: "bg-lime text-midnight [--lip:#3f8f0c]",
  purple: "bg-purple text-white [--lip:#7a3fc4]",
  orange: "bg-orange text-midnight [--lip:#c4561a]",
  sky: "bg-sky text-midnight [--lip:#1595a6]",
  cream: "bg-cream text-midnight [--lip:#b8b0a0]",
  ghost: "bg-white/5 text-cream border-2 border-cream/25 hover:bg-white/10 [--lip:rgba(255,255,255,0.12)]",
};

export function Button({
  variant = "lime", size = "md", className = "", children, href, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; href?: string }) {
  const { sfx } = useGame();
  const sz = size === "lg" ? "px-7 py-4 text-lg" : size === "sm" ? "px-3 py-1.5 text-xs" : "px-5 py-2.5 text-sm";
  const cls = `inline-flex items-center justify-center gap-2 rounded-2xl font-display uppercase tracking-wide shadow-[0_5px_0_0_var(--lip)] transition-all hover:brightness-110 active:translate-y-[5px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 disabled:active:translate-y-0 ${VARIANTS[variant]} ${sz} ${className}`;
  if (href) {
    return (
      <Link href={href} className={cls} onClick={() => sfx("click")}>
        {children}
      </Link>
    );
  }
  return (
    <button
      {...rest}
      className={cls}
      onClick={(e) => {
        sfx("click");
        rest.onClick?.(e);
      }}
    >
      {children}
    </button>
  );
}

export function Panel({ children, className = "", title, accent = "#6FDC1E", right }: { children: ReactNode; className?: string; title?: ReactNode; accent?: string; right?: ReactNode }) {
  return (
    <section className={`glass rounded-3xl border-2 border-white/10 p-4 shadow-[0_6px_0_0_rgba(4,10,20,0.5)] ${className}`}>
      {title && (
        <header className="mb-3 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-sm uppercase tracking-wider" style={{ color: accent }}>
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: accent, boxShadow: `0 0 10px ${accent}` }} />
            {title}
          </h3>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

/** Inline glossary term with an accessible tooltip. */
export function Term({ k, children }: { k: keyof typeof GLOSSARY | string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const text = GLOSSARY[k];
  return (
    <span className="relative inline-flex items-center gap-1">
      <span>{children ?? k}</span>
      {text && (
        <button
          type="button"
          aria-label={`What is ${k}?`}
          className="text-cream/50 hover:text-lime focus:text-lime"
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onClick={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
          aria-expanded={open}
        >
          <Info size={13} />
        </button>
      )}
      <AnimatePresence>
        {open && text && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-full left-0 z-50 mb-2 w-64 rounded-xl border-2 border-midnight bg-cream p-3 text-left font-body text-xs font-normal normal-case leading-snug tracking-normal text-midnight shadow-retro"
          >
            <b className="font-display text-[11px] uppercase">{k}</b>
            <br />
            {text}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export function ScoreRing({ value, label, color, size = 92 }: { value: number; label: ReactNode; color: string; size?: number }) {
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} stroke="#0B1626" strokeWidth={10} fill="none" />
          <motion.circle
            cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={10} fill="none" strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - value / 100) }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-display text-2xl" style={{ color }}>
          {Math.round(value)}
        </div>
      </div>
      <div className="text-center text-[11px] uppercase tracking-wider text-cream/70">{label}</div>
    </div>
  );
}

export function Bar({ value, color = "#6FDC1E", className = "" }: { value: number; color?: string; className?: string }) {
  return (
    <div className={`h-2.5 w-full overflow-hidden rounded-full bg-ink ${className}`}>
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, value))}%` }} transition={{ duration: 0.8 }} />
    </div>
  );
}

export function Chip({ children, color = "#FBF8F1", className = "" }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${className}`} style={{ borderColor: color, color }}>
      {children}
    </span>
  );
}

export function Delta({ v, invert = false, suffix = "" }: { v: number; invert?: boolean; suffix?: string }) {
  if (!Number.isFinite(v) || Math.abs(v) < 0.5) return <span className="text-cream/40">±0{suffix}</span>;
  const good = invert ? v < 0 : v > 0;
  return <span className={good ? "text-lime" : "text-orange"}>{v > 0 ? "▲" : "▼"} {Math.abs(Math.round(v))}{suffix}</span>;
}

/** Custom logo marks for player companies. */
export function LogoMark({ id, size = 40, className = "" }: { id: string; size?: number; className?: string }) {
  const p = { width: size, height: size, viewBox: "0 0 48 48", className };
  const bg = (fill: string) => <rect x="2" y="2" width="44" height="44" rx="14" fill={fill} stroke="#0E1A2B" strokeWidth="3" />;
  switch (id) {
    case "bolt": return <svg {...p}>{bg("#FF8A2F")}<path d="M27 8 14 27h9l-3 13 14-20h-9z" fill="#0E1A2B" /></svg>;
    case "sun": return <svg {...p}>{bg("#B06BFF")}<circle cx="24" cy="24" r="8" fill="#6FDC1E" stroke="#0E1A2B" strokeWidth="2.5" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="22.5" y="6" width="3" height="7" rx="1.5" fill="#FBF8F1" transform={`rotate(${a} 24 24)`} />)}</svg>;
    case "wave": return <svg {...p}>{bg("#2ED3E6")}<path d="M6 22c5-6 9-6 14 0s9 6 14 0 9-6 9 0M6 31c5-6 9-6 14 0s9 6 14 0 9-6 9 0" stroke="#0E1A2B" strokeWidth="3.5" fill="none" strokeLinecap="round" /></svg>;
    case "mountain": return <svg {...p}>{bg("#1E5B3F")}<path d="M6 38 19 17l7 10 5-6 11 17z" fill="#6FDC1E" stroke="#0E1A2B" strokeWidth="2.5" strokeLinejoin="round" /><circle cx="34" cy="13" r="4" fill="#FF8A2F" /></svg>;
    case "atom": return <svg {...p}>{bg("#FBF8F1")}{[0, 60, 120].map((a) => <ellipse key={a} cx="24" cy="24" rx="16" ry="6" fill="none" stroke="#B06BFF" strokeWidth="2.5" transform={`rotate(${a} 24 24)`} />)}<circle cx="24" cy="24" r="4" fill="#0E1A2B" /></svg>;
    case "rocket": return <svg {...p}>{bg("#6FDC1E")}<path d="M24 7c7 5 9 13 7 22h-14c-2-9 0-17 7-22z" fill="#FBF8F1" stroke="#0E1A2B" strokeWidth="2.5" /><circle cx="24" cy="19" r="3.5" fill="#2ED3E6" stroke="#0E1A2B" strokeWidth="2" /><path d="M17 29l-5 7 7-2M31 29l5 7-7-2" fill="#FF8A2F" stroke="#0E1A2B" strokeWidth="2" /><path d="M21 31l3 8 3-8" fill="#FF8A2F" /></svg>;
    case "flower": return <svg {...p}>{bg("#FF8A2F")}{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="24" cy="14" rx="5" ry="8" fill="#FBF8F1" stroke="#0E1A2B" strokeWidth="2" transform={`rotate(${a} 24 24)`} />)}<circle cx="24" cy="24" r="5" fill="#6FDC1E" stroke="#0E1A2B" strokeWidth="2" /></svg>;
    default: return <svg {...p}>{bg("#6FDC1E")}<path d="M12 36C12 20 22 11 37 11c0 16-9 25-25 25z" fill="#1E5B3F" stroke="#0E1A2B" strokeWidth="2" /><path d="M12 36 30 18" stroke="#6FDC1E" strokeWidth="2.5" strokeLinecap="round" /></svg>;
  }
}

export function Toaster() {
  const { toasts } = useGame();
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-[90] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            className={`rounded-xl border-[3px] border-midnight px-4 py-2.5 text-sm font-semibold shadow-retro ${t.kind === "error" ? "bg-orange text-midnight" : t.kind === "success" ? "bg-lime text-midnight" : "bg-cream text-midnight"}`}
            role="status"
          >
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Celebrations() {
  const { celebrations, dismissCelebration, sfx } = useGame();
  const c = celebrations[0];
  return (
    <AnimatePresence>
      {c && (
        <motion.div
          key={c.id}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-midnight/70 p-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onAnimationComplete={() => sfx("unlock")}
          onClick={() => dismissCelebration(c.id)}
          role="alertdialog"
          aria-modal="true"
          aria-label={`${c.subtitle}: ${c.title}`}
          onKeyDown={(e) => { if (e.key === "Escape") dismissCelebration(c.id); }}
        >
          <motion.div
            initial={{ scale: 0.3, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 14 }}
            className="relative w-full max-w-sm overflow-hidden rounded-3xl border-4 border-midnight bg-cream p-8 text-center text-midnight shadow-retro-lime"
          >
            <div className="sunburst absolute inset-0 opacity-60" />
            <div className="relative">
              <div className="mx-auto mb-3 flex h-24 w-24 items-center justify-center rounded-full border-4 border-midnight bg-lime text-5xl pulse-glow">{c.icon}</div>
              <div className="font-display text-xs uppercase tracking-[0.3em] text-purple">{c.subtitle}</div>
              <div className="mt-2 font-groovy text-3xl leading-tight">{c.title}</div>
              <button autoFocus className="mt-5 rounded-xl border-[3px] border-midnight bg-midnight px-5 py-2 font-display text-sm uppercase text-lime" onClick={() => dismissCelebration(c.id)}>
                Awesome!
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
