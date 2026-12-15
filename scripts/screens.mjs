// Opens every menu on a desktop and on a phone, in both languages, and saves screenshots.
// Usage: npm run dev, then: node scripts/screens.mjs [url]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

/* global localStorage */

const url = process.argv[2] ?? 'http://localhost:5173/';
mkdirSync('shots/screens', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const problems = [];
const sizes = {
  desktop: { viewport: { width: 1280, height: 720 } },
  phone: { viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
};
for (const [name, options] of Object.entries(sizes)) {
  for (const language of ['en', 'fa']) {
    const page = await (await browser.newContext(options)).newPage();
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
    page.on('pageerror', (e) => problems.push(e.message));
    const settings = { language, lightSet: true, size: 2, contrast: name === 'phone' };
    await page.addInitScript((s) => localStorage.setItem('boof-e-koor', JSON.stringify({ version: 1, scene: 'other', furthest: 'dawn', finished: true, settings: s })), settings);
    await page.goto(url);
    const go = async (key) => {
      await page.waitForTimeout(500);
      await page.click(`[data-key="${key}"]`);
      await page.waitForTimeout(300);
    };
    const shot = async (screen) => {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `shots/screens/${name}-${language}-${screen}.png` });
      const cut = await page.evaluate(() => [...document.querySelectorAll('#screen button, #screen input')].filter((b) => {
        const [r, s] = [b.getBoundingClientRect(), document.getElementById('screen').getBoundingClientRect()];
        // Sideways nothing may stick out. Above the top nothing can be scrolled back into view.
        return r.left < s.left - 1 || r.right > s.right + 1 || r.top + document.getElementById('screen').scrollTop < s.top - 1;
      }).map((b) => b.dataset.key));
      if (cut.length) problems.push(`${name} ${language} ${screen}: outside the screen: ${cut}`);
    };
    await page.waitForSelector('[data-key="title.begin"]');
    await shot('title');
    await go('title.chapters');
    await shot('chapters');
    await go('menu.back');
    await go('menu.settings');
    await shot('settings');
    await go('title.credits');
    await shot('credits');
    await go('menu.back');
    await go('menu.back');
    await go('title.continue');
    await go('note.continue');
    await page.waitForFunction(() => window.koor.world.free || window.koor.world.line?.key === 'other.wife', null, { timeout: 30000 }).catch(() => {});
    for (let i = 0; i < 40 && !(await page.evaluate(() => window.koor.world.free)); i++) {
      await page.mouse.click(30, 180);
      if (i === 12) await shot('line');
      await page.waitForTimeout(300);
    }
    await page.evaluate(() => (window.koor.world.idle = 999));
    await page.click('#mark');
    await page.waitForTimeout(500);
    await page.click('[data-key="menu.hint"]');
    await shot('menu');
    await page.close();
  }
}
await browser.close();
console.log(problems.length ? problems.join('\n') : 'all screens opened, nothing cut off');
if (problems.length) process.exitCode = 1;
