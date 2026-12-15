import { LAUGH_BURSTS, LAUGH_SECONDS } from '../config';
import { random } from '../shapes/geometry';

/**
 * The laugh is the sound of an old throat, calculated one sample at a time:
 * vocal folds that close unevenly, the air that leaks through them, and a
 * mouth that hardly moves. After the laughter he has to draw a breath, and
 * then there is a little left.
 */
export interface Throat {
  /** 1 is an old man. Lower is deeper. */
  pitch: number;
  /** 0 is all voice, 1 is all air. */
  breath: number;
  /** How unevenly the folds close. */
  rasp: number;
}

export const THROATS = {
  near: { pitch: 1, breath: 0.45, rasp: 0.6 },
  deep: { pitch: 0.66, breath: 0.35, rasp: 0.9 },
  whisper: { pitch: 1.08, breath: 0.88, rasp: 0.5 },
} satisfies Record<string, Throat>;
export type ThroatName = keyof typeof THROATS;

interface Puff {
  at: number;
  seconds: number;
  pitch: [number, number];
  level: number;
  air: number;
  /** 0 is "heh", 1 is a nearly closed mouth. */
  mouth: number;
}

const [a, b, c, d, e, f, g, h] = LAUGH_BURSTS;
const PUFFS: Puff[] = [
  { at: a, seconds: 0.13, pitch: [148, 128], level: 0.62, air: 0.3, mouth: 0 },
  { at: b, seconds: 0.12, pitch: [156, 130], level: 0.9, air: 0.1, mouth: 0 },
  { at: c, seconds: 0.13, pitch: [150, 121], level: 1, air: 0.05, mouth: 0.1 },
  { at: d, seconds: 0.14, pitch: [138, 108], level: 0.85, air: 0.15, mouth: 0.25 },
  { at: e, seconds: 0.16, pitch: [122, 92], level: 0.64, air: 0.3, mouth: 0.45 },
  { at: f, seconds: 0.26, pitch: [104, 66], level: 0.46, air: 0.45, mouth: 0.7 },
  { at: g, seconds: 0.17, pitch: [112, 84], level: 0.6, air: 0.25, mouth: 0.5 },
  { at: h, seconds: 0.5, pitch: [90, 48], level: 0.4, air: 0.6, mouth: 0.9 },
];
/** The breath he draws between. */
const GASP = { at: 1.36, seconds: 0.62 };

/** A resonance whose frequency can move while it sounds. */
function resonance(rate: number): (x: number, frequency: number, width: number) => number {
  let [y1, y2] = [0, 0];
  return (x, frequency, width) => {
    const r = Math.exp((-Math.PI * width) / rate);
    const b1 = 2 * r * Math.cos((2 * Math.PI * frequency) / rate);
    const y = (1 - b1 + r * r) * x + b1 * y1 - r * r * y2;
    y2 = y1;
    y1 = y;
    return y;
  };
}

export function laughSamples(rate: number, throat: Throat = THROATS.near, seed = 5): Float32Array {
  const out = new Float32Array(Math.floor(rate * LAUGH_SECONDS));
  const next = random(seed);
  const tract = [resonance(rate), resonance(rate), resonance(rate), resonance(rate)];
  let phase = 0;
  let cycle = 0;
  let wobble = 1;
  let force = 1;
  let flowBefore = 0;
  let airLow = 0;

  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const puff = PUFFS.find((p) => t >= p.at - 0.035 && t < p.at + p.seconds + 0.06);
    const white = next() * 2 - 1;
    airLow += (white - airLow) * 0.55;
    let source = 0;
    let mouth = 0.6;
    if (puff) {
      // First only air, then the folds catch, then they let go again.
      const k = (t - puff.at) / puff.seconds;
      mouth = puff.mouth;
      const pitch = (puff.pitch[0] + (puff.pitch[1] - puff.pitch[0]) * Math.max(0, Math.min(1, k))) * throat.pitch;
      phase += (pitch * wobble) / rate;
      if (phase >= 1) {
        phase -= 1;
        cycle += 1;
        wobble = 1 + (next() - 0.5) * 0.16 * throat.rasp;
        // Every second beat is weaker: the voice cracks into a lower one.
        force = (cycle % 2 ? 1 - 0.62 * throat.rasp : 1) * (0.85 + next() * 0.3);
      }
      const opening = phase < 0.44 ? Math.sin((Math.PI * phase) / 0.88) ** 2 : phase < 0.58 ? Math.cos((Math.PI * (phase - 0.44)) / 0.28) : 0;
      const flow = opening * force;
      const voiced = k < 0 ? 0 : Math.min(1, k * 9) * Math.max(0, 1 - Math.max(0, k - 0.25) / 0.85) ** 1.5;
      const airy = k < 0 ? 1 + k * (puff.seconds / 0.035) : Math.max(0, 1 - Math.max(0, k - 0.1) / 1.2) ** 1.3;
      const air = Math.min(1, throat.breath + puff.air * 0.6);
      source = ((flow - flowBefore) * 15 * voiced * (1 - air * 0.85) + airLow * (0.25 + flow) * airy * air * 0.62) * puff.level;
      flowBefore = flow;
    } else if (t > GASP.at && t < GASP.at + GASP.seconds) {
      const k = (t - GASP.at) / GASP.seconds;
      phase += (270 + 120 * k + 25 * Math.sin(t * 61)) / rate;
      if (phase >= 1) {
        phase -= 1;
        force = next();
      }
      mouth = 0.3 + k * 0.5;
      const swell = Math.sin(Math.PI * k ** 1.6);
      source = swell * (airLow * 0.2 + (phase < 0.12 ? force * 0.2 : 0) * throat.rasp);
    }
    // An old mouth: narrow, with few teeth.
    const places: [number, number][] = [
      [610 - 190 * mouth, 95],
      [1530 - 420 * mouth, 130],
      [2420 - 180 * mouth, 190],
      [3400, 320],
    ];
    const scale = 0.94 + throat.pitch * 0.06;
    const parts = places.map(([frequency, width], n) => tract[n](source, frequency * scale, width));
    out[i] = parts[0] * 1.1 + parts[1] * 1.5 + parts[2] * 1.3 + parts[3] * 0.9 + source * 0.05;
  }

  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const fade = rate * 0.05;
  for (let i = 0; i < out.length; i++) out[i] *= (0.8 / peak) * Math.min(1, (out.length - i) / fade);
  return out;
}
