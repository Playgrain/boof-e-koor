import { actor, ambience, card, fade, flag, goto, puzzle, say, sound, view, wait, when } from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { newRoad, nobody, person } from '../room';
import { BED, sickroomProps } from '../sickroom';

export const twins: SceneDef = {
  id: 'twins',
  place: 'room',
  small: true,
  start: { flags: { drawn: true, roadDone: true, buried: true, sameFace: true, found: true }, cases: 0, carrying: null, road: newRoad },
  lamp: { x: 960, depth: 1.4 },
  lampFree: [],
  canWalk: ['up'],
  actors: {
    painter: person(BED.x, { depth: 6.1, lift: BED.lift, pose: 'sit', facing: -1 }),
    uncle: nobody(), girl: nobody(), nanny: person(900, { depth: 6.2, pose: 'sit' }),
  },
  props: sickroomProps(true),
  stains: [],
  hotspots: [{ id: 'nanny', label: 'thing.nanny', x: 900, y: 640, w: 130, h: 160 }],
  triggers: [
    { on: 'enter', run: [card('card.twins'), ambience('lamp'), wait(0.6), fade(0, 3), wait(1), say('twins.night')] },
    {
      on: 'use:nanny',
      run: [
        when(['again'], say('twins.uncle'), wait(0.6)),
        fade(1, 1), view('play'), fade(0, 2), wait(1.5), say('twins.dancer'), say('twins.brothers'), say('twins.room'),
        puzzle('twins'),
        fade(1, 0.1), sound('blow'), ambience(null), wait(2.2), sound('hiss', 'sound.hiss'), wait(5.5),
        flag('oneBack'), fade(0, 2.5), wait(1.2), say('twins.one'), wait(1), sound('laugh', 'sound.laughNear'), wait(3.8),
        say('twins.which'), puzzle('which'), wait(0.4), say('twins.yes'), wait(0.6),
        fade(1, 1.2), view('room'), actor('nanny', { x: 850, pose: 'stand', facing: -1 }), fade(0, 1.4), wait(0.6),
        say('twins.box'), wait(0.6), fade(1, 2.2), wait(0.8), card('card.end'), goto('title'),
      ],
    },
  ],
  hints: [{ if: [], text: 'hint.nanny', x: 900 }],
};
