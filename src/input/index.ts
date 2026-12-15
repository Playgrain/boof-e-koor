import { SCENE_W } from '../config';
import type { HotspotId } from '../engine/types';
import type { World } from '../engine/world';
import type { Handle } from '../puzzles/puzzle';
import type { Pt } from '../shapes/geometry';
import type { Ui } from '../ui';

/** Handles of puzzles have ids of their own, with a prefix so they never meet a hotspot. */
type SpotId = HotspotId | 'pen' | `handle:${string}`;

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
  private held = 0;
  private lineAt = -999;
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
    // One tap too many after a line is not a wish to walk away.
    else if (performance.now() - this.lineAt < 400) return;
    else if (this.world.puzzling) this.world.touch(...this.pointer);
    else if (this.world.trace) {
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
    if (fresh && /^(Key[AD]|Arrow(Left|Right|Down))$/.test(e.code) && !this.focusedHandle && this.world.free && !this.world.holds(this.world.scene.canWalk)) {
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

  /** The draggable handle that has the focus. Arrow keys move it. */
  private get focusedHandle(): Handle | undefined {
    const id = (document.activeElement as HTMLElement | null)?.dataset?.id;
    const handles = this.world.handles().filter((h) => h.kind === 'drag');
    // If there is only one thing to move, it need not be chosen first.
    if (this.world.puzzling && handles.length === 1 && !id) return handles[0];
    return handles.find((h) => `handle:${h.id}` === id);
  }

  private direction(): -1 | 0 | 1 {
    const arrows = !this.focusedHandle;
    const right = this.keys.has('KeyD') || (arrows && this.keys.has('ArrowRight'));
    const left = this.keys.has('KeyA') || (arrows && this.keys.has('ArrowLeft'));
    return right === left ? 0 : right ? 1 : -1;
  }

  update(dt: number): void {
    const { world, keys } = this;
    const paused = this.ui.open !== null;
    if (world.line) this.lineAt = performance.now();
    if (!paused) {
      if (this.direction() !== 0) world.steer(this.direction());
      const handle = this.focusedHandle;
      if (handle && !world.line) {
        // In a puzzle nobody walks, so the letters move things as well.
        const down = (arrow: string, letter: string): number => Number(keys.has(arrow) || (world.puzzling && keys.has(letter)));
        const dx = down('ArrowRight', 'KeyD') - down('ArrowLeft', 'KeyA');
        const dy = down('ArrowDown', 'KeyS') - down('ArrowUp', 'KeyW');
        // Slow at first, so that small corrections are possible.
        this.held = dx || dy ? this.held + dt : 0;
        const speed = 24 + Math.min(1, this.held / 0.9) * 190;
        if (dx || dy) world.drag(handle.id, handle.x + dx * speed * dt, handle.y + dy * speed * 0.5 * dt);
      }
    }
    this.placeButtons(paused);
    this.updateGlows(dt);
    this.box.classList.toggle('reveal', this.reveal || this.ui.settings.reveal);
  }

  private placeButtons(paused: boolean): void {
    const { world } = this;
    const wanted = new Map<SpotId, { label: string; x: number; y: number; w: number; h: number }>();
    if (!paused && !world.line) {
      for (const h of world.hotspots()) wanted.set(h.id, { ...h, label: this.ui.text(h.label) });
      for (const h of world.handles()) wanted.set(`handle:${h.id}`, { ...h, label: this.ui.text(h.label) });
      if (world.trace && world.trace.runsOnAfter > 0) {
        wanted.set('pen', { label: this.ui.text('thing.pen'), x: 800, y: 690, w: 260, h: 10 });
      }
    }
    for (const [id, spot] of wanted) {
      let b = this.buttons.get(id);
      if (!b) {
        b = this.makeButton(id);
        this.buttons.set(id, b);
      }
      if (b.hidden) b.hidden = false;
      if (b.getAttribute('aria-label') !== spot.label) {
        b.setAttribute('aria-label', spot.label);
        if (b.classList.contains('text')) b.textContent = spot.label;
      }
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
    if (id.startsWith('handle:')) this.makeHandle(b, id.slice(7));
    else if (id !== 'pen') b.onclick = () => this.world.use(id as HotspotId);
    this.box.append(b);
    return b;
  }

  private makeHandle(b: HTMLButtonElement, id: string): void {
    const handle = (): Handle | undefined => this.world.handles().find((h) => h.id === id);
    const draggable = handle()?.kind === 'drag';
    b.classList.add('handle');
    b.classList.toggle('drag', draggable);
    b.classList.toggle('text', !!handle()?.text);
    b.onclick = () => this.world.press(id);
    if (!draggable) return;
    let before: Pt | null = null;
    b.addEventListener('pointerdown', (e) => {
      before = this.toScene(e);
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', (e) => {
      const h = handle();
      if (!before || !h) return;
      const now = this.toScene(e);
      const [x, y] = [h.x + now[0] - before[0], h.y + now[1] - before[1]];
      this.world.drag(id, x, y);
      // When the handle meets its limit, the hand must come back to it first.
      const moved = handle() ?? h;
      const stays = moved.x === h.x && moved.y === h.y;
      before = stays ? now : [before[0] + moved.x - h.x, before[1] + moved.y - h.y];
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(type, () => (before = null));
  }

  private updateGlows(dt: number): void {
    for (const h of this.world.hotspots()) {
      const focused = document.activeElement === this.buttons.get(h.id);
      const [px, py] = this.pointer ?? [-999, -999];
      const away = Math.max(Math.abs(px - h.x) - h.w / 2, Math.abs(py - h.y) - h.h / 2, 0);
      const goal = this.ui.open ? 0 : this.ui.settings.reveal ? 2 : this.reveal || focused ? 1.4 : Math.max(0, 1 - away / 70) * 0.75;
      const now = this.glows.get(h.id) ?? 0;
      this.glows.set(h.id, now + (goal - now) * Math.min(1, dt * 6));
    }
  }

}
