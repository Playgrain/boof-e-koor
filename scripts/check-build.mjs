// Serves dist/ from a subfolder, as GitHub Pages would, and looks for anything that breaks.
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const missing = [];
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    if (!path.startsWith('/boof-e-koor/')) throw new Error('outside the folder');
    const file = join('dist', path.slice(13) || 'index.html');
    res.setHeader('content-type', types[extname(file)] ?? 'text/plain');
    res.end(readFileSync(file));
  } catch {
    if (path !== '/favicon.ico') missing.push(path);
    res.statusCode = 404;
    res.end();
  }
}).listen(0);
const url = `http://localhost:${server.address().port}/boof-e-koor/`;
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
const page = await context.newPage();
const problems = [];
page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
page.on('pageerror', (e) => problems.push(e.message));
await page.goto(url);
await page.waitForSelector('[data-key="title.begin"]');
console.log('fonts loaded:', await page.evaluate(() => [...document.fonts].map((f) => `${f.family} ${f.status}`).join(', ')));
// The icon is the only picture. It must be found from a subfolder too.
await page.tap('[data-key="menu.settings"]');
await page.tap('[data-key="title.credits"]');
await page.waitForTimeout(400);
const icon = await page.evaluate(() => document.querySelector('#screen img')?.naturalWidth ?? 0);
console.log('icon in the credits:', icon > 0);
if (!icon) process.exitCode = 1;
await page.tap('[data-key="menu.back"]');
await page.tap('[data-key="menu.back"]');
await page.tap('[data-key="title.begin"]');
await page.tap('[data-key="light.done"]');
await page.tap('[data-key="note.continue"]');
// Read lines by tapping until the table can be used, as a first-time player on a phone would.
await page.waitForTimeout(1500);
for (let i = 0; i < 60 && !(await page.locator('#spots [data-id="table"]').isVisible()); i++) {
  await page.touchscreen.tap(60, 200);
  await page.waitForTimeout(400);
}
await page.screenshot({ path: 'shots/phone.png' });
await page.tap('#spots [data-id="table"]');
await page.waitForSelector('#spots [data-id="pen"]', { state: 'attached', timeout: 8000 });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(200);
console.log('asks to rotate in portrait:', await page.locator('#rotate').isVisible());
console.log('dev panel absent:', await page.evaluate(() => !('koor' in window)) && !readdirSync('dist/assets').some((f) => /koor:|solved at/.test(readFileSync(join('dist/assets', f), 'latin1'))));
console.log('missing files:', missing.length, ' errors:', problems.length, problems.join('\n'));
if (missing.length || problems.length) process.exitCode = 1;
await browser.close();
server.close();
