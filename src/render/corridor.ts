import { COLORS, LAUGH_SECONDS, SCENE_H, SCENE_W, WALK, WALL_BASE_Y } from '../config';
import type { World } from '../engine/world';
import { floorY, project } from '../light/projection';
import { CLOAK, DOOR, DisguisePuzzle, HERE, LAMP_DEPTH, SCARF, STAIN } from '../puzzles/disguise';
import { cloakedShape, disguise, guestShape, oldManShape, owl, painterShape, things } from '../shapes/figures';
import type { Shape } from '../shapes/geometry';
import { cast } from './play';
import { faint, glow, mix, pathOf, waver, type Ctx } from './tools';

const { dark, wall, fog: mist, paper } = COLORS;

function lit(g: Ctx, shape: Shape, x: number, y: number, flip: number, lampX: number): void {
  for (const [dx, color] of [[Math.sign(lampX - x) * 1.9, mix(wall, paper, 0.5)], [0, dark]] as const) {
    g.save();
    g.translate(x + dx, y);
    g.scale(flip, 1);
    g.fillStyle = color;
    g.fill(pathOf(shape));
    g.restore();
  }
}

/** The wall with the other door. */
export function drawCorridor(g: Ctx, world: World, plaster: HTMLCanvasElement, calm: boolean): void {
  const puzzle = world.puzzle instanceof DisguisePuzzle ? world.puzzle : null;
  const t = calm ? 0 : world.time;
  const { painter } = world.actors;
  const dressed = !!world.story.flags.dressed;
  const flicker = 1 + waver(t) * 0.04;
  // Once he is dressed the lamp stays where it fitted.
  const lampX = puzzle?.lampX ?? (dressed ? lampAtDoor : DOOR.x);

  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  const light = g.createRadialGradient(lampX, 560, 0, lampX, 520, 1000);
  light.addColorStop(0, mix(mist, paper, 0.2 * flicker));
  light.addColorStop(0.3, mix(wall, mist, 0.9));
  light.addColorStop(1, mix(dark, wall, 0.35));
  g.fillStyle = light;
  g.fillRect(0, 0, SCENE_W, WALL_BASE_Y);
  g.globalAlpha = 0.8;
  g.drawImage(plaster, 0, 0, SCENE_W, WALL_BASE_Y);
  g.globalAlpha = 1;

  drawDoor(g, world.props.door.open);
  if (!dressed) stain(g, puzzle?.closeness ?? 0);

  // What hangs on the wall
  g.fillStyle = dark;
  g.fillRect(372, 318, 232, 7);
  if (!dressed && !puzzle?.cloak) hang(g, disguise.cloak, CLOAK.x, 322);
  if (!dressed && !puzzle?.scarf) hang(g, disguise.scarf, SCARF.x, 322);

  const shade = project({ x: lampX, depth: LAMP_DEPTH }, painter);
  const height = puzzle && !dressed ? puzzle.height : dressed ? 142 : 200;
  const wide = puzzle && !dressed ? puzzle.wide : dressed ? 1 : 0.74;
  g.save();
  g.beginPath();
  g.rect(0, 0, SCENE_W, WALL_BASE_Y);
  g.clip();
  // It fits now. It does not leave the door any more, wherever he stands.
  cast(g, owl(height, dressed ? 0 : world.owlGlance), dressed ? DOOR.x : shade.x, WALL_BASE_Y + 2, shade.scale, waver(t * 0.7, 3) * 1.4, wide);
  g.restore();

  g.fillStyle = dark;
  g.fillRect(0, WALL_BASE_Y, SCENE_W, SCENE_H);
  g.save();
  g.translate(lampX, floorY(LAMP_DEPTH));
  g.scale(1, 0.2);
  glow(g, 0, 0, 760, mix(mist, paper, 0.3), 0.8 * flicker);
  g.restore();

  const step = Math.floor(world.time / WALK.stride) % 2 === 1;
  const laughs = world.picture.beat === 'laugh' && world.picture.since < LAUGH_SECONDS;
  const shape = dressed || puzzle?.bent ? oldManShape(laughs ? 'laugh' : painter.pose, step)
    : puzzle?.cloak ? cloakedShape(puzzle.scarf) : puzzle?.scarf ? [...painterShape('stand', false), ...disguise.worn] : painterShape(painter.pose, step);
  lit(g, shape, painter.x, floorY(painter.depth), painter.facing, lampX);
  flame(g, lampX, floorY(LAMP_DEPTH), t, flicker);

  const sides = g.createLinearGradient(0, 0, SCENE_W, 0);
  sides.addColorStop(0, dark);
  sides.addColorStop(0.14, faint(dark, 0));
  sides.addColorStop(0.86, faint(dark, 0));
  sides.addColorStop(1, dark);
  g.fillStyle = sides;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
}
const lampAtDoor = (HERE.x * STAIN.scale - DOOR.x) / (STAIN.scale - 1);

function hang(g: Ctx, shape: Shape, x: number, y: number): void {
  g.save();
  g.translate(x, y);
  g.fillStyle = mix(wall, paper, 0.2);
  g.fill(pathOf(shape));
  g.translate(2, 2);
  g.fillStyle = mix(dark, wall, 0.2);
  g.fill(pathOf(shape));
  g.restore();
}

export function flame(g: Ctx, x: number, y: number, t: number, flicker: number): void {
  glow(g, x, y - 48, 180, paper, 0.42 * flicker);
  g.save();
  g.translate(x, y);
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

function drawDoor(g: Ctx, open: number): void {
  const [left, top] = [DOOR.x - DOOR.w / 2, WALL_BASE_Y - DOOR.h];
  g.fillStyle = dark;
  g.fillRect(left - 14, top - 14, DOOR.w + 28, DOOR.h + 14);
  g.fillStyle = mix(wall, paper, 0.5);
  g.fillRect(left, top, DOOR.w, DOOR.h);
  // It has never been closed completely.
  const leaf = (DOOR.w - 9) * (1 - open * 0.5);
  g.fillStyle = mix(wall, mist, 0.45);
  g.fillRect(left, top, leaf, DOOR.h);
  g.strokeStyle = faint(dark, 0.8);
  g.lineWidth = 2;
  for (let i = 1; i < 5; i++) {
    g.beginPath();
    g.moveTo(left + (leaf * i) / 5, top);
    g.lineTo(left + (leaf * i) / 5, WALL_BASE_Y);
    g.stroke();
  }
  glow(g, left + leaf + 4, WALL_BASE_Y - 180, 200, paper, 0.16 + open * 0.2);
}

/** Many hands, or one shadow, have made the wood dark. */
function stain(g: Ctx, closeness: number): void {
  const shape = owl(STAIN.height);
  const blur = 12 * (1 - closeness) ** 1.4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.save();
    g.translate(DOOR.x + Math.cos(a) * blur, WALL_BASE_Y + Math.sin(a) * blur * 0.8);
    g.scale(STAIN.scale, STAIN.scale);
    g.fillStyle = faint(dark, 0.07 + closeness * 0.06);
    g.fill(pathOf(shape));
    g.restore();
  }
  g.save();
  g.translate(DOOR.x, WALL_BASE_Y);
  g.scale(STAIN.scale, STAIN.scale);
  g.strokeStyle = faint(paper, 0.07 + closeness * 0.2);
  g.lineWidth = 0.9;
  g.stroke(pathOf(shape));
  g.restore();
}

/** What can be seen through the gap: a tired woman, a lamp, and a chair against the door. */
export function drawGap(g: Ctx, world: World, calm: boolean): void {
  const t = calm ? 0 : world.time;
  const flicker = 1 + waver(t) * 0.04;
  const [left, right] = [560, 1010];
  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  g.save();
  g.beginPath();
  g.rect(left, 0, right - left, SCENE_H);
  g.clip();
  const light = g.createRadialGradient(890, 560, 0, 890, 520, 700);
  light.addColorStop(0, mix(mist, paper, 0.66 * flicker));
  light.addColorStop(0.5, mix(mist, paper, 0.16));
  light.addColorStop(1, mix(dark, wall, 0.8));
  g.fillStyle = light;
  g.fillRect(left, 0, right - left, 640);
  g.fillStyle = mix(dark, wall, 0.7);
  g.fillRect(left, 640, right - left, 300);
  g.save();
  g.translate(890, 700);
  g.scale(1, 0.24);
  glow(g, 0, 0, 420, paper, 0.4 * flicker);
  g.restore();
  // She has a shadow, like anyone else.
  cast(g, guestShape('sit'), 700, 642, 2.3, waver(t * 0.7, 3) * 1.4);
  lit(g, guestShape('sit'), 780, 704, 1, 890);
  flame(g, 900, 716, t, flicker);
  // Its back is under the handle. It is very near, so it is only dark.
  g.fillStyle = dark;
  g.fillRect(586, 470, 13, 430);
  g.fillRect(672, 470, 13, 430);
  for (const y of [488, 556, 640]) g.fillRect(586, y, 99, 15);
  g.fillRect(578, 716, 190, 18);
  g.fillRect(752, 730, 13, 170);
  g.restore();
  for (const [x, w] of [[left, 46], [right, -46]]) {
    const soft = g.createLinearGradient(x, 0, x + w, 0);
    soft.addColorStop(0, dark);
    soft.addColorStop(1, faint(dark, 0));
    g.fillStyle = soft;
    g.fillRect(Math.min(x, x + w), 0, 46, SCENE_H);
  }
}
