import { FLOOR_CURVE, FLOOR_FRONT_Y, WALL_BASE_Y, WALL_DEPTH } from '../config';

export interface LightPoint {
  x: number;
  depth: number;
}

export interface Shadow {
  x: number;
  scale: number;
}

/** Throws the shadow of an object onto the wall. The lamp must be nearer to the viewer than the object. */
export function project(lamp: LightPoint, object: LightPoint, wall = WALL_DEPTH): Shadow {
  const gap = Math.max(object.depth - lamp.depth, 0.05);
  const scale = (wall - lamp.depth) / gap;
  return { x: lamp.x + (object.x - lamp.x) * scale, scale };
}

/** Where the lamp must stand for an object to throw this exact shadow. */
export function solveLamp(object: LightPoint, shadow: Shadow, wall = WALL_DEPTH): LightPoint {
  const s = shadow.scale;
  return {
    depth: (s * object.depth - wall) / (s - 1),
    x: (object.x * s - shadow.x) / (s - 1),
  };
}

/** Screen height of the floor at a depth. */
export function floorY(depth: number): number {
  const t = Math.max(0, (WALL_DEPTH - depth) / WALL_DEPTH);
  return WALL_BASE_Y + (FLOOR_FRONT_Y - WALL_BASE_Y) * t ** FLOOR_CURVE;
}

export function depthAtY(y: number): number {
  const t = Math.max(0, (y - WALL_BASE_Y) / (FLOOR_FRONT_Y - WALL_BASE_Y)) ** (1 / FLOOR_CURVE);
  return WALL_DEPTH - t * WALL_DEPTH;
}
