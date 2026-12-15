import { BurialPuzzle } from './burial';
import { DisguisePuzzle, LaughPuzzle } from './disguise';
import { EyesPuzzle } from './eyes';
import { JarPuzzle } from './jar';
import { MirrorPuzzle, PenPuzzle } from './mirror';
import type { Puzzle } from './puzzle';
import { RiverPuzzle } from './river';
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
  river: () => new RiverPuzzle(),
  disguise: () => new DisguisePuzzle(),
  laugh: () => new LaughPuzzle(),
  mirror: () => new MirrorPuzzle(),
  pen: () => new PenPuzzle(),
} satisfies Record<string, () => Puzzle>;
