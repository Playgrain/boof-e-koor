import { COLORS, SCENE_H, SCENE_W, WALK } from '../config';
import type { World } from '../engine/world';
import { floorY } from '../light/projection';
import { LOOPS, MOONS, TREES, wrongShadow } from '../puzzles/road';
import { pictureShape } from '../scenes/picture';
import { HOUSE } from '../scenes/search';
import { guestShape, owl, painterShape } from '../shapes/figures';
import { moved, random, type Shape } from '../shapes/geometry';
import { drawStream } from './picture';
import { faint, fog, glow, mix, pathOf, type Ctx } from './tools';

const { dark, wall, fog: mist, paper } = COLORS;
export const HORIZON = 560;
const TREE_BASE = 704;

/** The tree of the pen case, standing on its own root. */
const tree: Shape = pictureShape('cypress').map((p) => moved(p, -451, -610));

/** A shadow lying on the ground. `toward` is true for the one that is wrong. */
function groundShadow(g: Ctx, shape: Shape, x: number, y: number, scale: number, moon: number, toward: boolean, alpha: number): void {
  const away = x - moon;
  const lean = Math.sign(away) * (0.6 + Math.abs(away) / 1500);
  g.save();
  // Toward us and away from the moon, or the other way round.
  g.transform(scale, 0, (toward ? lean : -lean) * scale, (toward ? 0.4 : -0.46) * scale, x, y);
  g.fillStyle = faint(dark, alpha);
  g.fill(pathOf(shape));
  g.restore();
}

export function drawRoad(g: Ctx, world: World, calm: boolean): void {
  const { story, actors } = world;
  const t = calm ? 0 : world.time;
  const home = !!story.flags.roadDone;
  const { road } = story;
  const moon = home ? 330 : MOONS[Math.min(road.loop, LOOPS - 1)];

  const sky = g.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, mix(dark, wall, 0.35));
  sky.addColorStop(0.6, mix(wall, mist, 0.35));
  sky.addColorStop(1, mix(wall, mist, 0.95));
  g.fillStyle = sky;
  g.fillRect(0, 0, SCENE_W, HORIZON + 1);
  glow(g, moon, 285, 560, paper, 0.3);
  g.fillStyle = mix(mist, paper, 0.72);
  g.beginPath();
  g.arc(moon, 285, 31, 0, Math.PI * 2);
  g.fill();

  const ground = g.createLinearGradient(0, HORIZON, 0, 860);
  ground.addColorStop(0, mix(mist, paper, 0.16));
  ground.addColorStop(0.45, mix(wall, mist, 0.75));
  ground.addColorStop(1, dark);
  g.fillStyle = ground;
  g.fillRect(0, HORIZON, SCENE_W, SCENE_H - HORIZON);
  g.save();
  g.translate(moon, HORIZON + 40);
  g.scale(1, 0.24);
  glow(g, 0, 0, 640, paper, 0.3);
  g.restore();
  g.fillStyle = faint(paper, 0.07);
  g.fillRect(0, 722, SCENE_W, 34);

  // The stream is never in the same place.
  const at = home ? 640 : [150, 1500, 690][road.loop] ?? 150;
  g.save();
  g.translate(at - 850 * 0.62, HORIZON - 298 * 0.76);
  g.scale(0.62, 0.76);
  drawStream(g, t, calm);
  g.restore();

  const wrong = wrongShadow(road);
  const size = (i: number): number => 0.98 + ((road.walks * 7 + i * 5) % 4) * 0.07;
  if (!home) {
    TREES.forEach((x, i) => groundShadow(g, tree, x, TREE_BASE - 2, size(i), moon, i === wrong, 0.62));
    fog(g, 0, HORIZON - 70, SCENE_W, 110, t, 0.4, mist);
    TREES.forEach((x, i) => {
      g.save();
      g.translate(x, TREE_BASE);
      g.scale(size(i) * (i % 2 ? -1 : 1), size(i));
      g.fillStyle = mix(dark, wall, 0.12);
      g.fill(pathOf(tree));
      g.restore();
    });
  } else {
    groundShadow(g, tree, 470, TREE_BASE, 0.94, moon, false, 0.5);
    g.save();
    g.translate(470, TREE_BASE);
    g.scale(0.94, 0.94);
    g.fillStyle = mix(dark, wall, 0.12);
    g.fill(pathOf(tree));
    g.restore();
    drawHouse(g);
  }

  footprints(g, Math.min(5, road.walks + (story.flags.again ? 2 : 0)));

  const { painter, girl } = actors;
  const y = floorY(painter.depth) + 14;
  if (girl.visible) {
    // Nothing lies on the ground behind her.
    g.save();
    g.translate(girl.x, y - 8);
    g.scale(girl.facing === 1 ? -1 : 1, 1);
    g.fillStyle = dark;
    g.fill(pathOf(guestShape(girl.pose)));
    g.restore();
  }
  groundShadow(g, owl(200, world.owlGlance), painter.x, y - 2, 1, moon, false, 0.6);
  g.save();
  g.translate(painter.x, y);
  g.scale(painter.facing, 1);
  g.fillStyle = dark;
  g.fill(pathOf(painterShape(painter.pose, Math.floor(world.time / WALK.stride) % 2 === 1)));
  g.restore();

  fog(g, 0, 640, SCENE_W, 150, t * 1.4 + 60, 0.34, mist);
  const near = g.createLinearGradient(0, 770, 0, 862);
  near.addColorStop(0, faint(dark, 0));
  near.addColorStop(1, dark);
  g.fillStyle = near;
  g.fillRect(0, 770, SCENE_W, SCENE_H - 770);
  const sides = g.createLinearGradient(0, 0, SCENE_W, 0);
  sides.addColorStop(0, dark);
  sides.addColorStop(0.1, faint(dark, 0));
  sides.addColorStop(0.9, faint(dark, 0));
  sides.addColorStop(1, dark);
  g.fillStyle = sides;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
}

/** A block of dark with one door, and a light that he did not leave on. */
function drawHouse(g: Ctx): void {
  g.fillStyle = mix(dark, wall, 0.8);
  g.beginPath();
  g.moveTo(1066, 712);
  g.lineTo(1072, 338);
  g.lineTo(1400, 330);
  g.lineTo(SCENE_W, 334);
  g.lineTo(SCENE_W, 716);
  g.fill();
  g.fillStyle = dark;
  g.fillRect(1066, 326, 540, 13);
  const [x, w, h] = [HOUSE.door, 78, 236];
  g.fillStyle = dark;
  g.fillRect(x - w / 2, 714 - h, w, h);
  g.fillStyle = mix(mist, paper, 0.75);
  g.fillRect(x - w / 2 + 3, 709, w - 6, 3);
  g.fillRect(x + w / 2 - 3, 714 - h + 6, 1.6, h - 8);
  g.save();
  g.translate(x, 716);
  g.scale(1, 0.16);
  glow(g, 0, 0, 130, paper, 0.45);
  g.restore();
}

/** Every walk leaves its steps. They all lead the same way. */
function footprints(g: Ctx, walks: number): void {
  const next = random(77);
  g.fillStyle = faint(dark, 0.5);
  for (let row = 0; row < walks; row++) {
    const y = 744 + row * 9 + next() * 4;
    for (let x = 150 + next() * 60; x < 1460; x += 44 + next() * 8) {
      g.beginPath();
      g.ellipse(x, y + (Math.round(x / 44) % 2 ? 4 : -3), 7.5, 2.4, -0.1, 0, Math.PI * 2);
      g.fill();
    }
  }
}
