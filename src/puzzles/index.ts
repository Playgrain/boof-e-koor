import { BurialPuzzle } from './burial';
import { EyesPuzzle } from './eyes';
import { JarPuzzle } from './jar';
import type { Puzzle } from './puzzle';
import { TwinsPuzzle, WhichPuzzle } from './twins';
import { WashPuzzle } from './wash';
import { WindowsPuzzle } from './windows';

export const puzzles = {
  eyes: () => new EyesPuzzle(),
  burial: () => new BurialPuzzle(),
  wash: () => new WashPuzzle(),
  jar: () => new JarPuzzle(),
  windows: () => new WindowsPuzzle(),
  twins: () => new TwinsPuzzle(),
  which: () => new WhichPuzzle(),
} satisfies Record<string, () => Puzzle>;
