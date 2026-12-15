import { TRACE } from '../config';
import type { Pt } from '../shapes/geometry';

/** A line with the distance from its start stored for every point. */
export interface Track {
  points: Pt[];
  at: number[];
  length: number;
}

export function track(points: Pt[]): Track {
  const at = [0];
  for (let i = 1; i < points.length; i++) {
    at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return { points, at, length: at[at.length - 1] };
}

/** Moves the ink forward if the hand is near the part of the line that comes next. */
export function traceTo(t: Track, progress: number, hand: Pt): number {
  let best = progress;
  for (let i = 0; i < t.points.length; i++) {
    if (t.at[i] <= best) continue;
    if (t.at[i] > progress + TRACE.lookahead) break;
    const [x, y] = t.points[i];
    if (Math.hypot(x - hand[0], y - hand[1]) <= TRACE.tolerance) best = t.at[i];
  }
  // The very end is forgiving: the last few units finish on their own.
  return t.length - best < 14 ? t.length : best;
}

export function pointAt(t: Track, distance: number): Pt {
  const i = t.at.findIndex((d) => d >= distance);
  if (i <= 0) return i === 0 ? t.points[0] : t.points[t.points.length - 1];
  const k = (distance - t.at[i - 1]) / Math.max(0.001, t.at[i] - t.at[i - 1]);
  const [a, b] = [t.points[i - 1], t.points[i]];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
