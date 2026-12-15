import { Puzzle, type Handle } from './puzzle';

/**
 * The picture of the pen case, in the open air. Its parts stand at different
 * distances, so they only form the picture from one place: the one where the
 * old man sits.
 */
export const PLACE = { x: 694, y: 606 };
export const HORIZON = 312;
const BOUNDS = { left: 240, right: 1400, top: 585, bottom: 845 };
const FITS = { x: 34, y: 26 };

/** Where each part is in the picture, and how far away it is from that place. */
export const PARTS = {
  stream: { x: 850, away: 2.6 },
  cypress: { x: 451, away: 1.6 },
  girl: { x: 1094, away: 0.9 },
};
export type PartId = keyof typeof PARTS;

/** How a part looks from where he stands: its middle, its foot and its size. */
export function seen(id: PartId, at: { x: number; y: number }): { x: number; y: number; scale: number } {
  const { x, away } = PARTS[id];
  const forward = ((PLACE.y - at.y) / 234) * 0.5;
  const scale = away / (away - forward);
  return {
    x: 800 + (x - 800 - ((at.x - PLACE.x) * 1.1) / away) * scale,
    y: HORIZON + (PLACE.y - HORIZON) * scale,
    scale,
  };
}

export class RiverPuzzle extends Puzzle {
  readonly hint = 'hint.river';
  done = false;
  at = { x: 1210, y: 800 };
  facing: 1 | -1 = -1;
  walking = false;
  settled = 0;
  private goal: { x: number; y: number } | null = null;
  private resting = 0;
  private before = { x: 1210, y: 800 };

  handles(): Handle[] {
    if (this.settled > 0) return [];
    return [{ id: 'self', label: 'thing.self', x: this.at.x, y: this.at.y - 120, w: 130, h: 250, kind: 'drag' }];
  }

  private inside(x: number, y: number): { x: number; y: number } {
    return { x: Math.min(BOUNDS.right, Math.max(BOUNDS.left, x)), y: Math.min(BOUNDS.bottom, Math.max(BOUNDS.top, y)) };
  }

  override drag(_id: string, x: number, y: number): void {
    if (this.settled > 0) return;
    this.goal = null;
    this.at = this.inside(x, y + 120);
  }

  /** He walks to where the ground was touched. */
  override touch(x: number, y: number): void {
    if (this.settled === 0) this.goal = this.inside(x, y);
  }

  override update(dt: number): void {
    super.update(dt);
    if (this.settled > 0) {
      this.settled += dt;
      const k = Math.min(1, dt * 3);
      this.at = { x: this.at.x + (PLACE.x - this.at.x) * k, y: this.at.y + (PLACE.y - this.at.y) * k };
      this.walking = false;
      this.facing = 1;
      this.closeness = this.settled < 2.5 ? 1 : 0;
      this.done = this.settled > 4;
      return;
    }
    if (this.goal) {
      const [dx, dy] = [this.goal.x - this.at.x, this.goal.y - this.at.y];
      const far = Math.hypot(dx, dy);
      const step = 190 * dt;
      if (far <= step) {
        this.at = this.goal;
        this.goal = null;
      } else this.at = { x: this.at.x + (dx / far) * step, y: this.at.y + (dy / far) * step };
    }
    const moved = this.at.x - this.before.x;
    this.walking = Math.hypot(moved, this.at.y - this.before.y) > 0.2;
    if (Math.abs(moved) > 0.3) this.facing = moved > 0 ? 1 : -1;
    this.before = { ...this.at };
    const worst = Math.max(Math.abs(this.at.x - PLACE.x) / FITS.x, Math.abs(this.at.y - PLACE.y) / FITS.y);
    this.closeness = Math.max(0, 1 - worst / 9);
    this.resting = worst <= 1 && !this.walking ? this.resting + dt : 0;
    if (this.resting > 0.4) {
      this.settled = 0.01;
      this.progress++;
      this.sounds.push('join');
    }
  }

  solve(): void {
    this.goal = null;
    this.at = { ...PLACE };
  }
}
