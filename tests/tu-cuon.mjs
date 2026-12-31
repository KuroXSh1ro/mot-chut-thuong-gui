/** Mở thư rồi để nó tự cuộn tới hết, không chạm gì. Đồng hồ trong trang chạy nhanh gấp 5; THAT=1 thì chạy đúng tốc độ thật (khoảng 5 phút) trên iPhone.
 *  Cần npm run build trước. NHOM=dien-thoai|lon để chạy một phần. */
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
mkdirSync('test-results', { recursive: true });
const THAT = !!process.env.THAT, S = THAT ? 1 : 6, NHOM = process.env.NHOM, CONG = THAT ? 4353 : NHOM === 'lon' ? 4352 : 4351;
const MAN = { 'dien-thoai': [['iphone-se', 320, 568, 2, 2], ['android', 360, 740, 3, -1], ['iphone', 390, 844, 3, 0], ['iphone-max', 430, 932, 3, 1]], lon: [['tablet', 820, 1180, 2, 2], ['laptop', 1366, 768, 1, -1], ['desktop', 1920, 1080, 1, 0], ['ngang', 844, 390, 2, 2]] };
const server = await preview({ logLevel: 'silent', preview: { port: CONG, strictPort: true } }), browser = await chromium.launch({ channel: 'chrome' });
let dat = 0, hong = 0;
const kt = (ten, ok, them = '') => { ok ? dat++ : hong++; if (!ok) console.log('  HỎNG', ten, them); };

async function moTrang([ten, w, h, dpr], nhanh = S) {
  const cam = dpr > 1, ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: THAT ? dpr : 1, isMobile: cam, hasTouch: cam, bypassCSP: true }), p = await ctx.newPage(), loi = [];
  p.on('pageerror', (e) => loi.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') loi.push(m.text()); });
  if (nhanh > 1) await p.addInitScript((S) => { const a = performance.now.bind(performance), r = requestAnimationFrame.bind(window); performance.now = () => a() * S; window.requestAnimationFrame = (f) => r((t) => f(t * S)); }, nhanh);
  await p.goto(`http://localhost:${CONG}/`); await p.evaluate(() => document.fonts.ready);
  if (nhanh > 1) await p.addStyleTag({ content: '.tu{animation:none!important}#mo-dau{transition:none!important}#troi{display:none}' });
  return { ctx, p, loi };
}
const xemThu = (p) => p.evaluate(() => {
  const g = (window.__g = { thay: {}, y: [], lui: 0, troi: {}, nhac: [] });
  document.querySelectorAll('main .tay:not(.nam):not(.so-trang):not(.loi-cuoi)').forEach((e, i) => { if (!e.closest('[aria-hidden]')) e.dataset.i = i; });
  let truoc = 0, n = 0;
  const f = (t) => {
    requestAnimationFrame(f);
    if (scrollY < truoc - 1.5) g.lui++;
    truoc = scrollY; g.y.push([Math.round(t), Math.round(scrollY * 10) / 10]);
    document.querySelectorAll('.ghim:not(.dai)').forEach((e) => { const c = e.firstElementChild; if (+c.style.opacity < 0.1) return; const y = c.getBoundingClientRect().top, m = (g.troi[e.dataset.i] ??= [y, y]); m[0] = Math.min(m[0], y); m[1] = Math.max(m[1], y); });
    const c = document.documentElement.dataset.nhac; if (c && g.nhac.at(-1) !== c) g.nhac.push(c);
    if (n++ % 4) return;
    document.querySelectorAll('main [data-i], .dap .tay').forEach((e) => {
      if (e.classList.contains('cho')) return;
      const r0 = e.getBoundingClientRect(); if (r0.bottom < 0 || r0.top > innerHeight) return;
      const op = +getComputedStyle(e.firstElementChild ?? e).opacity; if (op < 0.6) return;
      const tu = e.querySelectorAll('.tu').length ? [...e.querySelectorAll('.tu')] : [e];
      tu.forEach((w, k) => {
        const r = w.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (y < 6 || y > innerHeight - 6) return;
        const tren = document.elementsFromPoint(x, y)[0];
        if (tren && (e.contains(tren) || tren.contains(e))) { const m = (g.thay[e.dataset.i ?? 'dap'] ??= {}); m[k] = (m[k] ?? 0) + 1; }
      });
    });
  };
  requestAnimationFrame(f);
});

async function tronThu(m) {
  const [ten, w, h, , chon] = m, { ctx, p, loi } = await moTrang(m);
  await p.click('#phong-bi'); await xemThu(p);
  await p.waitForSelector('#cuon[aria-pressed=true]', { timeout: 6000 });
  const nghe = chon < 0 ? null : p.waitForSelector('.chon:not(.cho)', { timeout: 120000 }).then(async () => { await p.waitForTimeout(3000 / S); await p.locator('.chon button').nth(chon).click(); });
  if (THAT) (async () => { for (let i = 0; ; i++) { await p.waitForTimeout(7000); await p.screenshot({ path: `test-results/that-${String(i).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 70, scale: 'css' }); } })().catch(() => {});
  const xong = await p.waitForSelector('#khep.k5', { timeout: THAT ? 560000 : 105000 }).then(() => true, () => false);
  await nghe?.catch((e) => kt(`${ten}: chọn câu trả lời khi đang tự cuộn`, false, String(e).slice(0, 200)));
  const g = await p.evaluate(() => { const g = window.__g, ra = [];
    document.querySelectorAll('main [data-i], .dap .tay').forEach((e) => { const n = e.querySelectorAll('.tu').length || 1, m = g.thay[e.dataset.i ?? 'dap'] ?? {}; const thieu = n - Object.keys(m).length; if (thieu) ra.push(`${thieu}/${n} ${e.textContent.slice(0, 32)}`); });
    return { nhac: g.nhac.join(' '), thieu: ra, troi: Object.values(g.troi).map((m) => m[1] - m[0]), y: g.y, lui: g.lui, cuoi: document.documentElement.scrollHeight - innerHeight - scrollY }; });
  kt(`${ten}: tự cuộn tới hết thư`, xong && g.cuoi < 5, `còn ${g.cuoi}px`);
  kt(`${ten}: không lướt qua chữ nào chưa kịp hiện`, g.thieu.length === 0, JSON.stringify(g.thieu));
  kt(`${ten}: chữ giữa trời đứng yên, không trôi`, g.troi.length === 14 && Math.max(...g.troi) < 3, JSON.stringify(g.troi));
  kt(`${ten}: nhạc đổi đúng theo cảnh`, g.nhac === 'chinh lang nang dem tan tet cuoi ket', g.nhac);
  kt(`${ten}: không giật lùi`, g.lui === 0, g.lui);
  // Vận tốc tính theo giây của người đọc
  let vmax = 0, amax = 0, vt = 0; const dung = []; let bd = g.y[0][0];
  // Đo theo cửa sổ chừng 0,25 giây (nhanh gấp 5 thì 1 giây) để khỏi dính sai số từng khung hình.
  const cs = THAT ? 250 : 1000, mau = g.y.filter(((c) => (q) => q[0] - c >= cs && ((c = q[0]), true))(-1e9)); g.y = [g.y[0], ...mau];
  for (let i = 1; i < g.y.length; i++) { const dt = (g.y[i][0] - g.y[i - 1][0]) / 1000; if (dt <= 0) continue; const v = (g.y[i][1] - g.y[i - 1][1]) / dt; vmax = Math.max(vmax, v); amax = Math.max(amax, Math.abs(v - vt) / h); vt = v; if (v > 1) { if (g.y[i][0] - bd > 400) dung.push(g.y[i][0] - bd); bd = g.y[i][0]; } }
  kt(`${ten}: không cuộn quá nhanh`, vmax < h * 0.75, `${Math.round(vmax)}px/s`);
  kt(`${ten}: không lỗi`, loi.length === 0, loi.join(' | '));
  console.log(`${ten}: ${((g.y.at(-1)[0] - g.y[0][0]) / 60000).toFixed(1)} phút, nhanh nhất ${(vmax / h).toFixed(2)} màn hình/giây, đổi tốc lớn nhất ${amax.toFixed(3)}, ${dung.length} lần đứng yên`);
  await ctx.close();
}

/** Chạm, lăn chuột, phím: phải dừng ngay; bấm nút thì đi tiếp; ẩn âm thanh không ảnh hưởng. */
async function nhuongTay(m) {
  const [ten, w, h, dpr] = m, { ctx, p } = await moTrang(m, 1), y = () => p.evaluate(() => scrollY), chay = async () => (await p.getAttribute('#cuon', 'aria-pressed')) === 'true';
  await p.click('#phong-bi'); await p.waitForSelector('#cuon[aria-pressed=true]');
  await p.evaluate(() => { document.querySelectorAll('.trang:first-child .cho').forEach((e) => e.classList.remove('cho')); });
  await p.click('#cuon'); kt(`${ten}: bấm nút thì dừng`, !(await chay()));
  await p.evaluate(() => scrollTo(0, document.querySelector('.noi').offsetTop - innerHeight * 0.9)); await p.waitForTimeout(300);
  await p.click('#cuon'); await p.waitForTimeout(1100); kt(`${ten}: bấm lại thì đi tiếp từ chỗ đang đứng`, await chay());
  if (dpr > 1) await p.touchscreen.tap(w / 2, h / 2); else await p.mouse.wheel(0, 5);
  await p.waitForTimeout(60); const a = await y(); await p.waitForTimeout(500);
  kt(`${ten}: ${dpr > 1 ? 'chạm vào giấy' : 'lăn chuột'} thì dừng ngay`, !(await chay()) && Math.abs((await y()) - a) < 8, `${a} -> ${await y()}`);
  await p.click('#cuon'); await p.waitForTimeout(300); await p.click('#nhac'); kt(`${ten}: bật âm thanh không làm thư dừng`, await chay());
  await p.keyboard.press('Escape'); kt(`${ten}: phím Escape dừng được`, !(await chay()));
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200); const b = await y(); await p.click('#cuon'); await p.waitForTimeout(1500);
  kt(`${ten}: quay lại trên rồi tự cuộn vẫn đi xuống`, (await y()) >= b);
  await ctx.close();
}
/** Những tình huống dễ hỏng: mở đầu, dừng giữa chừng, trả lời muộn, vuốt sớm, ngón tay rung. */
async function tinhHuong(m) {
  const chay = async (p) => (await p.getAttribute('#cuon', 'aria-pressed')) === 'true', cho = (p, i) => p.evaluate((i) => document.querySelectorAll('.trang:first-child .tay')[i].classList.contains('cho'), i);
  const khoi = async () => {
    const { ctx, p } = await moTrang(m, 1); await p.click('#phong-bi'); await p.waitForSelector('#cuon[aria-pressed=true]');
    kt('mở đầu: lời thư chưa viết trước khi thư bắt đầu tự cuộn', await cho(p, 2) && await cho(p, 3));
    await p.waitForFunction(() => document.querySelectorAll('.trang:first-child .tay')[3].classList.contains('viet'), null, { timeout: 15000 });
    const xong = await p.evaluate(() => { const e = document.querySelectorAll('.trang:first-child .tay')[3]; window.__x = 0; window.__k = 0; const t = [...e.querySelectorAll('.tu')].at(-1); t.addEventListener('animationend', () => { window.__x ||= performance.now(); }); document.querySelectorAll('.trang:first-child .tay')[4].addEventListener('animationstart', () => { window.__k ||= performance.now(); }); });
    await p.waitForTimeout(900); await p.click('#cuon'); await p.waitForTimeout(500); await p.click('#cuon');
    await p.waitForFunction(() => window.__k, null, { timeout: 25000 });
    const r = await p.evaluate(() => [window.__x, window.__k]);
    kt('dừng giữa đoạn rồi đi tiếp: đợi viết xong mới sang đoạn sau', r[0] > 0 && r[1] > r[0], r.join(' '));
    await p.evaluate(() => { const n = document.getElementById('cuon'), o = n.getBoundingClientRect(), t = (d) => new Touch({ identifier: 1, target: n, clientX: o.x + 9 + d, clientY: o.y + 9 }); n.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(0)] })); n.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [t(3)] })); n.click(); });
    kt('ngón tay hơi rung khi bấm nút dừng: vẫn dừng', !(await chay(p))); await ctx.close();
  };
  const muon = async () => {
    const { ctx, p } = await moTrang(m); await p.click('#phong-bi');
    await p.waitForFunction(() => !document.querySelector('.trang:nth-child(3) h2').classList.contains('cho'), null, { timeout: 60000 });
    await p.evaluate(() => document.querySelector('.chon button').click());
    kt('trả lời muộn: thư dừng lại', !(await chay(p)) && await p.isVisible('.dap .tay'));
    await p.evaluate(() => document.querySelector('.chon').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
    await p.click('#cuon'); await p.waitForTimeout(500);
    kt('trả lời muộn rồi tự cuộn tiếp: đọc đoạn đáp trước', await p.evaluate(() => { const r = document.querySelector('.dap .tay').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }) && await chay(p)); await ctx.close();
  };
  const som = async () => {
    const { ctx, p } = await moTrang(m, 1); await p.click('#phong-bi'); await p.waitForSelector('html.da-mo');
    await p.evaluate(() => { const n = document.getElementById('thu'), t = new Touch({ identifier: 1, target: n, clientX: 99, clientY: 400 }); n.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t] })); });
    await p.waitForTimeout(1600); kt('vuốt ngay khi thư vừa hiện: để người đọc tự cuộn, chữ vẫn viết', !(await chay(p)) && !(await cho(p, 2))); await ctx.close();
  };
  await Promise.all([khoi(), muon(), som()]);
}
const viec = THAT ? [tronThu(MAN['dien-thoai'][2])] : (NHOM ? MAN[NHOM] : Object.values(MAN).flat()).map(tronThu);
if (!THAT && NHOM !== 'dien-thoai') viec.push(tinhHuong(MAN['dien-thoai'][2]));
if (!THAT) viec.push(nhuongTay(NHOM === 'lon' ? MAN.lon[1] : MAN['dien-thoai'][2]));
await Promise.all(viec.map((v) => v.catch((e) => kt('chạy trọn', false, String(e).slice(0, 400)))));
console.log(`tự cuộn ${NHOM ?? ''}: ${dat} đạt, ${hong} hỏng`);
await browser.close(); await server.close(); process.exit(hong ? 1 : 0);
