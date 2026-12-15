import { LAUGH_BURSTS } from '../config';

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

/**
 * The laugh. Short puffs of breath pushed through a throat that is too narrow,
 * with a rough low tone below. The spaces between them are slightly wrong.
 */
export function laugh(ctx: BaseAudioContext, out: AudioNode, at: number): void {
  const throat = ctx.createGain();
  throat.gain.value = 3.6;
  for (const [frequency, q, level] of [[410, 6, 1], [930, 8, 0.75], [1720, 9, 0.3]]) {
    const formant = filter(ctx, 'bandpass', frequency, q);
    formant.frequency.setValueAtTime(frequency * 1.06, at);
    formant.frequency.linearRampToValueAtTime(frequency * 0.84, at + 1.7);
    const g = ctx.createGain();
    g.gain.value = level;
    throat.connect(formant).connect(g).connect(out);
  }
  // A short echo of itself makes it hollow, like a jar.
  const echo = ctx.createDelay(0.1);
  echo.delayTime.value = 0.0134;
  const back = ctx.createGain();
  back.gain.value = 0.55;
  throat.connect(echo);
  echo.connect(back).connect(echo);
  const hollow = ctx.createGain();
  hollow.gain.value = 0.16;
  echo.connect(filter(ctx, 'lowpass', 1300)).connect(hollow).connect(out);
  // Cut the loop afterwards, so that nothing keeps running.
  back.gain.setValueAtTime(0.55, at + 2.2);
  back.gain.linearRampToValueAtTime(0, at + 2.4);

  LAUGH_BURSTS.forEach((offset, i) => {
    const start = at + offset;
    const last = i === LAUGH_BURSTS.length - 1;
    const level = [0.55, 0.85, 1, 0.8, 0.6, 0.42][i];
    const decay = last ? 0.42 : 0.1 + i * 0.012;

    const breath = envelope(ctx, start, 0.012, 0.75 * level, decay);
    noise(ctx, start, decay + 0.1).connect(breath).connect(throat);

    const voice = ctx.createOscillator();
    voice.type = 'sawtooth';
    const pitch = [104, 112, 106, 97, 88, 74][i];
    voice.frequency.setValueAtTime(pitch * 1.12, start);
    voice.frequency.exponentialRampToValueAtTime(pitch * 0.78, start + decay);
    // The rasp: the tone is broken many times a second.
    const rasp = ctx.createOscillator();
    rasp.type = 'square';
    rasp.frequency.value = 31 + i * 1.7;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    const broken = ctx.createGain();
    broken.gain.value = 0.5;
    rasp.connect(depth).connect(broken.gain);
    const body = envelope(ctx, start, 0.016, 0.5 * level, decay * 0.85);
    voice.connect(broken).connect(body).connect(throat);
    for (const o of [voice, rasp]) {
      o.start(start);
      o.stop(start + decay + 0.1);
    }
  });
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
export function bed(ctx: BaseAudioContext, name: 'lamp' | 'wind' | 'water'): { out: GainNode; stop: () => void } {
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
