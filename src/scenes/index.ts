import type { SceneDef, SceneId } from '../engine/types';
import { guest } from './guest';
import { hearse } from './hearse';
import { jar } from './jar';
import { prologue } from './prologue';
import { search } from './search';
import { uncle } from './uncle';

export const scenes: Record<SceneId, SceneDef> = { prologue, uncle, search, guest, hearse, jar };
export const sceneOrder: SceneId[] = ['prologue', 'uncle', 'search', 'guest', 'hearse', 'jar'];
