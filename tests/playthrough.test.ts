import { describe, expect, it } from 'vitest';
import { LAMP, TRACE } from '../src/config';
import type { HotspotId } from '../src/engine/types';
import { World, type WorldEvent } from '../src/engine/world';
import { solveLamp } from '../src/light/projection';
import { pointAt } from '../src/puzzles/trace';
import { sceneOrder } from '../src/scenes';
import { STROKES, strokeTrack } from '../src/scenes/picture';

const DT = 1 / 30;

/** Plays the game the way a person would, only without eyes. */
class Player {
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
    this.until('waiting to be free', () => this.world.free || this.world.trace !== null);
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

function playPrologue(p: Player): void {
  p.settle();
  p.use('table');
  for (let i = 0; i < 3; i++) p.drawByHand();
  p.until('the last case draws itself', () => p.world.scene.id === 'uncle', 120);
}

function playUncle(p: Player): void {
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
  p.use('table');
  expect(world.story.flags.done).toBe(true);
}

describe('playthrough', () => {
  it('can be played from the first line to the end of chapter 1', () => {
    const p = new Player();
    p.world.load('prologue');
    playPrologue(p);
    playUncle(p);
    p.until('the title', () => p.events.some((e) => e.type === 'title'));
    expect(p.events.filter((e) => e.type === 'sound' && e.name === 'laugh')).toHaveLength(1);
  });

  it('can start every chapter directly', () => {
    for (const id of sceneOrder) {
      const p = new Player();
      p.world.load(id);
      p.settle();
      expect(p.world.hotspots().length, id).toBeGreaterThan(0);
      expect(p.world.fade, id).toBe(0);
    }
  });

  it('gives chapter 1 the same story whether it is reached or opened directly', () => {
    const p = new Player();
    p.world.load('prologue');
    const before = p.world.story.cases;
    playPrologue(p);
    const reached = structuredClone(p.world.story);
    p.world.load('uncle');
    expect(p.world.story).toEqual(reached);
    // Three were painted. The pile has grown by four.
    expect(reached.cases - before).toBe(4);
  });

  it('cannot get stuck under random input', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let s = seed;
      const random = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
      const p = new Player();
      p.world.load('uncle');
      for (let i = 0; i < 400; i++) {
        const spots = p.world.hotspots();
        const roll = random();
        if (roll < 0.35 && spots.length) p.world.use(spots[Math.floor(random() * spots.length)].id);
        else if (roll < 0.5) p.world.ground(random() * 1600);
        else if (roll < 0.6) p.world.moveLamp(random() * 1600, random() * 6);
        else if (roll < 0.63) p.world.solve();
        for (let k = 0; k < random() * 60; k++) p.tick();
        if (p.events.some((e) => e.type === 'title')) break;
        if (p.world.scene.id !== 'uncle') throw new Error('left the chapter');
      }
      p.settle();
      if (!p.events.some((e) => e.type === 'title')) {
        expect(p.world.hint(), `seed ${seed}`).toBeDefined();
        expect(p.world.hotspots().length, `seed ${seed}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('puzzles', () => {
  it('keep the lamp solution within reach, and away from where the lamp starts', () => {
    const p = new Player();
    p.world.load('uncle');
    const goal = solveLamp(p.world.props.stool, p.world.scene.stains[0]);
    expect(goal.x).toBeGreaterThan(LAMP.minX);
    expect(goal.x).toBeLessThan(LAMP.maxX);
    expect(goal.depth).toBeGreaterThan(LAMP.minDepth);
    expect(goal.depth).toBeLessThan(LAMP.maxDepth);
    expect(Math.abs(goal.x - p.world.lamp.x)).toBeGreaterThan(60);
    expect(Math.abs(goal.depth - p.world.lamp.depth)).toBeGreaterThan(0.5);
  });

  it('let the pen case be drawn with keys alone', () => {
    const p = new Player();
    p.world.load('prologue');
    p.use('table');
    p.world.holdPen(true);
    p.until('drawing with Enter', () => p.world.scene.id === 'uncle', 200);
  });

  it('do not reward a hand that is far from the line', () => {
    const p = new Player();
    p.world.load('prologue');
    p.use('table');
    p.until('a pen case', () => p.world.trace !== null);
    p.world.draw([800, 450 + TRACE.tolerance * 5]);
    expect(p.world.trace!.progress).toBe(0);
  });

  it('let the owl look toward the goal after a while, and not before', () => {
    const p = new Player();
    p.world.load('uncle');
    p.use('door');
    p.until('the uncle sits', () => !!p.world.story.flags.uncleIn);
    p.settle();
    expect(p.world.owlGlance).toBe(0);
    for (let t = 0; t < 95; t += DT) p.tick();
    expect(p.world.owlGlance).toBe(1);
  });
});
