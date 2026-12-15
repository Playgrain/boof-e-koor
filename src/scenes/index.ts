import type { SceneDef, SceneId } from '../engine/types';
import { prologue } from './prologue';
import { uncle } from './uncle';

export const scenes: Record<SceneId, SceneDef> = { prologue, uncle };
export const sceneOrder: SceneId[] = ['prologue', 'uncle'];
