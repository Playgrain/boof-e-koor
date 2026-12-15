import { project } from '../light/projection';
import { Puzzle, type Handle } from './puzzle';

/** The lamp behind the nanny. It does not move tonight. */
export const PLAY_LAMP = { x: 800, depth: 1.5 };
/** The dark room on the wall. */
export const CELL = { x: 1090, w: 230, h: 400 };
export const FLOOR = 640;
const SHADOW = 350;

export interface Brother {
  x: number;
  depth: number;
}
export const scaleOf = (b: Brother): number => project(PLAY_LAMP, b).scale;
/** The one near the lamp is cut smaller, so that both throw the same shadow. */
export const heightOf = (b: Brother): number => SHADOW / scaleOf(b);
export const shadowOf = (b: Brother): number => project(PLAY_LAMP, b).x;
export const placeY = (b: Brother): number => 850 - b.depth * 12;

/** Two brothers who have to become one shadow. */
export class TwinsPuzzle extends Puzzle {
  readonly hint = 'hint.twins';
  done = false;
  brothers: [Brother, Brother] = [
    { x: 690, depth: 4.2 },
    { x: 1010, depth: 5.8 },
  ];
  settled = 0;
  private resting = 0;

  handles(): Handle[] {
    if (this.settled > 0) return [];
    return this.brothers.map((b, i) => ({
      id: `brother${i}`, label: i ? 'thing.brother1' : 'thing.brother0', x: b.x, y: placeY(b) - heightOf(b) / 2, w: 110, h: heightOf(b) + 30, kind: 'drag',
    }));
  }

  override drag(id: string, x: number): void {
    if (this.settled > 0) return;
    const b = this.brothers[id === 'brother0' ? 0 : 1];
    b.x = Math.min(1180, Math.max(420, x));
  }

  override update(dt: number): void {
    super.update(dt);
    if (this.settled > 0) {
      this.settled += dt;
      for (const b of this.brothers) b.x += (PLAY_LAMP.x + (CELL.x - PLAY_LAMP.x) / scaleOf(b) - b.x) * Math.min(1, dt * 5);
      this.closeness = 1;
      if (this.settled > 2.2) {
        this.closeness = 0;
        this.done = true;
      }
      return;
    }
    const off = this.brothers.map((b) => Math.abs(shadowOf(b) - CELL.x));
    const worst = Math.max(...off);
    this.closeness = Math.max(0, 1 - worst / 420);
    this.resting = worst < 26 ? this.resting + dt : 0;
    if (this.resting > 0.35) {
      this.settled = 0.01;
      this.progress++;
      this.sounds.push('join');
    }
  }

  solve(): void {
    for (const b of this.brothers) b.x = PLAY_LAMP.x + (CELL.x - PLAY_LAMP.x) / scaleOf(b);
  }
}

/** Which one came back? Any answer is the same answer. */
export class WhichPuzzle extends Puzzle {
  readonly hint = 'hint.which';
  done = false;

  handles(): Handle[] {
    return [
      { id: 'first', label: 'thing.first', x: 500, y: 760, w: 300, h: 90, kind: 'press', text: true },
      { id: 'second', label: 'thing.second', x: 1250, y: 760, w: 300, h: 90, kind: 'press', text: true },
    ];
  }

  override press(): void {
    this.done = true;
    this.progress++;
  }

  solve(): void {
    this.press();
  }
}
