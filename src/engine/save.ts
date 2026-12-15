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
}

export interface Saved {
  scene: SceneId | null;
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
  const nothing: Saved = { scene: null, settings: {} };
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
  for (const key of ['captions', 'calm', 'lightSet'] as const) {
    const v = s[key];
    if (typeof v === 'boolean') settings[key] = v;
  }
  return { scene: sceneOrder.find((id) => id === data.scene) ?? null, settings };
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
