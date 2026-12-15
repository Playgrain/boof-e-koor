// Opens a page of the dev server in headless Chromium and saves one screenshot.
import { chromium } from 'playwright-core';
const [url, out, w = '1600', h = '900'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on('console', (m) => console.log(m.type(), m.text()));
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(url);
await page.waitForTimeout(Number(process.env.WAIT ?? 800));
await page.screenshot({ path: out });
await browser.close();
