import type { SceneDef, SceneId } from '../engine/types';
import { guest } from './guest';
import { prologue } from './prologue';
import { search } from './search';
import { uncle } from './uncle';

export const scenes: Record<SceneId, SceneDef> = { prologue, uncle, search, guest };
export const sceneOrder: SceneId[] = ['prologue', 'uncle', 'search', 'guest'];
