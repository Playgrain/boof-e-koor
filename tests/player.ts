import { expect } from 'vitest';
import type { HotspotId, SceneId } from '../src/engine/types';
import { World, type WorldEvent } from '../src/engine/world';
import { solveLamp } from '../src/light/projection';
import { ANSWERS, openness } from '../src/puzzles/eyes';
import { wrongShadow } from '../src/puzzles/road';
import { pointAt } from '../src/puzzles/trace';
import { STROKES, strokeTrack } from '../src/scenes/picture';

export const DT = 1 / 30;

/** Plays the game the way a person would, only without eyes. */
export class Player {
  events: WorldEvent[] = [];
  lines: string[] = [];
  world = new World((e) => this.events.push(e));

  tick(): void {
    this.world.update(DT);
    if (this.world.line) {
      this.lines.push(this.world.line.key);
      this.world.advance();
    }
  }

  until(what: string, done: () => boolean, seconds = 90): void {
    for (let t = 0; t < seconds; t += DT) {
      if (done()) return;
      this.tick();
    }
    throw new Error(`Stuck: ${what}. Flags: ${JSON.stringify(this.world.story.flags)}`);
  }

  settle(): void {
    this.until('waiting to be free', () => this.world.free || this.world.trace !== null || this.world.eyes !== null);
  }

  use(id: HotspotId): void {
    this.settle();
    expect(this.world.hotspots().map((h) => h.id)).toContain(id);
    const before = this.lines.length + this.events.length;
    this.world.use(id);
    this.until(`using ${id}`, () => !this.world.free || this.lines.length + this.events.length > before);
    this.settle();
  }

  drawByHand(): void {
    this.until('a pen case', () => this.world.trace !== null);
    const { round } = this.world.trace!;
    for (let t = 0; t < 90 && this.world.trace?.round === round; t += DT) {
      const { stroke, progress } = this.world.trace;
      if (stroke < STROKES.length) {
        const [x, y] = pointAt(strokeTrack(stroke, round), progress + 30);
        this.world.draw([x + 12, y - 9]); // not a steady hand
      }
      this.tick();
    }
    expect(this.world.trace?.round).not.toBe(round);
  }

  said(key: string): boolean {
    return this.lines.includes(key);
  }
}

/** How each chapter is finished. Every one ends when the next scene, or the title, begins. */
export const plays: Record<SceneId, (p: Player) => void> = {
  prologue(p) {
    p.settle();
    p.use('table');
    for (let i = 0; i < 3; i++) p.drawByHand();
    p.until('the last case draws itself', () => p.world.scene.id === 'uncle', 120);
  },
  uncle(p) {
    p.use('door');
    p.until('the uncle sits', () => !!p.world.story.flags.uncleIn);
    p.use('flask');
    expect(p.said('uncle.high')).toBe(true);
    const { world } = p;
    const goal = solveLamp(world.props.stool, world.scene.stains[0]);
    // A hand that stops a little beside the exact place.
    world.moveLamp(goal.x + 12, goal.depth - 0.08);
    p.until('the shadow becomes steps', () => !!world.story.flags.stepsReal);
    p.use('steps');
    p.use('opening');
    expect(world.story.flags.sawPicture).toBe(true);
    expect(world.actors.uncle.visible).toBe(false);
    expect(world.actors.uncle.shadow).toBe(1); // his shadow stays a moment longer
    p.use('wall');
    p.use('flask');
    expect(world.story.carrying).toBe('flask');
    world.ground(700);
    p.until('climbing down', () => !!world.story.flags.uncleGone);
    p.settle();
    expect(world.actors.uncle.shadow).toBe(0);
    world.use('table');
    p.until('leaving the room', () => world.scene.id === 'search');
  },
  search(p) {
    const { world } = p;
    p.settle();
    // Once wrong, to see that it only repeats.
    const wrong = ([0, 1, 2] as const).find((i) => i !== wrongShadow(world.story.road))!;
    p.use(`tree${wrong}`);
    expect(world.story.road).toEqual({ loop: 0, walks: 1 });
    for (let i = 0; i < 3; i++) p.use(`tree${wrongShadow(world.story.road) as 0 | 1 | 2}`);
    expect(world.story.flags.roadDone).toBe(true);
    expect(world.actors.girl.shadow).toBe(0);
    world.use('house');
    p.until('going in', () => world.scene.id === 'guest');
  },
  guest(p) {
    const { world } = p;
    p.settle();
    p.use('girl');
    p.use('girl');
    for (let round = 0; round < 3; round++) {
      world.drawEyes(ANSWERS[round]);
      expect(world.eyes!.round).toBe(round); // not before he has seen them
      world.switchLamp();
      p.until('her eyes', () => openness(world.eyes!) === 1);
      world.switchLamp();
      if (round === 0) {
        world.drawEyes(0);
        expect(world.eyes!.wrong).not.toBeNull();
        p.until('the wrong stroke fades', () => !world.eyes!.wrong);
      }
      world.drawEyes(ANSWERS[round]);
    }
    p.until('morning', () => !!world.story.flags.morning);
    p.settle();
    expect(world.actors.girl.visible).toBe(false);
    world.use('suitcase');
    p.until('the end of the night', () => !!world.story.flags.done);
  },
};
