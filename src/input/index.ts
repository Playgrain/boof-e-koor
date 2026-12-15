import { LAMP, SCENE_W } from '../config';
import { mayDraw } from '../puzzles/eyes';
import { CARDS, LAMP_AT } from '../render/eyes';
import { depthAtY, floorY } from '../light/projection';
import type { HotspotId } from '../engine/types';
import type { World } from '../engine/world';
import type { Pt } from '../shapes/geometry';
import type { Ui } from '../ui';

type SpotId = HotspotId | 'lamp' | 'pen' | 'eyesLamp' | 'stroke0' | 'stroke1' | 'stroke2';

/**
 * Turns pointer and keys into actions. Usable things are real buttons over the
 * canvas, so Tab, Enter, touch and screen readers work without extra code.
 */
export class Input {
  pointer: Pt | null = null;
  /** All usable things are shown while H or two fingers are down. */
  reveal = false;
  readonly glows = new Map<string, number>();
  private readonly box = document.getElementById('spots')!;
  private readonly buttons = new Map<SpotId, HTMLButtonElement>();
  private readonly keys = new Set<string>();
  private readonly touches = new Set<number>();
  private drawing = false;
  private lastFocus: SpotId | null = null;

  constructor(private readonly world: World, private readonly ui: Ui, private readonly toggleMenu: () => void) {
    // The dark bars beside the scene count too: on a phone that is where the thumbs are.
    window.addEventListener('pointerdown', (e) => this.down(e));
    window.addEventListener('pointermove', (e) => this.move(e));
    for (const type of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(type, (e) => {
        this.touches.delete(e.pointerId);
        if (this.touches.size < 2) this.reveal = this.keys.has('KeyH');
        this.drawing = false;
        if (e.pointerType !== 'mouse') this.pointer = null;
      });
    }
    window.addEventListener('keydown', (e) => this.keydown(e));
    window.addEventListener('keyup', (e) => this.keyup(e));
    window.addEventListener('blur', () => this.release());
    document.body.addEventListener('contextmenu', (e) => e.preventDefault());
    ui.mark.onclick = toggleMenu;
  }

  private toScene(e: PointerEvent): Pt {
    const r = this.ui.stage.getBoundingClientRect();
    const k = SCENE_W / r.width;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
  }

  private down(e: PointerEvent): void {
    this.pointer = this.toScene(e);
    if (e.pointerType === 'touch') {
      this.touches.add(e.pointerId);
      if (this.touches.size >= 2) {
        this.reveal = true;
        return;
      }
    }
    if (this.ui.open || e.button !== 0 || (e.target as HTMLElement).closest('button, pre')) return;
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    this.lastFocus = null;
    if (this.world.line) this.continue();
    else if (this.world.eyes) {
      // In the dark nobody finds the lamp. Any touch lights it.
      if (!this.world.eyes.lit) this.world.switchLamp();
    } else if (this.world.trace) {
      this.drawing = true;
      this.world.draw(this.pointer);
    } else this.world.ground(this.pointer[0]);
  }

  private move(e: PointerEvent): void {
    this.pointer = this.toScene(e);
    if (this.drawing) this.world.draw(this.pointer);
  }

  private continue(): void {
    if (this.ui.continueLine()) this.world.advance();
  }

  private keydown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      e.preventDefault();
      this.toggleMenu();
      return;
    }
    if (this.ui.open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyH') this.reveal = true;
    const go = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space';
    const onMark = document.activeElement === this.ui.mark;
    const fresh = !e.repeat && !this.keys.has(e.code);
    this.keys.add(e.code);
    if (go && !onMark) {
      if (this.world.line) {
        e.preventDefault();
        if (fresh) this.continue();
      } else if (this.world.trace) {
        e.preventDefault();
        this.world.holdPen(true);
      } else if (e.repeat) e.preventDefault();
    }
    if (e.code.startsWith('Arrow')) e.preventDefault();
    // On the steps, walking means going down. One press, one step.
    if (fresh && /^(Key[AD]|Arrow(Left|Right|Down))$/.test(e.code) && !this.lampFocused && this.world.free && !this.world.holds(this.world.scene.canWalk)) {
      this.world.ground(this.world.actors.painter.x);
    }
  }

  private keyup(e: KeyboardEvent): void {
    const walked = this.direction() !== 0;
    this.keys.delete(e.code);
    if (e.code === 'KeyH') this.reveal = this.touches.size >= 2;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') this.world.holdPen(false);
    const still = this.direction() === 0;
    if (walked && still) this.world.steer(0);
  }

  /** Forget every held key, for example when a menu opens. */
  release(): void {
    if (this.direction() !== 0) this.world.steer(0);
    this.keys.clear();
    this.touches.clear();
    this.reveal = false;
    this.drawing = false;
    this.world.holdPen(false);
  }

  private get lampFocused(): boolean {
    return document.activeElement === this.buttons.get('lamp');
  }

  private direction(): -1 | 0 | 1 {
    const arrows = !this.lampFocused;
    const right = this.keys.has('KeyD') || (arrows && this.keys.has('ArrowRight'));
    const left = this.keys.has('KeyA') || (arrows && this.keys.has('ArrowLeft'));
    return right === left ? 0 : right ? 1 : -1;
  }

  update(dt: number): void {
    const { world, keys } = this;
    const paused = this.ui.open !== null;
    if (!paused) {
      if (this.direction() !== 0) world.steer(this.direction());
      if (this.lampFocused) {
        const dx = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
        const dy = Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown'));
        if (dx || dy) world.moveLamp(world.lamp.x + dx * LAMP.keySpeedX * dt, world.lamp.depth + dy * LAMP.keySpeedDepth * dt);
      }
    }
    this.placeButtons(paused);
    this.updateGlows(dt);
  }

  private placeButtons(paused: boolean): void {
    const { world } = this;
    const wanted = new Map<SpotId, { label: string; x: number; y: number; w: number; h: number }>();
    if (!paused && !world.line) {
      for (const h of world.hotspots()) wanted.set(h.id, { ...h, label: this.ui.text(h.label) });
      if (world.lampMovable) wanted.set('lamp', { label: this.ui.text('thing.lamp'), x: world.lamp.x, y: world.lampY - 34, w: 96, h: 110 });
      if (world.trace && world.trace.runsOnAfter > 0) {
        wanted.set('pen', { label: this.ui.text('thing.pen'), x: 800, y: 690, w: 260, h: 10 });
      }
    }
    if (!paused && !world.line && world.eyes) {
      const { eyes } = world;
      if (mayDraw(eyes)) {
        CARDS.forEach((card, i) => {
          const n = i as 0 | 1 | 2;
          wanted.set(`stroke${n}`, { ...card, label: this.ui.text(`thing.stroke${n}`) });
        });
      }
      wanted.set('eyesLamp', { label: this.ui.text(eyes.lit ? 'thing.darken' : 'thing.lighten'), x: LAMP_AT.x, y: LAMP_AT.y - 20, w: 150, h: 150 });
    }
    for (const [id, spot] of wanted) {
      let b = this.buttons.get(id);
      if (!b) {
        b = this.makeButton(id);
        this.buttons.set(id, b);
      }
      if (b.hidden) b.hidden = false;
      if (b.getAttribute('aria-label') !== spot.label) b.setAttribute('aria-label', spot.label);
      const place = `calc(var(--u) * ${(spot.x - spot.w / 2).toFixed(1)})`;
      b.style.left = place;
      b.style.top = `calc(var(--u) * ${(spot.y - spot.h / 2).toFixed(1)})`;
      b.style.width = `calc(var(--u) * ${spot.w})`;
      b.style.height = `calc(var(--u) * ${spot.h})`;
    }
    for (const [id, b] of this.buttons) if (!wanted.has(id) && !b.hidden) b.hidden = true;
    // A keyboard player keeps their place while lines come and go.
    if (this.lastFocus && wanted.has(this.lastFocus) && document.activeElement === document.body) {
      this.buttons.get(this.lastFocus)!.focus({ preventScroll: true });
    }
  }

  private makeButton(id: SpotId): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.id = id;
    b.hidden = true;
    b.addEventListener('focus', () => {
      if (b.matches(':focus-visible')) this.lastFocus = id;
    });
    if (id === 'lamp') this.dragLamp(b);
    else if (id === 'eyesLamp') b.onclick = () => this.world.switchLamp();
    else if (id === 'stroke0' || id === 'stroke1' || id === 'stroke2') b.onclick = () => this.world.drawEyes(Number(id.slice(6)));
    else if (id !== 'pen') b.onclick = () => this.world.use(id);
    this.box.append(b);
    return b;
  }

  private dragLamp(b: HTMLButtonElement): void {
    b.classList.add('lamp');
    let grip: Pt | null = null;
    b.addEventListener('pointerdown', (e) => {
      const [x, y] = this.toScene(e);
      grip = [x - this.world.lamp.x, y - this.world.lampY];
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', (e) => {
      if (!grip) return;
      const [x, y] = this.toScene(e);
      const lowest = floorY(LAMP.minDepth);
      this.world.moveLamp(x - grip[0], depthAtY(Math.min(lowest, y - grip[1])));
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(type, () => (grip = null));
  }

  private updateGlows(dt: number): void {
    for (const h of this.world.hotspots()) {
      const focused = document.activeElement === this.buttons.get(h.id);
      const [px, py] = this.pointer ?? [-999, -999];
      const away = Math.max(Math.abs(px - h.x) - h.w / 2, Math.abs(py - h.y) - h.h / 2, 0);
      const goal = this.ui.open ? 0 : this.reveal || focused ? 1 : Math.max(0, 1 - away / 70) * 0.75;
      const now = this.glows.get(h.id) ?? 0;
      this.glows.set(h.id, now + (goal - now) * Math.min(1, dt * 6));
    }
  }

}
