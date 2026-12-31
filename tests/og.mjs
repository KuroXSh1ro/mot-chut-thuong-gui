/** Tạo public/og.jpg (ảnh hiện khi gửi đường dẫn qua Zalo, Messenger). Chạy sau npm run build. */
import { preview } from 'vite';
import { chromium } from 'playwright-core';
const s = await preview({ logLevel: 'silent', preview: { port: 4344, strictPort: true } }), b = await chromium.launch({ channel: 'chrome' });
const c = await b.newContext({ viewport: { width: 1200, height: 630 }, bypassCSP: true, reducedMotion: 'reduce' }), p = await c.newPage();
await p.goto('http://localhost:4344/'); await p.evaluate(() => document.fonts.ready);
await p.addStyleTag({ content: '#nhac,#mo-tieng,#hieu-ung,.goi-y{display:none!important}#mo-dau{padding:0;gap:34px}#mo-dau h1{font-size:76px}.pb{--w:560px}.pb-lat{transform:rotate(-2deg)}' });
await p.waitForTimeout(400); await p.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 86 });
await b.close(); await s.close(); process.exit(0);
