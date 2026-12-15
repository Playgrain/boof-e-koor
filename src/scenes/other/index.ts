import { actor, ambience, card, fade, flag, goto, picture, prop, puzzle, say, sound, view, wait, walk } from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { CLOAK, DOOR, HERE } from '../../puzzles/disguise';
import { newRoad, nobody, person, roomProps } from '../room';

export const other: SceneDef = {
  id: 'other',
  place: 'corridor',
  start: { flags: { drawn: true, roadDone: true, buried: true, sameFace: true, found: true, oneBack: true }, cases: 0, carrying: null, road: newRoad },
  lamp: { x: DOOR.x, depth: 1.4 },
  lampFree: ['up'], // the lamp belongs to the puzzle
  canWalk: ['!dressed'],
  actors: { painter: person(620), uncle: nobody(), girl: nobody(), nanny: nobody() },
  props: roomProps(),
  stains: [],
  hotspots: [
    { id: 'door', label: 'thing.gap', x: DOOR.x, y: 450, w: 220, h: 400, from: 850, if: ['!dressed'] },
    { id: 'cloak', label: 'thing.hooks', x: (CLOAK.x + 545) / 2, y: 420, w: 240, h: 220, from: 590, if: ['!dressed'] },
  ],
  triggers: [
    {
      on: 'enter',
      run: [card('card.other'), wait(0.6), ambience('hum', 'sound.hum'), fade(0, 3.2), wait(1.4), say('other.wife'), say('other.sings')],
    },
    {
      on: 'use:door',
      if: ['!looked'],
      run: [
        fade(1, 0.8), view('gap'), fade(0, 1.8), wait(2.4), say('other.all'), wait(2.4), say('other.chair'), wait(1.8),
        fade(1, 0.8), view('room'), flag('looked'), fade(0, 1), wait(0.4), say('other.open'),
      ],
    },
    { on: 'use:door', run: [say('other.open')] },
    { on: 'use:cloak', if: ['!looked'], run: [say('other.cloak')] },
    {
      on: 'use:cloak',
      run: [
        walk('painter', HERE.x), actor('painter', { facing: 1 }), wait(0.3), puzzle('disguise'), flag('dressed'),
        say('other.fits'), say('other.sleeve'), walk('painter', 850, 62), wait(0.8),
        puzzle('laugh'),
        // She stops. Then the laugh he has heard all his life, from his own mouth.
        ambience(null), wait(1.5), picture('laugh'), sound('laugh', 'sound.laughOwn'), wait(4.4), picture('still'),
        sound('door', 'sound.door'), prop('door', { open: 1 }, 3), wait(0.8),
        fade(1, 0.1), sound('blow'), wait(4.5), sound('drop', 'sound.drop'), wait(7), goto('mirror'),
      ],
    },
  ],
  hints: [
    { if: ['!looked'], text: 'hint.gap', x: DOOR.x },
    { if: [], text: 'hint.cloak', x: CLOAK.x },
  ],
};
