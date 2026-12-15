import type { Actor, Prop, PropId } from '../engine/types';

/** The painter's room. Every chapter that happens here starts from this data. */
export const STOOL = { x: 900, depth: 5.4 };
export const STEPS = { x: 1130, scale: 2.6, rise: 108, run: 104 };
export const SHELF_Y = 232;
export const OPENING = { x: 1262, y: 172 };
export const SEAT = { painter: 420, uncle: 660 };
export const LAMP_HOME = { x: 600, depth: 1.2 };

const still = { lift: 0, shown: 1, open: 0 };

export const roomProps = (): Record<PropId, Prop> => ({
  door: { x: 178, depth: 10, ...still },
  table: { x: 540, depth: 6, ...still },
  stool: { ...STOOL, ...still },
  shelf: { x: 1385, depth: 10, ...still },
  flask: { x: 1385, depth: 10, ...still },
  opening: { ...OPENING, depth: 10, ...still, shown: 0 },
  steps: { x: STEPS.x, depth: 10, ...still, shown: 0 },
  bed: { x: 1130, depth: 6.2, ...still, shown: 0 },
  knife: { x: 530, depth: 5.9, ...still, lift: 46, shown: 0 },
  drawing: { x: 0, depth: 10, ...still, shown: 0 },
  jar: { x: 545, depth: 5.95, ...still, lift: 60, shown: 0 },
  suitcase: { x: 315, depth: 6.6, ...still, shown: 0 },
});

export const person = (x: number, set: Partial<Actor> = {}): Actor => ({
  x, depth: 6, lift: 0, pose: 'stand', facing: 1, visible: true, shadow: 1, ...set,
});

export const nobody = (): Actor => person(0, { visible: false, shadow: 0 });

export const newRoad = { loop: 0, walks: 0 };
