import { Puzzle, type Handle } from './puzzle';

export const MIRROR = { x: 800, top: 110, bottom: 640, w: 350 };
const NEAR = { x: 800, y: 760 };

/** The nearer the lamp, the more of him can be seen. */
export class MirrorPuzzle extends Puzzle {
  readonly hint = 'hint.mirror';
  done = false;
  lamp = { x: 210, y: 820 };
  /** How much light falls on him. Follows the lamp slowly. */
  light = 0.04;
  settled = 0;

  handles(): Handle[] {
    if (this.settled > 0) return [];
    return [{ id: 'lamp', label: 'thing.lamp', x: this.lamp.x, y: this.lamp.y - 34, w: 110, h: 120, kind: 'drag' }];
  }

  override drag(_id: string, x: number, y: number): void {
    if (this.settled > 0) return;
    this.lamp = { x: Math.min(1440, Math.max(160, x)), y: Math.min(850, Math.max(720, y + 34)) };
  }

  override update(dt: number): void {
    super.update(dt);
    const far = Math.abs(this.lamp.x - NEAR.x);
    const goal = this.settled > 0 ? 1 : Math.max(0.04, 1 - far / 600);
    this.light += (goal - this.light) * Math.min(1, dt * 2.2);
    if (this.settled > 0) {
      this.settled += dt;
      this.lamp.x += (NEAR.x + 250 * Math.sign(this.lamp.x - NEAR.x || 1) - this.lamp.x) * Math.min(1, dt * 1.5);
      this.done = this.settled > 2.5;
    } else if (far < 280 && this.light > 0.5) {
      this.settled = 0.01;
      this.progress++;
    }
  }

  solve(): void {
    this.lamp = { ...NEAR };
  }
}

/** Both are endings. */
export class PenPuzzle extends Puzzle {
  readonly hint = 'hint.pen';
  done = false;

  handles(): Handle[] {
    return [
      { id: 'draw', label: 'thing.drawAgain', x: 480, y: 770, w: 460, h: 90, kind: 'press', text: true },
      { id: 'down', label: 'thing.penDown', x: 1120, y: 770, w: 460, h: 90, kind: 'press', text: true },
    ];
  }

  override press(id: string): void {
    if (this.done) return;
    this.flag = id === 'down' ? 'penDown' : 'drawAgain';
    this.done = true;
    this.progress++;
  }

  solve(): void {
    this.press('draw');
  }
}
