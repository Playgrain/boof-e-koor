import { MATCH, SCENE_W } from '../config';
import type { Shadow } from './projection';

export interface Fit {
  /** 0 = far away, 1 = exact. */
  closeness: number;
  fits: boolean;
}

export function measureFit(shadow: Shadow, stain: Shadow): Fit {
  const position = Math.abs(shadow.x - stain.x) / (SCENE_W * MATCH.position);
  const size = Math.abs(shadow.scale / stain.scale - 1) / MATCH.size;
  const worst = Math.max(position, size);
  return {
    closeness: Math.max(0, 1 - worst / MATCH.reach),
    fits: worst <= 1,
  };
}
