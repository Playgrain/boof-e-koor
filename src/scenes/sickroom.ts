import type { Prop, PropId } from '../engine/types';
import { roomProps } from './room';

/** The same room, smaller. The walls have come nearer and the door has moved with them. */
export const WALLS = { left: 262, right: 1338 };
export const WINDOWS = [{ x: 560, y: 190 }, { x: 880, y: 190 }];
export const BED = { x: 1100, lift: 42 };
export const DRAWING = { x: 720, y: 350 };

export function sickroomProps(found: boolean): Record<PropId, Prop> {
  const props = roomProps();
  const shown = found ? 1 : 0;
  props.door.x = 345;
  props.bed.x = BED.x;
  props.bed.shown = 1;
  props.table.x = 560;
  props.shelf.x = 1245;
  props.flask.x = 1245;
  props.stool.x = 715;
  props.jar.x = 590;
  props.knife.x = 528;
  props.jar.lift = 46;
  for (const id of ['stool', 'flask', 'jar', 'knife', 'drawing'] as const) props[id].shown = shown;
  return props;
}
