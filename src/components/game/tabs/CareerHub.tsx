"use client";

import JoinIsepCard from "@/components/JoinIsepCard";
import { CAMPAIGN } from "@/engine/campaign";
import { AnimatePresence, motion } from "framer-motion";
import { Briefcase, Copy, Download, GraduationCap, Handshake, Network, Award, Ticket, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ACHIEVEMENTS, type Achievement } from "@/engine/achievements";
import { ISEP_MEMBERSHIP_THRESHOLD } from "@/engine/challenges";
import { MENTORS, TOTAL_ROUNDS } from "@/engine/data";
import { useGame } from "@/lib/store";
import type { GameState } from "@/engine/types";
import { Button, Chip, Panel, ScoreRing } from "../../ui";
import type { TabId } from "../Shell";

const MENTOR_KEY = "coc:mentor-interest";

function credentialSvg(a: Achievement, s: GameState, date: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
<rect width="800" height="520" rx="36" fill="#0E1A2B"/>
<rect x="16" y="16" width="768" height="488" rx="28" fill="#FBF8F1" stroke="${a.color}" stroke-width="10"/>
<text x="400" y="90" text-anchor="middle" font-family="Impact, sans-serif" font-size="28" fill="#B06BFF" letter-spacing="6">CLASH OF COMPANIES · GAME CREDENTIAL</text>
<circle cx="400" cy="190" r="62" fill="${a.color}" stroke="#0E1A2B" stroke-width="6"/>
<text x="400" y="212" text-anchor="middle" font-size="60">${a.icon}</text>
<text x="400" y="310" text-anchor="middle" font-family="Georgia, serif" font-size="40" font-weight="bold" fill="#0E1A2B">${escapeXml(a.title)}</text>
<text x="400" y="355" text-anchor="middle" font-family="Arial" font-size="20" fill="#1E5B3F">Awarded to ${escapeXml(s.player.name)} · CEO of ${escapeXml(s.company.name)}</text>
<text x="400" y="390" text-anchor="middle" font-family="Arial" font-size="16" fill="#1E5B3F">${escapeXml(a.description)}</text>
<text x="400" y="440" text-anchor="middle" font-family="Arial" font-size="14" fill="#555">Earned ${date} · Student campaign concept for ISEP · Game credential, not a qualification</text>
<text x="400" y="468" text-anchor="middle" font-family="Arial" font-size="12" fill="#777">A game achievement — not an accredited professional qualification.</text>
</svg>`;
}
function escapeXml(s: string) {
  return s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);
}
function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function CareerHub({ go }: { go: (t: TabId) => void }) {
  const { state, toast } = useGame();
  const [view, setView] = useState<Achievement | null>(null);
  const [interest, setInterest] = useState<string[]>([]);
  const [tag, setTag] = useState<string>("All");
  useEffect(() => {
    try {
      setInterest(JSON.parse(localStorage.getItem(MENTOR_KEY) ?? "[]"));
    } catch {
      /* ignore */
    }
  }, []);
  if (!state) return null;
  const done = state.completedChallenges.length;
  const eligible = done >= ISEP_MEMBERSHIP_THRESHOLD;
  const creds = ACHIEVEMENTS.filter((a) => a.credential);
  const tags = ["All", ...new Set(MENTORS.flatMap((m) => m.tags))];
  const toggleInterest = (id: string) => {
    const next = interest.includes(id) ? interest.filter((x) => x !== id) : [...interest, id];
    setInterest(next);
    localStorage.setItem(MENTOR_KEY, JSON.stringify(next));
    toast(interest.includes(id) ? "Removed from your shortlist" : "Added to your mentor shortlist (saved on this device)", "success");
  };
  const shareText = (a: Achievement) =>
    `I just earned the "${a.title}" game credential in Clash of Companies — a sustainable business game. ${CAMPAIGN.message} ${a.icon} ${CAMPAIGN.hashtag} #ClashOfCompanies #Sustainability`;

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl border-[3px] border-midnight bg-purple p-5 text-cream shadow-retro-lime">
        <div className="sunburst absolute inset-0" />
        <div className="relative">
          <div className="font-display text-xs uppercase tracking-[0.3em] text-lime">Where the game meets your career</div>
          <h1 className="font-groovy text-4xl">ISEP Career Hub</h1>
          <p className="mt-1 max-w-2xl text-sm text-cream/90">
            ISEP — the Institute of Sustainability & Environmental Professionals — supports people building sustainability careers. Your in-game achievements map to real-world skills.
          </p>
          <p className="mt-3 font-display text-2xl text-lime">{CAMPAIGN.message} <span className="text-cream">{CAMPAIGN.promise}</span></p>
          <p className="mt-2 text-[11px] text-cream/70">Campaign demonstration: features below show how ISEP could integrate with the game. No membership, qualification, mentorship or job is issued or guaranteed by playing.</p>
        </div>
      </div>

      <JoinIsepCard />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* A. MEMBERSHIP */}
        <Panel title={<><GraduationCap size={14} /> A · ISEP student membership</>} accent="#6FDC1E">
          <div className="flex items-center gap-4">
            <ScoreRing value={(Math.min(done, ISEP_MEMBERSHIP_THRESHOLD) / ISEP_MEMBERSHIP_THRESHOLD) * 100} label={`${Math.min(done, ISEP_MEMBERSHIP_THRESHOLD)}/${ISEP_MEMBERSHIP_THRESHOLD} challenges`} color="#6FDC1E" size={104} />
            <div className="flex-1 text-sm">
              <p>Complete <b>{ISEP_MEMBERSHIP_THRESHOLD} sustainability challenges</b> to unlock eligibility for an ISEP-sponsored student membership.</p>
              {eligible ? (
                <div className="mt-2 rounded-xl border-2 border-midnight bg-lime p-2 text-midnight">
                  <b>🎉 Eligibility unlocked (campaign demo).</b> In a live campaign you&apos;d be invited to apply. No membership has been issued.
                </div>
              ) : (
                <p className="mt-2 text-cream/60">{ISEP_MEMBERSHIP_THRESHOLD - done} more to go.</p>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                <Button size="sm" variant="ghost" onClick={() => go("challenges")}>View challenges</Button>
                {eligible && (
                  <Button size="sm" onClick={() => download(`isep-eligibility-${state.company.name}.txt`, `CLASH OF COMPANIES — ISEP membership eligibility summary (campaign demo)\n\nPlayer: ${state.player.name}\nCompany: ${state.company.name}\nUniversity: ${state.player.university}\nChallenges completed: ${state.completedChallenges.map((c) => c.id).join(", ")}\n\nThis summary shows game eligibility only. It is not an ISEP membership.\n`, "text/plain")}>
                    <Download size={14} /> Eligibility summary
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Panel>

        {/* B. CREDENTIALS */}
        <Panel title={<><Award size={14} /> B · Digital credentials</>} accent="#2ED3E6">
          <div className="grid grid-cols-2 gap-2">
            {creds.map((a) => {
              const got = state.achievements.find((x) => x.id === a.id);
              return (
                <button key={a.id} disabled={!got} onClick={() => setView(a)}
                  className={`rounded-xl border-2 p-3 text-left transition ${got ? "border-midnight text-midnight shadow-retro hover:-translate-y-0.5" : "border-cream/10 bg-ink opacity-60"}`}
                  style={got ? { background: a.color } : undefined}>
                  <div className={`text-2xl ${got ? "" : "grayscale"}`}>{a.icon}</div>
                  <div className="font-display text-[11px] leading-tight">{a.title}</div>
                  <div className={`mt-1 text-[10px] ${got ? "text-midnight/70" : "text-cream/50"}`}>{got ? "View & share →" : a.description}</div>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[10px] text-cream/50">Game credentials, not accredited professional qualifications.</p>
        </Panel>
      </div>

      {/* C. MENTORSHIP */}
      <Panel title={<><Handshake size={14} /> C · Mentorship (demo profiles)</>} accent="#FF8A2F"
        right={<Chip color="#FF8A2F">Demonstration profiles until ISEP partners are connected</Chip>}>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <button key={t} onClick={() => setTag(t)} className={`rounded-full border px-3 py-1 text-xs ${tag === t ? "border-orange bg-orange text-midnight" : "border-cream/20 text-cream/70"}`}>{t}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {MENTORS.filter((m) => tag === "All" || m.tags.includes(tag)).map((m) => (
            <div key={m.id} className="rounded-2xl border-2 border-cream/10 bg-ink p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-midnight font-display text-midnight blob" style={{ background: m.color }}>
                  {m.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                </div>
                <div>
                  <div className="font-semibold">{m.name} <span className="ml-1 rounded bg-purple/40 px-1 text-[9px] font-bold">DEMO</span></div>
                  <div className="text-xs text-cream/60">{m.role} · {m.years} yrs</div>
                </div>
              </div>
              <p className="mt-2 text-sm">{m.focus}</p>
              <div className="mt-2 flex flex-wrap gap-1">{m.tags.map((t) => <Chip key={t} color={m.color}>{t}</Chip>)}</div>
              <button onClick={() => toggleInterest(m.id)} className={`mt-3 w-full rounded-xl border-2 px-3 py-1.5 text-xs font-bold ${interest.includes(m.id) ? "border-lime bg-lime text-midnight" : "border-cream/30 hover:border-lime"}`}>
                {interest.includes(m.id) ? "✓ On your shortlist" : "Add to mentor shortlist"}
              </button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-cream/50">Your shortlist stays on this device. In production, ISEP-verified mentors would receive opt-in introduction requests.</p>
      </Panel>

      {/* D. CAREER OPPORTUNITIES */}
      <Panel title={<><Briefcase size={14} /> D · Career opportunities</>} accent="#B06BFF">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { i: Briefcase, t: "Internship pathways", d: "Corporate partners could offer sustainability internship pathways to top players. No vacancies are listed in this prototype." },
            { i: Network, t: "Industry networking", d: "Meet sustainability consultants, ESG analysts and corporate sustainability teams at ISEP and partner events." },
            { i: GraduationCap, t: "Professional development", d: "Build toward recognised sustainability skills through ISEP learning and membership routes." },
            { i: Ticket, t: "The Green Ticket", d: `Top companies after ${TOTAL_ROUNDS} quarters pitch their strategy to ISEP and corporate partners.` },
          ].map((c) => (
            <div key={c.t} className="rounded-2xl border-2 border-cream/10 bg-ink p-3">
              <c.i className="text-purple" />
              <div className="mt-1 font-display text-sm">{c.t}</div>
              <p className="text-xs text-cream/70">{c.d}</p>
            </div>
          ))}
        </div>
        <div className="mt-3">
          {state.phase === "finished" ? (
            <Button size="sm" onClick={() => go("ticket")}><Ticket size={14} /> Go to The Green Ticket</Button>
          ) : (
            <p className="text-xs text-cream/60">The Green Ticket opens after Quarter {TOTAL_ROUNDS}. You&apos;re in Quarter {state.round}.</p>
          )}
        </div>
      </Panel>

      <AnimatePresence>
        {view && (
          <motion.div className="fixed inset-0 z-[85] flex items-center justify-center bg-midnight/85 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setView(null)}>
            <motion.div initial={{ scale: 0.8, rotate: -3 }} animate={{ scale: 1, rotate: 0 }} className="w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
              <div className="relative">
                <button onClick={() => setView(null)} aria-label="Close" className="absolute -right-2 -top-2 z-10 rounded-full border-2 border-midnight bg-cream p-1 text-midnight"><X size={16} /></button>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt={`${view.title} credential`} className="w-full rounded-3xl" src={`data:image/svg+xml;utf8,${encodeURIComponent(credentialSvg(view, state, new Date().toLocaleDateString()))}`} />
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Button size="sm" onClick={() => download(`${view.id}.svg`, credentialSvg(view, state, new Date().toLocaleDateString()), "image/svg+xml")}><Download size={14} /> Download</Button>
                <Button size="sm" variant="sky" onClick={async () => {
                  try {
                    if (navigator.share) await navigator.share({ title: view.title, text: shareText(view) });
                    else { await navigator.clipboard.writeText(shareText(view)); toast("Share text copied to clipboard", "success"); }
                  } catch { /* user cancelled */ }
                }}><Copy size={14} /> Share</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
