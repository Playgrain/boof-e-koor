import { COLORS, SCENE_H, SCENE_W } from '../config';
import type { World } from '../engine/world';
import { project } from '../light/projection';
import { CELL, FLOOR, PLAY_LAMP, TwinsPuzzle, heightOf, placeY, shadowOf, type Brother } from '../puzzles/twins';
import { oldManShape, owl, painterShape, paperThings, things } from '../shapes/figures';
import type { Shape } from '../shapes/geometry';
import { faint, glow, mix, pathOf, waver, type Ctx } from './tools';

const { dark, wall, fog: mist, paper } = COLORS;
/** How tall the figures are cut, in their own units. */
const MAN = 200;

/** A shadow with the soft edge of a real flame. */
export function cast(g: Ctx, shape: Shape, x: number, y: number, scale: number, sway: number, wide = 1): void {
  const path = pathOf(shape);
  for (let i = 0; i < 5; i++) {
    g.save();
    g.translate(x + (i - 2) * 2.4 + sway, y);
    g.scale(scale * wide, scale);
    g.fillStyle = faint(dark, 0.36);
    g.fill(path);
    g.restore();
  }
}

/** Cut from paper, on a thin stick. */
function cutout(g: Ctx, shape: Shape, x: number, y: number, scale: number): void {
  g.fillStyle = mix(wall, paper, 0.3);
  g.fillRect(x - 1.5, y - 8, 3, 70);
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.fillStyle = mix(mist, paper, 0.62);
  g.fill(pathOf(shape));
  g.restore();
}

/** The nanny's story: a wall, a lamp and figures cut from paper. */
export function drawPlay(g: Ctx, world: World, calm: boolean): void {
  const t = calm ? 0 : world.time;
  const flicker = 1 + waver(t) * 0.04;
  const sway = waver(t * 0.7, 3) * 1.6;
  const back = !!world.story.flags.oneBack;
  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  const light = g.createRadialGradient(PLAY_LAMP.x, 470, 0, PLAY_LAMP.x, 440, 900);
  light.addColorStop(0, mix(mist, paper, 0.34 * flicker));
  light.addColorStop(0.45, mix(wall, mist, 0.9));
  light.addColorStop(1, dark);
  g.fillStyle = light;
  g.fillRect(0, 0, SCENE_W, FLOOR + 14);

  // The room with no light in it. The door is open again once someone has come out.
  g.fillStyle = faint(dark, 0.44);
  g.fillRect(CELL.x - CELL.w / 2, FLOOR - CELL.h, CELL.w, CELL.h);
  g.strokeStyle = faint(dark, 0.7);
  g.lineWidth = 5;
  g.strokeRect(CELL.x - CELL.w / 2, FLOOR - CELL.h, CELL.w, CELL.h);

  const puzzle = world.puzzle instanceof TwinsPuzzle ? world.puzzle : null;
  cast(g, paperThings.dancer, 400, FLOOR, 1.7, sway);
  cast(g, paperThings.serpent, CELL.x + 8, FLOOR, 1.25, sway);
  const brothers: Brother[] = puzzle?.brothers ?? [{ x: 690, depth: 4.2 }, { x: 1010, depth: 5.8 }];
  const returned = { x: 930, depth: 5 };
  if (back) {
    const s = project(PLAY_LAMP, returned);
    cast(g, owl(142), s.x - 180, FLOOR, 2.3, sway);
  } else {
    for (const b of brothers) cast(g, painterShape('stand', false), shadowOf(b), FLOOR, (heightOf(b) / MAN) * project(PLAY_LAMP, b).scale, sway);
  }

  g.fillStyle = dark;
  g.fillRect(0, FLOOR + 6, SCENE_W, SCENE_H);
  g.save();
  g.translate(PLAY_LAMP.x, 800);
  g.scale(1, 0.2);
  glow(g, 0, 0, 760, mist, 0.75 * flicker);
  g.restore();
  if (back) cutout(g, oldManShape('stand'), returned.x, 800, 0.8);
  else for (const b of brothers) cutout(g, painterShape('stand', false), b.x, placeY(b), heightOf(b) / MAN);

  glow(g, PLAY_LAMP.x, 776, 170, paper, 0.4 * flicker);
  g.save();
  g.translate(PLAY_LAMP.x, 826);
  g.scale(1.12, 1.12);
  g.fillStyle = dark;
  g.fill(pathOf(things.lampBody));
  g.fillStyle = paper;
  g.beginPath();
  g.moveTo(0, -34);
  g.bezierCurveTo(-8, -40, -5, -48, waver(t * 1.6, 2) * 2.2, -60);
  g.bezierCurveTo(5, -47, 8, -40, 0, -34);
  g.fill();
  g.restore();
}
