import { actor, ambience, card, fade, flag, goto, lamp, prop, puzzle, say, sound, view, wait, walk } from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { LAMP_HOME, newRoad, nobody, person, roomProps } from '../room';

const props = roomProps();
props.stool.shown = 0;
props.bed.shown = 1;
props.door.open = 1;

export const guest: SceneDef = {
  id: 'guest',
  place: 'room',
  // The flask is back on its shelf. The pile has grown again.
  start: { flags: { drawn: true, roadDone: true }, cases: 13, carrying: null, road: { ...newRoad } },
  lamp: LAMP_HOME,
  lampFree: ['lying', '!eyesDrawn'],
  canWalk: [],
  actors: {
    painter: person(400, { facing: -1 }),
    uncle: nobody(),
    nanny: nobody(),
    girl: person(178, { depth: 9, shadow: 0, visible: false }),
  },
  props,
  stains: [],
  hotspots: [
    { id: 'girl', label: 'thing.girl', x: 1130, y: 655, w: 270, h: 120, from: 960, if: ['lying', '!eyesDrawn'] },
    { id: 'table', label: 'thing.table', x: 540, y: 650, w: 130, h: 120, from: 430, if: ['lying'] },
    { id: 'flask', label: 'thing.flask', x: 1385, y: 180, w: 100, h: 130, from: 1330, if: ['lying', '!eyesDrawn'] },
    { id: 'suitcase', label: 'thing.suitcase', x: 315, y: 655, w: 140, h: 110, from: 420, if: ['morning'] },
    { id: 'bed', label: 'thing.bed', x: 1130, y: 670, w: 270, h: 100, from: 960, if: ['morning'] },
    { id: 'door', label: 'thing.door', x: 178, y: 520, w: 130, h: 300, from: 268, if: ['lying'] },
  ],
  triggers: [
    {
      on: 'enter',
      run: [
        card('card.guest'), wait(0.6), ambience('wind'), fade(0, 2.6), wait(1.4),
        actor('girl', { visible: true }), wait(2.4), actor('girl', { depth: 6.4 }),
        walk('girl', 900, 92), actor('painter', { facing: 1 }), prop('door', { open: 0 }, 2), sound('bolt'), ambience('lamp'),
        say('guest.house'), walk('girl', 1080, 92), wait(1.2),
        actor('girl', { x: 1130, depth: 6.1, lift: 42, pose: 'lie' }), wait(1.4), lamp(0.72, 2.5),
        say('guest.bed'), flag('lying'),
      ],
    },
    { on: 'use:girl', if: ['!cold'], run: [wait(0.6), say('guest.cold'), wait(0.8), say('guest.closed'), flag('cold')] },
    {
      on: 'use:girl',
      run: [
        fade(1, 1), view('eyes'), ambience(null), sound('paper'), fade(0, 1.2), say('guest.draw'),
        puzzle('eyes'),
        wait(1.6), say('guest.right'), wait(1.2),
        // The lamp decides. What follows is dark, one sound, and hours.
        flag('eyesDrawn'), fade(1, 0.15), sound('blow'), view('room'), lamp(0, 0.1),
        actor('girl', { visible: false }), actor('painter', { x: 760, facing: -1, pose: 'sit' }),
        prop('suitcase', { shown: 1 }), prop('knife', { shown: 1, x: 572, lift: 98 }), wait(4.5), sound('latch', 'sound.latch'), wait(5),
        fade(0, 0.1), lamp(0.62, 4), wait(1.5), say('guest.morning'), actor('painter', { pose: 'stand' }), flag('morning'),
      ],
    },
    { on: 'use:table', if: ['morning'], run: [say('guest.drawing')] },
    { on: 'use:table', run: [say('uncle.count')] },
    { on: 'use:flask', run: [actor('painter', { pose: 'reach' }), wait(0.8), say('guest.flask'), actor('painter', { pose: 'stand' })] },
    { on: 'use:bed', run: [say('guest.empty')] },
    { on: 'use:door', if: ['!morning'], run: [say('uncle.bolt')] },
    { on: 'use:door', run: [say('guest.alone')] },
    {
      on: 'use:suitcase',
      run: [
        wait(0.5), say('guest.heavy'), wait(1.2), sound('knock', 'sound.knock'), wait(3), say('uncle.knock'),
        fade(1, 2), flag('done'), wait(1), goto('hearse'),
      ],
    },
  ],
  hints: [
    { if: ['!eyesDrawn'], text: 'hint.girl', x: 1130 },
    { if: [], text: 'hint.suitcase', x: 315 },
  ],
};
