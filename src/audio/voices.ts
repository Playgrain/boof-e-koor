import type { AmbienceName } from '../engine/types';
import { laughSamples, THROATS, type ThroatName } from './laugh';

// Every sound is built here from noise and simple waves. The functions work on
// any audio context, so a test can also render them without a speaker.

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return buffer;
}

export function noise(ctx: BaseAudioContext, at: number, seconds?: number): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  source.loop = true;
  source.start(at, Math.random() * 5);
  if (seconds) source.stop(at + seconds);
  return source;
}

function filter(ctx: BaseAudioContext, type: BiquadFilterType, frequency: number, q = 0.7): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  f.Q.value = q;
  return f;
}

function envelope(ctx: BaseAudioContext, at: number, attack: number, peak: number, decay: number): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  return g;
}

/** The sound of a small empty room with hard walls. */
export function makeRoom(ctx: BaseAudioContext, seconds = 1.3): ConvolverNode {
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c);
    let low = 0;
    for (let i = 0; i < length; i++) {
      const fall = (1 - i / length) ** 3.2;
      low += ((Math.random() * 2 - 1) * fall - low) * 0.32;
      data[i] = low;
    }
  }
  const room = ctx.createConvolver();
  room.buffer = impulse;
  return room;
}

/** It begins on the other side of the wall. The last two breaths do not. */
export function laugh(ctx: BaseAudioContext, out: AudioNode, at: number, throat: ThroatName = 'near'): void {
  const samples = laughSamples(ctx.sampleRate, THROATS[throat]);
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buffer.getChannelData(0).set(samples);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const wall = filter(ctx, 'lowpass', 2100, 0.4);
  wall.frequency.setValueAtTime(2100, at);
  wall.frequency.setValueAtTime(2100, at + 1.9);
  wall.frequency.linearRampToValueAtTime(6500, at + 2.15);
  const side = ctx.createStereoPanner();
  side.pan.setValueAtTime(0.1, at);
  side.pan.setValueAtTime(0.1, at + 1.9);
  side.pan.linearRampToValueAtTime(-0.75, at + 2.15);
  source.connect(wall).connect(side).connect(out);
  source.start(at);
}

/** He blows the lamp out. */
export function blow(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  noise(ctx, at, 0.5).connect(filter(ctx, 'lowpass', 900)).connect(envelope(ctx, at, 0.05, 0.3, 0.28)).connect(out);
}

export function match(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  noise(ctx, at, 0.7).connect(filter(ctx, 'bandpass', 3200, 0.8)).connect(envelope(ctx, at, 0.03, 0.2, 0.5)).connect(out);
}

/** A spade, six times. The last one meets something that is not earth. */
export function dig(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  for (let i = 0; i < 6; i++) {
    const start = at + i * 0.95 + (i % 2) * 0.07;
    noise(ctx, start, 0.4).connect(filter(ctx, 'bandpass', 780 - i * 60, 0.9)).connect(envelope(ctx, start, 0.03, 0.3, 0.2)).connect(out);
    noise(ctx, start + 0.42, 0.5).connect(filter(ctx, 'lowpass', 420)).connect(envelope(ctx, start + 0.42, 0.04, 0.34, 0.26)).connect(out);
  }
  for (const [frequency, level] of [[1180, 0.12], [1975, 0.07], [2890, 0.03]]) {
    const ring = ctx.createOscillator();
    ring.frequency.value = frequency;
    ring.connect(envelope(ctx, at + 5.72, 0.002, level, 0.75)).connect(out);
    ring.start(at + 5.72);
    ring.stop(at + 6.6);
  }
}

/** Something small and hard falls on stone, and lies still. */
export function drop(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  [0, 0.21, 0.33, 0.39].forEach((offset, i) => {
    const start = at + offset;
    for (const [frequency, level] of [[1460, 0.11], [2380, 0.06], [3710, 0.025]]) {
      const ring = ctx.createOscillator();
      ring.frequency.value = frequency * (1 + i * 0.006);
      ring.connect(envelope(ctx, start, 0.002, level * 0.55 ** i, 0.3)).connect(out);
      ring.start(start);
      ring.stop(start + 0.5);
    }
  });
}

/** One owl, far away. A short breath, then a long one. */
export function owl(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  for (const [offset, length, level] of [[0, 0.34, 0.12], [0.85, 1.25, 0.2]]) {
    const start = at + offset;
    const voice = ctx.createOscillator();
    voice.frequency.setValueAtTime(330, start);
    voice.frequency.linearRampToValueAtTime(372, start + length * 0.25);
    voice.frequency.linearRampToValueAtTime(338, start + length);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(level, start + length * 0.3);
    g.gain.linearRampToValueAtTime(level * 0.7, start + length * 0.7);
    g.gain.linearRampToValueAtTime(0, start + length);
    voice.connect(g).connect(out);
    voice.start(start);
    voice.stop(start + length + 0.05);
    const air = ctx.createGain();
    air.gain.value = 0.12;
    noise(ctx, start, length).connect(filter(ctx, 'bandpass', 520, 3)).connect(air).connect(g);
  }
}

/** Scales over stone, coming nearer, and then not. */
export function hiss(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  for (let i = 0; i < 7; i++) {
    g.gain.linearRampToValueAtTime(0.05 + i * 0.022, at + i * 0.55 + 0.3);
    g.gain.linearRampToValueAtTime(0.012, at + i * 0.55 + 0.54);
  }
  g.gain.linearRampToValueAtTime(0, at + 4.1);
  const skin = filter(ctx, 'bandpass', 4200, 0.7);
  skin.frequency.linearRampToValueAtTime(2600, at + 4);
  noise(ctx, at, 4.3).connect(skin).connect(g).connect(out);
}

/** Hands in cold water. */
export function splash(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  for (let i = 0; i < 9; i++) {
    const start = at + i * 0.07 + Math.random() * 0.05;
    const drop = filter(ctx, 'bandpass', 600 + Math.random() * 900, 7);
    drop.frequency.setValueAtTime(drop.frequency.value, start);
    drop.frequency.linearRampToValueAtTime(drop.frequency.value * 1.6, start + 0.1);
    noise(ctx, start, 0.2).connect(drop).connect(envelope(ctx, start, 0.01, 0.45, 0.12)).connect(out);
  }
}

/** Two metal tongues and a lid. */
export function latch(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  for (const [offset, frequency] of [[0, 1500], [0.62, 1380]]) {
    const start = at + offset;
    noise(ctx, start, 0.1).connect(filter(ctx, 'bandpass', frequency, 9)).connect(envelope(ctx, start, 0.001, 2.2, 0.07)).connect(out);
    const thud = ctx.createOscillator();
    thud.frequency.value = 92;
    thud.connect(envelope(ctx, start, 0.004, 0.4, 0.16)).connect(out);
    thud.start(start);
    thud.stop(start + 0.3);
  }
}

/** Knuckles on thick wood. */
export function knock(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  [0, 0.78, 1.62].forEach((offset, i) => {
    const start = at + offset;
    const thump = ctx.createOscillator();
    thump.frequency.setValueAtTime(128 - i * 5, start);
    thump.frequency.exponentialRampToValueAtTime(58, start + 0.09);
    thump.connect(envelope(ctx, start, 0.003, 0.62, 0.17)).connect(out);
    thump.start(start);
    thump.stop(start + 0.3);
    noise(ctx, start, 0.06).connect(filter(ctx, 'bandpass', 620, 2)).connect(envelope(ctx, start, 0.001, 0.5, 0.035)).connect(out);
  });
}

/** Dry hinges: a slow row of small clicks that becomes a groan. */
export function door(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  const wood = filter(ctx, 'bandpass', 540, 5);
  const wood2 = filter(ctx, 'bandpass', 1240, 8);
  const level = ctx.createGain();
  level.gain.value = 2.6;
  wood.connect(level);
  wood2.connect(level);
  level.connect(out);
  let t = 0;
  while (t < 2.1) {
    const g = envelope(ctx, at + t, 0.001, 0.4 + Math.random() * 0.35, 0.016);
    noise(ctx, at + t, 0.03).connect(g);
    g.connect(wood);
    g.connect(wood2);
    t += 0.018 + 0.055 * Math.abs(Math.sin(t * 1.9 + 1.2)) + Math.random() * 0.008;
  }
}

export function bolt(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  for (const [offset, level, frequency] of [[0, 1.1, 1900], [0.16, 2.2, 900]]) {
    noise(ctx, at + offset, 0.08).connect(filter(ctx, 'bandpass', frequency, 5)).connect(envelope(ctx, at + offset, 0.001, level, 0.05)).connect(out);
  }
}

/** A pen case slides over paper. */
export function paper(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.07, at + 0.15);
  g.gain.linearRampToValueAtTime(0.02, at + 0.3);
  g.gain.linearRampToValueAtTime(0, at + 0.55);
  noise(ctx, at, 0.6).connect(filter(ctx, 'bandpass', 1500, 0.8)).connect(g).connect(out);
}

/** A shadow becomes stone. */
export function join(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  for (const [frequency, level] of [[41, 0.55], [61.6, 0.22], [82.6, 0.1]]) {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(frequency * 1.05, at);
    o.frequency.exponentialRampToValueAtTime(frequency, at + 0.5);
    o.connect(envelope(ctx, at, 0.06, level, 3.2)).connect(out);
    o.start(at);
    o.stop(at + 3.6);
  }
  noise(ctx, at, 1.3).connect(filter(ctx, 'lowpass', 190)).connect(envelope(ctx, at, 0.04, 0.5, 1.1)).connect(out);
}

// Dashti on D, in cents above the tonic. The fifth step leans down by a quarter tone.
const DASHTI = { d: 0, eKoron: 150, f: 300, g: 500, aKoron: 650, a: 700, bFlat: 800, c: 1000 };
type Degree = keyof typeof DASHTI;
const PHRASES: Record<'phraseA' | 'phraseB' | 'phraseC', [Degree, number, number][]> = {
  phraseA: [['a', 0, 0.5], ['aKoron', 2.6, 0.36], ['g', 5.4, 0.3]],
  phraseB: [['g', 0, 0.4], ['f', 2.2, 0.32], ['eKoron', 4.9, 0.28]],
  phraseC: [['aKoron', 0, 0.34], ['g', 3.1, 0.26]],
};

/** One plucked string (Karplus-Strong), rendered ahead of time. */
function pluck(ctx: BaseAudioContext, frequency: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, rate * 4, rate);
  const data = buffer.getChannelData(0);
  const period = rate / frequency;
  // The averaging below adds half a sample, and reading between two points takes some away.
  const size = Math.floor(period - 0.5) + 1;
  const tune = period - 0.5 - (size - 1);
  const ring = new Float32Array(size);
  let low = 0;
  for (let i = 0; i < size; i++) {
    low += (Math.random() * 2 - 1 - low) * 0.42;
    ring[i] = low;
  }
  let p = 0;
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const a = ring[p];
    const b = ring[(p + 1) % size];
    const value = a + (b - a) * (1 - tune);
    data[i] = value;
    ring[p] = 0.4985 * (value + last);
    last = value;
    p = (p + 1) % size;
  }
  const fade = rate * 0.5;
  for (let i = 0; i < fade; i++) data[data.length - 1 - i] *= i / fade;
  return buffer;
}

export function phrase(ctx: BaseAudioContext, out: AudioNode, at: number, name: keyof typeof PHRASES): void {
  for (const [degree, offset, level] of PHRASES[name]) {
    const source = ctx.createBufferSource();
    source.buffer = pluck(ctx, 146.83 * 2 ** (DASHTI[degree] / 1200));
    const g = ctx.createGain();
    g.gain.value = level;
    source.connect(g).connect(out);
    source.start(at + offset);
  }
}

/** Endless quiet beds. Returns the node to fade and a way to stop. */
export function bed(ctx: BaseAudioContext, name: AmbienceName): { out: GainNode; stop: () => void } {
  const out = ctx.createGain();
  const now = ctx.currentTime;
  const source = noise(ctx, now);
  const running: AudioScheduledSourceNode[] = [source];
  const sway = (target: AudioParam, frequency: number, depth: number): void => {
    const o = ctx.createOscillator();
    o.frequency.value = frequency;
    const g = ctx.createGain();
    g.gain.value = depth;
    o.connect(g).connect(target);
    o.start(now);
    running.push(o);
  };
  if (name === 'lamp') {
    const hiss = filter(ctx, 'bandpass', 2300, 0.5);
    const hissLevel = ctx.createGain();
    hissLevel.gain.value = 0.015;
    sway(hissLevel.gain, 0.9, 0.005);
    source.connect(hiss).connect(hissLevel).connect(out);
    const low = ctx.createGain();
    low.gain.value = 0.2;
    source.connect(filter(ctx, 'lowpass', 85)).connect(low).connect(out);
  } else if (name === 'wind') {
    const tube = filter(ctx, 'bandpass', 270, 3.4);
    sway(tube.frequency, 0.11, 90);
    sway(tube.frequency, 0.27, 35);
    const level = ctx.createGain();
    level.gain.value = 0.34;
    sway(level.gain, 0.083, 0.17);
    source.connect(tube).connect(level).connect(out);
  } else if (name === 'fly') {
    // One fly, against one window.
    source.stop(now);
    const wing = ctx.createOscillator();
    wing.type = 'sawtooth';
    wing.frequency.value = 188;
    sway(wing.frequency, 0.31, 14);
    sway(wing.frequency, 6.3, 5);
    const level = ctx.createGain();
    level.gain.value = 0.006;
    sway(level.gain, 0.17, 0.008);
    sway(level.gain, 0.53, 0.005);
    wing.connect(filter(ctx, 'bandpass', 900, 0.8)).connect(level).connect(out);
    wing.start(now);
    running.push(wing);
  } else if (name === 'hum') {
    // A tired voice behind wood. Four notes that go down, and a pause.
    source.stop(now);
    const loop = 13;
    const song: [Degree, number, number][] = [['g', 0.5, 2.2], ['aKoron', 3, 1.4], ['g', 4.6, 1.2], ['f', 6, 1.6], ['eKoron', 7.8, 2.8]];
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, rate * loop, rate);
    const data = buffer.getChannelData(0);
    for (const [degree, start, length] of song) {
      const frequency = 293.66 * 2 ** (DASHTI[degree] / 1200);
      let phase = 0;
      for (let i = 0; i < length * rate; i++) {
        const t = i / rate;
        const vibrato = 1 + 0.006 * Math.sin(t * 2 * Math.PI * 4.6) * Math.min(1, t);
        phase += (2 * Math.PI * frequency * vibrato) / rate;
        const swell = Math.sin(Math.PI * Math.min(1, t / length)) ** 0.7;
        data[Math.floor(start * rate) + i] += (Math.sin(phase) + Math.sin(phase * 2) * 0.22 + Math.sin(phase * 3) * 0.06) * swell * 0.5;
      }
    }
    const voice = ctx.createBufferSource();
    voice.buffer = buffer;
    voice.loop = true;
    const level = ctx.createGain();
    level.gain.value = 0.085;
    voice.connect(filter(ctx, 'lowpass', 620)).connect(level).connect(out);
    voice.start(now);
    running.push(voice);
  } else if (name === 'cart') {
    // Wheels on gravel, with the slow limp of an old horse.
    const gravel = filter(ctx, 'bandpass', 460, 0.8);
    const roll = ctx.createGain();
    roll.gain.value = 0.1;
    sway(roll.gain, 1.35, 0.05);
    sway(roll.gain, 0.9, 0.03);
    source.connect(gravel).connect(roll).connect(out);
    const creak = filter(ctx, 'bandpass', 1150, 24);
    sway(creak.frequency, 0.45, 160);
    const turn = ctx.createGain();
    turn.gain.value = 0.04;
    sway(turn.gain, 0.45, 0.04);
    source.connect(creak).connect(turn).connect(out);
  } else {
    const stream = filter(ctx, 'bandpass', 780, 1.1);
    sway(stream.frequency, 0.7, 170);
    sway(stream.frequency, 1.9, 90);
    const level = ctx.createGain();
    level.gain.value = 0.15;
    sway(level.gain, 0.43, 0.04);
    source.connect(stream).connect(level).connect(out);
  }
  return { out, stop: () => running.forEach((s) => s.stop()) };
}
