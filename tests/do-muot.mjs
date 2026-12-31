/** Đo khung hình khi cuộn và khi bắn pháo hoa, CPU chậm 4 lần, cỡ iPhone (cần preview đang chạy ở 4328). */
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: !process.env.HIEN });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), p = await c.newPage();
await p.goto('http://localhost:4328/'); await p.evaluate(() => document.fonts.ready);
const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await p.click('#phong-bi'); await p.waitForFunction(() => !document.getElementById('thu').inert); await p.waitForTimeout(1000);
const do_ = (ten, ms, cuon) => p.evaluate(({ ms, cuon }) => new Promise((ok) => { const d = []; let t0 = performance.now(), l = t0; const f = (t) => { d.push(t - l); l = t; if (cuon) scrollBy(0, 9); if (t - t0 < ms) requestAnimationFrame(f); else { d.sort((a, b) => a - b); ok({ fps: Math.round(1000 / (d.reduce((a, b) => a + b) / d.length)), p95: Math.round(d[Math.floor(d.length * 0.95)]), max: Math.round(d.at(-1)) }); } }; requestAnimationFrame(f); }), { ms, cuon }).then((r) => console.log(ten, JSON.stringify(r)));
await do_('cuộn trang giấy', 5000, true);
await p.evaluate(() => document.querySelector('.noi').scrollIntoView()); await do_('cuộn bầu trời', 4000, true);
await p.evaluate(() => document.querySelector('.nam').scrollIntoView({ block: 'center' })); await p.waitForSelector('#nam-moi.b3', { timeout: 15000 }); await do_('pháo hoa', 9000, false);
await b.close();
