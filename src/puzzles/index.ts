import { BurialPuzzle } from './burial';
import { EyesPuzzle } from './eyes';
import { JarPuzzle } from './jar';
import type { Puzzle } from './puzzle';
import { WashPuzzle } from './wash';

export const puzzles = {
  eyes: () => new EyesPuzzle(),
  burial: () => new BurialPuzzle(),
  wash: () => new WashPuzzle(),
  jar: () => new JarPuzzle(),
} satisfies Record<string, () => Puzzle>;
