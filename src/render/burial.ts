import { COLORS, SCENE_H, SCENE_W, WALK } from '../config';
import type { World } from '../engine/world';
import { BurialPuzzle, CASTERS, GRAVE, tip, type Place } from '../puzzles/burial';
import { WashPuzzle } from '../puzzles/wash';
import { pictureShape } from '../scenes/picture';
import { STREAM_X } from '../scenes/hearse';
import { oldManShape, owl, painterShape, things } from '../shapes/figures';
import { bounds, moved, random, type Shape } from '../shapes/geometry';
import { drawStream } from './picture';
import { HELD } from './room';
import { faint, fog, glow, mix, pathOf, waver, type Ctx } from './tools';

const { dark, wall, fog: mist, paper } = COLORS;
const HORIZON = 548;
const cypress: Shape = pictureShape('cypress').map((p) => moved(p, -451, -610));

function figure(g: Ctx, shape: Shape, x: number, y: number, flip = 1, scale = 1, color: string = dark): void {
  g.save();
  g.translate(x, y);
  g.scale(flip * scale, scale);
  g.fillStyle = color;
  g.fill(pathOf(shape));
  g.restore();
}

/** Lays a shape on the ground, from its feet to the place where its shadow ends. */
function lay(g: Ctx, shape: Shape, at: Place, end: Place, alpha: number): void {
  const { top } = bounds(shape);
  const [dx, dy] = [(end.x - at.x) / -top, (end.y - at.y) / -top];
  g.save();
  g.transform(1, 0, -dx, -dy, at.x, at.y);
  g.fillStyle = faint(dark, alpha);
  g.fill(pathOf(shape));
  g.restore();
}

export function drawBurial(g: Ctx, world: World, calm: boolean): void {
  const t = calm ? 0 : world.time;
  const puzzle = world.puzzle instanceof BurialPuzzle ? world.puzzle : null;
  const { actors, story } = world;
  const lamp = puzzle?.lamp ?? { x: 900, y: 815 };
  const flicker = 1 + waver(t) * 0.04;

  const sky = g.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, dark);
  sky.addColorStop(1, mix(dark, mist, 0.62));
  g.fillStyle = sky;
  g.fillRect(0, 0, SCENE_W, HORIZON + 1);
  const ground = g.createLinearGradient(0, HORIZON, 0, 880);
  ground.addColorStop(0, mix(dark, mist, 0.5));
  ground.addColorStop(1, mix(dark, wall, 0.4));
  g.fillStyle = ground;
  g.fillRect(0, HORIZON, SCENE_W, SCENE_H - HORIZON);
  fog(g, 0, HORIZON - 90, SCENE_W, 130, t, 0.4, mist);

  g.save();
  g.beginPath();
  g.rect(0, HORIZON, SCENE_W, SCENE_H);
  g.clip();
  g.translate(lamp.x, lamp.y);
  g.scale(1, 0.34);
  glow(g, 0, 0, 1050, paper, 0.62 * flicker);
  g.restore();

  g.save();
  g.translate(STREAM_X - 850 * 0.62, HORIZON - 298 * 0.76);
  g.scale(0.62, 0.76);
  drawStream(g, t, calm);
  g.restore();

  grass(g);

  const { painter, uncle } = actors;
  const free = story.flags.buried;
  const at = free ? { x: painter.x, y: CASTERS.painter.at.y } : CASTERS.painter.at;
  const reach = CASTERS.painter.reach * (free ? 0.4 : 1);
  if (puzzle && puzzle.closeness > 0.25 && !free) {
    // The earth answers where the shadows gather.
    const ends = Object.values(CASTERS).map((c) => tip(c, lamp));
    const x = ends.reduce((s, e) => s + e.x, 0) / 3;
    const y = ends.reduce((s, e) => s + e.y, 0) / 3;
    g.save();
    g.translate(x, y);
    g.scale(1, 0.3);
    glow(g, 0, 0, 120, dark, (puzzle.closeness - 0.25) * 1.2);
    g.restore();
  }
  lay(g, cypress, CASTERS.cypress.at, tip(CASTERS.cypress, lamp), 0.6);
  lay(g, things.ruin, CASTERS.ruin.at, tip(CASTERS.ruin, lamp), 0.6);
  lay(g, owl(200, world.owlGlance), at, tip({ at, reach }, lamp), 0.66);
  if (uncle.visible) {
    const his = { x: uncle.x, y: 690 };
    const away = { x: his.x + (his.x - lamp.x) * 0.35, y: Math.max(HORIZON + 8, his.y + (his.y - lamp.y) * 0.6) };
    lay(g, owl(142), his, away, 0.6);
  }
  if (free) {
    g.fillStyle = faint(dark, 0.85);
    g.beginPath();
    g.ellipse(GRAVE.x, GRAVE.y + 4, 92, 15, 0, 0, Math.PI * 2);
    g.fill();
  }

  // The farthest first
  const rim = mix(wall, paper, 0.42);
  const lit = (shape: Shape, x: number, y: number, flip = 1, scale = 1): void => {
    figure(g, shape, x + Math.sign(lamp.x - x) * 1.8, y - 0.8, flip, scale, rim);
    figure(g, shape, x, y, flip, scale);
  };
  const steps = Math.floor(world.time / WALK.stride) % 2 === 1;
  lit(cypress, CASTERS.cypress.at.x, CASTERS.cypress.at.y, 1, 1.02);
  lit(things.ruin, CASTERS.ruin.at.x, CASTERS.ruin.at.y);
  if (uncle.visible) lit(oldManShape(uncle.pose, steps), uncle.x, 690, uncle.facing);
  lit(painterShape(painter.pose, steps), at.x, at.y, painter.facing);
  if (story.carrying) {
    const held = HELD[story.carrying];
    // The suitcase stands beside him. Nobody could hold it for this long.
    if (story.carrying === 'suitcase') lit(held.shape, at.x - 82, at.y + 4);
    else lit(held.shape, at.x + held.x * painter.facing, at.y - held.y, 1, held.size);
  }

  // The lamp stands on the ground, or in his hand once the work is done.
  if (!free) {
    glow(g, lamp.x, lamp.y - 46, 170, paper, 0.42 * flicker);
    g.save();
    g.translate(lamp.x, lamp.y);
    g.scale(1.1, 1.1);
    g.fillStyle = dark;
    g.fill(pathOf(things.lampBody));
    g.fillStyle = paper;
    const sway = waver(t * 1.6, 2) * 2.2;
    g.beginPath();
    g.moveTo(0, -34);
    g.bezierCurveTo(-8, -40, -5, -48, sway, -60);
    g.bezierCurveTo(5, -47, 8, -40, 0, -34);
    g.fill();
    g.restore();
  }
  fog(g, 0, 720, SCENE_W, 150, t * 1.3 + 30, 0.2, mist);
  night(g);
}

function night(g: Ctx): void {
  const sides = g.createLinearGradient(0, 0, SCENE_W, 0);
  sides.addColorStop(0, dark);
  sides.addColorStop(0.1, faint(dark, 0));
  sides.addColorStop(0.9, faint(dark, 0));
  sides.addColorStop(1, dark);
  g.fillStyle = sides;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
}

function grass(g: Ctx): void {
  const next = random(41);
  g.strokeStyle = faint(dark, 0.45);
  g.lineWidth = 1.2;
  g.beginPath();
  for (let i = 0; i < 190; i++) {
    const [x, y] = [next() * SCENE_W, HORIZON + 22 + next() ** 1.4 * 290];
    const h = 4 + ((y - HORIZON) / 300) * 12;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 1, y - h * 0.6, x + (next() - 0.3) * 9, y - h);
  }
  g.stroke();
}

/** The ride. Nothing happens. The same houses go by. */
export function drawRide(g: Ctx, world: World, calm: boolean): void {
  const t = world.time * (calm ? 0.5 : 1);
  const sky = g.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, mix(dark, wall, 0.4));
  sky.addColorStop(1, mix(wall, mist, 0.95));
  g.fillStyle = sky;
  g.fillRect(0, 0, SCENE_W, 722);

  // Pale houses with black windows. There are only four of them.
  const pace = t * 34;
  const gap = 470;
  for (let i = -1; i < 5; i++) {
    const x = (((i * gap - pace) % (gap * 5)) + gap * 5) % (gap * 5) - gap;
    const kind = i & 3;
    const [w, h] = [[260, 250], [180, 330], [330, 210], [220, 290]][kind];
    g.fillStyle = mix(mist, paper, 0.26);
    g.beginPath();
    g.moveTo(x, 700);
    g.lineTo(x + 5, 700 - h);
    g.lineTo(x + w - 3, 700 - h + (kind % 2 ? 7 : -6));
    g.lineTo(x + w + 4, 700);
    g.fill();
    g.fillStyle = dark;
    // Few openings, too high and too narrow. No doors.
    for (let c = 0; c < [2, 1, 3, 1][kind]; c++) g.fillRect(x + 48 + c * 96, 700 - h + [62, 48, 70, 120][kind], 24, 58);
  }
  fog(g, 0, 380, SCENE_W, 330, calm ? 0 : world.time * 2, 0.5, mist);
  const road = g.createLinearGradient(0, 700, 0, 840);
  road.addColorStop(0, mix(wall, mist, 0.6));
  road.addColorStop(1, dark);
  g.fillStyle = road;
  g.fillRect(0, 700, SCENE_W, 200);

  const beat = Math.floor(world.time / 0.62) % 2 === 1;
  const jolt = calm ? 0 : (beat ? 2 : 0) + waver(world.time * 2.2) * 1.2;
  const [x, y] = [700, 772];
  // The case lies behind them. He sits beside it. The old man drives.
  figure(g, things.suitcase, x - 112, y - 78 - jolt, 1, 1.1);
  figure(g, painterShape('sit', false), x - 10, y - 80 - jolt, 1, 0.94);
  figure(g, oldManShape('sit'), x + 116, y - 118 - jolt, 1, 0.94);
  figure(g, things.cart, x, y - jolt);
  figure(g, beat ? things.horseB : things.horseA, x + 366, y + 2, 1, 1.16);
  for (const wx of [x - 108, x + 92]) {
    g.strokeStyle = dark;
    g.lineWidth = 7;
    g.beginPath();
    g.arc(wx, y - 44, 43, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI + t * 0.8;
      g.moveTo(wx - Math.cos(a) * 43, y - 44 - Math.sin(a) * 43);
      g.lineTo(wx + Math.cos(a) * 43, y - 44 + Math.sin(a) * 43);
    }
    g.stroke();
  }
  fog(g, 0, 690, SCENE_W, 130, calm ? 0 : world.time * 3 + 50, 0.34, mist);
  night(g);
}

/** Hands in pale water. The ink does not come off. It spreads. */
export function drawWash(g: Ctx, world: World, calm: boolean): void {
  const puzzle = world.puzzle instanceof WashPuzzle ? world.puzzle : null;
  const ink = puzzle?.ink ?? 0.12;
  const t = calm ? 0 : world.time;
  const water = g.createRadialGradient(800, 430, 80, 800, 450, 900);
  water.addColorStop(0, mix(mist, paper, 0.62));
  water.addColorStop(0.6, mix(wall, mist, 0.8));
  water.addColorStop(1, dark);
  g.fillStyle = water;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  g.strokeStyle = faint(dark, 0.22);
  for (let i = 0; i < 22; i++) {
    g.lineWidth = 1 + (i % 3);
    g.beginPath();
    for (let x = 0; x <= SCENE_W; x += 40) g.lineTo(x, 90 + i * 36 + Math.sin(x * 0.006 + i * 1.3 + t * 0.7) * 12);
    g.stroke();
  }
  // Clouds of ink, each with its own slow way out.
  const next = random(57);
  for (let i = 0; i < 46; i++) {
    const a = next() * Math.PI * 2;
    const far = (0.15 + next() * 0.85) * ink * 980;
    const r = 60 + ink * 330 * (0.4 + next() * 0.6);
    const x = 800 + (i % 2 ? 110 : -110) * (1 - ink) + Math.cos(a) * far + Math.sin(t * 0.3 + i) * 12;
    const y = 470 + Math.sin(a) * far * 0.6 + Math.cos(t * 0.26 + i) * 9;
    glow(g, x, y, r, dark, Math.min(1, 0.36 + ink * 0.7));
  }
  const dip = puzzle && puzzle.since < 1.1 ? Math.sin((puzzle.since / 1.1) * Math.PI) * 34 : 0;
  g.fillStyle = dark;
  for (const side of [-1, 1]) {
    g.save();
    g.translate(800 + side * (92 - dip * 1.6), 500 - dip);
    g.scale(side, 1);
    g.rotate(0.16);
    hand(g);
    g.restore();
  }
}

/** Seen from above, reaching away from us. Four fingers and a thumb, almost closed. */
function hand(g: Ctx): void {
  g.beginPath();
  g.moveTo(-34, 420);
  g.bezierCurveTo(-40, 260, -46, 120, -44, 40);
  g.bezierCurveTo(-46, -20, -40, -70, -33, -96);
  g.bezierCurveTo(-28, -106, -19, -104, -18, -92);
  g.lineTo(-14, -30);
  g.lineTo(-10, -118);
  g.bezierCurveTo(-7, -132, 5, -131, 7, -118);
  g.lineTo(10, -32);
  g.lineTo(17, -108);
  g.bezierCurveTo(21, -120, 32, -117, 32, -104);
  g.lineTo(30, -22);
  g.lineTo(40, -74);
  g.bezierCurveTo(45, -84, 54, -80, 53, -69);
  g.bezierCurveTo(52, -20, 56, 20, 50, 56);
  g.bezierCurveTo(48, 130, 44, 260, 48, 420);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(-42, 60);
  g.bezierCurveTo(-66, 34, -84, 2, -86, -24);
  g.bezierCurveTo(-84, -36, -72, -36, -68, -26);
  g.bezierCurveTo(-60, -6, -48, 6, -36, 16);
  g.fill();
}
