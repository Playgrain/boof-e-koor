import {
  actor, ambience, card, carry, cases, climb, draft, fade, flag, goto, lamp, picture, prop, say, shadow, sound, view, wait, walk, when,
} from '../../engine/actions';
import type { SceneDef } from '../../engine/types';
import { LAMP_HOME, OPENING, SEAT, STEPS, newRoad, nobody, person, roomProps } from '../room';

const WALL = 9.6;
const left = STEPS.x - STEPS.run * 1.5;
const step = (n: number): { x: number; depth: number; lift: number } => ({
  x: left + STEPS.run * (n - 0.5), depth: WALL, lift: STEPS.rise * n,
});
const foot = { x: left - 30, depth: WALL, lift: 0 };
const floor = { x: 810, depth: 6, lift: 0 };

const goUp = [climb('painter', [foot, step(1), step(2), step(3)]), actor('painter', { facing: 1 }), flag('up')];
const goDown = [climb('painter', [step(2), step(1), foot, floor]), flag('up', false)];

export const uncle: SceneDef = {
  id: 'uncle',
  place: 'room',
  start: { flags: { drawn: true }, cases: 11, carrying: null, road: newRoad },
  lamp: LAMP_HOME,
  lampFree: ['uncleIn', '!stepsReal'],
  canWalk: ['!up'],
  actors: { painter: person(SEAT.painter, { pose: 'sit' }), uncle: nobody(), girl: nobody(), nanny: nobody() },
  props: roomProps(),
  stains: [{ id: 'steps', prop: 'stool', x: STEPS.x, scale: STEPS.scale, if: ['uncleIn', '!stepsReal'] }],

  hotspots: [
    { id: 'door', label: 'thing.door', x: 178, y: 520, w: 130, h: 300, from: 268, if: ['!up'] },
    { id: 'uncle', label: 'thing.uncle', x: 660, y: 655, w: 120, h: 150, from: 760, if: ['uncleIn', '!uncleGone', '!up'] },
    { id: 'table', label: 'thing.table', x: 540, y: 660, w: 130, h: 110, from: 430, if: ['uncleIn', '!up'] },
    { id: 'stool', label: 'thing.stool', x: 900, y: 665, w: 140, h: 140, from: 800, if: ['uncleIn', '!uncleGone', '!up'] },
    { id: 'steps', label: 'thing.steps', x: STEPS.x, y: 510, w: 300, h: 300, from: 950, if: ['stepsReal', '!uncleGone', '!up'] },
    { id: 'flask', label: 'thing.flask', x: 1385, y: 180, w: 100, h: 130, from: 1330, if: ['uncleIn', '!stepsReal'] },
    { id: 'flask', label: 'thing.flask', x: 1385, y: 180, w: 100, h: 130, from: 950, if: ['stepsReal', '!uncleGone', '!up'] },
    { id: 'flask', label: 'thing.flask', x: 1385, y: 180, w: 100, h: 130, if: ['up', '!hasFlask'] },
    { id: 'opening', label: 'thing.opening', ...OPENING, w: 90, h: 90, if: ['up', '!sawPicture'] },
    { id: 'wall', label: 'thing.wall', ...OPENING, w: 90, h: 90, if: ['up', 'sawPicture'] },
  ],

  triggers: [
    {
      on: 'enter',
      run: [
        card('card.uncle'), wait(0.8), fade(0, 2.5), wait(2),
        sound('knock', 'sound.knock'), wait(2.6), actor('painter', { pose: 'stand' }), wait(0.6),
        say('uncle.knock'), flag('knocked'),
      ],
    },
    {
      on: 'use:door',
      if: ['!uncleIn'],
      run: [
        sound('bolt'), wait(0.7), sound('door', 'sound.door'), ambience('wind'), prop('door', { open: 1 }, 2.4), wait(1.4),
        actor('painter', { facing: -1 }),
        // He is suddenly in the doorway. Nobody saw him step into it.
        actor('uncle', { x: 178, depth: 9, visible: true, shadow: 1, facing: 1 }), wait(2.2),
        walk('painter', 400, 70), actor('painter', { facing: -1 }), wait(0.5),
        actor('uncle', { depth: 6.4 }), walk('uncle', SEAT.uncle, 78), actor('uncle', { pose: 'sit', facing: -1 }),
        actor('painter', { facing: 1 }), prop('door', { open: 0 }, 1.6), sound('bolt'), wait(1.2),
        say('uncle.came'), wait(1), say('uncle.cases'), wait(0.8), say('uncle.wine'), flag('uncleIn'),
      ],
    },
    { on: 'use:door', run: [say('uncle.bolt')] },
    { on: 'use:uncle', run: [say('uncle.evening')] },
    { on: 'use:stool', run: [say('uncle.stool')] },
    {
      on: 'use:flask',
      if: ['!stepsReal'],
      run: [actor('painter', { pose: 'reach' }), wait(1), say('uncle.high'), actor('painter', { pose: 'stand' }),
        when(['!wantsWine'], wait(0.5), draft(130, 1.15, 4.2), wait(0.3), say('uncle.draft')), flag('wantsWine'),
      ],
    },

    {
      on: 'match:steps',
      run: [prop('steps', { shown: 1 }), sound('join', 'sound.join'), flag('stepsReal'), wait(1.6), sound('phraseA')],
    },
    // The light is only there once he stands beside it.
    { on: 'use:steps', run: [prop('opening', { shown: 1 }), ...goUp] },
    { on: 'use:flask', if: ['!up'], run: [prop('opening', { shown: 1 }), ...goUp] },
    { on: 'use:flask', if: ['!sawPicture'], run: [say('uncle.light')] },
    { on: 'ground', if: ['!sawPicture'], run: [...goDown] },

    {
      on: 'use:opening',
      run: [
        ambience(null), fade(1, 1.6), view('opening'), picture('still'), wait(0.8),
        ambience('water', 'sound.water'), fade(0, 3), wait(2.5), say('uncle.picture'),
        picture('offer'), wait(4), picture('look'), wait(2.6), say('uncle.her'), wait(1.2),
        // Everything stops. Even the water.
        picture('stop'), ambience(null), wait(1.5),
        picture('laugh'), sound('laugh', 'sound.laugh'), wait(4.1),
        fade(1, 0.12),
        // While he was looking, the room was left alone.
        flag('sawPicture'), prop('opening', { shown: 0 }), actor('uncle', { visible: false }), cases(1), view('room'),
        wait(1.8), fade(0, 1.6),
      ],
    },
    { on: 'use:wall', run: [say('uncle.wall'), flag('sawWall')] },
    { on: 'use:flask', if: ['!sawWall'], run: [say('uncle.wall'), flag('sawWall')] },
    { on: 'use:flask', run: [actor('painter', { pose: 'reach' }), wait(0.7), prop('flask', { shown: 0 }), carry('flask'), actor('painter', { pose: 'stand' }), flag('hasFlask')] },
    { on: 'ground', if: ['!sawWall'], run: [say('uncle.wall'), flag('sawWall')] },
    { on: 'ground', if: ['!hasFlask'], run: [actor('painter', { pose: 'reach' }), wait(0.7), prop('flask', { shown: 0 }), carry('flask'), flag('hasFlask'), actor('painter', { pose: 'stand' })] },
    // His shadow is still sitting there. It leaves once the painter is down.
    {
      on: 'ground',
      run: [...goDown, flag('uncleGone'), wait(0.6), shadow('uncle', 0, 2.2), prop('steps', { shown: 0 }), wait(0.4), say('uncle.dust')],
    },
    {
      on: 'use:table',
      if: ['uncleGone'],
      run: [
        wait(0.5), say('uncle.count'), wait(0.6), say('uncle.gone'), sound('phraseB'), wait(1.4), flag('done'),
        lamp(0, 3.5), wait(1), fade(1, 0.6), ambience(null), wait(0.8), goto('search'),
      ],
    },
    { on: 'use:table', run: [say('uncle.count')] },
  ],

  hints: [
    { if: ['!uncleIn'], text: 'hint.door', x: 178 },
    { if: ['!stepsReal', '!wantsWine'], text: 'hint.shelf', x: 1385 },
    { if: ['!stepsReal'], text: 'hint.lamp', x: STEPS.x },
    { if: ['!up', '!sawPicture'], text: 'hint.climb', x: STEPS.x },
    { if: ['!sawPicture'], text: 'hint.opening', x: OPENING.x },
    { if: ['!sawWall'], text: 'hint.back', x: OPENING.x },
    { if: ['!hasFlask'], text: 'hint.flask', x: 1385 },
    { if: ['!uncleGone'], text: 'hint.down', x: 700 },
    { if: ['!done'], text: 'hint.where', x: 540 },
  ],
};
