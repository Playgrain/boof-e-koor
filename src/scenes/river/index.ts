import { ambience, card, fade, goto, puzzle, say, sound, view, wait } from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { LAMP_HOME, newRoad, nobody, person, roomProps } from '../room';

/** Bright and without any sound. Everything happens in one view. */
export const river: SceneDef = {
  id: 'river',
  place: 'room',
  start: { flags: { drawn: true, roadDone: true, buried: true, sameFace: true, found: true, oneBack: true }, cases: 0, carrying: null, road: newRoad },
  lamp: LAMP_HOME,
  lampFree: ['up'],
  canWalk: ['up'],
  actors: { painter: person(0), uncle: nobody(), girl: nobody(), nanny: nobody() },
  props: roomProps(),
  stains: [],
  hotspots: [],
  triggers: [
    {
      on: 'enter',
      run: [
        card('card.river'), ambience(null), view('river'), wait(0.8), fade(0, 5), wait(1.6),
        say('river.city'), say('river.child'), wait(0.6), say('river.missing'),
        puzzle('river'), wait(0.8), say('river.here'), wait(1.6), say('river.never'), wait(1.4), sound('phraseA'), wait(4),
        fade(1, 0.1), wait(2), goto('other'),
      ],
    },
  ],
  hints: [{ if: [], text: 'hint.river', x: 694 }],
};
