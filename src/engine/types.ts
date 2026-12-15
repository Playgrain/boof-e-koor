import type { puzzles } from '../puzzles';
import type { Road } from '../puzzles/road';
import type { TextKey } from '../text';

export type PuzzleName = keyof typeof puzzles;

export type SceneId = 'prologue' | 'uncle' | 'search' | 'guest' | 'hearse' | 'jar' | 'windows' | 'twins' | 'river' | 'other' | 'mirror' | 'dawn';

export type Flag =
  | 'drawn' // the three pen cases are finished
  | 'knocked'
  | 'uncleIn'
  | 'wantsWine' // the flask has been tried and is too high
  | 'stepsReal'
  | 'up' // the painter stands on the steps
  | 'sawPicture'
  | 'sawWall'
  | 'hasFlask'
  | 'uncleGone'
  | 'done'
  | 'firstWalk' | 'secondWalk' | 'sameTree' | 'feet' // what he has noticed on the road
  | 'roadDone' // the house has appeared
  | 'lying'
  | 'cold' // he has touched her hand
  | 'eyesDrawn'
  | 'morning'
  | 'arrived'
  | 'buried'
  | 'sameFace'
  | 'found' // the missing things are back
  | 'oneBack' // one brother has come out
  | 'looked' // through the gap of the other door
  | 'dressed' // he looks like the old man, and will from now on
  | 'left' // the old man has been seen leaving
  | 'drawAgain' | 'penDown' // the two endings
  | 'again'; // this is not the first time

export type Condition = Flag | `!${Flag}`;

/** Everything the story remembers. Plain data, so it can be saved as it is. */
export interface Story {
  flags: Partial<Record<Flag, boolean>>;
  /** Pen cases in the pile. */
  cases: number;
  carrying: 'flask' | 'suitcase' | 'jar' | null;
  road: Road;
}

export type ActorId = 'painter' | 'uncle' | 'girl' | 'nanny';
export type Pose = 'stand' | 'walk' | 'sit' | 'reach' | 'lie';
export type PropId = 'table' | 'stool' | 'door' | 'shelf' | 'flask' | 'opening' | 'steps' | 'bed' | 'suitcase' | 'jar' | 'knife' | 'drawing';
export type StainId = 'steps';
export type HotspotId = PropId | 'uncle' | 'wall' | 'girl' | 'tree0' | 'tree1' | 'tree2' | 'house' | 'stream' | 'windows' | 'nanny' | 'cloak';

export interface Actor {
  x: number;
  depth: number;
  /** Height above the floor, for standing on things. */
  lift: number;
  pose: Pose;
  facing: 1 | -1;
  visible: boolean;
  /** Opacity of the shadow. It can outlast the body. */
  shadow: number;
}

export interface Prop {
  x: number;
  depth: number;
  /** Bottom edge above the floor. */
  lift: number;
  /** Opacity, and for the door how far it stands open. */
  shown: number;
  open: number;
}

export interface StainDef {
  id: StainId;
  prop: PropId;
  x: number;
  scale: number;
  /** The stain only answers under these conditions. */
  if: Condition[];
}

export interface Hotspot {
  id: HotspotId;
  label: TextKey;
  /** Middle and size of the area, in scene units. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where the painter stands to use it. Leave out if it is already within reach. */
  from?: number;
  if?: Condition[];
}

export type SoundName = 'knock' | 'door' | 'laugh' | 'join' | 'bolt' | 'paper' | 'latch' | 'splash' | 'dig' | 'hiss' | 'drop' | 'owl' | 'blow' | 'match' | 'phraseA' | 'phraseB' | 'phraseC';
export type AmbienceName = 'lamp' | 'wind' | 'water' | 'cart' | 'fly' | 'hum';
export type View = 'room' | 'case' | 'opening' | 'eyes' | 'ride' | 'wash' | 'jar' | 'smoke' | 'window' | 'play' | 'river' | 'gap' | 'mirror' | 'leaving' | 'empty';

export type Action =
  | { do: 'wait'; seconds: number }
  | { do: 'say'; key: TextKey; card?: boolean }
  | { do: 'sound'; name: SoundName; caption?: TextKey }
  | { do: 'ambience'; name: AmbienceName | null; caption?: TextKey }
  | { do: 'flag'; flag: Flag; value: boolean }
  | { do: 'actor'; id: ActorId; set: Partial<Actor> }
  | { do: 'walk'; id: ActorId; x: number; speed?: number }
  | { do: 'climb'; id: ActorId; points: { x: number; depth: number; lift: number }[] }
  | { do: 'prop'; id: PropId; set: Partial<Prop>; seconds?: number }
  | { do: 'shadow'; id: ActorId; to: number; seconds: number }
  | { do: 'view'; view: View }
  | { do: 'fade'; to: number; seconds: number }
  | { do: 'lamp'; lit: number; seconds: number }
  | { do: 'trace'; round: number; runsOnAfter: number }
  | { do: 'cases'; add: number }
  | { do: 'carry'; what: Story['carrying'] }
  | { do: 'picture'; beat: PictureBeat }
  /** A draft: the flame is pushed toward the stool and comes back. */
  | { do: 'draft'; dx: number; depth: number; seconds: number }
  /** Walks away while the picture fades. */
  | { do: 'leave'; id: ActorId; x: number; seconds: number }
  /** One of the three trees, or none. */
  | { do: 'road'; tree: number | null }
  | { do: 'puzzle'; name: PuzzleName }
  /** Steps that only happen under conditions, checked when they are reached. */
  | { do: 'when'; if: Condition[]; run: Action[] }
  | { do: 'goto'; scene: SceneId | 'title' };

/** What happens inside the living picture. */
export type PictureBeat = 'still' | 'offer' | 'look' | 'stop' | 'laugh';

export type Trigger = {
  on: 'enter' | 'ground' | 'edge' | `use:${HotspotId}` | `match:${StainId}`;
  if?: Condition[];
  run: Action[];
};

export interface HintDef {
  if: Condition[];
  text: TextKey;
  /** Where the owl looks. On the road this is the right tree. */
  x: number | 'tree';
}

export interface SceneDef {
  id: SceneId;
  place: 'room' | 'road' | 'burial' | 'corridor';
  /** Gray light from the windows instead of the lamp. */
  day?: boolean;
  /** The room of part two, with nearer walls. */
  small?: boolean;
  /** State of the story when the chapter is opened directly. */
  start: Story;
  lamp: { x: number; depth: number };
  /** The lamp can be moved under these conditions. */
  lampFree: Condition[];
  /** The painter can walk under these conditions. */
  canWalk: Condition[];
  actors: Record<ActorId, Actor>;
  props: Record<PropId, Prop>;
  stains: StainDef[];
  hotspots: Hotspot[];
  triggers: Trigger[];
  hints: HintDef[];
}
