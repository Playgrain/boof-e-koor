import type { TextKey } from '../text';

export type SceneId = 'prologue' | 'uncle';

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
  | 'done';

export type Condition = Flag | `!${Flag}`;

/** Everything the story remembers. Plain data, so it can be saved as it is. */
export interface Story {
  flags: Partial<Record<Flag, boolean>>;
  /** Pen cases in the pile. */
  cases: number;
  carrying: 'flask' | null;
}

export type ActorId = 'painter' | 'uncle';
export type Pose = 'stand' | 'walk' | 'sit' | 'reach';
export type PropId = 'table' | 'stool' | 'door' | 'shelf' | 'flask' | 'opening' | 'steps';
export type StainId = 'steps';
export type HotspotId = PropId | 'uncle' | 'wall';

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

export type SoundName = 'knock' | 'door' | 'laugh' | 'join' | 'bolt' | 'paper' | 'phraseA' | 'phraseB' | 'phraseC';
export type AmbienceName = 'lamp' | 'wind' | 'water';
export type View = 'room' | 'case' | 'opening';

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
  | { do: 'goto'; scene: SceneId | 'title' };

/** What happens inside the living picture. */
export type PictureBeat = 'still' | 'offer' | 'look' | 'laugh';

export type Trigger = {
  on: 'enter' | 'ground' | `use:${HotspotId}` | `match:${StainId}`;
  if?: Condition[];
  run: Action[];
};

export interface HintDef {
  if: Condition[];
  text: TextKey;
  /** Where the owl looks. */
  x: number;
}

export interface SceneDef {
  id: SceneId;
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
