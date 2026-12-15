import { COLORS, SCENE_W, WALK, WALL_BASE_Y, WALL_DEPTH } from '../config';
import type { Actor, ActorId, Pose, Story } from '../engine/types';
import type { World } from '../engine/world';
import { floorY, project, type LightPoint } from '../light/projection';
import { DRAWING, WALLS, WINDOWS } from '../scenes/sickroom';
import { OPENING, SHELF_Y, STEPS } from '../scenes/room';
import { POSE_HEIGHT, guestShape, nannyShape, oldManShape, owl, painterShape, penCase, things } from '../shapes/figures';
import { ellipse, type Shape } from '../shapes/geometry';
import { HER, drawEyes } from './eyes';
import { faint, fog, glow, pathOf, mix, waver, type Ctx } from './tools';

const { dark, wall, fog: mist, paper } = COLORS;

export interface RoomOptions {
  calm: boolean;
  contrast: boolean;
  /** Opacity of the light on each usable thing, by id. */
  glows: Map<string, number>;
  /** The title shows the owl, but nobody who could throw it. */
  title: boolean;
}

/** What he carries, and where his hand is. */
export const HELD: Record<NonNullable<Story['carrying']>, { shape: Shape; x: number; y: number; size: number }> = {
  flask: { shape: things.flask, x: 24, y: 62, size: 0.62 },
  suitcase: { shape: things.suitcase, x: 18, y: 12, size: 0.95 },
  jar: { shape: things.jar, x: 20, y: 74, size: 0.6 },
};

interface Caster {
  shape: Shape;
  x: number;
  depth: number;
  lift: number;
  alpha: number;
  flip: 1 | -1;
}

const second = (x: number, t: number): boolean => Math.floor(t / WALK.stride) % 2 === 1 && Math.abs(x) > 0;

const bodyOf = (id: ActorId, actor: Actor, t: number): Shape => {
  const pose: Pose = actor.pose;
  if (id === 'girl') return guestShape(pose);
  if (id === 'nanny') return nannyShape(pose === 'walk' && second(actor.x, t) ? 'stand' : pose);
  return id === 'painter' ? painterShape(pose, second(actor.x, t)) : oldManShape(pose, second(actor.x, t));
};

/** The pile is neat at the bottom and less so at the top. */
export const pile = (count: number): { x: number; lift: number; shape: Shape }[] =>
  Array.from({ length: count }, (_, i) => ({
    x: (i % 2 ? 29 : -29) + Math.sin(i * 12.9) * (1 + i * 0.25),
    lift: 46 + Math.floor(i / 2) * 7.4,
    shape: penCase(i % 5),
  }));

export function drawRoom(g: Ctx, world: World, plaster: HTMLCanvasElement, options: RoomOptions): void {
  const t = world.time;
  const { props, actors, story } = world;
  const small = !!world.scene.small && !options.title;
  const day = !!world.scene.day && !options.title;
  const shake = options.calm ? 0.25 : 1;
  const strength = day ? 0.92 : world.lamp.lit * (1 + waver(t) * 0.045 * shake);
  const lamp: LightPoint = { x: world.lamp.x + (day ? 0 : waver(t * 0.8, 4) * 1.3 * shake), depth: world.lamp.depth };

  // The wall, lit from the floor
  g.fillStyle = dark;
  g.fillRect(0, 0, SCENE_W, 900);
  const reach = 760 + (WALL_DEPTH - lamp.depth) * 46;
  const near = 0.14 + lamp.depth * 0.045;
  const light = g.createRadialGradient(lamp.x, 560, 0, lamp.x, 520, reach);
  light.addColorStop(0, mix(dark, mix(mist, paper, near), strength));
  light.addColorStop(0.22, mix(dark, mist, 0.94 * strength));
  light.addColorStop(0.55, mix(dark, wall, strength));
  light.addColorStop(1, mix(dark, wall, 0.18 * strength));
  g.fillStyle = day ? mix(wall, mist, 0.86) : light;
  g.fillRect(0, 0, SCENE_W, WALL_BASE_Y);
  g.globalAlpha = 0.9 * strength;
  g.drawImage(plaster, 0, 0, SCENE_W, WALL_BASE_Y);
  g.globalAlpha = 1;

  if (!options.title) {
    if (small) drawWindows(g, day);
    if (small && props.drawing.shown > 0) drawDrawing(g);
    if (props.stool.shown > 0 && !small) drawStain(g, world, options.contrast);
    drawDoor(g, props.door.x, props.door.open, options.calm ? 0 : t, strength);
  }

  // Shadows on the wall
  const casters: Caster[] = [];
  const add = (shape: Shape, at: { x: number; depth: number; lift: number }, alpha = 1, flip: 1 | -1 = 1): void => {
    if (at.depth > lamp.depth + 0.4 && at.depth < WALL_DEPTH && alpha > 0) casters.push({ shape, ...at, alpha, flip });
  };
  if (options.title) {
    add(owl(200, options.calm ? 0 : titleGlance(t)), { x: 860, depth: 6, lift: 0 });
  } else {
    add(things.table, props.table);
    for (const c of pile(story.cases)) add(c.shape, { x: props.table.x + c.x, depth: props.table.depth, lift: c.lift });
    if (props.stool.shown > 0) add(things.stool, props.stool);
    if (props.bed.shown > 0) add(things.bed, props.bed);
    if (props.jar.shown > 0) add(things.jar, props.jar);
    if (props.suitcase.shown > 0) add(things.suitcase, props.suitcase);
    // Shadows do not lie. Nobody in the game ever mentions this.
    add(owl(POSE_HEIGHT[actors.painter.pose], world.owlGlance), actors.painter, actors.painter.shadow);
    add(owl(POSE_HEIGHT[actors.uncle.pose]), actors.uncle, actors.uncle.shadow);
    if (actors.nanny.visible) add(bodyOf('nanny', actors.nanny, t), actors.nanny, actors.nanny.shadow * 0.9, actors.nanny.facing);
  }
  castOnWall(g, casters, lamp, strength, t * shake);

  if (!options.title) {
    drawSteps(g, Math.max(world.stains.steps.joined, props.steps.shown));
    drawShelf(g, world, lamp, strength);
    if (props.opening.shown > 0) {
      glow(g, OPENING.x, OPENING.y, 130, paper, 0.28);
      g.fillStyle = mix(mist, paper, 0.9);
      g.fill(pathOf(openingShape));
    }
  }

  drawFloor(g, lamp, day ? 0.2 : strength, casters);
  if (small) drawSides(g, strength);

  // Things and people, the farthest first
  const items: { depth: number; draw: () => void }[] = [];
  const put = (shape: Shape, at: { x: number; depth: number; lift: number }, flip: 1 | -1 = 1, alpha = 1): void => {
    items.push({ depth: at.depth, draw: () => silhouette(g, shape, at.x, floorY(at.depth) - at.lift, lamp, strength, flip, alpha) });
  };
  if (!options.title) {
    put(things.table, props.table);
    for (const c of pile(story.cases)) {
      const [x, lift] = [props.table.x + c.x, c.lift];
      put(c.shape, { x, depth: props.table.depth, lift });
      items.push({ depth: props.table.depth, draw: () => edge(g, c.shape, x, floorY(props.table.depth) - lift, strength) });
    }
    if (props.stool.shown > 0) put(things.stool, props.stool);
    if (props.bed.shown > 0) {
      put(things.bed, props.bed);
      items.push({ depth: props.bed.depth, draw: () => sheet(g, props.bed.x, floorY(props.bed.depth), strength) });
    }
    if (props.jar.shown > 0) items.push({ depth: props.jar.depth, draw: () => silhouette(g, things.jar, props.jar.x, floorY(props.jar.depth) - props.jar.lift, lamp, strength * 1.3, 1) });
    if (props.knife.shown > 0) put(things.knife, props.knife);
    if (props.suitcase.shown > 0) put(things.suitcase, props.suitcase);
    for (const id of ['painter', 'uncle', 'girl', 'nanny'] as const) {
      const a = actors[id];
      if (!a.visible) continue;
      put(bodyOf(id, a, t), a, a.facing);
      if (id === 'painter' && story.carrying) {
        items.push({
          depth: a.depth - 0.01,
          draw: () => {
            const held = HELD[story.carrying!];
            silhouette(g, held.shape, a.x + held.x * a.facing, floorY(a.depth) - a.lift - held.y, lamp, strength * 1.7, 1, 1, held.size);
          },
        });
      }
    }
  }
  // In the small room there is no lamp by day. In the first one it has burned all night.
  if (!day || !small) items.push({ depth: lamp.depth, draw: () => drawLamp(g, world, t, options.calm) });
  items.sort((a, b) => b.depth - a.depth).forEach((i) => i.draw());

  drawGlows(g, world, options.glows);

  // Darkness comes in from the edges.
  const night = g.createRadialGradient(lamp.x, 560, 330, lamp.x, 520, 1150);
  night.addColorStop(0, faint(dark, 0));
  night.addColorStop(0.55, faint(dark, 0.3));
  night.addColorStop(1, faint(dark, 0.86));
  g.fillStyle = night;
  g.fillRect(0, 0, SCENE_W, 900);
  // On wide screens the room has no edge. It only stops being lit.
  const sides = g.createLinearGradient(0, 0, SCENE_W, 0);
  sides.addColorStop(0, dark);
  sides.addColorStop(0.085, faint(dark, 0));
  sides.addColorStop(0.915, faint(dark, 0));
  sides.addColorStop(1, dark);
  g.fillStyle = sides;
  g.fillRect(0, 0, SCENE_W, 900);
}

/** The very slight light on things that can be used. */
export function drawGlows(g: Ctx, world: World, glows: Map<string, number>): void {
  for (const spot of world.hotspots()) {
    const alpha = glows.get(spot.id) ?? 0;
    if (alpha < 0.01) continue;
    g.save();
    g.translate(spot.x, spot.y);
    g.scale(1, spot.h / spot.w);
    glow(g, 0, 0, spot.w * 0.85, paper, 0.3 * alpha);
    g.restore();
  }
}

/** On the title the owl looks to the side now and then. */
function titleGlance(t: number): number {
  const p = t % 19;
  if (p < 11 || p > 16) return 0;
  return Math.min(1, (p - 11) * 1.4, (16 - p) * 1.4);
}

/** The flame has a size, so every shadow has a soft edge that grows with distance. */
function castOnWall(g: Ctx, casters: Caster[], lamp: LightPoint, strength: number, t: number): void {
  const layers = 7;
  g.save();
  g.beginPath();
  g.rect(0, 0, SCENE_W, WALL_BASE_Y);
  g.clip();
  for (const alpha of new Set(casters.map((c) => c.alpha))) {
    for (let i = 0; i < layers; i++) {
      const k = i / (layers - 1) - 0.5;
      const flame = { x: lamp.x + k * 7 + waver(t, 9) * 0.6, depth: lamp.depth + (i % 2 ? 0.028 : -0.028) };
      const all = new Path2D();
      for (const c of casters) {
        if (c.alpha !== alpha) continue;
        const s = project(flame, c);
        all.addPath(pathOf(c.shape), new DOMMatrix().translate(s.x, WALL_BASE_Y + 2).scale(s.scale * c.flip, s.scale).translate(0, -c.lift));
      }
      g.fillStyle = faint(dark, 0.27 * alpha * Math.min(1, strength));
      g.fill(all);
    }
  }
  g.restore();
}

function drawFloor(g: Ctx, lamp: LightPoint, strength: number, casters: Caster[]): void {
  g.fillStyle = dark;
  g.fillRect(0, WALL_BASE_Y, SCENE_W, 900 - WALL_BASE_Y);
  const y = floorY(lamp.depth);
  g.save();
  g.beginPath();
  g.rect(0, WALL_BASE_Y, SCENE_W, 900 - WALL_BASE_Y);
  g.clip();
  g.translate(lamp.x, y);
  g.scale(1, 0.2);
  const pool = g.createRadialGradient(0, 0, 0, 0, 0, 720);
  pool.addColorStop(0, mix(dark, mix(mist, paper, 0.3), strength));
  pool.addColorStop(0.25, mix(dark, mist, 0.75 * strength));
  pool.addColorStop(0.65, mix(dark, wall, 0.6 * strength));
  pool.addColorStop(1, faint(dark, 0));
  g.fillStyle = pool;
  g.fillRect(-1600, -1200, 3200, 2400);
  g.restore();
  // Where wall and floor meet
  g.fillStyle = faint(dark, 0.6);
  g.fillRect(0, WALL_BASE_Y - 1, SCENE_W, 3);

  // Each shadow begins at the feet and runs over the floor to the wall.
  for (const c of casters) {
    if (c.lift > 0) continue;
    const s = project(lamp, c);
    const half = footWidth(c.shape);
    const base = floorY(c.depth);
    const path = new Path2D();
    path.moveTo(c.x - half, base);
    path.lineTo(s.x - half * s.scale, WALL_BASE_Y + 1);
    path.lineTo(s.x + half * s.scale, WALL_BASE_Y + 1);
    path.lineTo(c.x + half, base);
    path.closePath();
    g.fillStyle = faint(dark, 0.7 * c.alpha * Math.min(1, strength));
    g.fill(path);
  }
}

const feet = new WeakMap<Shape, number>();
function footWidth(shape: Shape): number {
  let w = feet.get(shape);
  if (w === undefined) {
    w = Math.max(...shape.flat().filter(([, y]) => y > -5).map(([x]) => Math.abs(x)));
    feet.set(shape, w);
  }
  return w;
}

/** A flat dark figure with a thin line of light on the side of the lamp. */
function silhouette(
  g: Ctx, shape: Shape, x: number, y: number, lamp: LightPoint, strength: number, flip: 1 | -1, alpha = 1, scale = 1,
): void {
  const path = pathOf(shape);
  const away = Math.abs(lamp.x - x);
  const rim = Math.max(0.12, 0.62 - away / 1100) * strength;
  const side = Math.sign(lamp.x - x) * Math.min(1, away / 60);
  g.save();
  g.globalAlpha = alpha;
  g.translate(x + side * 1.9, y - 0.8);
  g.scale(scale * flip, scale);
  g.fillStyle = mix(wall, paper, rim);
  g.fill(path);
  g.restore();
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y);
  g.scale(scale * flip, scale);
  g.fillStyle = dark;
  g.fill(path);
  g.restore();
}

/** A thin line around a small thing, so that a pile does not melt into one block. */
function edge(g: Ctx, shape: Shape, x: number, y: number, strength: number): void {
  g.save();
  g.translate(x, y);
  g.strokeStyle = mix(dark, mist, 0.85 * strength);
  g.lineWidth = 0.9;
  g.stroke(pathOf(shape));
  g.restore();
}

/** A pale cloth, so that a dark figure can be seen on it. */
function sheet(g: Ctx, x: number, y: number, strength: number): void {
  g.fillStyle = mix(dark, mix(mist, paper, 0.3), 0.85 * strength);
  g.beginPath();
  g.moveTo(x - 136, y - 41);
  g.quadraticCurveTo(x, y - 46, x + 136, y - 41);
  g.lineTo(x + 134, y - 24);
  g.quadraticCurveTo(x + 60, y - 17, x - 20, y - 22);
  g.quadraticCurveTo(x - 90, y - 17, x - 134, y - 24);
  g.fill();
}

function drawStain(g: Ctx, world: World, contrast: boolean): void {
  const { closeness, joined } = world.stains.steps;
  const path = pathOf(things.stool);
  const blur = 13 * (1 - closeness) ** 1.4;
  const strength = (contrast ? 0.2 : 0.11) + closeness * 0.12 + joined * 0.4;
  g.save();
  g.translate(STEPS.x, WALL_BASE_Y);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.save();
    g.translate(Math.cos(a) * blur, Math.sin(a) * blur * 0.8);
    g.scale(STEPS.scale, STEPS.scale);
    g.fillStyle = faint(dark, strength / 2.6);
    g.fill(path);
    g.restore();
  }
  // Damp leaves a pale edge.
  g.scale(STEPS.scale, STEPS.scale);
  g.lineWidth = 0.9;
  g.strokeStyle = faint(paper, (contrast ? 0.16 : 0.07) + closeness * 0.2);
  g.stroke(path);
  g.restore();
}

function drawSteps(g: Ctx, shown: number): void {
  if (shown <= 0) return;
  g.save();
  g.globalAlpha = shown;
  g.translate(STEPS.x, WALL_BASE_Y);
  g.scale(STEPS.scale, STEPS.scale);
  g.fillStyle = dark;
  g.fill(pathOf(things.stool));
  g.strokeStyle = mix(mist, paper, 0.35);
  g.lineWidth = 0.9;
  g.beginPath();
  for (const [x, y] of [[-60, -41.5], [-20, -83], [20, -124.6]]) {
    g.moveTo(x + 0.5, y);
    g.lineTo(x + 39.5, y);
  }
  g.stroke();
  g.restore();
}

/** Two windows, too high to look out of without standing on something. */
function drawWindows(g: Ctx, day: boolean): void {
  for (const { x, y } of WINDOWS) {
    const [w, h] = [92, 116];
    g.fillStyle = dark;
    g.fillRect(x - w / 2 - 8, y - h / 2 - 8, w + 16, h + 16);
    g.fillStyle = day ? mix(mist, paper, 0.5) : mix(dark, mist, 0.35);
    g.fillRect(x - w / 2, y - h / 2, w, h);
    if (day) glow(g, x, y + 30, 210, paper, 0.16);
    g.fillStyle = dark;
    for (const bar of [-0.17, 0.17]) g.fillRect(x + bar * w - 2, y - h / 2, 4, h);
    g.fillRect(x - w / 2, y - 3, w, 5);
  }
}

/** Her eyes, pinned to the wall between the windows. */
function drawDrawing(g: Ctx): void {
  const { x, y } = DRAWING;
  g.fillStyle = faint(dark, 0.5);
  g.fillRect(x - 60, y - 26, 126, 60);
  g.fillStyle = mix(mist, paper, 0.6);
  g.fillRect(x - 63, y - 30, 126, 60);
  drawEyes(g, x, y, 0.24, HER, { parts: 3, open: 1, alive: false, ink: 0.8 });
}

/** The side walls and the ceiling have come nearer. */
function drawSides(g: Ctx, strength: number): void {
  const [top, low] = [64, 1000];
  for (const [corner, edge] of [[WALLS.left, 0], [WALLS.right, SCENE_W]]) {
    g.fillStyle = mix(dark, wall, 0.5 * strength);
    g.beginPath();
    g.moveTo(corner, 0);
    g.lineTo(corner, WALL_BASE_Y);
    g.lineTo(edge, low);
    g.lineTo(edge, 0);
    g.fill();
    g.strokeStyle = faint(dark, 0.8);
    g.lineWidth = 2.5;
    g.stroke();
  }
  g.fillStyle = mix(dark, wall, 0.24 * strength);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(WALLS.left, top);
  g.lineTo(WALLS.right, top);
  g.lineTo(SCENE_W, 0);
  g.fill();
}

function drawDoor(g: Ctx, x: number, open: number, t: number, strength: number): void {
  // A little too narrow for a person.
  const [w, h] = [86, 262];
  const [left, top] = [x - w / 2, WALL_BASE_Y - h];
  g.fillStyle = faint(dark, 0.75);
  g.fillRect(left - 9, top - 10, w + 18, h + 10);
  g.strokeStyle = mix(dark, mist, 0.75 * strength);
  g.lineWidth = 1.6;
  g.strokeRect(left - 9, top - 10, w + 18, h + 12);
  g.save();
  g.beginPath();
  g.rect(left, top, w, h);
  g.clip();
  g.fillStyle = dark;
  g.fillRect(left, top, w, h);
  if (open > 0.01) {
    g.fillStyle = mix(dark, mist, 0.95);
    g.fillRect(left, top, w, h);
    fog(g, left - 60, top + 60, w + 120, h - 40, t, 0.5, mist);
  }
  const leaf = w * (1 - open * 0.8);
  g.fillStyle = mix(dark, wall, 0.75 * strength);
  g.fillRect(left, top, leaf, h);
  g.strokeStyle = faint(dark, 0.9);
  g.lineWidth = 1.5;
  for (let i = 1; i < 4; i++) {
    g.beginPath();
    g.moveTo(left + (leaf * i) / 4, top);
    g.lineTo(left + (leaf * i) / 4, top + h);
    g.stroke();
  }
  g.fillStyle = mix(dark, mist, 0.8 * strength);
  g.fillRect(left + leaf * 0.62, top + 132, leaf * 0.3, 4);
  g.restore();
}

function drawShelf(g: Ctx, world: World, lamp: LightPoint, strength: number): void {
  const { x } = world.props.shelf;
  // A little lamplight gathers above the shelf, so the flask can be seen against it.
  glow(g, x, SHELF_Y - 40, 170, mist, (world.props.flask.shown > 0 ? 0.75 : 0.25) * strength);
  if (world.props.flask.shown > 0) silhouette(g, things.flask, world.props.flask.x, SHELF_Y, lamp, Math.max(strength, 0.2) * 1.5, 1);
  g.fillStyle = dark;
  g.fillRect(x - 72, SHELF_Y, 144, 9);
  g.fillStyle = mix(wall, paper, 0.28 * strength);
  g.fillRect(x - 72, SHELF_Y + 8, 144, 1.8);
}

const openingShape: Shape = [ellipse(OPENING.x, OPENING.y, 13, 10, 301, 1.4)];

function drawLamp(g: Ctx, world: World, t: number, calm: boolean): void {
  const { x, depth, lit } = world.lamp;
  const y = floorY(depth);
  const size = 1.2 - depth * 0.05;
  if (lit > 0.01) glow(g, x, y - 48 * size, 190, paper, 0.4 * lit);
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.fillStyle = dark;
  g.fill(pathOf(things.lampBody));
  g.strokeStyle = mix(wall, paper, 0.5 * lit);
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-17, -27);
  g.quadraticCurveTo(0, -38, 17, -27);
  g.stroke();
  if (lit > 0.01) {
    const sway = calm ? 0 : waver(t * 1.6, 2) * 2.4;
    const tall = (25 + (calm ? 0 : waver(t * 2.1, 7) * 2.6)) * lit;
    g.fillStyle = paper;
    g.beginPath();
    g.moveTo(0, -34);
    g.bezierCurveTo(-8, -40, -5, -34 - tall * 0.55, sway, -34 - tall);
    g.bezierCurveTo(5, -34 - tall * 0.5, 8, -40, 0, -34);
    g.fill();
  }
  g.restore();
}
