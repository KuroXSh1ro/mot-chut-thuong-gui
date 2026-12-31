/** Nhạc trên trang thật (cần `npm run preview`): vào bài sau khi mở thư, điệp khúc rơi đúng lúc 2027 hiện, mất mạng thì có bản dự phòng. */
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: ['--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }); let hong = 0;
const kt = (n, ok, them = '') => { console.log(ok ? 'đạt ' : 'HỎNG', n, them); if (!ok) hong++; };
const mo = async (chan) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true }), p = await ctx.newPage(); p.loi = [];
  p.on('pageerror', (e) => p.loi.push(e.message)); if (chan) await p.route('**/nhac/*', (r) => r.abort());
  await p.addInitScript(() => {
    window.__bai = []; const st = AudioBufferSourceNode.prototype.start, A = AudioContext, c = AudioNode.prototype.connect;
    AudioBufferSourceNode.prototype.start = function (at, tu) { if (this.buffer?.duration > 30) __bai.push({ dai: Math.round(this.buffer.duration), luc: performance.now() + (at - this.context.currentTime) * 1000, tu }); return st.apply(this, arguments); };
    window.AudioContext = class extends A { constructor() { super(); window.__ac = this; const a = window.__an = this.createAnalyser(), d = this.destination; a.fftSize = 32768; AudioNode.prototype.connect = function (t, ...r) { if (t === d) c.call(this, a); return c.call(this, t, ...r); }; } };
    window.__muc = () => { const d = new Float32Array(32768); __an.getFloatTimeDomainData(d); return Math.round(20 * Math.log10(Math.sqrt(d.reduce((q, x) => q + x * x, 0) / d.length) + 1e-6)); };
  });
  await p.goto('http://localhost:4328/'); await p.click('#phong-bi'); await p.waitForSelector('#cuon[aria-pressed=true]'); return p;
};
const TEN = { 150: 'nam', 166: 'binh', 92: 'tet' }, bai = async (p) => (await p.evaluate(() => __bai)).map((x) => ({ ...x, ten: TEN[x.dai] ?? x.dai }));
const cuon = (p, s) => p.evaluate(async (s) => { const y = document.querySelector(s).getBoundingClientRect().top + scrollY - innerHeight * 0.3, y0 = scrollY; for (let i = 1; i <= 40; i++) { scrollTo(0, y0 + (y - y0) * i / 40); await new Promise((r) => setTimeout(r, 30)); } }, s);
await Promise.all([
  (async () => { const p = await mo(); await p.waitForTimeout(13000); let ds = await bai(p); kt('mở thư xong thì vào "Năm qua đã làm gì"', ds.length === 1 && ds[0].ten === 'nam', JSON.stringify(ds)); kt('có tiếng', (await p.evaluate(() => __muc())) > -45);
    await p.click('#nhac'); await p.waitForTimeout(1200); kt('tắt tiếng thì dừng hẳn', (await p.evaluate(() => __ac.state)) === 'suspended'); await p.click('#nhac'); await p.waitForTimeout(1500); kt('bật lại thì hát tiếp, không phát chồng', (await bai(p)).length === 1 && (await p.evaluate(() => __muc())) > -45);
    await p.click('#cuon'); await cuon(p, '.noi'); await p.waitForTimeout(11000); ds = await bai(p); kt('sang điều muốn nói thì đổi bài ở cuối câu', ds.at(-1).ten === 'binh' && ds.length === 2, JSON.stringify(ds.at(-1))); kt('không lỗi', !p.loi.length, p.loi.join()); })(),
  (async () => { const p = await mo(); await p.click('#cuon'); await cuon(p, '.noi'); await p.waitForTimeout(6000); await cuon(p, '.nam');
    const b3 = await p.evaluate(() => new Promise((r) => { const f = () => document.querySelector('#nam-moi.b3') ? r(performance.now()) : requestAnimationFrame(f); f(); })); await p.waitForTimeout(300);
    const t = (await bai(p)).filter((x) => x.ten === 'tet'), lech = t[0] ? Math.round(t[0].luc + (2.05 - t[0].tu) * 1000 - b3) : NaN; kt('điệp khúc rơi đúng lúc số 7 hiện', t.length === 1 && Math.abs(lech) < 120, `lệch ${lech} ms`);
    await cuon(p, '.cuoi-thu'); await p.waitForTimeout(1500); kt('trang cuối: vẫn bài Tết, nhỏ lại', (await bai(p)).at(-1).ten === 'tet', `${await p.evaluate(() => __muc())} dB`); await cuon(p, '#khep'); await p.waitForTimeout(3500); kt('khép thư: vào đoạn kết', Math.abs((await bai(p)).at(-1).tu - 66.25) < 0.01); kt('không lỗi', !p.loi.length, p.loi.join()); })(),
  (async () => { const p = await mo(true); await p.waitForTimeout(14000); kt('không tải được nhạc: bản tự viết chơi thay', !(await bai(p)).length && (await p.evaluate(() => __muc())) > -45, `${await p.evaluate(() => __muc())} dB`); kt('không lỗi', !p.loi.length, p.loi.join()); })(),
]);
await b.close(); process.exit(hong ? 1 : 0);
