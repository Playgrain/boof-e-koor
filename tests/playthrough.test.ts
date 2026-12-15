import { describe, expect, it } from 'vitest';
import { LAMP, TRACE } from '../src/config';
import { solveLamp } from '../src/light/projection';
import { OPEN, newEyes, openness, passTime, switchLamp } from '../src/puzzles/eyes';
import { spread } from '../src/puzzles/burial';
import { LOOPS, take, wrongShadow, type Road } from '../src/puzzles/road';
import { sceneOrder } from '../src/scenes';
import { DT, Player, plays } from './player';

describe('playthrough', () => {
  it('can be played from the first line to the last', () => {
    const p = new Player();
    p.world.load(sceneOrder[0]);
    for (const id of sceneOrder) {
      expect(p.world.scene.id).toBe(id);
      plays[id](p);
    }
    p.until('the title', () => p.events.some((e) => e.type === 'title'));
    expect(p.events.filter((e) => e.type === 'sound' && e.name === 'laugh').length).toBeLessThanOrEqual(8);
  });

  it('lets the picture begin again', () => {
    const p = new Player();
    p.world.load('dawn');
    p.settle();
    p.use('door');
    p.use('table');
    p.world.press('draw');
    p.until('the title', () => p.events.some((e) => e.type === 'title'));
    expect(p.events.some((e) => e.type === 'sound' && e.name === 'owl')).toBe(false);
    expect(p.said('prologue.same')).toBe(true);
  });

  it('changes small things the second time, and can still be finished', () => {
    const p = new Player();
    p.world.again = true;
    p.world.load(sceneOrder[0]);
    for (const id of sceneOrder) plays[id](p);
    expect(p.said('twins.uncle')).toBe(true);
  });

  it('can start every chapter directly', () => {
    for (const id of sceneOrder) {
      const p = new Player();
      p.world.load(id);
      p.settle();
      expect(p.world.hotspots().length + p.world.handles().length, id).toBeGreaterThan(0);
      expect(p.world.fade, id).toBe(0);
    }
  });

  it('gives chapter 1 the same story whether it is reached or opened directly', () => {
    const p = new Player();
    p.world.load('prologue');
    const before = p.world.story.cases;
    plays.prologue(p);
    const reached = structuredClone(p.world.story);
    p.world.load('uncle');
    expect(p.world.story).toEqual(reached);
    // Three were painted. The pile has grown by four.
    expect(reached.cases - before).toBe(4);
  });

  it.each(sceneOrder)('cannot get stuck under random input in %s', (id) => {
    let finished = 0;
    for (let seed = 1; seed <= 30; seed++) {
      let s = seed;
      const random = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
      const p = new Player();
      p.world.load(id);
      const left = (): boolean => p.world.scene.id !== id || p.events.some((e) => e.type === 'title');
      for (let i = 0; i < 500 && !left(); i++) {
        const { world } = p;
        const spots = world.hotspots();
        const roll = random();
        if (roll < 0.4 && spots.length) world.use(spots[Math.floor(random() * spots.length)].id);
        else if (roll < 0.5) world.ground(random() * 1600);
        else if (roll < 0.6) world.moveLamp(random() * 1600, random() * 6);
        else if (roll < 0.65) world.solve();
        for (const h of world.handles()) {
          if (random() < 0.3) world.press(h.id);
          if (h.kind === 'drag' && random() < 0.3) world.drag(h.id, random() * 1600, random() * 900);
        }
        for (let k = 0; k < random() * 60 && !left(); k++) p.tick();
      }
      if (left()) {
        finished++;
        continue;
      }
      p.settle();
      if (p.world.trace) continue;
      if (p.world.puzzling) {
        expect(p.world.puzzle!.hint).toBeTruthy();
        continue;
      }
      expect(p.world.hint(), `seed ${seed}`).toBeDefined();
      expect(p.world.hotspots().length, `seed ${seed}`).toBeGreaterThan(0);
    }
    // Even blind luck gets through most of the time.
    expect(finished).toBeGreaterThan(10);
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

  it('always show one wrong shadow on the road, and let nobody out by always choosing the same tree', () => {
    for (let tree = 0; tree < 3; tree++) {
      let road: Road = { loop: 0, walks: 0 };
      for (let i = 0; i < 3; i++) road = take(road, tree);
      expect(road.loop).toBeLessThan(LOOPS);
    }
    for (let walks = 0; walks < 30; walks++) for (let loop = 0; loop < 3; loop++) expect([0, 1, 2]).toContain(wrongShadow({ loop, walks }));
    expect(take({ loop: 1, walks: 4 }, null)).toEqual({ loop: 1, walks: 5 });
  });

  it('have one place for the lamp at the burial ground', () => {
    const fitting: [number, number][] = [];
    for (let x = 140; x <= 1460; x += 6) for (let y = 610; y <= 846; y += 3) if (spread({ x, y }) < 70) fitting.push([x, y]);
    expect(fitting.length).toBeGreaterThan(8); // a hand can find it
    const xs = fitting.map(([x]) => x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(140); // and it is one place
  });

  it('keep her eyes closed while the lamp is lit', () => {
    let eyes = newEyes();
    for (let t = 0; t < 20; t += DT) {
      eyes = passTime(eyes, DT);
      expect(openness(eyes)).toBe(0);
    }
    eyes = switchLamp(eyes);
    let widest = 0;
    for (let t = 0; t < OPEN.after + OPEN.lasts; t += DT) {
      eyes = passTime(eyes, DT);
      widest = Math.max(widest, openness(eyes));
    }
    expect(widest).toBe(1);
    expect(eyes.seen).toBe(true);
  });
});
