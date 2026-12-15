// Puts several screenshots on one page, to look at them together.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const [out, ...files] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 100 } });
await p.setContent(`<body style="margin:0;background:#555;display:grid;grid-template-columns:1fr 1fr;gap:4px">${files.map((f) => `<img style="width:100%" src="data:image/png;base64,${readFileSync(f).toString('base64')}">`).join('')}`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
