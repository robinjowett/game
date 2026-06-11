// Visual check: boots the built game in headless Chromium (software WebGL),
// visits all three chapters, and writes screenshots to docs/.
// Run: npm run build && npm run shots

import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from 'playwright';

mkdirSync('docs', { recursive: true });

const server = await preview({ preview: { port: 4173, open: false } });
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto('http://localhost:4173/');
await page.waitForTimeout(1200);
await page.screenshot({ path: 'docs/title.png' });

// Chapter I: walk the quay, raise the pillars, hold the eclipse.
await page.keyboard.press('Digit1');
await page.waitForTimeout(1500);
await page.keyboard.down('KeyD');
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(2600);
await page.keyboard.up('KeyD');
await page.waitForTimeout(1200);
await page.keyboard.up('ArrowRight');
await page.keyboard.press('KeyO');
await page.waitForTimeout(1800);
await page.screenshot({ path: 'docs/ch1-pillars.png' });
await page.keyboard.press('KeyI');
await page.waitForTimeout(1600);
await page.screenshot({ path: 'docs/ch1-eclipse.png' });

// Chapter II: the desert.
await page.keyboard.press('Digit2');
// Digit2 only works from the title; restart via reload for a clean chapter jump.
await page.reload();
await page.waitForTimeout(800);
await page.keyboard.press('Digit2');
await page.waitForTimeout(1500);
await page.keyboard.down('KeyD');
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(2400);
await page.keyboard.up('KeyD');
await page.keyboard.up('ArrowRight');
await page.waitForTimeout(400);
await page.screenshot({ path: 'docs/ch2-desert.png' });

// Chapter III: the mountain and its wind.
await page.reload();
await page.waitForTimeout(800);
await page.keyboard.press('Digit3');
await page.waitForTimeout(1500);
await page.keyboard.down('KeyD');
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(2200);
await page.keyboard.up('KeyD');
await page.keyboard.up('ArrowRight');
await page.waitForTimeout(3500); // wait for a gust to blow through
await page.screenshot({ path: 'docs/ch3-mountain.png' });

await browser.close();
await server.close();

if (errors.length) {
  console.error(`Page errors:\n${errors.join('\n')}`);
  process.exit(1);
}
console.log('Screenshots written to docs/ — no page errors.');
