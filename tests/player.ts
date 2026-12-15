import { expect } from 'vitest';
import type { HotspotId, SceneId } from '../src/engine/types';
import { World, type WorldEvent } from '../src/engine/world';
import { solveLamp } from '../src/light/projection';
import { BurialPuzzle } from '../src/puzzles/burial';
import { LaughPuzzle, type DisguisePuzzle } from '../src/puzzles/disguise';
import { PLACE, type RiverPuzzle } from '../src/puzzles/river';
import { TwinsPuzzle, WhichPuzzle } from '../src/puzzles/twins';
import { GOODS, type WindowsPuzzle } from '../src/puzzles/windows';
import { ANSWERS, openness, type EyesPuzzle } from '../src/puzzles/eyes';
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
    this.until('waiting to be free', () => this.world.free || this.world.trace !== null || this.world.puzzling);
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
    p.settle();
    const eyes = world.puzzle as EyesPuzzle;
    for (let round = 0; round < 3; round++) {
      world.press(`stroke${ANSWERS[round]}`);
      expect(eyes.state.round).toBe(round); // not before he has seen them
      world.press('lamp');
      p.until('her eyes', () => openness(eyes.state) === 1);
      world.touch(); // any touch lights the lamp again
      if (round === 0) {
        world.press('stroke0');
        expect(eyes.state.wrong).not.toBeNull();
        p.until('the wrong stroke fades', () => !eyes.state.wrong);
      }
      world.press(`stroke${ANSWERS[round]}`);
    }
    p.until('morning', () => !!world.story.flags.morning);
    p.settle();
    expect(world.actors.girl.visible).toBe(false);
    world.use('suitcase');
    p.until('the hearse', () => world.scene.id === 'hearse');
  },
  hearse(p) {
    const { world } = p;
    p.until('the burial ground', () => world.puzzling);
    const burial = world.puzzle as BurialPuzzle;
    for (const [x, y] of [[300, 700], [1300, 800], [700, 760]]) {
      world.drag('lamp', x, y);
      for (let i = 0; i < 40; i++) p.tick();
      expect(world.puzzling).toBe(true);
    }
    const start = { ...burial.lamp };
    burial.solve();
    const [x, y] = [burial.lamp.x + 9, burial.lamp.y - 34 - 2];
    burial.lamp = start;
    world.drag('lamp', x, y);
    p.until('the grave', () => !!world.story.flags.buried);
    p.settle();
    expect(world.story.carrying).toBe('jar');
    p.use('stream');
    for (let i = 0; i < 4; i++) {
      world.press('hands');
      for (let k = 0; k < 45; k++) p.tick();
    }
    p.until('home', () => world.scene.id === 'jar');
  },
  jar(p) {
    const { world } = p;
    p.settle();
    p.use('jar');
    p.settle();
    world.drag('jar', 800 - 2.46 * 235, 720); // turned by hand, almost to the front
    world.drag('sheet', 806, 425);
    p.until('the same eyes', () => !!world.story.flags.sameFace);
    p.until('part two', () => world.scene.id === 'windows');
  },
  windows(p) {
    const { world } = p;
    p.settle();
    p.use('windows');
    p.until('the street', () => world.puzzling);
    const puzzle = world.puzzle as WindowsPuzzle;
    world.press('stool');
    expect(puzzle.found).toBe(0); // not in this window
    world.press('turn');
    const wrong = puzzle.goods.find((g) => g && g !== 'stool')!;
    world.press(wrong);
    expect(puzzle.found).toBe(0);
    expect(puzzle.goods).not.toContain(wrong);
    for (const good of GOODS) {
      for (let i = 0; i < 12 && !(puzzle.side === 'seller' && puzzle.goods.includes(good)); i++) world.press('turn');
      world.press(good);
    }
    expect(puzzle.found).toBe(GOODS.length);
    p.until('the twins', () => world.scene.id === 'twins');
  },
  twins(p) {
    const { world } = p;
    p.settle();
    p.use('nanny');
    p.until('the play', () => world.puzzle instanceof TwinsPuzzle && world.puzzling);
    const puzzle = world.puzzle as TwinsPuzzle;
    puzzle.solve();
    const [a, b] = puzzle.brothers.map((x) => x.x);
    puzzle.brothers[0].x = 690;
    world.drag('brother0', a + 4, 0);
    world.drag('brother1', b - 4, 0);
    p.until('which one', () => world.puzzle instanceof WhichPuzzle && world.puzzling);
    world.press('second');
    p.until('the river', () => world.scene.id === 'river');
  },
  river(p) {
    const { world } = p;
    p.until('the river', () => world.puzzling);
    const puzzle = world.puzzle as RiverPuzzle;
    world.drag('self', 300, 700); // the wrong side
    for (let i = 0; i < 60; i++) p.tick();
    expect(puzzle.settled).toBe(0);
    world.touch(PLACE.x + 12, PLACE.y - 8); // he walks there by himself
    p.until('the other door', () => world.scene.id === 'other');
  },
  other(p) {
    const { world } = p;
    p.settle();
    p.use('cloak');
    expect(world.puzzling).toBe(false); // not before he has looked
    p.use('door');
    expect(world.story.flags.looked).toBe(true);
    p.use('cloak');
    const puzzle = world.puzzle as DisguisePuzzle;
    world.drag('lamp', 474, 0);
    for (let i = 0; i < 60; i++) p.tick();
    expect(puzzle.settled).toBe(0); // the shadow is in its place, but it is not his yet
    expect(world.handles().map((h) => h.id)).not.toContain('back');
    for (const id of ['scarf', 'cloak', 'back']) world.press(id);
    p.until('one thing left', () => world.puzzle instanceof LaughPuzzle && world.puzzling);
    expect(world.hotspots()).toEqual([]);
    expect(world.handles().map((h) => h.id)).toEqual(['laugh']);
    world.press('laugh');
    p.until('the mirror', () => world.scene.id === 'mirror');
  },
  mirror(p) {
    const { world } = p;
    p.until('the mirror', () => world.puzzling);
    world.drag('lamp', 700, 760);
    p.until('dawn', () => world.scene.id === 'dawn');
  },
  dawn(p) {
    const { world } = p;
    p.settle();
    p.use('table');
    expect(world.puzzling).toBe(false); // first he sees who leaves
    p.use('door');
    p.use('table');
    world.press('down');
    p.until('the end', () => p.events.some((e) => e.type === 'title'));
    expect(p.events.some((e) => e.type === 'sound' && e.name === 'owl')).toBe(true);
  },
};
