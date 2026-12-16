/**
 * Practice Academy progression: XP, streak, unlocks and Green Credit rewards.
 * Pure and deterministic — the "today" date is passed in by the caller.
 */
import { creditStorage } from "./base";
import { LESSONS, LESSON_BY_ID } from "./lessons";
import type { GameState, PracticeState } from "./types";

export const LESSON_HEARTS = 3;
export const XP_PER_CORRECT = 10;

export const emptyPractice = (): PracticeState => ({ xp: 0, best: {}, streak: 0, lastDay: null });

/** A lesson is unlocked when every lesson before it has been completed at least once. */
export function isLessonUnlocked(p: PracticeState, lessonId: string): boolean {
  const idx = LESSONS.findIndex((l) => l.id === lessonId);
  if (idx < 0) return false;
  return LESSONS.slice(0, idx).every((l) => (p.best[l.id] ?? 0) > 0);
}

/** Stars 1–3 from mistakes made (0 when failed: ran out of hearts). */
export function lessonStars(mistakes: number): number {
  if (mistakes >= LESSON_HEARTS) return 0;
  return 3 - mistakes;
}

const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function completeLesson(
  s: GameState, lessonId: string, correct: number, mistakes: number, today: string,
): { ok: true; state: GameState; xp: number; credits: number; stars: number; streak: number } | { ok: false; state: GameState; error: string } {
  const lesson = LESSON_BY_ID[lessonId];
  if (!lesson) return { ok: false, state: s, error: "Unknown lesson" };
  const p = s.practice ?? emptyPractice();
  if (!isLessonUnlocked(p, lessonId)) return { ok: false, state: s, error: "Lesson is locked" };
  const total = lesson.exercises.length;
  if (correct < 0 || correct > total || mistakes < 0) return { ok: false, state: s, error: "Invalid result" };

  const stars = lessonStars(mistakes);
  const prevBest = p.best[lessonId] ?? 0;
  const xp = correct * XP_PER_CORRECT + (stars === 3 ? 20 : 0);
  // Credits only for new progress: first pass pays 10 + 5/star, a better replay pays the star difference.
  const earned = stars === 0 ? 0 : prevBest === 0 ? 10 + 5 * stars : Math.max(0, stars - prevBest) * 5;
  const credits = Math.max(0, Math.min(earned, creditStorage(s) - s.greenCredits));

  let streak = p.streak;
  if (stars > 0) {
    if (!p.lastDay) streak = 1;
    else {
      const d = dayDiff(p.lastDay, today);
      streak = d === 0 ? Math.max(1, p.streak) : d === 1 ? p.streak + 1 : 1;
    }
  }
  const practice: PracticeState = {
    xp: p.xp + xp,
    best: { ...p.best, [lessonId]: Math.max(prevBest, stars) },
    streak,
    lastDay: stars > 0 ? today : p.lastDay,
  };
  return { ok: true, xp, credits, stars, streak, state: { ...s, practice, greenCredits: s.greenCredits + credits } };
}

export function practiceProgress(p: PracticeState) {
  const done = LESSONS.filter((l) => (p.best[l.id] ?? 0) > 0).length;
  return { done, total: LESSONS.length, stars: Object.values(p.best).reduce((a, b) => a + b, 0) };
}
