import { actor, ambience, card, fade, flag, goto, leave, road, say, sound, wait, when } from '../../engine/actions';
import type { Action, Hotspot, SceneDef, Trigger } from '../../engine/types';
import { TREES } from '../../puzzles/road';
import { LAMP_HOME, newRoad, nobody, person, roomProps } from '../room';

const START = 290;
export const HOUSE = { door: 1240, girl: 1180 };

/** The fog closes, and the road begins again. Or it ends at his own door. */
const onward = (tree: number | null, x: number): Action[] => [
  leave('painter', x, 1.5), road(tree), actor('painter', { x: START, facing: 1, pose: 'stand' }), wait(0.9),
  when(['!roadDone'],
    fade(0, 1.8), wait(0.4),
    when(['!sameTree'], say('search.same'), flag('sameTree')),
    when(['secondWalk', '!feet'], say('search.feet'), flag('feet')),
    when(['firstWalk', '!secondWalk'], say('search.tree'), flag('secondWalk')),
    flag('firstWalk')),
  when(['roadDone'],
    ambience(null), actor('girl', { x: HOUSE.girl, visible: true, pose: 'sit', facing: -1, shadow: 0 }), wait(1),
    fade(0, 3), wait(1.2), say('search.house'), wait(0.8), say('search.someone')),
];

const trees = TREES.map((x, i): Hotspot => ({
  id: `tree${i as 0 | 1 | 2}`, label: 'thing.tree', x, y: 520, w: 150, h: 380, from: x - 70, if: ['!roadDone'],
}));

export const search: SceneDef = {
  id: 'search',
  place: 'road',
  start: { flags: { drawn: true }, cases: 12, carrying: null, road: newRoad },
  lamp: LAMP_HOME,
  lampFree: ['morning'],
  canWalk: [],
  actors: { painter: person(START), uncle: nobody(), girl: nobody(), nanny: nobody() },
  props: roomProps(),
  stains: [],
  hotspots: [
    ...trees,
    { id: 'house', label: 'thing.someone', x: 1205, y: 590, w: 190, h: 270, from: 1060, if: ['roadDone'] },
  ],
  triggers: [
    { on: 'enter', run: [card('card.search'), ambience('wind'), wait(0.6), fade(0, 4), wait(1), say('search.nights'), say('search.road')] },
    ...TREES.map((x, i): Trigger => ({ on: `use:tree${i as 0 | 1 | 2}`, run: onward(i, x + 170) })),
    // Walking out of the picture is also a choice. It is never the right one.
    { on: 'edge', if: ['!roadDone'], run: onward(null, 1600) },
    {
      on: 'use:house',
      run: [
        wait(0.8), say('search.waiting'), wait(0.8), actor('girl', { pose: 'stand' }), wait(1.6), sound('door', 'sound.door'),
        fade(1, 2.4), wait(0.8), goto('guest'),
      ],
    },
  ],
  hints: [
    { if: ['!roadDone'], text: 'hint.road', x: 'tree' },
    { if: ['roadDone'], text: 'hint.house', x: HOUSE.door },
  ],
};
