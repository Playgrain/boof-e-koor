// Plays the finished chapters in a real browser with real input and saves screenshots.
// Usage: npm run dev, then: node scripts/play.mjs [en|fa] [mouse|keys|touch] [url] [first chapter] [speed]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const [lang = 'en', mode = 'mouse', url = 'http://localhost:5173/', from = 'prologue', speed = '1'] = process.argv.slice(2);
const dir = `shots/${lang}-${mode}`;
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const fingers = mode === 'touch';
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: lang === 'fa' ? 'fa-IR' : 'en-US', hasTouch: fingers, isMobile: fingers });
/** One finger with the same methods as page.mouse. It sends touches only, so nothing can work by mouse alone. */
const cdp = fingers ? await page.context().newCDPSession(page) : null;
let [fx, fy, touching] = [0, 0, false];
const touch = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: fx, y: fy }] });
const finger = {
  async move(x, y, { steps = 1 } = {}) {
    const [x0, y0] = [fx, fy];
    for (let i = 1; i <= steps; i++) {
      [fx, fy] = [x0 + ((x - x0) * i) / steps, y0 + ((y - y0) * i) / steps];
      if (touching) await touch('touchMove');
    }
  },
  async down() {
    touching = true;
    await touch('touchStart');
  },
  async up() {
    touching = false;
    await touch('touchEnd');
  },
  click: (x, y) => page.touchscreen.tap(x, y),
};
const hand = fingers ? finger : page.mouse;
const choose = (selector) => (fingers ? page.tap(selector) : page.click(selector));
const problems = [];
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
page.on('pageerror', (e) => problems.push(e.message));
page.on('request', (r) => !r.url().startsWith(url) && !/^(data|blob):/.test(r.url()) && problems.push(`outside request: ${r.url()}`));

let n = 0;
const shot = async (name) => page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${name}.png` });
const wait = (ms) => page.waitForTimeout(ms);
const state = () => page.evaluate(() => {
  const w = window.koor.world;
  return { line: w.line?.key ?? null, free: w.free, flags: w.story.flags, scene: w.scene.id, view: w.view, trace: w.trace && { ...w.trace }, beat: w.picture.beat, lamp: { ...w.lamp }, stain: { ...w.stains.steps }, eyes: w.puzzling ? w.puzzle.state : null, puzzling: w.puzzling, spot: w.puzzle?.progress, road: w.story.road, open: window.koor.ui.open };
});
const seen = new Set();
/** Reads every line until the condition holds. */
async function until(done, what, seconds = 60) {
  for (let t = 0; t < seconds * 10; t++) {
    const s = await state();
    if (done(s)) return s;
    if (s.line) {
      await wait(250);
      if (mode === 'keys') await page.keyboard.press('Space');
      else await hand.click(30, 300);
      if (!seen.has(s.line)) {
        seen.add(s.line);
        await wait(80);
        await shot(s.line.replace('.', '-'));
      }
      // Only if the first press did not already finish it.
      if ((await state()).line !== s.line) continue;
      if (mode === 'keys') await page.keyboard.press('Space');
      else await hand.click(30, 300);
    }
    await wait(100);
  }
  throw new Error(`Stuck: ${what} ${JSON.stringify(await state())}`);
}
const free = () => until((s) => s.free, 'waiting to be free');
/** Puzzle answers, straight from the game's own logic. */
const ask = (path, name, ...args) => page.evaluate(async ([p, n, a]) => { const v = (await import(p))[n]; return typeof v === 'function' ? v(...a) : v; }, [path, name, args]);
async function press(id) {
  if (mode === 'keys') await focus(id).then(() => page.keyboard.press('Enter'));
  else await choose(`#spots [data-id="${id}"]`);
}
/** Moves a handle near to a place, the last part slowly, as a hand would. */
async function pull(id, goal, steps = 14) {
  if (mode === 'keys') {
    await focus(`handle:${id}`);
    for (const [axis, less, more] of [['x', 'ArrowLeft', 'ArrowRight'], ['y', 'ArrowUp', 'ArrowDown']]) {
      for (let i = 0; i < 80; i++) {
        const d = await page.evaluate(([n, a, g]) => { const h = window.koor.world.handles().find((x) => x.id === n); return h ? g[a] - h[a] : 0; }, [id, axis, goal]);
        if (Math.abs(d) < 4) break;
        await page.keyboard.down(d < 0 ? less : more);
        await wait(Math.min(900, Math.max(16, Math.abs(d) * 3)));
        await page.keyboard.up(d < 0 ? less : more);
      }
    }
    return;
  }
  const k = 1280 / 1600;
  const h = await page.evaluate((n) => window.koor.world.handles().find((x) => x.id === n), id);
  await hand.move(h.x * k, h.y * k);
  await hand.down();
  await hand.move(goal.x * k, goal.y * k, { steps });
  await wait(120);
  await hand.up();
}
async function focus(id) {
  for (let i = 0; i < 30; i++) {
    if ((await page.evaluate(() => document.activeElement?.dataset?.id)) === id) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`cannot reach ${id} with Tab`);
}
async function use(id) {
  await free();
  await press(id);
}

const chapters = {
  async prologue() {
    await free();
    await shot('room');
    await use('table');
    for (let round = 0; round < 3; round++) {
      await until((s) => s.trace?.round === round, `case ${round}`);
      await wait(1300);
      if (mode === 'keys') {
        await page.keyboard.down('Enter');
        await page.waitForFunction((r) => window.koor.world.trace?.round !== r, round, { timeout: 60000 });
        await page.keyboard.up('Enter');
      } else {
        const box = await page.locator('#stage').boundingBox();
        for (let stroke = 0; stroke < 4; stroke++) {
          await page.waitForFunction((s) => !window.koor.world.trace || window.koor.world.trace.stroke >= s, stroke);
          const points = await page.evaluate(async ([s, r]) => (await import('/src/scenes/picture.ts')).strokeTrack(s, r).points, [stroke, round]);
          const at = ([x, y]) => [box.x + (x * box.width) / 1600, box.y + (y * box.height) / 900];
          await hand.move(...at(points[0]));
          await hand.down();
          for (let i = 0; i < points.length; i += 3) {
            await hand.move(...at(points[i]), { steps: 2 });
            if (round === 0 && i >= points.length * 0.5 && i < points.length * 0.5 + 3) await shot(`stroke-${stroke}`);
          }
          await hand.move(...at(points.at(-1)), { steps: 2 });
          await hand.up();
        }
      }
      await wait(500);
      await shot(`case-${round}`);
    }
    await until((s) => s.trace?.round === 3 && s.trace.stroke === 2, 'self drawing');
    await shot('self-drawing');
  },
  async uncle() {
    await until((s) => s.scene === 'uncle' && s.free, 'chapter 1');
    await use('door');
    await wait(3600);
    await shot('doorway');
    await wait(4200);
    await shot('uncle-walks');
    await free();
    await shot('uncle-sits');
    await use('flask');
    await until((s) => s.flags.wantsWine, 'too high');
    await use('stool');
    await until((s) => s.line === 'uncle.stool', 'the stool');
    await free();

    if (mode === 'keys') {
      for (let i = 0; i < 20; i++) {
        if ((await page.evaluate(() => document.activeElement?.dataset?.id)) === 'handle:lamp') break;
        await page.keyboard.press('Tab');
      }
      const lamp = () => page.evaluate(() => ({ ...window.koor.world.lamp, real: window.koor.world.stains.steps }));
      for (const [key, test] of [['ArrowRight', (l) => l.x >= 750], ['ArrowUp', (l) => l.depth >= 2.48]]) {
        await page.keyboard.down(key);
        while (!test(await lamp())) await wait(16);
        await page.keyboard.up(key);
      }
    } else {
      const b = await page.locator('#spots [data-id="handle:lamp"]').boundingBox();
      const [x, y, k] = [b.x + b.width / 2, b.y + b.height / 2, 1280 / 1600];
      await hand.move(x, y);
      await hand.down();
      await hand.move(x - 200 * k, y, { steps: 10 });
      await wait(200);
      await shot('lamp-left');
      await hand.move(x + 110 * k, y - 15 * k, { steps: 20 });
      await wait(300);
      await shot('lamp-near');
      const goal = await page.evaluate(async () => {
        const { solveLamp, floorY } = await import('/src/light/projection.ts');
        const w = window.koor.world;
        const g = solveLamp(w.props.stool, w.scene.stains[0]);
        return [g.x - w.lamp.x, floorY(g.depth) - w.lampY];
      });
      await hand.move(x + (110 + goal[0]) * k, y + (-15 + goal[1]) * k, { steps: 8 });
      await wait(700);
      await hand.up();
    }
    await page.waitForFunction(() => window.koor.world.stains.steps.joined > 0.5, undefined, { timeout: 8000 });
    await shot('joining');
    await until((s) => s.flags.stepsReal && s.free, 'steps');
    await shot('steps');
    await use('steps');
    await wait(1500);
    await shot('climbing');
    await until((s) => s.flags.up && s.free, 'up');
    await shot('top');
    await use('opening');
    await until((s) => s.beat === 'look', 'she looks');
    await wait(900);
    await shot('she-looks');
    await until((s) => s.beat === 'laugh', 'he laughs');
    await wait(420);
    await shot('he-laughs');
    await free();
    await shot('only-wall');
    await use('wall');
    await wait(300);
    await use('flask');
    await until((s) => s.flags.hasFlask && s.free, 'flask');
    if (mode === 'keys') await page.keyboard.press('KeyA');
    else await hand.click(400, 600);
    await until((s) => s.flags.uncleGone, 'down');
    await wait(300);
    await shot('shadow-stays');
    await free();
    await shot('alone');
    await page.keyboard.press('Escape');
    await wait(300);
    await shot('menu');
    await page.keyboard.press('Escape');
    await use('door');
    await wait(4500);
    await free();
    await use('table');
  },
  async search() {
    await until((s) => s.scene === 'search' && s.free, 'the road');
    await shot('road-0');
    const right = async () => ask('/src/puzzles/road.ts', 'wrongShadow', (await state()).road);
    await use(`tree${((await right()) + 1) % 3}`);
    await until((s) => s.road.walks === 1 && s.free, 'the same road');
    await shot('road-again');
    for (let loop = 1; loop <= 3; loop++) {
      await use(`tree${await right()}`);
      await until((s) => s.road.loop === loop && s.free, 'onward');
      await shot(`road-${loop}`);
    }
    await use('house');
  },
  async guest() {
    await until((s) => s.scene === 'guest' && s.flags.lying && s.free, 'she lies down');
    await shot('lying');
    await use('girl');
    await until((s) => s.flags.cold, 'cold');
    await use('girl');
    await until((s) => s.eyes && !s.line, 'the drawing');
    const answers = await ask('/src/puzzles/eyes.ts', 'ANSWERS');
    for (let round = 0; round < 3; round++) {
      await press('handle:lamp');
      await until((s) => s.eyes?.seen, 'her eyes');
      await shot(`eyes-open-${round}`);
      await press('handle:lamp');
      await page.waitForSelector('#spots [data-id="handle:stroke0"]:not([hidden])');
      await wait(500);
      await shot(`strokes-${round}`);
      if (round === 1) {
        await press('handle:stroke0');
        await wait(200);
        await shot('wrong-stroke');
        await until((s) => !s.eyes.wrong, 'fading');
      }
      await press(`handle:stroke${answers[round]}`);
    }
    await wait(300);
    await shot('eyes-done');
    await until((s) => s.flags.morning && s.free, 'morning');
    await shot('suitcase');
    await use('suitcase');
  },
  async hearse() {
    await until((s) => s.scene === 'hearse' && s.view === 'ride' && s.line === 'hearse.houses', 'the ride');
    await until((s) => s.puzzling, 'the burial ground');
    await shot('burial-start');
    await pull('lamp', { x: 620, y: 760 });
    await wait(400);
    await shot('burial-closer');
    await pull('lamp', { x: 470, y: 792 });
    await wait(900);
    await shot('burial-solved');
    await until((s) => s.flags.buried && s.free, 'the jar');
    await shot('after');
    await use('stream');
    await until((s) => s.puzzling, 'the water');
    for (let i = 0; i < 4; i++) {
      await wait(700);
      await shot(`wash-${i}`);
      await press('handle:hands');
      await wait(900);
    }
  },
  async jar() {
    await until((s) => s.scene === 'jar' && s.free, 'home');
    await shot('home');
    await use('jar');
    await until((s) => s.puzzling, 'the jar');
    await shot('jar-start');
    for (let i = 0; i < 40; i++) {
      const turn = await page.evaluate(() => window.koor.world.puzzle.turn);
      if (Math.abs(turn) < 0.05) break;
      if (mode === 'keys') {
        await focus('handle:jar');
        const key = turn > 0 ? 'ArrowLeft' : 'ArrowRight';
        await page.keyboard.down(key);
        await wait(Math.min(700, Math.max(16, Math.abs(turn) * 500)));
        await page.keyboard.up(key);
      } else await pull('jar', { x: 800 - Math.max(-320, Math.min(320, turn * 235)), y: 720 });
    }
    await shot('jar-turned');
    await pull('sheet', { x: 800, y: 430 });
    await wait(900);
    await shot('jar-same');
    await until((s) => s.view === 'smoke', 'the smoke');
    await wait(5000 / Number(speed));
    await shot('smoke');
    await until((s) => s.line === 'jar.room', 'the room goes');
    await wait(3000 / Number(speed));
    await shot('smoke-late');
  },
  async windows() {
    await until((s) => s.scene === 'windows' && s.free, 'the sickroom');
    await shot('sickroom');
    await use('windows');
    await until((s) => s.puzzling, 'the street');
    await wait(700);
    await shot('butcher');
    for (const good of ['stool', 'flask', 'drawing', 'knife', 'jar']) {
      for (let i = 0; i < 12; i++) {
        if (await page.evaluate((n) => { const p = window.koor.world.puzzle; return p.side === 'seller' && p.goods.includes(n); }, good)) break;
        await press('handle:turn');
        await wait(650);
        if (i === 0) await shot(`look-${good}`);
      }
      await press(`handle:${good}`);
      await wait(250);
    }
    await wait(1300 / Number(speed));
    await shot('seller-looks');
  },
  async twins() {
    await until((s) => s.scene === 'twins' && s.free, 'the night');
    await shot('night');
    await use('nanny');
    await until((s) => s.puzzling, 'the play');
    await shot('play');
    const goals = await page.evaluate(() => { const w = window.koor.world; const b = w.puzzle.brothers; const k = b.map((x) => x.x); w.puzzle.solve(); const g = b.map((x) => x.x); b.forEach((x, i) => (x.x = k[i])); return w.handles().map((h, i) => ({ x: g[i], y: h.y })); });
    await pull('brother0', goals[0]);
    await shot('play-one');
    await pull('brother1', goals[1]);
    await wait(700);
    await shot('play-both');
    await until((s) => s.puzzling && s.flags.oneBack, 'which one');
    await wait(400);
    await shot('which');
    await press('handle:second');
  },
  async river() {
    await until((s) => s.scene === 'river' && s.puzzling, 'the river');
    await shot('river-start');
    await pull('self', { x: 330, y: 640 });
    await wait(300);
    await shot('river-wrong');
    await pull('self', { x: 760, y: 500 });
    await wait(150);
    await shot('river-near');
    await pull('self', { x: 694, y: 486 });
    await until((s) => s.line === 'river.here', 'the picture');
    await shot('river-right');
  },
  async other() {
    await until((s) => s.scene === 'other' && s.free, 'the corridor');
    await shot('corridor');
    await use('door');
    await until((s) => s.flags.looked && s.free, 'the gap');
    await use('cloak');
    await until((s) => s.puzzling, 'the cloak');
    await shot('disguise-start');
    await press('handle:cloak');
    await wait(700);
    await press('handle:scarf');
    await wait(700);
    await shot('disguise-worn');
    await press('handle:back');
    await wait(900);
    await shot('disguise-bent');
    await pull('lamp', { x: 474, y: 764 });
    await wait(900);
    await shot('disguise-fits');
    await until((s) => s.puzzling && s.flags.dressed, 'one thing left');
    await wait(300);
    await shot('laugh-word');
    await press('handle:laugh');
    await wait(2600 / Number(speed));
    await shot('laughing');
  },
  async mirror() {
    await until((s) => s.scene === 'mirror' && s.puzzling, 'the mirror');
    await shot('mirror-dark');
    await pull('lamp', { x: 480, y: 760 });
    await wait(900);
    await shot('mirror-half');
    await pull('lamp', { x: 620, y: 750 });
    await wait(2400 / Number(speed));
    await shot('mirror-light');
  },
  async dawn() {
    await until((s) => s.scene === 'dawn' && s.free, 'dawn');
    await shot('dawn');
    await use('door');
    await until((s) => s.flags.left && s.free, 'the fog');
    await use('table');
    await until((s) => s.puzzling, 'the pen');
    await wait(300);
    await shot('choice');
    await press(lang === 'fa' ? 'handle:draw' : 'handle:down');
  },
};

try {
  await page.goto(url);
  await page.waitForFunction(() => window.koor?.ui.open === 'title');
  await wait(900);
  await shot('title');
  const press = (key) => (mode === 'keys' ? page.keyboard.press('Enter') : choose(`[data-key="${key}"]`));
  await press('title.begin');
  await wait(300);
  await shot('light');
  if (mode === 'keys') {
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Tab');
  }
  await press('light.done');
  await wait(300);
  await shot('note');
  await press('note.continue');
  await page.evaluate((s) => (window.koor.speed = s), Number(speed));
  if (from !== 'prologue') await page.evaluate((id) => window.koor.enter(id), from);
  const order = Object.keys(chapters);
  for (const id of order.slice(order.indexOf(from))) await chapters[id]();
  await until((s) => s.open === 'title', 'back to the title');
  await shot('title-again');
  console.log(`${lang} ${mode}: played to the end, ${n} screenshots in ${dir}`);
} catch (e) {
  await shot('FAILED');
  console.log(`${lang} ${mode}: ${e.message} ${JSON.stringify(await state())}`);
  process.exitCode = 1;
}
console.log(problems.length ? `problems:\n${problems.join('\n')}` : 'no console errors, no outside requests');
await browser.close();
