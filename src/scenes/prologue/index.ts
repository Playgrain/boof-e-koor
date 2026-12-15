import { ambience, card, cases, fade, flag, goto, prop, say, sound, trace, view, wait, when } from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { LAMP_HOME, SEAT, newRoad, nobody, person, roomProps } from '../room';

export const prologue: SceneDef = {
  id: 'prologue',
  place: 'room',
  start: { flags: {}, cases: 7, carrying: null, road: newRoad },
  lamp: LAMP_HOME,
  lampFree: ['drawn'],
  canWalk: ['drawn'],
  actors: { painter: person(SEAT.painter, { pose: 'sit' }), uncle: nobody(), girl: nobody(), nanny: nobody() },
  props: roomProps(),
  stains: [],
  hotspots: [{ id: 'table', label: 'thing.table', x: 540, y: 640, w: 210, h: 130 }],
  triggers: [
    {
      on: 'enter',
      run: [card('card.prologue'), when(['again'], cases(2), prop('door', { open: 0.07 })), wait(0.6), ambience('lamp'), fade(0, 3.5), wait(1.2), say('prologue.work'), say('prologue.same')],
    },
    {
      on: 'use:table',
      if: ['!drawn'],
      run: [
        // By hand. Then the ink runs a little ahead. Then it hardly needs him.
        sound('paper'), fade(1, 0.8), view('case'), fade(0, 1.2),
        trace(0, 0.97), wait(1.2), say('prologue.one'),
        fade(1, 0.6), cases(1), sound('paper'), fade(0, 0.8),
        trace(1, 0.6), wait(0.8), say('prologue.tree'), say('prologue.one'),
        fade(1, 0.6), cases(1), sound('paper'), fade(0, 0.8),
        trace(2, 0.28), wait(0.8), say('prologue.one'),
        fade(1, 0.6), cases(1), sound('paper'), ambience(null), fade(0, 0.8),
        wait(2.4), say('prologue.pen'),
        trace(3, 0), wait(3),
        // Nobody puts this one on the pile. It will be there all the same.
        flag('drawn'), fade(1, 0.05), wait(1.2),
        goto('uncle'),
      ],
    },
  ],
  hints: [{ if: ['!drawn'], text: 'hint.table', x: 540 }],
};
