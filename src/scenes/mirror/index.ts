import { ambience, card, fade, goto, picture, puzzle, say, sound, view, wait } from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { LAMP_HOME, newRoad, nobody, person, roomProps } from '../room';

export const mirror: SceneDef = {
  id: 'mirror',
  place: 'room',
  start: { flags: { drawn: true, buried: true, dressed: true }, cases: 0, carrying: null, road: newRoad },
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
        card('card.mirror'), view('mirror'), ambience('lamp'), wait(0.6), fade(0, 3.5), wait(1),
        say('hearse.ink'), say('mirror.face'), puzzle('mirror'),
        wait(1), ambience(null), wait(1.4), picture('laugh'), sound('laugh', 'sound.laughOwn'), wait(4.2), picture('still'), say('mirror.came'), wait(1.6),
        fade(1, 4), wait(2.4), goto('dawn'),
      ],
    },
  ],
  hints: [{ if: [], text: 'hint.mirror', x: 800 }],
};
