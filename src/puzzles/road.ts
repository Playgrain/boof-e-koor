/** The road of chapter 2. Three trees, and one shadow that falls toward the light. */
export interface Road {
  /** Right choices so far. */
  loop: number;
  /** How often he has walked it, right or wrong. */
  walks: number;
}

export const LOOPS = 3;
export const TREES = [500, 860, 1220];
/** Where the moon stands in each round. */
export const MOONS = [1390, 250, 1040];

/** The tree with the wrong shadow. It is another one after every walk, so counting does not help. */
export const wrongShadow = (road: Road): number => [1, 2, 0, 0, 1, 2, 1, 0, 2][(road.walks * 2 + road.loop) % 9];

export function take(road: Road, tree: number | null): Road {
  const right = tree !== null && tree === wrongShadow(road);
  return { loop: road.loop + (right ? 1 : 0), walks: road.walks + 1 };
}
