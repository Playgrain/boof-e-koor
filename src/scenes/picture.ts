import { track, type Track } from '../puzzles/trace';
import { girlShape, oldManShape } from '../shapes/figures';
import { line, moved, outline, type Knot, type Pt, type Shape } from '../shapes/geometry';

/**
 * The picture that returns through the whole game: a cypress, a stream, an old
 * man and a girl. Coordinates are scene units with the pen case in the middle.
 */
export const GROUND_Y = 606;

export type StrokeId = 'cypress' | 'stream' | 'oldMan' | 'girl';
interface Stroke {
  id: StrokeId;
  knots: Knot[];
  /** Width of the brush that uncovers the shape. */
  brush: number;
}

export const STROKES: Stroke[] = [
  { id: 'cypress', knots: [[452, 604], [446, 520], [454, 430], [450, 350], [462, 284]], brush: 150 },
  { id: 'stream', knots: [[846, 302], [884, 352], [832, 420], [872, 500], [822, 560], [840, 628]], brush: 190 },
  { id: 'oldMan', knots: [[660, 470], [622, 500], [590, 552], [612, 596], [676, 596]], brush: 130 },
  { id: 'girl', knots: [[1084, 388], [1096, 440], [1040, 462], [1098, 500], [1104, 604]], brush: 120 },
];

/** With every new case he sits a little nearer to the water. */
export const oldManShift = (round: number): number => round * 22;

const cypress = outline(
  [[436, 612, 1], [438, 586], [402, 560], [390, 500], [398, 430], [416, 364], [438, 312], [464, 274, 1], [470, 318], [492, 372], [508, 436], [512, 504], [498, 562], [464, 586], [466, 612, 1]],
  101, 3.2,
);
const stream = outline(
  [[838, 298, 1], [862, 324], [858, 352], [818, 392], [802, 430], [826, 476], [832, 506], [786, 552], [772, 600], [762, 690], [716, 790, 1], [968, 790, 1], [906, 690], [882, 600], [904, 548], [924, 496], [900, 448], [884, 414], [900, 376], [900, 338], [872, 310], [852, 298, 1]],
  102, 1.2,
);

export const GIRL_AT: Pt = [1094, GROUND_Y];
export const GIRL_SCALE = 1.22;
export const OLD_MAN_AT: Pt = [628, GROUND_Y];
export const OLD_MAN_SCALE = 1.22;

export function pictureShape(id: StrokeId, round = 0): Shape {
  switch (id) {
    case 'cypress':
      return [cypress];
    case 'stream':
      return [stream];
    case 'oldMan':
      return oldManShape('sit').map((p) => moved(p, OLD_MAN_AT[0] + oldManShift(round), OLD_MAN_AT[1], OLD_MAN_SCALE));
    case 'girl':
      return girlShape().map((p) => moved(p, GIRL_AT[0], GIRL_AT[1], GIRL_SCALE));
  }
}

const tracks = new Map<string, Track>();

export function strokeTrack(index: number, round: number): Track {
  const stroke = STROKES[index];
  const shift = stroke.id === 'oldMan' ? oldManShift(round) : 0;
  const key = `${index}:${shift}`;
  let found = tracks.get(key);
  if (!found) {
    found = track(line(stroke.knots.map(([x, y]) => [x + shift, y])));
    tracks.set(key, found);
  }
  return found;
}
