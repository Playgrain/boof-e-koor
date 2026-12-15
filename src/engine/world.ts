import { HINTS, LAMP, MATCH, TRACE, WALK } from '../config';
import { measureFit } from '../light/matching';
import { depthAtY, floorY, project, solveLamp, type LightPoint } from '../light/projection';
import { STROKES, strokeTrack } from '../scenes/picture';
import { scenes } from '../scenes';
import { puzzles } from '../puzzles';
import type { Handle, Puzzle } from '../puzzles/puzzle';
import { LOOPS, TREES, take, wrongShadow } from '../puzzles/road';
import { traceTo } from '../puzzles/trace';
import type { Pt } from '../shapes/geometry';
import type { TextKey } from '../text';
import type {
  Action, Actor, ActorId, AmbienceName, Condition, Hotspot, HintDef, PictureBeat, Prop, PropId, SceneDef, SceneId, SoundName, StainId, Story, View,
} from './types';

/** Things the model wants the outside world to hear or do. */
export type WorldEvent =
  | { type: 'sound'; name: SoundName; caption?: TextKey }
  | { type: 'ambience'; name: AmbienceName | null; caption?: TextKey }
  | { type: 'scene'; id: SceneId }
  | { type: 'title' };

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const approach = (v: number, to: number, step: number): number => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
const ease = (t: number): number => t * t * (3 - 2 * t);

/**
 * The whole game without any drawing or sound. It only knows time, the story
 * and what the player does, so a test can play it from start to end.
 */
export class World {
  scene!: SceneDef;
  story!: Story;
  time = 0;
  /** The story has been played to an end before. A few small things are different. */
  again = false;
  actors!: Record<ActorId, Actor>;
  props!: Record<PropId, Prop>;
  lamp = { x: 0, depth: 0, lit: 1 };
  stains: Record<StainId, { closeness: number; joined: number }> = { steps: { closeness: 0, joined: 0 } };
  view: View = 'room';
  /** Seconds since the view changed. */
  viewAge = 0;
  /** 0 = open, 1 = black. */
  fade = 1;
  line: { key: TextKey; card: boolean } | null = null;
  trace: { round: number; runsOnAfter: number; stroke: number; progress: number; runningOn: boolean } | null = null;
  /** Stays after it is solved, until the view changes, so it can still be drawn. */
  puzzle: Puzzle | null = null;
  picture: { beat: PictureBeat; since: number; flow: number } = { beat: 'still', since: 0, flow: 0 };
  /** Seconds since the story last moved. */
  idle = 0;

  private queue: Action[] = [];
  private elapsed = 0;
  private from = 0;
  private walkTarget: { x: number; then?: Hotspot } | null = null;
  private jump: { hotspot: Hotspot; t: number } | null = null;
  private settling: { stain: SceneDef['stains'][number]; from: LightPoint; t: number } | null = null;
  private resting = 0;
  private holding = false;

  constructor(private readonly emit: (event: WorldEvent) => void = () => {}) {}

  load(id: SceneId, story?: Story): void {
    this.scene = scenes[id];
    this.story = structuredClone(story ?? this.scene.start);
    if (this.again) this.story.flags.again = true;
    this.actors = structuredClone(this.scene.actors);
    this.props = structuredClone(this.scene.props);
    this.lamp = { ...this.scene.lamp, lit: 1 };
    this.stains = { steps: { closeness: 0, joined: 0 } };
    this.view = 'room';
    this.fade = 1;
    this.line = null;
    this.trace = null;
    this.puzzle = null;
    this.picture = { beat: 'still', since: 0, flow: 0 };
    this.walkTarget = null;
    this.jump = null;
    this.settling = null;
    this.resting = 0;
    this.holding = false;
    this.idle = 0;
    this.queue = [];
    this.elapsed = 0;
    this.emit({ type: 'scene', id });
    this.fire('enter');
  }

  holds(conditions: Condition[] = []): boolean {
    return conditions.every((c) =>
      c.startsWith('!') ? !this.story.flags[c.slice(1) as keyof Story['flags']] : !!this.story.flags[c as keyof Story['flags']],
    );
  }

  /** True while the player is free to act in the room. */
  get free(): boolean {
    return this.queue.length === 0 && !this.settling && !this.jump && this.view === 'room';
  }

  get lampMovable(): boolean {
    return this.free && this.holds(this.scene.lampFree);
  }

  hotspots(): Hotspot[] {
    if (!this.free) return [];
    const seen = new Set<string>();
    return this.scene.hotspots.filter((h) => {
      if (seen.has(h.id) || !this.holds(h.if)) return false;
      seen.add(h.id);
      return true;
    });
  }

  hint(): HintDef | undefined {
    return this.scene.hints.find((h) => this.holds(h.if));
  }

  /** -1 to 1: where the owl looks once the player has been lost for a while. */
  get owlGlance(): number {
    const hint = this.hint();
    if (!hint || this.idle < HINTS.owlAfter) return 0;
    const t = ease(clamp((this.idle - HINTS.owlAfter) / 3, 0, 1));
    const { painter } = this.actors;
    if (hint.x === 'tree') return Math.sign(TREES[wrongShadow(this.story.road)] - painter.x) * t;
    return Math.sign(hint.x - (this.scene.place === 'road' ? painter.x : project(this.lamp, painter).x)) * t;
  }

  // What the player can do

  use(id: Hotspot['id']): void {
    const hotspot = this.hotspots().find((h) => h.id === id);
    if (!hotspot) return;
    if (hotspot.from === undefined || Math.abs(this.actors.painter.x - hotspot.from) < 4) {
      this.arrive(hotspot);
    } else if (this.walkTarget?.then?.id === id) {
      this.walkTarget = null;
      this.jump = { hotspot, t: 0 };
    } else {
      this.walkTarget = { x: hotspot.from, then: hotspot };
    }
  }

  ground(x: number): void {
    if (!this.free) return;
    if (this.holds(this.scene.canWalk)) this.walkTarget = { x: clamp(x, WALK.minX, WALK.maxX) };
    else this.fire('ground');
  }

  /** Keyboard walking. Call every frame while a key is down, and once with 0. */
  steer(direction: -1 | 0 | 1): void {
    if (direction === 0) this.stop();
    else if (this.holds(this.scene.canWalk)) this.ground(this.actors.painter.x + direction * 60);
  }

  advance(): void {
    if (this.line) this.next();
  }

  moveLamp(x: number, depth: number): void {
    if (!this.lampMovable) return;
    // Taking the lamp means he forgets where he was going. A line must not interrupt the hand.
    if (this.walkTarget?.then) this.stop();
    this.lamp.x = clamp(x, LAMP.minX, LAMP.maxX);
    this.lamp.depth = clamp(depth, LAMP.minDepth, LAMP.maxDepth);
  }

  /** The hand moves over the pen case. */
  draw(hand: Pt): void {
    if (!this.trace || this.trace.stroke >= STROKES.length || this.trace.runningOn || this.trace.runsOnAfter === 0) return;
    this.setInk(traceTo(strokeTrack(this.trace.stroke, this.trace.round), this.trace.progress, hand));
  }

  /** True while a puzzle waits for the player. */
  get puzzling(): boolean {
    return this.queue[0]?.do === 'puzzle' && !!this.puzzle && !this.puzzle.done;
  }

  /** Everything that can be pressed or dragged now, apart from hotspots. */
  handles(): Handle[] {
    if (this.puzzling) return this.puzzle!.handles();
    if (!this.lampMovable) return [];
    return [{ id: 'lamp', label: 'thing.lamp', x: this.lamp.x, y: this.lampY - 34, w: 96, h: 110, kind: 'drag' }];
  }

  press(id: string): void {
    if (this.puzzling) this.puzzle!.press(id);
  }

  /** Moves the middle of a handle. */
  drag(id: string, x: number, y: number): void {
    if (this.puzzling) this.puzzle!.drag(id, x, y);
    else if (id === 'lamp') this.moveLamp(x, depthAtY(Math.min(floorY(LAMP.minDepth), y + 34)));
  }

  touch(x = 0, y = 0): void {
    if (this.puzzling) this.puzzle!.touch(x, y);
  }

  holdPen(on: boolean): void {
    this.holding = on;
  }

  /** Development and tests: finish whatever puzzle is open. */
  solve(): void {
    if (this.trace) this.trace = { ...this.trace, stroke: STROKES.length };
    if (this.puzzling) this.puzzle!.solve();
    const stain = this.openStain();
    if (stain && this.lampMovable) Object.assign(this.lamp, solveLamp(this.props[stain.prop], stain));
  }

  // Time

  update(dt: number): void {
    this.time += dt;
    this.viewAge += dt;
    this.picture.since += dt;
    // Time inside the picture stands still before he laughs.
    if (this.picture.beat !== 'stop' && this.picture.beat !== 'laugh') this.picture.flow += dt;
    if (this.free || this.trace || this.puzzling) this.idle += dt;
    this.updateJump(dt);
    this.updateWalk(dt);
    this.updateStain(dt);
    if (this.queue.length > 0) this.updateAction(dt);
  }

  private stop(): void {
    this.walkTarget = null;
    if (this.actors.painter.pose === 'walk') this.actors.painter.pose = 'stand';
  }

  private fire(on: string): boolean {
    const trigger = this.scene.triggers.find((t) => t.on === on && this.holds(t.if));
    if (!trigger) return false;
    this.stop();
    this.queue = [...trigger.run];
    this.begin();
    return true;
  }

  private arrive(hotspot: Hotspot): void {
    const painter = this.actors.painter;
    if (Math.abs(hotspot.x - painter.x) > 8) painter.facing = hotspot.x > painter.x ? 1 : -1;
    this.fire(`use:${hotspot.id}`);
  }

  private updateJump(dt: number): void {
    if (!this.jump) return;
    const half = 0.35;
    const before = this.jump.t;
    this.jump.t += dt;
    if (before < half && this.jump.t >= half) {
      Object.assign(this.actors.painter, { x: this.jump.hotspot.from, pose: 'stand' });
    }
    this.fade = clamp(1 - Math.abs(this.jump.t - half) / half, 0, 1);
    if (this.jump.t >= half * 2) {
      const { hotspot } = this.jump;
      this.jump = null;
      this.fade = 0;
      this.arrive(hotspot);
    }
  }

  private updateWalk(dt: number): void {
    const target = this.walkTarget;
    const painter = this.actors.painter;
    if (!target || !this.free) return;
    if (this.step(painter, target.x, WALK.speed * dt)) {
      this.walkTarget = null;
      if (target.then) this.arrive(target.then);
      else if (painter.x <= WALK.minX || painter.x >= WALK.maxX) this.fire('edge');
    }
  }

  private step(actor: Actor, x: number, distance: number): boolean {
    if (Math.abs(x - actor.x) > 0.5) {
      actor.facing = x > actor.x ? 1 : -1;
      actor.pose = 'walk';
    }
    actor.x = approach(actor.x, x, distance);
    if (Math.abs(x - actor.x) > 0.5) return false;
    actor.pose = 'stand';
    return true;
  }

  private openStain(): SceneDef['stains'][number] | undefined {
    return this.scene.stains.find((s) => this.holds(s.if));
  }

  private updateStain(dt: number): void {
    if (this.settling) {
      const { stain, from } = this.settling;
      this.settling.t += dt;
      const k = ease(clamp(this.settling.t / MATCH.easeSeconds, 0, 1));
      const goal = solveLamp(this.props[stain.prop], stain);
      this.lamp.x = from.x + (goal.x - from.x) * k;
      this.lamp.depth = from.depth + (goal.depth - from.depth) * k;
      const state = this.stains[stain.id];
      state.closeness = 1;
      state.joined = clamp((this.settling.t - MATCH.easeSeconds) / MATCH.joinSeconds, 0, 1);
      if (state.joined >= 1) {
        this.settling = null;
        state.closeness = 0;
        state.joined = 0;
        this.fire(`match:${stain.id}`);
      }
      return;
    }
    const stain = this.openStain();
    if (stain && this.queue[0]?.do === 'draft') {
      // The wall answers the draft, so the player sees what the lamp can do.
      this.stains[stain.id].closeness = measureFit(project(this.lamp, this.props[stain.prop]), stain).closeness;
      return;
    }
    if (!stain || !this.lampMovable) {
      for (const s of Object.values(this.stains)) s.closeness = 0;
      this.resting = 0;
      return;
    }
    const fit = measureFit(project(this.lamp, this.props[stain.prop]), stain);
    this.stains[stain.id].closeness = fit.closeness;
    this.resting = fit.fits ? this.resting + dt : 0;
    if (this.resting >= MATCH.dwell) {
      this.stop();
      this.settling = { stain, from: { x: this.lamp.x, depth: this.lamp.depth }, t: 0 };
      this.idle = 0;
    }
  }

  // The script

  private next(): void {
    this.queue.shift();
    this.begin();
  }

  /** Starts the first step in the queue. Instant steps run through at once. */
  private begin(): void {
    const action = this.queue[0];
    this.elapsed = 0;
    this.line = null;
    if (!action) return;
    switch (action.do) {
      case 'say':
        this.line = { key: action.key, card: action.card ?? false };
        return;
      case 'sound':
        this.emit({ type: 'sound', name: action.name, caption: action.caption });
        break;
      case 'ambience':
        this.emit({ type: 'ambience', name: action.name, caption: action.caption });
        break;
      case 'flag':
        this.story.flags[action.flag] = action.value;
        this.idle = 0;
        break;
      case 'actor':
        Object.assign(this.actors[action.id], action.set);
        break;
      case 'prop':
        if (action.seconds) {
          this.from = this.props[action.id].open;
          return;
        }
        Object.assign(this.props[action.id], action.set);
        break;
      case 'shadow':
        this.from = this.actors[action.id].shadow;
        return;
      case 'view':
        this.view = action.view;
        this.viewAge = 0;
        break;
      case 'cases':
        this.story.cases += action.add;
        break;
      case 'carry':
        this.story.carrying = action.what;
        break;
      case 'picture':
        this.picture = { ...this.picture, beat: action.beat, since: 0 };
        break;
      case 'fade':
        this.from = this.fade;
        return;
      case 'lamp':
        this.from = this.lamp.lit;
        return;
      case 'draft':
        this.draftFrom = { x: this.lamp.x, depth: this.lamp.depth };
        return;
      case 'leave':
        this.from = this.fade;
        return;
      case 'road':
        this.story.road = take(this.story.road, action.tree);
        if (this.story.road.loop >= LOOPS) this.story.flags.roadDone = true;
        this.idle = 0;
        break;
      case 'puzzle':
        this.puzzle = puzzles[action.name]();
        this.idle = 0;
        return;
      case 'when':
        if (this.holds(action.if)) this.queue.splice(1, 0, ...action.run);
        break;
      case 'trace':
        this.trace = { round: action.round, runsOnAfter: action.runsOnAfter, stroke: 0, progress: 0, runningOn: false };
        return;
      case 'goto':
        this.queue = [];
        if (action.scene === 'title') this.emit({ type: 'title' });
        else this.load(action.scene);
        return;
      default:
        return;
    }
    this.next();
  }

  private updateAction(dt: number): void {
    const action = this.queue[0];
    this.elapsed += dt;
    const portion = (seconds: number): number => (seconds <= 0 ? 1 : clamp(this.elapsed / seconds, 0, 1));
    const between = (to: number, k: number): number => this.from + (to - this.from) * ease(k);
    let k: number;
    switch (action.do) {
      case 'wait':
        k = portion(action.seconds);
        break;
      case 'fade':
        k = portion(action.seconds);
        this.fade = between(action.to, k);
        break;
      case 'lamp':
        k = portion(action.seconds);
        this.lamp.lit = between(action.lit, k);
        break;
      case 'shadow':
        k = portion(action.seconds);
        this.actors[action.id].shadow = between(action.to, k);
        break;
      case 'prop':
        k = portion(action.seconds ?? 0);
        this.props[action.id].open = between(action.set.open ?? this.from, k);
        break;
      case 'walk':
        k = this.step(this.actors[action.id], action.x, (action.speed ?? WALK.speed) * dt) ? 1 : 0;
        break;
      case 'draft': {
        k = portion(action.seconds);
        const push = Math.sin(k * Math.PI) ** 2;
        this.lamp.x = this.draftFrom.x + action.dx * push;
        this.lamp.depth = clamp(this.draftFrom.depth + action.depth * push, LAMP.minDepth, LAMP.maxDepth);
        break;
      }
      case 'leave':
        k = portion(action.seconds);
        this.step(this.actors[action.id], action.x, WALK.speed * dt);
        this.fade = between(1, k);
        break;
      case 'puzzle':
        k = this.updatePuzzle(dt) ? 1 : 0;
        break;
      case 'climb':
        k = this.updateClimb(action) ? 1 : 0;
        break;
      case 'trace':
        k = this.updateTrace(dt) ? 1 : 0;
        break;
      default:
        return;
    }
    if (k >= 1) this.next();
  }

  private updatePuzzle(dt: number): boolean {
    const puzzle = this.puzzle!;
    puzzle.update(dt);
    for (const name of puzzle.sounds.splice(0)) this.emit({ type: 'sound', name });
    if (puzzle.progress !== this.puzzleProgress) this.idle = 0;
    this.puzzleProgress = puzzle.progress;
    if (puzzle.done && puzzle.flag) this.story.flags[puzzle.flag] = true;
    return puzzle.done;
  }

  private puzzleProgress = 0;
  private draftFrom: LightPoint = { x: 0, depth: 0 };
  private climbFrom: LightPoint & { lift: number } = { x: 0, depth: 0, lift: 0 };
  private climbLeg = -1;

  private updateClimb(action: Extract<Action, { do: 'climb' }>): boolean {
    const actor = this.actors[action.id];
    const legSeconds = 0.62;
    const leg = Math.floor(this.elapsed / legSeconds);
    if (leg !== this.climbLeg) {
      const last = action.points[this.climbLeg];
      if (last) Object.assign(actor, last);
      this.climbFrom = { x: actor.x, depth: actor.depth, lift: actor.lift };
      this.climbLeg = leg;
    }
    const to = action.points[leg];
    if (!to) {
      this.climbLeg = -1;
      actor.pose = 'stand';
      return true;
    }
    const k = ease(clamp(((this.elapsed % legSeconds) / legSeconds) * 1.5, 0, 1));
    if (to.x !== this.climbFrom.x) actor.facing = to.x > this.climbFrom.x ? 1 : -1;
    actor.pose = k < 1 ? 'walk' : 'stand';
    actor.x = this.climbFrom.x + (to.x - this.climbFrom.x) * k;
    actor.depth = this.climbFrom.depth + (to.depth - this.climbFrom.depth) * k;
    actor.lift = this.climbFrom.lift + (to.lift - this.climbFrom.lift) * k;
    return false;
  }

  private updateTrace(dt: number): boolean {
    const trace = this.trace;
    if (!trace) return true;
    if (trace.stroke >= STROKES.length) {
      this.trace = null;
      return true;
    }
    const alone = trace.runsOnAfter === 0;
    if (alone || trace.runningOn) {
      this.setInk(trace.progress + (alone ? TRACE.selfSpeed : TRACE.inkSpeed) * dt);
    } else if (this.holding) {
      this.setInk(trace.progress + TRACE.keySpeed * dt);
    }
    return false;
  }

  private setInk(progress: number): void {
    const trace = this.trace;
    if (!trace) return;
    if (progress > trace.progress) this.idle = 0;
    const { length } = strokeTrack(trace.stroke, trace.round);
    trace.progress = progress;
    if (progress >= length * trace.runsOnAfter) trace.runningOn = true;
    if (progress >= length) {
      trace.stroke += 1;
      trace.progress = 0;
      trace.runningOn = false;
    }
  }

  /** How clearly the low tone should sound. */
  get closeness(): number {
    return this.puzzling ? this.puzzle!.closeness : Math.max(...Object.values(this.stains).map((x) => x.closeness));
  }

  /** Where the lamp stands on the screen. */
  get lampY(): number {
    return floorY(this.lamp.depth);
  }
}
