import type { Difficulty } from '../generation/types.ts';

export interface DifficultySample {
  readonly difficulty: Difficulty;
  /** Attempt quality in [0, 1]. */
  readonly quality: number;
}

/**
 * Choose the next difficulty from recent attempts (most recent last) on one
 * generator. Move up after three strong answers at the current level, down
 * after two failures; otherwise stay. Bounded by the generator's levels.
 */
export function nextDifficulty(recent: readonly DifficultySample[], available: readonly Difficulty[], fallback: Difficulty = 1): Difficulty {
  const levels = [...available].sort((a, b) => a - b);
  if (levels.length === 0) return fallback;
  const last = recent[recent.length - 1];
  const current = last?.difficulty ?? (levels.includes(fallback) ? fallback : levels[0]!);
  const atLevel = recent.filter((r) => r.difficulty === current).slice(-4);
  const strong = atLevel.filter((r) => r.quality >= 0.8).length;
  const failed = atLevel.filter((r) => r.quality < 0.5).length;
  const i = levels.indexOf(current);
  if (strong >= 3 && i < levels.length - 1 && (last?.quality ?? 0) >= 0.8) return levels[i + 1]!;
  if (failed >= 2 && i > 0 && (last?.quality ?? 1) < 0.5) return levels[i - 1]!;
  return current;
}
