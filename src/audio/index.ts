import type { AmbienceName, SoundName } from '../engine/types';
import type { ThroatName } from './laugh';
import { bed, blow, bolt, door, join, knock, latch, laugh, dig, splash, hiss, drop, owl, makeRoom, match, noise, paper, phrase } from './voices';

/** Nothing exists until start() is called from the first input of the player. */
export class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private dry!: GainNode;
  private near!: GainNode;
  /** Which of the throats in laugh.ts he has. */
  throat: ThroatName = 'near';
  private wet!: ConvolverNode;
  private current: { name: AmbienceName; out: GainNode; stop: () => void } | null = null;
  private wanted: AmbienceName | null = null;
  private tone: { a: OscillatorNode; b: OscillatorNode; low: BiquadFilterNode; level: GainNode } | null = null;
  private pen: GainNode | null = null;
  private volume = 0.8;

  start(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = new AudioContext();
    } catch {
      return; // No audio here. The captions still work.
    }
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    // Nothing may ever be suddenly loud.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 6;
    limiter.ratio.value = 16;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.2;
    const ceiling = ctx.createGain();
    ceiling.gain.value = 0.7;
    this.master.connect(limiter).connect(ceiling).connect(ctx.destination);
    this.dry = ctx.createGain();
    this.dry.connect(this.master);
    this.wet = makeRoom(ctx);
    const wetLevel = ctx.createGain();
    wetLevel.gain.value = 0.5;
    this.dry.connect(this.wet).connect(wetLevel).connect(this.master);

    const scratch = ctx.createBiquadFilter();
    scratch.type = 'bandpass';
    scratch.frequency.value = 3100;
    scratch.Q.value = 1.2;
    this.pen = ctx.createGain();
    this.pen.gain.value = 0;
    noise(ctx, ctx.currentTime).connect(scratch).connect(this.pen).connect(this.master);
    this.near = ctx.createGain();
    this.near.connect(this.master);
    const little = ctx.createGain();
    little.gain.value = 0.1;
    this.near.connect(little).connect(this.wet);
    this.ambience(this.wanted);
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  pause(on: boolean): void {
    if (!this.ctx) return;
    void (on ? this.ctx.suspend() : this.ctx.resume());
  }

  play(name: SoundName): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const at = ctx.currentTime + 0.02;
    if (name === 'phraseA' || name === 'phraseB' || name === 'phraseC') phrase(ctx, this.dry, at, name);
    // He is close. Almost no room around the voice.
    else if (name === 'laugh') laugh(ctx, this.near, at, this.throat);
    else ({ knock, door, join, bolt, paper, latch, blow, match, dig, splash, hiss, drop, owl })[name](ctx, this.dry, at);
  }

  ambience(name: AmbienceName | null): void {
    this.wanted = name;
    const ctx = this.ctx;
    if (!ctx || this.current?.name === name) return;
    if (this.current) {
      const old = this.current;
      old.out.gain.setTargetAtTime(0, ctx.currentTime, name ? 0.7 : 0.12);
      setTimeout(() => {
        old.stop();
        old.out.disconnect();
      }, 5000);
      this.current = null;
    }
    if (!name) return;
    const next = bed(ctx, name);
    next.out.gain.value = 0;
    next.out.gain.setTargetAtTime(1, ctx.currentTime, 1.4);
    next.out.connect(this.master);
    this.current = { name, ...next };
  }

  /** Two low tones that beat against each other and become one as the shadow fits. */
  match(closeness: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!this.tone) {
      if (closeness <= 0) return;
      const [a, b] = [ctx.createOscillator(), ctx.createOscillator()];
      a.type = b.type = 'triangle';
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      const level = ctx.createGain();
      level.gain.value = 0;
      a.connect(low);
      b.connect(low);
      low.connect(level).connect(this.master);
      a.start();
      b.start();
      this.tone = { a, b, low, level };
    }
    const now = ctx.currentTime;
    const { a, b, low, level } = this.tone;
    a.frequency.setTargetAtTime(73.42, now, 0.05);
    b.frequency.setTargetAtTime(73.42 + (1 - closeness) * 7, now, 0.05);
    low.frequency.setTargetAtTime(110 + closeness ** 2 * 520, now, 0.08);
    level.gain.setTargetAtTime(closeness ** 1.5 * 0.2, now, 0.12);
  }

  /** The pen on the case, as loud as it is fast. */
  scratch(speed: number): void {
    if (!this.ctx || !this.pen) return;
    this.pen.gain.setTargetAtTime(Math.min(0.03, speed * 0.00007), this.ctx.currentTime, 0.04);
  }
}
