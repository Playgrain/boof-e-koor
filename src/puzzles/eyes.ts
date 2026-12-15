import { Puzzle, type Handle } from './puzzle';

/** Her eyes open only in the dark. He draws them from memory in three rounds. */
export interface Eyes {
  round: number;
  lit: boolean;
  /** Seconds since the lamp was lit or put out. */
  since: number;
  /** He has seen them open in this round, so he may draw. */
  seen: boolean;
  /** A wrong stroke, fading. */
  wrong: { choice: number; left: number } | null;
}

export const ROUNDS = 3;
/** The right stroke of each round: the shape, how far they are open, and where they look. */
export const ANSWERS = [1, 2, 0];
export const OPEN = { after: 1.1, lasts: 1.9, every: 5 };
const FADE = 1.6;

export const newEyes = (): Eyes => ({ round: 0, lit: true, since: 0, seen: false, wrong: null });

/** How far the eyes are open, 0 to 1. Never while the lamp is lit. */
export function openness(eyes: Eyes): number {
  if (eyes.lit) return 0;
  const t = (eyes.since - OPEN.after) % OPEN.every;
  if (eyes.since < OPEN.after || t > OPEN.lasts) return 0;
  return Math.min(1, t / 0.28, (OPEN.lasts - t) / 0.18);
}

export function passTime(eyes: Eyes, dt: number): Eyes {
  const next = { ...eyes, since: eyes.since + dt };
  if (next.wrong) {
    const left = next.wrong.left - dt / FADE;
    next.wrong = left > 0 ? { ...next.wrong, left } : null;
  }
  if (openness(next) >= 1) next.seen = true;
  return next;
}

export const switchLamp = (eyes: Eyes): Eyes => ({ ...eyes, lit: !eyes.lit, since: 0 });

export const mayDraw = (eyes: Eyes): boolean => eyes.lit && eyes.seen && !eyes.wrong && eyes.round < ROUNDS;

export function drawStroke(eyes: Eyes, choice: number): Eyes {
  if (!mayDraw(eyes)) return eyes;
  if (choice !== ANSWERS[eyes.round]) return { ...eyes, wrong: { choice, left: 1 } };
  return { ...eyes, round: eyes.round + 1, seen: false };
}

export const CARDS = [440, 740, 1040].map((x) => ({ x, y: 738, w: 250, h: 130 }));
export const LAMP_AT = { x: 1370, y: 760 };

export class EyesPuzzle extends Puzzle {
  readonly hint = 'hint.eyes';
  state = newEyes();

  get done(): boolean {
    return this.state.round >= ROUNDS;
  }

  handles(): Handle[] {
    const { state } = this;
    if (this.done) return [];
    const strokes = mayDraw(state)
      ? CARDS.map((card, i): Handle => ({ id: `stroke${i}`, label: (['thing.stroke0', 'thing.stroke1', 'thing.stroke2'] as const)[i], ...card, kind: 'press' }))
      : [];
    return [...strokes, { id: 'lamp', label: state.lit ? 'thing.darken' : 'thing.lighten', x: LAMP_AT.x, y: LAMP_AT.y - 20, w: 150, h: 150, kind: 'press' }];
  }

  override update(dt: number): void {
    super.update(dt);
    this.state = passTime(this.state, dt);
  }

  override press(id: string): void {
    if (id === 'lamp') {
      this.state = switchLamp(this.state);
      this.sounds.push(this.state.lit ? 'match' : 'blow');
      return;
    }
    const { round } = this.state;
    this.state = drawStroke(this.state, Number(id.slice(6)));
    if (this.state.round > round) {
      this.progress++;
      this.sounds.push('paper');
    }
  }

  /** In the dark nobody finds the lamp. Any touch lights it. */
  override touch(): void {
    if (!this.state.lit) this.press('lamp');
  }

  solve(): void {
    this.state = { ...this.state, lit: true, seen: true, wrong: null };
    this.press(`stroke${ANSWERS[this.state.round]}`);
  }
}
