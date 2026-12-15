import { sceneOrder } from '../scenes';
import type { SceneId } from './types';

/** Change this when old data can no longer be understood. It is then ignored. */
export const SAVE_VERSION = 1;
const KEY = 'boof-e-koor';

export interface Settings {
  language: 'en' | 'fa';
  volume: number;
  captions: boolean;
  calm: boolean;
  /** -1 to 1. 0 is how the game was drawn. */
  light: number;
  /** The player has set the light once. */
  lightSet: boolean;
  /** 0 to 2, see TEXT_SIZES and TEXT_SPEEDS. */
  size: number;
  speed: number;
  contrast: boolean;
  /** Usable things are always lit a little. */
  reveal: boolean;
}

export interface Saved {
  /** Where "Continue" leads. */
  scene: SceneId | null;
  /** The last chapter that has been reached in any playthrough. */
  furthest: SceneId | null;
  /** An ending has been seen. */
  finished: boolean;
  settings: Partial<Settings>;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Reading localStorage can itself throw, for example in a private window. */
export function browserStore(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const within = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && v >= lo && v <= hi;

/** Keeps only what makes sense. Anything else is as if it had never been saved. */
export function parse(text: string | null): Saved {
  const nothing: Saved = { scene: null, furthest: null, finished: false, settings: {} };
  if (!text) return nothing;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return nothing;
  }
  if (!isObject(data) || data.version !== SAVE_VERSION) return nothing;
  const settings: Partial<Settings> = {};
  const s = isObject(data.settings) ? data.settings : {};
  if (s.language === 'en' || s.language === 'fa') settings.language = s.language;
  if (within(s.volume, 0, 1)) settings.volume = s.volume;
  if (within(s.light, -1, 1)) settings.light = s.light;
  for (const key of ['size', 'speed'] as const) if (s[key] === 0 || s[key] === 1 || s[key] === 2) settings[key] = s[key];
  for (const key of ['captions', 'calm', 'lightSet', 'contrast', 'reveal'] as const) {
    const v = s[key];
    if (typeof v === 'boolean') settings[key] = v;
  }
  const known = (v: unknown): SceneId | null => sceneOrder.find((id) => id === v) ?? null;
  const scene = known(data.scene);
  // Saves from before the chapter list only know where the player was.
  return { scene, furthest: known(data.furthest) ?? scene, finished: data.finished === true, settings };
}

export function load(store: Store | null): Saved {
  try {
    return parse(store?.getItem(KEY) ?? null);
  } catch {
    return parse(null);
  }
}

export function save(store: Store | null, saved: Saved): void {
  try {
    store?.setItem(KEY, JSON.stringify({ version: SAVE_VERSION, ...saved }));
  } catch {
    // Full or forbidden. The game goes on without saving.
  }
}
