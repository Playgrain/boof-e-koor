import { describe, expect, it } from 'vitest';
import { SAVE_VERSION, load, parse, save, type Settings } from '../src/engine/save';
import { sceneOrder } from '../src/scenes';

const settings: Settings = { language: 'fa', volume: 0.3, captions: true, calm: false, light: -0.4, lightSet: true, size: 2, speed: 0, contrast: true, reveal: true };

describe('saving', () => {
  it('remembers the chapter and the settings', () => {
    const data = new Map<string, string>();
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    for (const scene of sceneOrder) {
      save(store, { ...parse(null), scene, settings });
      expect(load(store)).toMatchObject({ scene, settings });
    }
  });

  it('understands saves from before the chapter list', () => {
    expect(parse(JSON.stringify({ version: SAVE_VERSION, scene: 'guest', settings: {} }))).toEqual({ scene: 'guest', furthest: 'guest', finished: false, settings: {} });
  });

  it('treats broken data as no data', () => {
    const empty = parse(null);
    for (const text of ['', '{', 'null', '[]', '7', '"x"', '{}', '{"version":99,"scene":"uncle"}']) expect(parse(text)).toEqual(empty);
    const odd = parse(JSON.stringify({ version: SAVE_VERSION, scene: 'nowhere', settings: { language: 'xx', volume: 9, calm: 'yes', light: null } }));
    expect(odd).toEqual(empty);
  });

  it('works when storage is missing or throws', () => {
    const broken = {
      getItem: (): string => {
        throw new Error('no');
      },
      setItem: (): void => {
        throw new Error('full');
      },
    };
    expect(load(null).scene).toBeNull();
    expect(load(broken).scene).toBeNull();
    expect(() => save(broken, { ...parse(null), settings })).not.toThrow();
    expect(() => save(null, { ...parse(null), settings })).not.toThrow();
  });
});
