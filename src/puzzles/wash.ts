import { Puzzle, type Handle } from './puzzle';

/** He washes his hands. Every time there is more ink. */
export class WashPuzzle extends Puzzle {
  readonly hint = 'hint.wash';
  static readonly TIMES = 4;
  washed = 0;
  /** Follows `washed` slowly. */
  ink = 0.12;
  since = 9;

  get done(): boolean {
    return this.washed >= WashPuzzle.TIMES && this.ink > 0.97;
  }

  handles(): Handle[] {
    if (this.washed >= WashPuzzle.TIMES) return [];
    return [{ id: 'hands', label: 'thing.hands', x: 800, y: 470, w: 620, h: 420, kind: 'press' }];
  }

  override press(): void {
    if (this.since < 1.1 || this.washed >= WashPuzzle.TIMES) return;
    this.washed++;
    this.progress++;
    this.since = 0;
    this.sounds.push('splash');
  }

  override update(dt: number): void {
    super.update(dt);
    this.since += dt;
    const goal = [0.12, 0.26, 0.44, 0.66, 1][this.washed];
    this.ink += Math.sign(goal - this.ink) * Math.min(Math.abs(goal - this.ink), dt * 0.16);
  }

  solve(): void {
    this.since = 9;
    this.press();
  }
}
