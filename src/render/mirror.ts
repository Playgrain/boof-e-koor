import { COLORS, LAUGH_SECONDS, SCENE_H, SCENE_W } from '../config';
import type { World } from '../engine/world';
import { MIRROR, MirrorPuzzle } from '../puzzles/mirror';
import { pictureShape } from '../scenes/picture';
import { facingShape, oldManShape, owl, things } from '../shapes/figures';
import { moved, type Shape } from '../shapes/geometry';
import { flame } from './corridor';
import { faint, fog, glow, mix, pathOf, waver, type Ctx } from './tools';

const { dark, wall, fog: mist, paper } = COLORS;
const smooth = (a: number, b: number, v: number): number => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** One lamp, one mirror. No face, only how he holds himself. */
export function drawMirror(g: Ctx, world: World, calm: boolean): void {
  const puzzle = world.puzzle instanceof MirrorPuzzle ? world.puzzle : null;
  const t = calm ? 0 : world.time;
  const flicker = 1 + waver(t) * 0.04;
  const light = puzzle?.light ?? 0.04;
  const lamp = puzzle?.lamp ?? { x: 210, y: 820 };
  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  glow(g, lamp.x, 600, 720, mist, 0.5 * flicker);

  const { x, top, bottom, w } = MIRROR;
  g.fillStyle = dark;
  g.fillRect(x - w / 2 - 18, top - 18, w + 36, bottom - top + 36);
  g.strokeStyle = mix(wall, paper, 0.16 + light * 0.3);
  g.lineWidth = 2;
  g.strokeRect(x - w / 2 - 18, top - 18, w + 36, bottom - top + 36);
  g.save();
  g.beginPath();
  g.rect(x - w / 2, top, w, bottom - top);
  g.clip();
  const glass = g.createRadialGradient(x, 420, 20, x, 400, 420);
  glass.addColorStop(0, mix(mix(dark, wall, 0.7), mix(mist, paper, 0.4), light * flicker));
  glass.addColorStop(1, mix(mix(dark, wall, 0.4), mist, light * 0.6));
  g.fillStyle = glass;
  g.fillRect(x - w / 2, top, w, bottom - top);

  const old = smooth(0.42, 0.72, light);
  const put = (shape: Shape, scale: number, alpha: number, dy = 0): void => {
    if (alpha <= 0) return;
    g.save();
    g.translate(x, bottom + 14 + dy);
    g.scale(scale, scale);
    g.fillStyle = faint(dark, alpha);
    g.fill(pathOf(shape));
    g.restore();
  };
  put(owl(142), 3.5, old * 0.34, -6);
  put(facingShape, 2.15, 1 - old);
  const shakes = world.picture.beat === 'laugh' && world.picture.since < LAUGH_SECONDS;
  put(oldManShape('laugh'), 2.7, old, shakes && Math.sin(world.time * 30) > 0 ? -2 : 0);
  // Old glass
  g.strokeStyle = faint(paper, 0.07);
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x - 60, top);
  g.lineTo(x - w / 2, top + 150);
  g.moveTo(x + w / 2, bottom - 190);
  g.lineTo(x + 70, bottom);
  g.stroke();
  g.restore();

  flame(g, lamp.x, lamp.y, t, flicker);
}

const cypress: Shape = pictureShape('cypress').map((p) => moved(p, -451, -606));

/** From the door: fog, and someone who is already going. */
export function drawLeaving(g: Ctx, world: World, calm: boolean): void {
  const age = world.viewAge;
  const t = calm ? 0 : world.time;
  g.fillStyle = mix(wall, mist, 0.9);
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  const sky = g.createLinearGradient(0, 60, 0, 600);
  sky.addColorStop(0, mix(wall, mist, 0.7));
  sky.addColorStop(1, mix(mist, paper, 0.42));
  g.fillStyle = sky;
  g.fillRect(0, 0, SCENE_W, 600);
  const land = g.createLinearGradient(0, 590, 0, SCENE_H);
  land.addColorStop(0, mix(mist, paper, 0.3));
  land.addColorStop(1, mix(wall, mist, 0.5));
  g.fillStyle = land;
  g.fillRect(0, 590, SCENE_W, SCENE_H);

  const put = (shape: Shape, x: number, y: number, scale: number, color: string): void => {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.fillStyle = color;
    g.fill(pathOf(shape));
    g.restore();
  };
  put(cypress, 690, 612, 0.62, mix(mist, dark, 0.3));
  // He walks away, and is smaller and paler every time one looks.
  const way = Math.min(1, age / 17);
  const step = Math.floor(age / 0.36) % 2 === 1;
  const scale = 1 - way * 0.5;
  const [x, y] = [760 + way * 210, 700 - way * 74];
  const tone = mix(dark, mist, way * 0.8);
  g.save();
  g.transform(scale, 0, -0.4 * scale, -0.16 * scale, x, y);
  g.fillStyle = faint(dark, 0.3 * (1 - way));
  g.fill(pathOf(owl(142)));
  g.restore();
  put(oldManShape('walk', step), x, y, scale, tone);
  put(things.jar, x - 22 * scale, y - 58 * scale, 0.52 * scale, mix(tone, paper, 0.16));
  fog(g, 0, 480, SCENE_W, 260, t * 1.6 + 20, 0.35 + way * 0.25, mix(mist, paper, 0.4));

  // The door is a little too narrow.
  g.fillStyle = dark;
  g.fillRect(0, 0, 560, SCENE_H);
  g.fillRect(1050, 0, SCENE_W, SCENE_H);
  g.fillRect(0, 0, SCENE_W, 70);
}
