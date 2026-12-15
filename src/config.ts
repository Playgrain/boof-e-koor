/** Every number worth tuning lives here. Distances are in scene units (1600 x 900). */

export const SCENE_W = 1600;
export const SCENE_H = 900;
export const MAX_DPR = 2;

export const COLORS = {
  dark: '#0B0A10',
  wall: '#2A2830',
  fog: '#55525C',
  paper: '#E9E2D0',
  /** The flower and the eyes. Nothing else, ever. */
  flower: '#5B5BD6',
} as const;

/** Depth runs from the viewer (0) to the wall. */
export const WALL_DEPTH = 10;
export const WALL_BASE_Y = 660;
export const FLOOR_FRONT_Y = 825;
export const FLOOR_CURVE = 1.2;

export const LAMP = {
  minX: 120,
  maxX: 1480,
  minDepth: 0.8,
  maxDepth: 4.2,
  keySpeedX: 190,
  keySpeedDepth: 0.75,
};

export const MATCH = {
  /** Allowed error in shadow position, as a part of the scene width. */
  position: 0.035,
  /** Allowed relative error in shadow size. */
  size: 0.05,
  /** The tone and the stain begin to answer within this many tolerances. */
  reach: 7,
  /** The shadow must rest on the stain this long. */
  dwell: 0.35,
  easeSeconds: 1.1,
  joinSeconds: 2.2,
};

export const WALK = { speed: 150, stride: 0.42, minX: 250, maxX: 1500 };

export const TRACE = {
  /** How far the hand may stray from the line. */
  tolerance: 62,
  lookahead: 110,
  keySpeed: 330,
  inkSpeed: 420,
  selfSpeed: 300,
};

export const HINTS = { owlAfter: 90, writtenAfter: 180 };

/** Start of each breath of the laugh in seconds. Sound and puppet share it. */
export const LAUGH_BURSTS = [0, 0.17, 0.33, 0.5, 0.69, 0.92, 2.25, 2.62];
export const LAUGH_SECONDS = 3.3;

/** Letters per second, and letter sizes, by setting. */
export const TEXT_SPEEDS = [20, 38, Infinity];
export const TEXT_SIZES = [1, 1.25, 1.5];
