import type { Flag, SoundName } from '../engine/types';
import type { TextKey } from '../text';

/** Something in a puzzle that can be pressed or moved. The input layer makes a real button of it. */
export interface Handle {
  id: string;
  label: TextKey;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'press' | 'drag';
  /** Show the label as words on the screen. */
  text?: boolean;
}

/**
 * A puzzle that needs more than hotspots and the lamp. It knows nothing about
 * drawing, sound or the browser, so tests can solve it.
 */
export abstract class Puzzle {
  /** Sounds to play, collected by the world. */
  readonly sounds: SoundName[] = [];
  abstract readonly hint: TextKey;
  abstract done: boolean;
  /** 0 to 1 for the low tone. */
  closeness = 0;
  /** Goes up whenever the player gets further. */
  progress = 0;
  time = 0;
  /** Set this when the story should remember how it was solved. */
  flag: Flag | null = null;

  abstract handles(): Handle[];
  update(dt: number): void {
    this.time += dt;
  }
  press(id: string): void {
    void id;
  }
  /** The middle of the handle moves to this place. */
  drag(id: string, x: number, y: number): void {
    void [id, x, y];
  }
  /** A touch beside every handle. */
  touch(x: number, y: number): void {
    void [x, y];
  }
  /** For development and tests: one step toward the solution. */
  abstract solve(): void;
}
