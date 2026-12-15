import { Puzzle, type Handle } from './puzzle';

/**
 * The burial ground. One lamp throws every shadow away from itself, so shadows
 * can only meet when the things stand in one line with it. These three do, from
 * one place. Coordinates are places on the ground, as seen on the screen.
 */
export interface Place {
  x: number;
  y: number;
}

const SOLUTION: Place = { x: 470, y: 826 };
export const GRAVE: Place = { x: 1190, y: 628 };
const between = (f: number): Place => ({ x: SOLUTION.x + (GRAVE.x - SOLUTION.x) * f, y: SOLUTION.y + (GRAVE.y - SOLUTION.y) * f });

export type CasterId = 'painter' | 'ruin' | 'cypress';
/** `reach` is the length of the shadow, as a part of the distance to the lamp. */
const stand = (f: number): { at: Place; reach: number } => ({ at: between(f), reach: 1 / f - 1 });
export const CASTERS: Record<CasterId, { at: Place; reach: number }> = {
  painter: stand(0.3),
  ruin: stand(0.52),
  cypress: stand(0.76),
};

export function tip(caster: { at: Place; reach: number }, lamp: Place): Place {
  const { at, reach } = caster;
  return { x: at.x + (at.x - lamp.x) * reach, y: at.y + (at.y - lamp.y) * reach };
}

/** Distance between the two shadow tips that are farthest apart, in the plane of the ground. */
export function spread(lamp: Place): number {
  const tips = Object.values(CASTERS).map((c) => tip(c, lamp));
  // The ground is seen from the side, so height on the screen counts more.
  return Math.max(...tips.flatMap((a) => tips.map((b) => Math.hypot(a.x - b.x, (a.y - b.y) * 2.2))));
}

const FITS = 70;
const BOUNDS = { left: 140, right: 1460, top: 610, bottom: 846 };

export class BurialPuzzle extends Puzzle {
  readonly hint = 'hint.burial';
  done = false;
  lamp: Place = { x: 900, y: 815 };
  private resting = 0;
  private settling = 0;

  handles(): Handle[] {
    if (this.settling > 0) return [];
    return [{ id: 'lamp', label: 'thing.lamp', x: this.lamp.x, y: this.lamp.y - 34, w: 100, h: 110, kind: 'drag' }];
  }

  override drag(_id: string, x: number, y: number): void {
    if (this.settling > 0) return;
    this.lamp = { x: Math.min(BOUNDS.right, Math.max(BOUNDS.left, x)), y: Math.min(BOUNDS.bottom, Math.max(BOUNDS.top, y + 34)) };
  }

  override update(dt: number): void {
    super.update(dt);
    if (this.settling > 0) {
      this.settling += dt;
      const k = Math.min(1, dt * 4);
      this.lamp = { x: this.lamp.x + (SOLUTION.x - this.lamp.x) * k, y: this.lamp.y + (SOLUTION.y - this.lamp.y) * k };
      this.closeness = 1;
      if (this.settling > 2.6) {
        this.closeness = 0;
        this.done = true;
      }
      return;
    }
    const apart = spread(this.lamp);
    this.closeness = Math.max(0, 1 - apart / 620);
    this.resting = apart < FITS ? this.resting + dt : 0;
    if (this.resting > 0.35) {
      this.settling = 0.01;
      this.progress++;
      this.sounds.push('join');
    }
  }

  solve(): void {
    this.lamp = { ...SOLUTION };
  }
}
