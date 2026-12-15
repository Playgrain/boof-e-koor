import { floorY, project } from '../light/projection';
import { Puzzle, type Handle } from './puzzle';

export const DOOR = { x: 1010, w: 214, h: 420 };
/** Where he stands while he changes. */
export const HERE = { x: 760, depth: 6 };
export const LAMP_DEPTH = 1.4;
export const CLOAK = { x: 430, y: 430 };
export const SCARF = { x: 545, y: 400 };
const FIT = 34;
const BENT = 142;

/** The size of the shadow that is already on the door. */
export const STAIN = { height: BENT, wide: 1, scale: project({ x: 0, depth: LAMP_DEPTH }, HERE).scale };

/** A cloak, a scarf, a bent back. Then the shadow on the door is his. */
export class DisguisePuzzle extends Puzzle {
  readonly hint = 'hint.disguise';
  done = false;
  cloak = false;
  scarf = false;
  bent = false;
  lampX = 1010;
  /** These follow slowly, like cloth. */
  wide = 0.74;
  height = 200;
  settled = 0;
  private resting = 0;

  get shadowX(): number {
    return project({ x: this.lampX, depth: LAMP_DEPTH }, HERE).x;
  }

  handles(): Handle[] {
    if (this.settled > 0) return [];
    const out: Handle[] = [];
    if (!this.cloak) out.push({ id: 'cloak', label: 'thing.cloak', ...CLOAK, w: 110, h: 220, kind: 'press' });
    if (!this.scarf) out.push({ id: 'scarf', label: 'thing.scarf', ...SCARF, w: 90, h: 160, kind: 'press' });
    if (this.cloak && this.scarf) out.push({ id: 'back', label: this.bent ? 'thing.straight' : 'thing.bend', x: HERE.x, y: 600, w: 130, h: 220, kind: 'press' });
    out.push({ id: 'lamp', label: 'thing.lamp', x: this.lampX, y: floorY(LAMP_DEPTH) - 34, w: 100, h: 110, kind: 'drag' });
    return out;
  }

  override press(id: string): void {
    if (this.settled > 0) return;
    if (id === 'cloak' && !this.cloak) this.cloak = true;
    else if (id === 'scarf' && !this.scarf) this.scarf = true;
    else if (id === 'back' && this.cloak && this.scarf) this.bent = !this.bent;
    else return;
    this.progress++;
    this.sounds.push('paper');
  }

  override drag(id: string, x: number): void {
    if (id === 'lamp' && this.settled === 0) this.lampX = Math.min(1440, Math.max(160, x));
  }

  override update(dt: number): void {
    super.update(dt);
    const k = Math.min(1, dt * 5);
    this.wide += (0.74 + (this.cloak ? 0.13 : 0) + (this.scarf ? 0.13 : 0) - this.wide) * k;
    this.height += ((this.bent ? BENT : 200) - this.height) * k;
    if (this.settled > 0) {
      this.settled += dt;
      this.lampX += (goalX - this.lampX) * k;
      this.closeness = this.settled < 2 ? 1 : 0;
      this.done = this.settled > 3;
      return;
    }
    const off = Math.abs(this.shadowX - DOOR.x);
    const worn = Number(this.cloak) + Number(this.scarf) + Number(this.bent);
    this.closeness = Math.max(0, 1 - off / 420) * (0.25 + worn * 0.25);
    this.resting = worn === 3 && off < FIT ? this.resting + dt : 0;
    if (this.resting > 0.5) {
      this.settled = 0.01;
      this.progress++;
      this.sounds.push('join');
    }
  }

  solve(): void {
    if (!this.cloak) this.press('cloak');
    else if (!this.scarf) this.press('scarf');
    else if (!this.bent) this.press('back');
    else this.lampX = goalX;
  }
}
/** shadowX(lamp) = door, solved for the lamp. */
const goalX = (HERE.x * STAIN.scale - DOOR.x) / (STAIN.scale - 1);

/** There is only one thing left to do. */
export class LaughPuzzle extends Puzzle {
  readonly hint = 'hint.laugh';
  done = false;

  handles(): Handle[] {
    return [{ id: 'laugh', label: 'thing.laugh', x: 800, y: 800, w: 260, h: 90, kind: 'press', text: true }];
  }

  override press(): void {
    this.done = true;
    this.progress++;
  }

  solve(): void {
    this.press();
  }
}
