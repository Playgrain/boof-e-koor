import type { SceneDef, SceneId } from '../engine/types';
import { guest } from './guest';
import { hearse } from './hearse';
import { jar } from './jar';
import { prologue } from './prologue';
import { search } from './search';
import { twins } from './twins';
import { uncle } from './uncle';
import { windows } from './windows';

export const scenes: Record<SceneId, SceneDef> = { prologue, uncle, search, guest, hearse, jar, windows, twins };
export const sceneOrder: SceneId[] = ['prologue', 'uncle', 'search', 'guest', 'hearse', 'jar', 'windows', 'twins'];
