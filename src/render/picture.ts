import { COLORS, LAUGH_BURSTS, LAUGH_SECONDS, SCENE_H, SCENE_W } from '../config';
import type { World } from '../engine/world';
import {
  GIRL_AT, GIRL_SCALE, GROUND_Y, OLD_MAN_AT, OLD_MAN_SCALE, STROKES, oldManShift, pictureShape, strokeTrack,
} from '../scenes/picture';
import { FLOWER_AT, girlShape, oldManShape, owl } from '../shapes/figures';
import { outline, random, type Knot, type Shape } from '../shapes/geometry';
import { pointAt } from '../puzzles/trace';
import { faint, fog, glow, pathOf, mix, waver, type Ctx } from './tools';

const { dark, wall, fog: mist, paper, flower } = COLORS;

/** A morning glory: the only thing in the world with a color. */
export function drawFlower(g: Ctx, x: number, y: number, r: number): void {
  g.fillStyle = flower;
  g.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const d = r * (1 + 0.14 * Math.cos(a * 5));
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.86);
  }
  g.fill();
  g.strokeStyle = mix(flower, paper, 0.6);
  g.lineWidth = Math.max(0.8, r * 0.09);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.65);
    g.stroke();
  }
}

/** The land rises to here behind the figures. */
const HORIZON_Y = 312;

const lid: Shape = [
  outline([[200, 238, 1], [500, 236, 1], [800, 235, 1], [1100, 236, 1], [1400, 238, 1], [1428, 246, 1], [1446, 270, 1], [1454, 350, 1], [1456, 450, 1], [1454, 550, 1], [1446, 630, 1], [1428, 654, 1], [1400, 662, 1], [1100, 664, 1], [800, 665, 1], [500, 664, 1], [200, 662, 1], [172, 654, 1], [154, 630, 1], [146, 550, 1], [144, 450, 1], [146, 350, 1], [154, 270, 1], [172, 246, 1]], 201, 1),
];

/** The stream is drawn as water: pale, with a few long lines. */
export function drawStream(g: Ctx, t: number, still: boolean): void {
  const path = pathOf(pictureShape('stream'));
  g.save();
  g.clip(path);
  g.fillStyle = faint(mist, 0.55);
  g.fill(path);
  g.strokeStyle = faint(dark, 0.85);
  for (let k = -5; k <= 5; k++) {
    g.lineWidth = 1.2 + ((k + 5) % 3) * 0.9;
    g.beginPath();
    for (let y = 290; y <= 790; y += 8) {
      const bend = strokeBend(y);
      const spread = 0.35 + ((y - 290) / 350) * 0.75;
      const move = still ? 0 : Math.sin(y * 0.05 - t * 1.6 + k) * 3;
      g.lineTo(bend + k * 13 * spread + move + Math.sin(y * 0.045 + k * 1.7) * 3, y);
    }
    g.stroke();
  }
  g.restore();
}
const strokeBend = (y: number): number => {
  const { points } = strokeTrack(1, 0);
  const near = points.find((p) => p[1] >= y) ?? points[points.length - 1];
  return near[0] + 4;
};

/** The pen case on the table, seen from above, while he draws. */
export function drawCase(g: Ctx, world: World, empty = false): void {
  const t = world.time;
  const light = 1 + waver(t) * 0.03;
  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  glow(g, 800, 470, 980, wall, 0.95 * light);

  const path = pathOf(lid);
  g.save();
  g.translate(14, 20);
  g.fillStyle = faint(dark, 0.8);
  g.fill(path);
  g.restore();
  const shine = g.createRadialGradient(700, 400, 60, 760, 430, 860);
  shine.addColorStop(0, mix(wall, paper, 0.97 * light));
  shine.addColorStop(0.55, mix(wall, paper, 0.8 * light));
  shine.addColorStop(1, mix(wall, paper, 0.3));
  g.fillStyle = shine;
  g.fill(path);
  g.strokeStyle = faint(dark, 0.55);
  g.lineWidth = 1.4;
  g.strokeRect(182, 262, 1236, 376);

  const trace = world.trace;
  const round = trace?.round ?? lastRound;
  lastRound = round;
  const reached = empty ? -1 : trace ? trace.stroke : STROKES.length;
  g.save();
  g.beginPath();
  g.rect(184, 264, 1232, 372);
  g.clip();
  // The far edge of the land, where the water comes from.
  g.strokeStyle = faint(dark, 0.4);
  g.lineWidth = 1.3;
  g.beginPath();
  for (let x = 184; x <= 1416; x += 14) g.lineTo(x, HORIZON_Y + Math.sin(x * 0.013) * 3);
  g.stroke();
  STROKES.forEach((stroke, i) => {
    if (i > reached) return;
    const shape = pictureShape(stroke.id, round);
    g.save();
    if (i === reached && trace) {
      // The brush uncovers the shape along the line.
      const brush = brushMask(i, round, trace.progress, stroke.brush);
      if (!brush) {
        g.restore();
        return;
      }
      g.clip(brush);
    }
    if (stroke.id === 'stream') drawStream(g, 0, true);
    else {
      g.fillStyle = dark;
      g.fill(pathOf(shape));
    }
    g.restore();
    if (stroke.id === 'girl' && i < reached) {
      drawFlower(g, GIRL_AT[0] + FLOWER_AT[0] * GIRL_SCALE, GIRL_AT[1] + FLOWER_AT[1] * GIRL_SCALE, 11);
    }
  });
  g.restore();

  if (trace && trace.stroke < STROKES.length && trace.runsOnAfter > 0) drawGuide(g, world, t);
}
let lastRound = 0;

function brushMask(index: number, round: number, progress: number, width: number): Path2D | null {
  if (progress <= 0) return null;
  const track = strokeTrack(index, round);
  const mask = new Path2D();
  const r = width / 2;
  for (let d = 0; d <= progress; d += 7) {
    const [x, y] = pointAt(track, d);
    mask.moveTo(x + r, y);
    mask.arc(x, y, r, 0, Math.PI * 2);
  }
  return mask;
}

function drawGuide(g: Ctx, world: World, t: number): void {
  const trace = world.trace!;
  const track = strokeTrack(trace.stroke, trace.round);
  g.lineCap = 'round';
  g.strokeStyle = faint(mist, 0.75);
  g.lineWidth = 2.4;
  g.setLineDash([2, 11]);
  g.beginPath();
  for (let d = trace.progress; d < track.length; d += 6) g.lineTo(...pointAt(track, d));
  g.stroke();
  g.setLineDash([]);
  const [x, y] = pointAt(track, trace.progress);
  g.fillStyle = dark;
  g.beginPath();
  g.arc(x, y, 6.5 + Math.sin(t * 3) * 1.2, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = faint(dark, 0.45);
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(x, y, 17 + Math.sin(t * 3) * 2, 0, Math.PI * 2);
  g.stroke();
}

const hole: Shape = (() => {
  const next = random(31);
  const knots: Knot[] = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = 1 + (next() - 0.5) * 0.045;
    knots.push([800 + Math.cos(a) * 480 * r, 440 + Math.sin(a) * 305 * r]);
  }
  return [outline(knots, 32, 2.4)];
})();

/** What he sees through the wall: his own picture, with air in it. */
export function drawOpening(g: Ctx, world: World, calm: boolean): void {
  const { beat, since, flow: t } = world.picture;
  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  glow(g, 800, 440, 700, wall, 0.5);
  g.save();
  g.clip(pathOf(hole));

  const sky = g.createLinearGradient(0, 110, 0, HORIZON_Y);
  sky.addColorStop(0, mix(mist, paper, 0.12));
  sky.addColorStop(1, mix(mist, paper, 0.82));
  g.fillStyle = sky;
  g.fillRect(250, 100, 1100, HORIZON_Y - 98);
  const land = g.createLinearGradient(0, HORIZON_Y, 0, 760);
  land.addColorStop(0, mix(mist, paper, 0.8));
  land.addColorStop(0.45, mix(mist, paper, 0.46));
  land.addColorStop(1, mix(wall, mist, 0.6));
  g.fillStyle = land;
  g.fillRect(250, HORIZON_Y, 1100, 500);
  fog(g, 250, 250, 1100, 120, calm ? 0 : t, 0.4, paper);

  // Long shadows toward us. The tree has one. He has one. She does not.
  const cast = (x: number, shape: Shape, scale: number): void => {
    g.save();
    g.translate(x, GROUND_Y);
    g.transform(1, 0, 0.5, -0.62, 0, 0);
    g.scale(scale, scale);
    g.fillStyle = faint(dark, 0.5);
    g.fill(pathOf(shape));
    g.restore();
  };
  g.save();
  g.translate(0, GROUND_Y);
  g.transform(1, 0, 0.5, -0.45, 0, 0);
  g.translate(0, -GROUND_Y);
  g.fillStyle = faint(dark, 0.42);
  g.fill(pathOf(pictureShape('cypress')));
  g.restore();
  const manX = OLD_MAN_AT[0] + oldManShift(3);
  cast(manX, owl(142), OLD_MAN_SCALE);

  g.save();
  g.translate(calm ? 0 : Math.sin(t * 0.5) * 1.5, 0);
  g.fillStyle = dark;
  g.fill(pathOf(pictureShape('cypress')));
  g.restore();
  drawStream(g, t, calm);

  const burst = beat === 'laugh' ? LAUGH_BURSTS.filter((b) => b <= since).length : 0;
  const up = beat === 'laugh' && burst > 0 && since - LAUGH_BURSTS[burst - 1] < 0.12;
  g.save();
  g.translate(manX, GROUND_Y - (up ? 3 : 0));
  g.scale(OLD_MAN_SCALE, OLD_MAN_SCALE);
  g.fillStyle = dark;
  g.fill(pathOf(oldManShape(beat === 'laugh' && since < LAUGH_SECONDS ? 'laugh' : 'sit')));
  g.restore();

  // She leans in two held poses, like a paper figure.
  const lean = beat === 'still' ? 0 : beat === 'offer' && since < 1.6 ? 0.035 : 0.07;
  g.save();
  g.translate(GIRL_AT[0] + 10, GIRL_AT[1]);
  g.rotate(-lean);
  g.scale(GIRL_SCALE, GIRL_SCALE);
  g.fillStyle = dark;
  g.fill(pathOf(girlShape()));
  if (beat === 'look' || beat === 'stop' || beat === 'laugh') {
    g.fillStyle = flower;
    for (const x of [-9.5, -1.5]) {
      g.beginPath();
      g.ellipse(x, -173, 2.9, 1.7, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  drawFlower(g, FLOWER_AT[0], FLOWER_AT[1], 9.5);
  g.restore();

  fog(g, 250, 560, 1100, 170, calm ? 0 : t + 40, 0.2, paper);
  // The thickness of the wall.
  const edge = g.createRadialGradient(800, 440, 250, 800, 440, 500);
  edge.addColorStop(0, faint(dark, 0));
  edge.addColorStop(0.6, faint(dark, 0.25));
  edge.addColorStop(1, faint(dark, 1));
  g.fillStyle = edge;
  g.fillRect(250, 100, 1100, 720);
  g.restore();
}
