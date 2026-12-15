import { COLORS, SCENE_H, SCENE_W, WALK } from '../config';
import type { World } from '../engine/world';
import { HORIZON, PLACE, RiverPuzzle, seen } from '../puzzles/river';
import { GIRL_SCALE, OLD_MAN_SCALE, pictureShape } from '../scenes/picture';
import { FLOWER_AT, girlShape, owl, painterShape } from '../shapes/figures';
import { moved, type Shape } from '../shapes/geometry';
import { drawFlower, drawStream } from './picture';
import { faint, fog, glow, mix, pathOf, type Ctx } from './tools';

const { dark, fog: mist, paper } = COLORS;
const cypress: Shape = pictureShape('cypress').map((p) => moved(p, -451, -PLACE.y));
/** The border of the pen case. It appears as the parts come together. */
const FRAME = { x: 182, y: 262, w: 1236, h: 376 };

function shadow(g: Ctx, shape: Shape, x: number, y: number, scale: number): void {
  g.save();
  g.transform(scale, 0, 0.5 * scale, -0.42 * scale, x, y);
  g.fillStyle = faint(dark, 0.34);
  g.fill(pathOf(shape));
  g.restore();
}

function stand(g: Ctx, shape: Shape, x: number, y: number, scale: number, flip = 1): void {
  g.save();
  g.translate(x, y);
  g.scale(scale * flip, scale);
  g.fillStyle = dark;
  g.fill(pathOf(shape));
  g.restore();
}

/** Daylight, for once. Nothing moves except the water. */
export function drawRiver(g: Ctx, world: World, calm: boolean): void {
  const puzzle = world.puzzle instanceof RiverPuzzle ? world.puzzle : null;
  const t = calm ? 0 : world.time;
  const at = puzzle?.at ?? { x: 1210, y: 800 };
  const settled = puzzle?.settled ?? 0;

  const sky = g.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, mix(mist, paper, 0.5));
  sky.addColorStop(1, mix(mist, paper, 0.94));
  g.fillStyle = sky;
  g.fillRect(0, 0, SCENE_W, HORIZON + 1);
  const land = g.createLinearGradient(0, HORIZON, 0, SCENE_H);
  land.addColorStop(0, mix(mist, paper, 0.86));
  land.addColorStop(1, mix(mist, paper, 0.44));
  g.fillStyle = land;
  g.fillRect(0, HORIZON, SCENE_W, SCENE_H - HORIZON);
  fog(g, 0, HORIZON - 60, SCENE_W, 110, t * 0.6, 0.5, paper);

  const stream = seen('stream', at);
  g.save();
  g.translate(stream.x, HORIZON);
  g.scale(stream.scale, 1.26);
  g.translate(-850, -298);
  drawStream(g, t, calm);
  g.restore();

  const tree = seen('cypress', at);
  const girl = seen('girl', at);
  const self = { scale: OLD_MAN_SCALE * (1 + (at.y - PLACE.y) / 900), sits: settled > 1.4 };
  shadow(g, cypress, tree.x, tree.y, tree.scale);
  shadow(g, owl(self.sits ? 142 : 200, world.owlGlance), at.x, at.y, self.scale);

  const items = [
    { y: tree.y, draw: () => stand(g, cypress, tree.x, tree.y, tree.scale) },
    {
      y: girl.y,
      draw: () => {
        stand(g, girlShape(), girl.x, girl.y, girl.scale * GIRL_SCALE);
        const s = girl.scale * GIRL_SCALE;
        drawFlower(g, girl.x + FLOWER_AT[0] * s, girl.y + FLOWER_AT[1] * s, 9.5 * s);
      },
    },
    {
      y: at.y,
      draw: () => {
        const step = Math.floor(world.time / WALK.stride) % 2 === 1;
        const pose = self.sits ? 'sit' : puzzle?.walking ? 'walk' : 'stand';
        stand(g, painterShape(pose, step), at.x, at.y, self.scale, puzzle?.facing ?? -1);
      },
    },
  ];
  items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());

  const edge = settled > 0 ? 1 : (puzzle?.closeness ?? 0) ** 1.6 * 0.8;
  if (edge > 0.01) {
    g.strokeStyle = faint(dark, edge * 0.7);
    g.lineWidth = 2;
    g.strokeRect(FRAME.x, FRAME.y, FRAME.w, FRAME.h);
  }
  // The land closes around him, until it is only as large as a pen case.
  const close = Math.min(1, Math.max(0, (settled - 1.8) / 2));
  if (close > 0) {
    g.fillStyle = faint(dark, close);
    g.beginPath();
    g.rect(0, 0, SCENE_W, SCENE_H);
    g.rect(FRAME.x, FRAME.y, FRAME.w, FRAME.h);
    g.fill('evenodd');
  }
  if (settled === 0) glow(g, 800, 120, 700, paper, 0.16);
}
