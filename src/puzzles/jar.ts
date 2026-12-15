import { Puzzle, type Handle } from './puzzle';

export const JAR = { x: 800, y: 430, radius: 235 };
const FIT = { turn: 0.06, move: 16 };

/** The drawing has to lie over the face on the jar until the lines agree. */
export class JarPuzzle extends Puzzle {
  readonly hint = 'hint.jar';
  done = false;
  /** 0 means that the face looks straight at him. */
  turn = 2.5;
  sheet = { x: 1290, y: 600 };
  settled = 0;
  private resting = 0;

  handles(): Handle[] {
    if (this.settled > 0) return [];
    return [
      { id: 'jar', label: 'thing.turnJar', x: JAR.x, y: 720, w: 420, h: 130, kind: 'drag' },
      { id: 'sheet', label: 'thing.sheet', x: this.sheet.x, y: this.sheet.y, w: 400, h: 190, kind: 'drag' },
    ];
  }

  override drag(id: string, x: number, y: number): void {
    if (this.settled > 0) return;
    if (id === 'jar') {
      // The handle stays in its place, so this is how far the hand has gone.
      this.turn += (x - JAR.x) / JAR.radius;
      this.turn = Math.atan2(Math.sin(this.turn), Math.cos(this.turn));
    } else this.sheet = { x: Math.min(1400, Math.max(200, x)), y: Math.min(760, Math.max(140, y)) };
  }

  override update(dt: number): void {
    super.update(dt);
    if (this.settled > 0) {
      this.settled += dt;
      const k = Math.min(1, dt * 5);
      this.turn += -this.turn * k;
      this.sheet = { x: this.sheet.x + (JAR.x - this.sheet.x) * k, y: this.sheet.y + (JAR.y - this.sheet.y) * k };
      this.closeness = 1;
      if (this.settled > 3.2) {
        this.closeness = 0;
        this.done = true;
      }
      return;
    }
    const worst = Math.max(Math.abs(this.turn) / FIT.turn, Math.hypot(this.sheet.x - JAR.x, this.sheet.y - JAR.y) / FIT.move);
    this.closeness = Math.max(0, 1 - worst / 14);
    this.resting = worst <= 1 ? this.resting + dt : 0;
    if (this.resting > 0.3) {
      this.settled = 0.01;
      this.progress++;
      this.sounds.push('join');
    }
  }

  solve(): void {
    this.turn = 0;
    this.sheet = { x: JAR.x, y: JAR.y };
  }
}
