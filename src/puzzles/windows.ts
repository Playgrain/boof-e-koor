import { Puzzle, type Handle } from './puzzle';

/** The things of part one, in the order in which they came. */
export const GOODS = ['stool', 'flask', 'drawing', 'knife', 'jar'] as const;
export type Good = (typeof GOODS)[number];

/** The cloth is never the same after he has looked away. */
export function cloth(looks: number, found: number): Good[] {
  const rest = GOODS.slice(found);
  const from = (looks * 2) % rest.length;
  return [...rest.slice(from), ...rest.slice(0, from)].slice(0, 3);
}

export const SLOTS = [690, 900, 1110];

/** Two windows. The butcher is in one, the old seller in the other. */
export class WindowsPuzzle extends Puzzle {
  readonly hint = 'hint.goods';
  done = false;
  side: 'butcher' | 'seller' = 'butcher';
  looks = 0;
  found = 0;
  /** What lies there now. Something taken or refused leaves a gap until the next look. */
  goods: (Good | null)[] = [];
  /** Seconds since the side changed. */
  since = 0;
  /** Seconds since the last thing was found. He has looked up. */
  end = 0;

  handles(): Handle[] {
    if (this.end > 0) return [];
    const out: Handle[] = [];
    if (this.side === 'seller') {
      this.goods.forEach((good, i) => {
        if (good) out.push({ id: good, label: `thing.${good}`, x: SLOTS[i], y: 672, w: 170, h: 150, kind: 'press' });
      });
    }
    out.push({ id: 'turn', label: 'thing.otherWindow', x: this.side === 'butcher' ? 1470 : 130, y: 430, w: 220, h: 640, kind: 'press' });
    return out;
  }

  override press(id: string): void {
    if (this.end > 0) return;
    if (id === 'turn') {
      this.side = this.side === 'butcher' ? 'seller' : 'butcher';
      if (this.side === 'seller') this.goods = cloth(++this.looks, this.found);
      this.since = 0;
      return;
    }
    if (this.side !== 'seller' || !this.goods.includes(id as Good)) return;
    this.sounds.push('paper');
    this.goods = this.goods.map((g) => (g === id ? null : g));
    if (id !== GOODS[this.found]) return;
    this.found++;
    this.progress++;
    if (this.found >= GOODS.length) this.end = 0.01;
  }

  override update(dt: number): void {
    super.update(dt);
    this.since += dt;
    if (this.end > 0) {
      this.end += dt;
      this.done = this.end > 2.6;
    }
  }

  solve(): void {
    if (this.side === 'butcher' || !this.goods.includes(GOODS[this.found])) this.press('turn');
    else this.press(GOODS[this.found]);
  }
}
