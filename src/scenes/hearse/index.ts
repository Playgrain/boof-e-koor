import { actor, ambience, card, carry, fade, flag, goto, puzzle, say, sound, view, wait, walk } from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { CASTERS, GRAVE } from '../../puzzles/burial';
import { LAMP_HOME, newRoad, nobody, person, roomProps } from '../room';

export const STREAM_X = 250;
const here = CASTERS.painter.at;

export const hearse: SceneDef = {
  id: 'hearse',
  place: 'burial',
  start: { flags: { drawn: true, roadDone: true, morning: true }, cases: 13, carrying: 'suitcase', road: newRoad },
  lamp: LAMP_HOME,
  lampFree: ['buried', '!buried'], // the lamp belongs to the puzzle here
  canWalk: ['buried'],
  actors: { painter: person(here.x), uncle: person(1340, { facing: -1 }), girl: nobody(), nanny: nobody() },
  props: roomProps(),
  stains: [],
  hotspots: [
    { id: 'stream', label: 'thing.stream', x: STREAM_X, y: 720, w: 230, h: 240, from: STREAM_X + 110, if: ['buried'] },
    { id: 'suitcase', label: 'thing.place', x: GRAVE.x, y: GRAVE.y, w: 230, h: 90, from: GRAVE.x - 130, if: ['buried'] },
  ],
  triggers: [
    {
      on: 'enter',
      run: [
        card('card.hearse'), view('ride'), ambience('cart'), wait(0.6), fade(0, 3), wait(2.5),
        say('hearse.waiting'), wait(5), say('hearse.houses'), wait(6),
        ambience(null), wait(1.6), sound('laugh', 'sound.laughNear'), wait(4), ambience('cart'), wait(3), say('hearse.silent'),
        fade(1, 2.5), ambience('wind'), view('room'), flag('arrived'), wait(1.4), fade(0, 3), wait(1),
        say('hearse.ground'), say('hearse.lamp'),
        puzzle('burial'), say('hearse.here'),
        // Dark, work, and time.
        fade(1, 1), ambience(null), wait(0.8), sound('dig', 'sound.dig'), wait(6.5),
        carry(null), flag('buried'), actor('uncle', { x: GRAVE.x - 170, facing: -1 }), actor('painter', { x: here.x + 60 }),
        ambience('wind'), fade(0, 2.6), wait(1.2), say('hearse.found'),
        walk('uncle', here.x + 170, 80), wait(0.8), carry('jar'), say('hearse.jar'), wait(0.4), say('hearse.money'),
        ambience(null), wait(1.4), sound('laugh', 'sound.laughNear'), wait(3.6), ambience('wind'),
        walk('uncle', 1520, 120), actor('uncle', { visible: false }), wait(0.6), say('hearse.ink'),
      ],
    },
    { on: 'use:suitcase', run: [say('hearse.grass')] },
    {
      on: 'use:stream',
      run: [
        fade(1, 0.8), view('wash'), ambience('water', 'sound.water'), fade(0, 1.4), wait(0.5), puzzle('wash'),
        ambience(null), say('hearse.spread'), wait(0.5), fade(1, 0.6), wait(0.8), goto('jar'),
      ],
    },
  ],
  hints: [
    { if: ['!buried'], text: 'hint.burial', x: GRAVE.x },
    { if: [], text: 'hint.stream', x: STREAM_X },
  ],
};
