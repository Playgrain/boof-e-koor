// Plays the finished chapters in a real browser with real input and saves screenshots.
// Usage: npm run dev, then: node scripts/play.mjs [en|fa] [mouse|keys] [url]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const [lang = 'en', mode = 'mouse', url = 'http://localhost:5173/'] = process.argv.slice(2);
const dir = `shots/${lang}-${mode}`;
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: lang === 'fa' ? 'fa-IR' : 'en-US' });
const problems = [];
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
page.on('pageerror', (e) => problems.push(e.message));
page.on('request', (r) => !r.url().startsWith(url) && !/^(data|blob):/.test(r.url()) && problems.push(`outside request: ${r.url()}`));

let n = 0;
const shot = async (name) => page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${name}.png` });
const wait = (ms) => page.waitForTimeout(ms);
const state = () => page.evaluate(() => {
  const w = window.koor.world;
  return { line: w.line?.key ?? null, free: w.free, flags: w.story.flags, scene: w.scene.id, view: w.view, trace: w.trace && { ...w.trace }, beat: w.picture.beat, lamp: { ...w.lamp }, stain: { ...w.stains.steps }, open: window.koor.ui.open };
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
      else await page.mouse.click(30, 300);
      if (!seen.has(s.line)) {
        seen.add(s.line);
        await wait(80);
        await shot(s.line.replace('.', '-'));
      }
      if (mode === 'keys') await page.keyboard.press('Space');
      else await page.mouse.click(30, 300);
    }
    await wait(100);
  }
  throw new Error(`Stuck: ${what} ${JSON.stringify(await state())}`);
}
const free = () => until((s) => s.free, 'waiting to be free');
async function use(id) {
  await free();
  if (mode === 'keys') {
    for (let i = 0; i < 20; i++) {
      if ((await page.evaluate(() => document.activeElement?.dataset?.id)) === id) break;
      await page.keyboard.press('Tab');
    }
    await page.keyboard.press('Enter');
  } else await page.click(`#spots [data-id="${id}"]`);
}

try {
  await page.goto(url);
  await page.waitForFunction(() => window.koor?.ui.open === 'title');
  await wait(900);
  await shot('title');
  await (mode === 'keys' ? page.keyboard.press('Enter') : page.click('[data-key="title.begin"]'));
  await wait(400);
  await shot('note');
  await (mode === 'keys' ? page.keyboard.press('Enter') : page.click('[data-key="note.continue"]'));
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
        await page.mouse.move(...at(points[0]));
        await page.mouse.down();
        for (let i = 0; i < points.length; i += 3) {
          await page.mouse.move(...at(points[i]), { steps: 2 });
          if (round === 0 && i >= points.length * 0.5 && i < points.length * 0.5 + 3) await shot(`stroke-${stroke}`);
        }
        await page.mouse.move(...at(points.at(-1)), { steps: 2 });
        await page.mouse.up();
      }
    }
    await wait(500);
    await shot(`case-${round}`);
  }
  await until((s) => s.trace?.round === 3 && s.trace.stroke === 2, 'self drawing');
  await shot('self-drawing');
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
      if ((await page.evaluate(() => document.activeElement?.dataset?.id)) === 'lamp') break;
      await page.keyboard.press('Tab');
    }
    const lamp = () => page.evaluate(() => ({ ...window.koor.world.lamp, real: window.koor.world.stains.steps }));
    for (const [key, test] of [['ArrowRight', (l) => l.x >= 750], ['ArrowUp', (l) => l.depth >= 2.48]]) {
      await page.keyboard.down(key);
      while (!test(await lamp())) await wait(16);
      await page.keyboard.up(key);
    }
  } else {
    const b = await page.locator('#spots .lamp').boundingBox();
    const [x, y, k] = [b.x + b.width / 2, b.y + b.height / 2, 1280 / 1600];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 200 * k, y, { steps: 10 });
    await wait(200);
    await shot('lamp-left');
    await page.mouse.move(x + 110 * k, y - 15 * k, { steps: 20 });
    await wait(300);
    await shot('lamp-near');
    const goal = await page.evaluate(async () => {
      const { solveLamp, floorY } = await import('/src/light/projection.ts');
      const w = window.koor.world;
      const g = solveLamp(w.props.stool, w.scene.stains[0]);
      return [g.x - w.lamp.x, floorY(g.depth) - w.lampY];
    });
    await page.mouse.move(x + (110 + goal[0]) * k, y + (-15 + goal[1]) * k, { steps: 8 });
    await wait(700);
    await page.mouse.up();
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
  else await page.mouse.click(400, 600);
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
  await until((s) => s.open === 'title', 'back to the title');
  console.log(`${lang} ${mode}: played to the end, ${n} screenshots in ${dir}`);
} catch (e) {
  await shot('FAILED');
  console.log(`${lang} ${mode}: ${e.message} ${JSON.stringify(await state())}`);
  process.exitCode = 1;
}
console.log(problems.length ? `problems:\n${problems.join('\n')}` : 'no console errors, no outside requests');
await browser.close();
