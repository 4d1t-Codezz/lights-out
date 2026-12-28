// Draws the app icon: npx vite in one window, then node scripts/icon/make.mjs [address] in another. Writes build/icon.png, from which electron-builder makes the Mac and Windows icons.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 1024, height: 1024 } }); page.on('pageerror', (e) => console.error(e.message));
await page.goto(`${process.argv[2] || 'http://localhost:5190'}/scripts/icon/index.html`); await page.waitForFunction(() => window.icon, null, { timeout: 15000 }); writeFileSync('build/icon.png', Buffer.from((await page.evaluate(() => window.icon)).split(',')[1], 'base64')); await browser.close();
