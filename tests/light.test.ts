import { describe, expect, it } from 'vitest';
import { LAMP, MATCH, SCENE_W, WALL_DEPTH } from '../src/config';
import { measureFit } from '../src/light/matching';
import { depthAtY, floorY, project, solveLamp } from '../src/light/projection';

describe('projection', () => {
  it('follows the formula of the brief', () => {
    const s = project({ x: 100, depth: 2 }, { x: 200, depth: 6 });
    expect(s.scale).toBeCloseTo((WALL_DEPTH - 2) / (6 - 2));
    expect(s.x).toBeCloseTo(100 + (200 - 100) * 2);
  });

  it('grows the shadow as the lamp comes nearer to the object', () => {
    const size = (depth: number): number => project({ x: 0, depth }, { x: 0, depth: 6 }).scale;
    expect(size(4)).toBeGreaterThan(size(2));
  });

  it('moves the shadow against the lamp', () => {
    const x = (lampX: number): number => project({ x: lampX, depth: 2 }, { x: 500, depth: 6 }).x;
    expect(x(600)).toBeLessThan(x(400));
  });

  it('can be solved backward', () => {
    const object = { x: 900, depth: 5.4 };
    const goal = { x: 1130, scale: 2.6 };
    const found = project(solveLamp(object, goal), object);
    expect(found.x).toBeCloseTo(goal.x);
    expect(found.scale).toBeCloseTo(goal.scale);
  });

  it('turns screen height into depth and back', () => {
    for (let d = LAMP.minDepth; d <= LAMP.maxDepth; d += 0.2) expect(depthAtY(floorY(d))).toBeCloseTo(d);
  });
});

describe('matching', () => {
  const stain = { x: 1000, scale: 2 };
  it('accepts a small error and refuses a larger one', () => {
    expect(measureFit(stain, stain)).toEqual({ closeness: 1, fits: true });
    expect(measureFit({ x: 1000 + SCENE_W * MATCH.position * 0.9, scale: 2 }, stain).fits).toBe(true);
    expect(measureFit({ x: 1000 + SCENE_W * MATCH.position * 1.1, scale: 2 }, stain).fits).toBe(false);
    expect(measureFit({ x: 1000, scale: 2 * (1 + MATCH.size * 1.1) }, stain).fits).toBe(false);
  });
  it('answers more clearly the closer the shadow comes', () => {
    const c = [300, 150, 40].map((off) => measureFit({ x: 1000 + off, scale: 2 }, stain).closeness);
    expect(c[0]).toBeLessThan(c[1]);
    expect(c[1]).toBeLessThan(c[2]);
  });
});
