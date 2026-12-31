// Đo Lighthouse trên bản build (cần preview đang chạy). Báo cáo nằm trong docs/lighthouse/.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
fs.mkdirSync('docs/lighthouse', { recursive: true });
const run = (name, args) => new Promise((ok) => {
  const p = spawn(process.execPath, ['node_modules/lighthouse/cli/index.js', 'http://localhost:4328/', '--quiet', '--chrome-flags=--headless=new', '--output=json', '--output=html', `--output-path=docs/lighthouse/${name}`, ...args], { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = ''; p.stderr.on('data', (d) => { err += d; });
  p.on('close', () => {
    try {
      const r = JSON.parse(fs.readFileSync(`docs/lighthouse/${name}.report.json`, 'utf8'));
      const s = Object.fromEntries(Object.entries(r.categories).map(([k, v]) => [k, Math.round(v.score * 100)]));
      const m = Object.fromEntries(['largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time', 'speed-index'].map((k) => [k, r.audits[k].displayValue]));
      const bad = Object.values(r.audits).filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== 'informative').map((a) => a.id);
      console.log(name, JSON.stringify(s), JSON.stringify(m), 'chưa đạt:', bad.join(', '));
    } catch { console.log(name, 'LỖI', err.slice(-400)); }
    ok();
  });
});
// Chạy lần lượt: đo song song sẽ làm sai kết quả.
await run('mobile', []);
await run('desktop', ['--preset=desktop']);
