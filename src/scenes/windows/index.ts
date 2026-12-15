import { actor, ambience, card, fade, flag, goto, prop, puzzle, say, sound, view, wait, walk } from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { newRoad, nobody, person } from '../room';
import { BED, WINDOWS, sickroomProps } from '../sickroom';

const past = { drawn: true, roadDone: true, buried: true, sameFace: true };

export const windows: SceneDef = {
  id: 'windows',
  place: 'room',
  small: true,
  day: true,
  start: { flags: past, cases: 0, carrying: null, road: newRoad },
  // Where the gray light comes from. There is no flame by day.
  lamp: { x: 1000, depth: 0.8 },
  lampFree: ['found', '!found'],
  canWalk: ['up'],
  actors: {
    painter: person(BED.x, { depth: 6.1, lift: BED.lift, pose: 'sit', facing: -1 }),
    uncle: nobody(), girl: nobody(), nanny: nobody(),
  },
  props: sickroomProps(false),
  stains: [],
  hotspots: [
    ...WINDOWS.map((w) => ({ id: 'windows' as const, label: 'thing.window' as const, ...w, w: 110, h: 130, if: ['!found' as const] })),
  ],
  triggers: [
    {
      on: 'enter',
      run: [
        card('card.windows'), ambience('fly'), wait(0.6), fade(0, 4), wait(1.4), say('windows.ill'), wait(0.6),
        sound('door'), prop('door', { open: 1 }, 1.6), actor('nanny', { x: 345, depth: 9, visible: true, shadow: 1, facing: 1 }), wait(0.6),
        actor('nanny', { depth: 6.3 }), walk('nanny', 940, 105), wait(0.8), say('windows.nanny'), wait(0.6),
        walk('nanny', 345, 105), actor('nanny', { visible: false, shadow: 0 }), prop('door', { open: 0 }, 1.4), wait(1),
        say('windows.shadow'), say('windows.missing'),
      ],
    },
    {
      on: 'use:windows',
      run: [
        fade(1, 0.7), view('window'), fade(0, 1), puzzle('windows'),
        ambience(null), wait(0.8), say('windows.up'), wait(0.8), sound('laugh', 'sound.laughStreet'), wait(4),
        fade(1, 0.15), view('room'), flag('found'),
        prop('stool', { shown: 1 }), prop('flask', { shown: 1 }), prop('jar', { shown: 1 }), prop('knife', { shown: 1 }), prop('drawing', { shown: 1 }),
        wait(1.6), fade(0, 2), wait(1), say('windows.back'), wait(1), fade(1, 2.4), wait(0.6), goto('twins'),
      ],
    },
  ],
  hints: [{ if: [], text: 'hint.window', x: WINDOWS[1].x }],
};
