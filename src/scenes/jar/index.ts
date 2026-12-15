import { ambience, card, fade, flag, goto, lamp, puzzle, say, sound, view, wait } from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { LAMP_HOME, SEAT, newRoad, nobody, person, roomProps } from '../room';

const props = roomProps();
props.stool.shown = 0;
props.bed.shown = 1;
props.jar.shown = 1;

export const jar: SceneDef = {
  id: 'jar',
  place: 'room',
  // Some of the pen cases have gone to make room for the jar.
  start: { flags: { drawn: true, roadDone: true, morning: true, buried: true }, cases: 4, carrying: null, road: newRoad },
  lamp: LAMP_HOME,
  lampFree: ['!sameFace'],
  canWalk: ['!sameFace'],
  actors: { painter: person(SEAT.painter - 60), uncle: nobody(), girl: nobody(), nanny: nobody() },
  props,
  stains: [],
  hotspots: [
    { id: 'jar', label: 'thing.jar', x: 545, y: 625, w: 130, h: 150, from: 440 },
    { id: 'bed', label: 'thing.bed', x: 1130, y: 670, w: 270, h: 100, from: 960 },
    { id: 'flask', label: 'thing.flask', x: 1385, y: 180, w: 100, h: 130, from: 1330 },
    { id: 'door', label: 'thing.door', x: 178, y: 520, w: 130, h: 300, from: 268 },
  ],
  triggers: [
    { on: 'enter', run: [card('card.jar'), ambience('lamp'), wait(0.6), fade(0, 3), wait(1), say('jar.home'), say('jar.dust')] },
    { on: 'use:bed', run: [say('guest.empty')] },
    { on: 'use:door', run: [say('uncle.bolt')] },
    { on: 'use:flask', run: [say('guest.flask')] },
    {
      on: 'use:jar',
      run: [
        fade(1, 0.9), view('jar'), fade(0, 1.6), wait(0.6), say('jar.face'), puzzle('jar'), flag('sameFace'),
        say('jar.same'), wait(0.6), say('jar.older'), ambience(null), sound('phraseB'), wait(1),
        // Only smoke. It takes the room first.
        fade(1, 1.4), view('smoke'), fade(0, 3), wait(4), say('jar.smoke'), wait(3), say('jar.room'), wait(6),
        fade(1, 5), lamp(0, 0.1), wait(1.5), goto('windows'),
      ],
    },
  ],
  hints: [{ if: [], text: 'hint.jarTable', x: 545 }],
};
