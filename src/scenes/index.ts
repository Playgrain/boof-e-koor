import type { SceneDef, SceneId } from '../engine/types';
import { dawn } from './dawn';
import { guest } from './guest';
import { hearse } from './hearse';
import { jar } from './jar';
import { mirror } from './mirror';
import { other } from './other';
import { prologue } from './prologue';
import { river } from './river';
import { search } from './search';
import { twins } from './twins';
import { uncle } from './uncle';
import { windows } from './windows';

export const scenes: Record<SceneId, SceneDef> = { prologue, uncle, search, guest, hearse, jar, windows, twins, river, other, mirror, dawn };
export const sceneOrder: SceneId[] = ['prologue', 'uncle', 'search', 'guest', 'hearse', 'jar', 'windows', 'twins', 'river', 'other', 'mirror', 'dawn'];
