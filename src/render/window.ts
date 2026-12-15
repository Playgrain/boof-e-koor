import { COLORS, SCENE_H, SCENE_W } from '../config';
import type { World } from '../engine/world';
import { SLOTS, WindowsPuzzle, type Good } from '../puzzles/windows';
import { oldManShape, owl, paperThings, things } from '../shapes/figures';
import type { Shape } from '../shapes/geometry';
import { HER, drawEyes } from './eyes';
import { faint, fog, mix, pathOf, type Ctx } from './tools';

const { dark, wall, fog: mist, paper } = COLORS;
const FRAME = { left: 350, right: 1250, top: 90, bottom: 790 };
const STREET = 640;

function put(g: Ctx, shape: Shape, x: number, y: number, scale = 1, color: string = dark, flip = 1): void {
  g.save();
  g.translate(x, y);
  g.scale(scale * flip, scale);
  g.fillStyle = color;
  g.fill(pathOf(shape));
  g.restore();
}

const sizes: Record<Exclude<Good, 'drawing'>, { shape: Shape; size: number }> = {
  stool: { shape: things.stool, size: 0.85 },
  flask: { shape: things.flask, size: 1.2 },
  knife: { shape: things.knife, size: 2.1 },
  jar: { shape: things.jar, size: 1.1 },
};

function drawGood(g: Ctx, good: Good, x: number, y: number): void {
  if (good !== 'drawing') {
    put(g, sizes[good].shape, x, y, sizes[good].size);
    return;
  }
  g.fillStyle = mix(mist, paper, 0.85);
  g.fillRect(x - 66, y - 62, 132, 62);
  drawEyes(g, x, y - 30, 0.25, HER, { parts: 3, open: 1, alive: false, ink: 0.85 });
}

export function drawWindow(g: Ctx, world: World, calm: boolean): void {
  const puzzle = world.puzzle instanceof WindowsPuzzle ? world.puzzle : null;
  const t = calm ? 0 : world.time;
  const side = puzzle?.side ?? 'butcher';
  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, SCENE_H);

  // The other window, at the edge of sight
  const x = side === 'butcher' ? 1420 : 60;
  const pale = g.createLinearGradient(x, 0, x + 120, 0);
  pale.addColorStop(0, faint(mist, side === 'butcher' ? 0.75 : 0.05));
  pale.addColorStop(1, faint(mist, side === 'butcher' ? 0.05 : 0.75));
  g.fillStyle = pale;
  g.fillRect(x, FRAME.top + 30, 120, FRAME.bottom - FRAME.top - 60);

  g.save();
  g.beginPath();
  g.rect(FRAME.left, FRAME.top, FRAME.right - FRAME.left, FRAME.bottom - FRAME.top);
  g.clip();
  const house = g.createLinearGradient(0, FRAME.top, 0, STREET);
  house.addColorStop(0, mix(mist, paper, 0.3));
  house.addColorStop(1, mix(mist, paper, 0.14));
  g.fillStyle = house;
  g.fillRect(0, 0, SCENE_W, STREET);
  const street = g.createLinearGradient(0, STREET, 0, FRAME.bottom);
  street.addColorStop(0, mix(wall, mist, 0.8));
  street.addColorStop(1, mix(dark, wall, 0.9));
  g.fillStyle = street;
  g.fillRect(0, STREET, SCENE_W, SCENE_H);
  if (side === 'butcher') drawButcher(g, puzzle?.looks ?? 0);
  else drawSeller(g, puzzle);
  fog(g, FRAME.left, STREET - 60, FRAME.right - FRAME.left, 150, t, 0.3, mist);
  g.restore();

  // Bars, so that nobody can lean out
  g.fillStyle = dark;
  g.fillRect(FRAME.left, 318, FRAME.right - FRAME.left, 10);
  g.fillRect(586, FRAME.top, 9, FRAME.bottom - FRAME.top);
  g.strokeStyle = mix(dark, mist, 0.7);
  g.lineWidth = 3;
  g.strokeRect(FRAME.left - 12, FRAME.top - 12, FRAME.right - FRAME.left + 24, FRAME.bottom - FRAME.top + 24);

  // Turning the head takes a moment.
  const turn = Math.max(0, 1 - (puzzle?.since ?? 9) / 0.5);
  if (turn > 0) {
    g.fillStyle = faint(dark, turn);
    g.fillRect(0, 0, SCENE_W, SCENE_H);
  }
}

/** After every look, one more thing hangs there, wrapped in cloth. */
function drawButcher(g: Ctx, looks: number): void {
  g.fillStyle = mix(dark, wall, 0.45);
  g.fillRect(650, 250, 520, STREET - 250);
  g.fillStyle = dark;
  g.fillRect(630, 236, 560, 16);
  g.fillRect(660, 300, 500, 5);
  for (let i = 0; i < Math.min(5, 1 + looks); i++) put(g, paperThings.bundle, 705 + i * 66, 304, 1, mix(wall, mist, 0.75));
  put(g, paperThings.butcher, 1080, STREET + 4, 1.25);
  g.fillStyle = dark;
  g.fillRect(890, STREET - 74, 130, 14);
  g.fillRect(902, STREET - 60, 106, 64);
}

function drawSeller(g: Ctx, puzzle: WindowsPuzzle | null): void {
  const looking = (puzzle?.end ?? 0) > 0.7;
  g.save();
  g.globalAlpha = 0.4;
  put(g, owl(142), 500, STREET + 6, 1.9, dark);
  g.restore();
  put(g, oldManShape(looking ? 'laugh' : 'sit'), 480, STREET + 56, 1.35);
  g.fillStyle = mix(wall, mist, 0.35);
  g.beginPath();
  g.moveTo(600, STREET + 36);
  g.lineTo(1200, STREET + 30);
  g.lineTo(1236, STREET + 116);
  g.lineTo(574, STREET + 122);
  g.fill();
  puzzle?.goods.forEach((good, i) => {
    if (good) drawGood(g, good, SLOTS[i], STREET + 88);
  });
}
