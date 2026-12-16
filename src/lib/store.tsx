"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { API_ENABLED } from "./api";
import { ACHIEVEMENT_BY_ID } from "@/engine/achievements";
import { CHALLENGE_BY_ID } from "@/engine/challenges";
import { STARTING_CREDITS } from "@/engine/base";
import { createGame, STATE_VERSION, type ActionResult, type LeaderboardEntry } from "@/engine/game";
import type { CompanyInfo, GameState, Player } from "@/engine/types";
import { play, setSoundEnabled, type Sfx } from "./sound";

const SAVE_KEY = "coc:save";
const SOUND_KEY = "coc:sound";

export interface Toast {
  id: number;
  kind: "success" | "error" | "info";
  text: string;
}
export interface Celebration {
  id: number;
  kind: "achievement" | "challenge";
  title: string;
  subtitle: string;
  icon: string;
}

interface Ctx {
  state: GameState | null;
  hydrated: boolean;
  sync: "idle" | "saving" | "saved" | "offline";
  sound: boolean;
  toggleSound: () => void;
  start: (player: Player, company: CompanyInfo) => void;
  act: (fn: (s: GameState) => ActionResult, opts?: { sfx?: Sfx; success?: string }) => boolean;
  reset: () => void;
  toasts: Toast[];
  toast: (text: string, kind?: Toast["kind"]) => void;
  celebrations: Celebration[];
  dismissCelebration: (id: number) => void;
  sfx: (s: Sfx) => void;
}

const GameCtx = createContext<Ctx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [sync, setSync] = useState<Ctx["sync"]>("idle");
  const [sound, setSound] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);
  const idRef = useRef(1);
  const stateRef = useRef<GameState | null>(null);
  stateRef.current = state;

  // Hydrate from localStorage (instant), then confirm against the server copy if newer.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as GameState;
        // migrate v2 saves (before the base-building & audit update)
        if (s.version === 2) Object.assign(s, { version: 3, greenCredits: STARTING_CREDITS, uncollected: {}, audits: [] });
        // migrate v3 saves (before eco structures & Practice Academy)
        if (s.version === 3) Object.assign(s, { version: STATE_VERSION, structures: {}, practice: { xp: 0, best: {}, streak: 0, lastDay: null } });
        if (s.version === STATE_VERSION) setState(s);
      }
      const snd = localStorage.getItem(SOUND_KEY);
      if (snd === "off") {
        setSound(false);
        setSoundEnabled(false);
      }
    } catch {
      /* corrupted save is ignored */
    }
    setHydrated(true);
  }, []);

  // Persist locally on every change and sync to the database (debounced).
  useEffect(() => {
    if (!hydrated) return;
    if (!state) {
      localStorage.removeItem(SAVE_KEY);
      return;
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    if (!API_ENABLED) {
      setSync("offline");
      return;
    }
    setSync("saving");
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/game", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ state }) });
        setSync(res.ok ? "saved" : "offline");
      } catch {
        setSync("offline");
      }
    }, 600);
    return () => clearTimeout(t);
  }, [state, hydrated]);

  const toast = useCallback((text: string, kind: Toast["kind"] = "info") => {
    const id = idRef.current++;
    setToasts((t) => [...t.slice(-3), { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const sfx = useCallback((s: Sfx) => play(s), []);

  const celebrateDiff = useCallback((prev: GameState, next: GameState) => {
    const newCh = next.completedChallenges.filter((c) => !prev.completedChallenges.some((p) => p.id === c.id));
    const newAch = next.achievements.filter((a) => !prev.achievements.some((p) => p.id === a.id));
    const items: Celebration[] = [
      ...newCh.map((c) => {
        const ch = CHALLENGE_BY_ID[c.id];
        return { id: idRef.current++, kind: "challenge" as const, title: ch.title, subtitle: `Challenge complete · +$${ch.reward.capital / 1000}k`, icon: ch.badge };
      }),
      ...newAch.map((a) => {
        const ac = ACHIEVEMENT_BY_ID[a.id];
        return { id: idRef.current++, kind: "achievement" as const, title: ac.title, subtitle: ac.credential ? "Digital credential unlocked" : "Achievement unlocked", icon: ac.icon };
      }),
    ];
    if (items.length) setCelebrations((c) => [...c, ...items]);
  }, []);

  const act: Ctx["act"] = useCallback(
    (fn, opts) => {
      const cur = stateRef.current;
      if (!cur) return false;
      const r = fn(cur);
      if (!r.ok) {
        play("error");
        toast(r.error, "error");
        return false;
      }
      stateRef.current = r.state;
      setState(r.state);
      if (opts?.sfx) play(opts.sfx);
      if (opts?.success ?? r.message) toast((opts?.success ?? r.message)!, "success");
      celebrateDiff(cur, r.state);
      return true;
    },
    [toast, celebrateDiff],
  );

  const start = useCallback((player: Player, company: CompanyInfo) => {
    const s = createGame(player, company);
    setState(s);
    play("unlock");
  }, []);

  const reset = useCallback(() => {
    const cur = stateRef.current;
    if (cur && API_ENABLED) void fetch(`/api/game?id=${encodeURIComponent(cur.id)}`, { method: "DELETE" }).catch(() => {});
    setState(null);
  }, []);

  const toggleSound = useCallback(() => {
    setSound((v) => {
      const n = !v;
      setSoundEnabled(n);
      localStorage.setItem(SOUND_KEY, n ? "on" : "off");
      return n;
    });
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      state, hydrated, sync, sound, toggleSound, start, act, reset, toasts, toast, celebrations,
      dismissCelebration: (id) => setCelebrations((c) => c.filter((x) => x.id !== id)), sfx,
    }),
    [state, hydrated, sync, sound, toggleSound, start, act, reset, toasts, toast, celebrations, sfx],
  );
  return <GameCtx.Provider value={value}>{children}</GameCtx.Provider>;
}

export function useGame() {
  const c = useContext(GameCtx);
  if (!c) throw new Error("useGame must be used inside GameProvider");
  return c;
}

/** Real player companies from the database (other students on this server). */
export function useRemoteEntries() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [status, setStatus] = useState<"loading" | "ok" | "offline">("loading");
  useEffect(() => {
    let alive = true;
    if (!API_ENABLED) {
      setStatus("offline");
      return;
    }
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setEntries(d.entries ?? []);
        setStatus(d.error ? "offline" : "ok");
      })
      .catch(() => alive && setStatus("offline"));
    return () => {
      alive = false;
    };
  }, []);
  return { entries, status };
}
