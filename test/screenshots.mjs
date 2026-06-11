// Visual check: boots the built game in headless Chromium, plays the opening
// beats, and writes screenshots to docs/. Run: npm run build && npm run shots

import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from 'playwright';

mkdirSync('docs', { recursive: true });

const server = await preview({ preview: { port: 4173, open: false } });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto('http://localhost:4173/');
await page.waitForTimeout(800);
await page.screenshot({ path: 'docs/title.png' });

await page.keyboard.press('Enter');
await page.waitForTimeout(600);

// Walk Lira out along the shore, Ouran drifting beside her.
await page.keyboard.down('KeyD');
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1600);
await page.keyboard.up('KeyD');
await page.keyboard.up('ArrowRight');
await page.waitForTimeout(300);

// Ouran crosses the water and raises the drowned pillars.
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1400);
await page.keyboard.up('ArrowRight');
await page.keyboard.press('KeyO');
await page.waitForTimeout(1500);
await page.screenshot({ path: 'docs/pillars.png' });

// And pulls the night across the sun.
await page.keyboard.press('KeyI');
await page.waitForTimeout(1500);
await page.screenshot({ path: 'docs/eclipse.png' });

await browser.close();
await server.close();

if (errors.length) {
  console.error(`Page errors:\n${errors.join('\n')}`);
  process.exit(1);
}
console.log('Screenshots written to docs/ — no page errors.');
