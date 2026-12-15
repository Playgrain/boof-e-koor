import { actor, ambience, fade, flag, goto, lamp, prop, puzzle, say, sound, trace, view, wait, when } from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { LAMP_HOME, SEAT, newRoad, nobody, person, roomProps } from '../room';

/** The first room again. There is no card: it is still the same night. */
export const dawn: SceneDef = {
  id: 'dawn',
  place: 'room',
  day: true,
  start: { flags: { drawn: true }, cases: 7, carrying: null, road: newRoad },
  lamp: LAMP_HOME,
  lampFree: ['up'],
  canWalk: ['!done'],
  actors: { painter: person(SEAT.painter, { pose: 'sit' }), uncle: nobody(), girl: nobody(), nanny: nobody() },
  props: roomProps(),
  stains: [],
  hotspots: [
    { id: 'door', label: 'thing.door', x: 178, y: 520, w: 130, h: 300, from: 268, if: ['!done'] },
    { id: 'table', label: 'thing.table', x: 540, y: 640, w: 210, h: 130, from: 430, if: ['!done'] },
    { id: 'flask', label: 'thing.flask', x: 1385, y: 180, w: 100, h: 130, from: 1330, if: ['!done'] },
  ],
  triggers: [
    {
      on: 'enter',
      run: [
        ambience('wind'), wait(1), fade(0, 5), wait(1.6), say('dawn.woke'), say('dawn.jar'), actor('painter', { pose: 'stand' }), wait(0.4),
        say('dawn.weight'), wait(0.4), prop('door', { open: 0.55 }, 2.6), sound('door', 'sound.door'), wait(1.2),
      ],
    },
    {
      on: 'use:door',
      if: ['!left'],
      run: [fade(1, 0.8), view('leaving'), fade(0, 1.6), wait(5), say('dawn.uncle'), wait(3), fade(1, 1.4), view('room'), flag('left'), fade(0, 1.2)],
    },
    { on: 'use:door', run: [say('dawn.fog')] },
    { on: 'use:flask', run: [say('uncle.wall')] },
    { on: 'use:table', if: ['!left'], run: [say('dawn.jar')] },
    {
      on: 'use:table',
      run: [
        actor('painter', { x: SEAT.painter, pose: 'sit', facing: 1 }), wait(1), sound('paper'), ambience(null),
        fade(1, 0.9), view('empty'), fade(0, 1.6), wait(0.8), say('dawn.empty'), puzzle('pen'), flag('done'),
        when(['drawAgain'], view('case'), trace(3, 0), wait(2.5), say('prologue.same'), sound('phraseC'), wait(3), fade(1, 3)),
        when(['penDown'], sound('blow'), lamp(0, 0.1), fade(1, 0.15), wait(7), sound('owl', 'sound.owl'), wait(6)),
        wait(1), goto('title'),
      ],
    },
  ],
  hints: [
    { if: ['!left'], text: 'hint.leaving', x: 178 },
    { if: [], text: 'hint.table', x: 540 },
  ],
};
