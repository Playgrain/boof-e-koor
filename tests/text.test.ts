import { describe, expect, it } from 'vitest';
import { scenes } from '../src/scenes';
import { en } from '../src/text/en';
import { fa } from '../src/text/fa';

describe('text', () => {
  it('has the same keys in both languages, and no empty lines', () => {
    expect(Object.keys(fa).sort()).toEqual(Object.keys(en).sort());
    for (const text of [...Object.values(en), ...Object.values(fa)]) expect(text.trim()).not.toBe('');
  });

  it('keeps the spoken words short and calm', () => {
    for (const [id, scene] of Object.entries(scenes)) {
      const keys = new Set(scene.triggers.flatMap((t) => t.run).flatMap((a) => (a.do === 'say' && !a.card ? [a.key] : [])));
      const spoken = [...keys].map((k) => en[k]).join(' ');
      expect(spoken, id).not.toContain('!');
      expect(spoken.split(/\s+/).length, id).toBeLessThan(160);
    }
  });

  it('uses the laugh sparingly', () => {
    const laughs = Object.values(scenes).flatMap((s) => s.triggers).flatMap((t) => t.run).filter((a) => a.do === 'sound' && a.name === 'laugh');
    expect(laughs.length).toBeLessThanOrEqual(8);
  });
});
