/** Ghép ảnh chụp của vài cỡ màn hình thành một tấm để xem nhanh: node tests/ghep.mjs iphone laptop */
import { chromium } from 'playwright-core';
import { readdirSync, readFileSync } from 'node:fs';
const b = await chromium.launch({ channel: 'chrome' });
for (const t of process.argv.slice(2)) {
  const f = readdirSync('test-results').filter((x) => x.startsWith(t + '-') && /^\d/.test(x.slice(t.length + 1))).sort((a, c) => a.slice(t.length + 1).localeCompare(c.slice(t.length + 1), 'vi', { numeric: true }));
  const p = await b.newPage({ viewport: { width: 1900, height: 800 } });
  await p.setContent(`<body style="margin:0;background:#555;display:grid;gap:6px;grid-template-columns:repeat(${process.env.COT ?? 7},1fr)">` + f.map((x) => `<img style="width:100%" src="data:image/jpeg;base64,${readFileSync('test-results/' + x, 'base64')}">`).join(''));
  await p.waitForTimeout(300); await p.screenshot({ path: `test-results/_${t}.png`, fullPage: true });
}
await b.close();
