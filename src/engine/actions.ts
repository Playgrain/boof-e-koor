import type { Action, Actor, ActorId, AmbienceName, Condition, Flag, PictureBeat, Prop, PropId, PuzzleName, SceneId, SoundName, Story, View } from './types';
import type { TextKey } from '../text';

// Short names for story steps, so that scenes read like a script. Each returns plain data.
export const wait = (seconds: number): Action => ({ do: 'wait', seconds });
export const say = (key: TextKey): Action => ({ do: 'say', key });
export const card = (key: TextKey): Action => ({ do: 'say', key, card: true });
export const sound = (name: SoundName, caption?: TextKey): Action => ({ do: 'sound', name, caption });
export const ambience = (name: AmbienceName | null, caption?: TextKey): Action => ({ do: 'ambience', name, caption });
export const flag = (name: Flag, value = true): Action => ({ do: 'flag', flag: name, value });
export const actor = (id: ActorId, set: Partial<Actor>): Action => ({ do: 'actor', id, set });
export const walk = (id: ActorId, x: number, speed?: number): Action => ({ do: 'walk', id, x, speed });
export const climb = (id: ActorId, points: { x: number; depth: number; lift: number }[]): Action => ({ do: 'climb', id, points });
export const prop = (id: PropId, set: Partial<Prop>, seconds?: number): Action => ({ do: 'prop', id, set, seconds });
export const shadow = (id: ActorId, to: number, seconds: number): Action => ({ do: 'shadow', id, to, seconds });
export const view = (name: View): Action => ({ do: 'view', view: name });
export const fade = (to: number, seconds: number): Action => ({ do: 'fade', to, seconds });
export const lamp = (lit: number, seconds: number): Action => ({ do: 'lamp', lit, seconds });
export const trace = (round: number, runsOnAfter: number): Action => ({ do: 'trace', round, runsOnAfter });
export const cases = (add: number): Action => ({ do: 'cases', add });
export const carry = (what: Story['carrying']): Action => ({ do: 'carry', what });
export const picture = (beat: PictureBeat): Action => ({ do: 'picture', beat });
export const draft = (dx: number, depth: number, seconds: number): Action => ({ do: 'draft', dx, depth, seconds });
export const leave = (id: ActorId, x: number, seconds: number): Action => ({ do: 'leave', id, x, seconds });
export const road = (tree: number | null): Action => ({ do: 'road', tree });
export const puzzle = (name: PuzzleName): Action => ({ do: 'puzzle', name });
export const when = (conditions: Condition[], ...run: Action[]): Action => ({ do: 'when', if: conditions, run });
export const goto = (scene: SceneId | 'title'): Action => ({ do: 'goto', scene });
