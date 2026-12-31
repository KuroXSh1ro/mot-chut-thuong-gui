/** Đi hết lá thư như một người nhận thật. Chạy: npm run build && npm test
 *  Các cỡ màn hình chạy song song, mỗi cỡ một ngữ cảnh trình duyệt riêng. NHOM=dien-thoai|lon|khac để chạy một phần. */
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';

const OUT = 'test-results'; mkdirSync(OUT, { recursive: true });
const NHOM = process.env.NHOM;
const CONG = { 'dien-thoai': 4341, lon: 4342, khac: 4343 }[NHOM] ?? 4340;
const server = await preview({ logLevel: 'silent', preview: { port: CONG, strictPort: true } });
const URL_ = `http://localhost:${CONG}/`;
const browser = await chromium.launch({ channel: 'chrome' });
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
let dat = 0, hong = 0;
const kt = (ten, ok, them = '') => { ok ? dat++ : hong++; if (!ok || process.env.CHI_TIET) console.log(ok ? '  đạt ' : '  HỎNG', ten, them); };

const MAN = {
  'dien-thoai': [['iphone-se', 320, 568, 2], ['android', 360, 740, 3], ['iphone', 390, 844, 3], ['iphone-max', 430, 932, 3]],
  lon: [['tablet', 820, 1180, 2], ['laptop', 1366, 768, 1], ['desktop', 1920, 1080, 1], ['ngang', 844, 390, 2]],
};

async function mo(ctx, url = URL_) {
  const p = await ctx.newPage(), loi = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('Multiple readback')) loi.push(m.text()); });
  p.on('pageerror', (e) => loi.push(String(e)));
  await p.goto(url); await p.evaluate(() => document.fonts.ready);
  return { p, loi };
}
const dungCuon = async (p) => { if (await p.isVisible('#cuon') && await p.waitForSelector('#cuon[aria-pressed=true]', { timeout: 2500 }).then(() => true, () => false)) await p.click('#cuon'); };
const moThu = async (p) => { await p.click('#phong-bi'); await p.waitForFunction(() => !document.getElementById('thu').inert); await p.waitForTimeout(900); await dungCuon(p); };
const tran = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
/** Phần tử có chữ bị lệch ra ngoài mép ngang màn hình. */
const lech = (p) => p.evaluate(() => [...document.querySelectorAll('main .tu, main button, main .nm-phu')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth); }).map((e) => e.textContent).slice(0, 5));

async function hanhTrinh([ten, w, h, dpr]) {
  const cam = dpr > 1;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: cam, hasTouch: cam });
  const { p, loi } = await mo(ctx, URL_ + (ten === 'android' ? '#Thảo_Nguyên' : ''));
  const anh = (n) => p.screenshot({ path: `${OUT}/${ten}-${n}.jpg`, type: 'jpeg', quality: 82, scale: 'css' });
  await anh('1-mo-dau');
  kt(`${ten}: phong bì và lời mời nằm trọn màn hình`, await p.evaluate(() => ['h1', '#phong-bi', '#goi-y'].every((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; })));
  kt(`${ten}: chưa mở thư thì chưa cuộn được`, await p.evaluate(async () => { scrollTo(0, 500); await new Promise((r) => setTimeout(r, 100)); return scrollY === 0 && document.documentElement.scrollHeight <= innerHeight; }));
  await p.click('#phong-bi'); await p.waitForTimeout(2650); await anh('2-rut-thu');
  await p.waitForFunction(() => !document.getElementById('thu').inert); await p.waitForTimeout(3300); await anh('3-trang-1'); await dungCuon(p);
  kt(`${ten}: không tràn ngang`, (await tran(p)) <= 0);
  kt(`${ten}: không có chữ nào lệch khỏi mép`, (await lech(p)).length === 0, JSON.stringify(await lech(p)));

  // Cuộn như người đọc, ở mỗi chặng ghi lại những đoạn đã đọc được trọn vẹn.
  const cao = await p.evaluate(() => document.documentElement.scrollHeight), buoc = Math.round(h * 0.45);
  const thay = new Set(), daDoc = async () => (await p.evaluate(() => {
    const ra = [];
    document.querySelectorAll('.viet').forEach((e) => e.classList.remove('viet')); // như khi chạm để hiện hết đoạn
    document.querySelectorAll('main .tay:not(.nam):not(.so-trang):not(.loi-cuoi)').forEach((e) => {
      if (e.closest('[aria-hidden]') || e.closest('.dap')) return;
      e.dataset.i ??= String((window.__i = (window.__i ?? 0) + 1));
      const i = e.dataset.i;
      if (+getComputedStyle(e.firstElementChild ?? e).opacity < 0.5) return;
      // Từng từ một: đang hiện rõ và không bị trang khác đè lên.
      const tu = e.querySelectorAll('.tu').length ? [...e.querySelectorAll('.tu')] : [e];
      tu.forEach((t, k) => {
        const r = t.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (y < 2 || y > innerHeight - 2 || e.classList.contains('cho')) return;
        const tren = document.elementsFromPoint(x, y).find((n) => n.closest('main'));
        if (tren && (e.contains(tren) || tren.contains(e))) ra.push(`${i}.${k}`);
      });
    });
    return ra;
  })).forEach((x) => thay.add(x));
  let daKhep = false, daTraLoi = false, chup = 0;
  const chupKhep = async () => {
    if (daKhep || !await p.$('#khep.k1')) return;
    daKhep = true; await p.evaluate(() => scrollTo(0, 1e6)); await anh('10a-khep'); await p.waitForSelector('#khep.k3'); await p.waitForTimeout(400); await anh('10b-khep');
    await p.waitForSelector('#khep.k4'); await p.waitForTimeout(1300); await anh('10c-khep');
    await p.waitForSelector('#khep.k5'); await p.waitForTimeout(1800);
    kt(`${ten}: phong bì bay lên thành ngôi sao ngay trong màn hình`, await p.evaluate(() => { const r = document.querySelector('.sao-moi').getBoundingClientRect(), y = r.top + r.height / 2; return y > 20 && y < innerHeight * 0.5; }));
  };
  for (let y = 0; y < cao; y += buoc) {
    await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(140); await daDoc();
    if (!daTraLoi && await p.evaluate(() => { const r = document.querySelector('.chon').getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight * 0.97; })) {
      daTraLoi = true;
      const nut = await p.$$eval('.chon button', (b) => b.map((x) => x.getBoundingClientRect().height));
      kt(`${ten}: nút trả lời đủ lớn để chạm`, Math.min(...nut) >= 44, nut.join());
      await p.waitForTimeout(900);
      await p.locator('.chon button').nth(2).click(); await p.waitForTimeout(3200);
      kt(`${ten}: chạm câu trả lời thì thư đáp lại`, (await p.textContent('.dap')).includes('Cảm ơn bạn đã nói thật'));
      await anh('4-hoi-tham');
    }
    await chupKhep();
    const muc = await p.evaluate(() => { const v = innerHeight, g = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.top < v * 0.35 && r.bottom > v * 0.5; };
      return g('.noi p:nth-child(2)') ? '5-muon-noi' : g('.chuc li:nth-child(4)') ? '6-loi-chuc' : g('.chuc li:nth-child(8)') ? '7-chom-sao' : ''; });
    if (muc && !(chup & (1 << +muc[0]))) { chup |= 1 << +muc[0]; await p.waitForTimeout(2300); await anh(muc); }
  }
  await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForSelector('#khep.k1', { timeout: 5000 }); await chupKhep();
  kt(`${ten}: tìm thấy phần hỏi thăm khi cuộn`, daTraLoi);
  const thieu = await p.evaluate((t) => { const s = new Set(t), ra = []; document.querySelectorAll('main .tay[data-i]').forEach((e) => { const tu = e.querySelectorAll('.tu').length || 1; let n = 0; for (let k = 0; k < tu; k++) if (!s.has(`${e.dataset.i}.${k}`)) n++; if (n && !e.closest('.dap')) ra.push(`${n}/${tu} ${e.textContent.slice(0, 40)}`); }); return ra; }, [...thay]);
  kt(`${ten}: từng chữ trong thư đều đọc được khi cuộn`, thieu.length === 0, JSON.stringify(thieu, null, 1));
  kt(`${ten}: chòm sao đủ 7 ngôi`, (await p.$$eval('.chom g.on', (g) => g.length)) === 7);

  // Khoảnh khắc năm mới: phát lại từ đầu để chụp từng nhịp
  await p.locator('.nam').scrollIntoViewIfNeeded();
  await p.evaluate(() => document.querySelector('.nam').scrollIntoView({ block: 'center' }));
  await p.waitForSelector('#nam-moi.b4', { timeout: 9000 });
  await p.locator('#nam-moi .nut').click();
  await p.waitForFunction(() => !document.querySelector('#nam-moi').classList.contains('b4'));
  await p.waitForSelector('#nam-moi.b1:not(.b2)'); await p.waitForTimeout(2300); await anh('8a-2026');
  await p.waitForSelector('#nam-moi.b2'); await p.waitForTimeout(650); await anh('8b-tan');
  await p.waitForSelector('#nam-moi.b4'); await p.waitForTimeout(1700); await anh('8c-2027');
  kt(`${ten}: xem lại được khoảnh khắc 2027`, await p.evaluate(() => getComputedStyle(document.querySelector('.sau')).opacity === '0' && document.querySelector('#nam-moi').classList.contains('b3')));

  await p.evaluate(() => document.querySelector('.cuoi-thu .trang').scrollIntoView({ block: 'start' })); await p.waitForTimeout(3600); await anh('9-ket');
  await p.evaluate(() => scrollTo(0, 1e6));
  await p.waitForSelector('#khep.k5'); await p.waitForTimeout(2400); await anh('11-het');
  kt(`${ten}: vẫn không tràn ngang ở cuối thư`, (await tran(p)) <= 0);
  kt(`${ten}: không lỗi console`, loi.length === 0, loi.join(' | '));
  if (ten === 'android') kt('android: tên người nhận lấy từ đường dẫn', (await p.textContent('#pb-den')) === 'Gửi Thảo Nguyên' && (await p.textContent('.trang .tay:nth-child(2)')).startsWith('Gửi Thảo Nguyên'));
  await ctx.close();
}

async function khac() {
  { // Giảm chuyển động
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const { p, loi } = await mo(ctx); await moThu(p);
    kt('giảm chuyển động: chữ hiện ngay, không chờ', await p.evaluate(() => [...document.querySelectorAll('.trang .tu')].every((e) => getComputedStyle(e).opacity === '1')));
    await p.evaluate(() => document.querySelector('.nam').scrollIntoView({ block: 'center' })); await p.waitForSelector('#nam-moi.b4'); await p.waitForTimeout(300);
    await p.screenshot({ path: `${OUT}/giam-chuyen-dong.jpg`, type: 'jpeg', scale: 'css' });
    const sang = () => p.evaluate(() => { const c = document.getElementById('troi'), d = c.getContext('2d').getImageData(0, 0, c.width, Math.round(c.height * 0.45)).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 150) n++; return n; });
    const a = await sang(); await p.evaluate(() => scrollBy(0, 40)); await p.waitForTimeout(200); const b = await sang();
    kt('giảm chuyển động: pháo hoa còn nguyên sau khi cuộn', a > 2500 && b > a * 0.8, `${a} -> ${b}`);
    kt('giảm chuyển động: vẫn tới được 2027, không lỗi', loi.length === 0, loi.join());
    await ctx.close();
  }
  { // Chỉ dùng bàn phím
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const { p } = await mo(ctx);
    await p.keyboard.press('Tab');
    kt('bàn phím: Tab tới được phong bì', await p.evaluate(() => document.activeElement.id === 'phong-bi'));
    await p.keyboard.press('Enter'); await p.waitForFunction(() => !document.getElementById('thu').inert); await p.waitForTimeout(800);
    kt('bàn phím: không tự cuộn khi mở bằng phím', (await p.getAttribute('#cuon', 'aria-pressed')) === 'false');
    const y0 = await p.evaluate(() => scrollY); await p.keyboard.press('PageDown'); await p.waitForTimeout(600);
    kt('bàn phím: mở xong cuộn được bằng phím', (await p.evaluate(() => scrollY)) > y0);
    await ctx.close();
  }
  { // Tên trong đường dẫn không chèn được mã, nhạc mặc định tắt
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const { p } = await mo(ctx, URL_ + '#' + encodeURIComponent('<img src=x onerror=alert(1)>'));
    kt('tên lạ trong đường dẫn thì ghi "Gửi bạn"', (await p.textContent('#pb-den')) === 'Gửi bạn');
    kt('âm thanh bật sẵn', (await p.getAttribute('#nhac', 'aria-pressed')) === 'true');
    await p.goto('about:blank'); await p.goto(URL_ + '#Lan?utm_source=zalo');
    kt('ứng dụng nhắn tin thêm đuôi vào đường dẫn vẫn giữ tên', (await p.textContent('#pb-den')) === 'Gửi Lan');
    const css = readdirSync('dist/assets').filter((f) => f.endsWith('.css')).map((f) => readFileSync('dist/assets/' + f, 'utf8')).join('');
    kt('bản build còn tiền tố cho Safari cũ', css.includes('-webkit-backface-visibility:hidden'));
    await p.click('#mo-tieng'); await p.waitForTimeout(500);
    kt('tắt nhạc được', (await p.getAttribute('#nhac', 'aria-pressed')) === 'false');
    await p.click('#mo-tieng'); kt('bật nhạc lại được', (await p.getAttribute('#nhac', 'aria-pressed')) === 'true');
    await ctx.close();
  }
  { // Máy báo giảm chuyển động mà vẫn muốn xem đủ
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); const { p } = await mo(ctx, URL_ + '#Lan');
    kt('máy giảm chuyển động: có nút xem đủ hiệu ứng', await p.isVisible('#hieu-ung')); await p.screenshot({ path: 'test-results/hieu-ung.png' });
    await Promise.all([p.waitForNavigation(), p.click('#hieu-ung')]); kt('bấm xong vẫn giữ tên người nhận', (await p.textContent('#pb-den')) === 'Gửi Lan');
    await p.click('#phong-bi'); await p.waitForTimeout(400); const n = await p.evaluate(() => document.getAnimations().length); await p.waitForSelector('#cuon[aria-pressed=true]', { timeout: 9000 }).catch(() => {});
    await p.waitForTimeout(2500); kt('xem đủ hiệu ứng: chữ viết dần và thư tự cuộn', (await p.getAttribute('#cuon', 'aria-pressed')) === 'true' && (await p.evaluate(() => document.getAnimations().length)) > 0, String(n));
    await ctx.close();
    const c2 = await browser.newContext({ viewport: { width: 390, height: 844 } }); const { p: q } = await mo(c2); kt('máy bình thường: không hiện nút hiệu ứng', !(await q.isVisible('#hieu-ung'))); await c2.close();
  }
  { // Tiếp cận
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', bypassCSP: true }); const { p } = await mo(ctx);
    const soi = async (n) => { await p.evaluate(axe); const v = await p.evaluate(async () => (await window.axe.run()).violations.map((x) => `${x.id}: ${x.nodes.map((k) => k.target).slice(0, 3)}`)); kt(`axe ${n}`, v.length === 0, v.join(' | ')); };
    await soi('màn mở đầu'); await moThu(p); await soi('trong thư');
    await ctx.close();
  }
  { // Chữ hệ thống phóng to 200%: đoạn 2027 vẫn phải chạy
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, bypassCSP: true }); const { p } = await mo(ctx);
    await p.addStyleTag({ content: 'html{font-size:200%!important}' }); await moThu(p);
    await p.evaluate(() => document.querySelector('.nam').scrollIntoView({ block: 'center' }));
    kt('chữ phóng to: khoảnh khắc 2027 vẫn chạy', await p.waitForSelector('#nam-moi.b4', { timeout: 9000 }).then(() => true, () => false));
    await ctx.close();
  }
  { // Phông: mọi chữ trong thư phải do Square Peg vẽ, không rơi về phông dự phòng
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); const { p } = await mo(ctx); await moThu(p);
    const c = await ctx.newCDPSession(p); await c.send('DOM.enable'); await c.send('CSS.enable');
    const { root } = await c.send('DOM.getDocument'); const { nodeIds } = await c.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '.tay, .goi-y, .nm-phu, .nut' });
    const phong = new Set(); for (const nodeId of nodeIds) (await c.send('CSS.getPlatformFontsForNode', { nodeId })).fonts.forEach((f) => phong.add(f.familyName));
    kt('phông: chỉ dùng hai phông của trang', [...phong].every((f) => /Square Peg|Be Vietnam/.test(f)), [...phong].join());
    await ctx.close();
  }
}

const viec = [];
if (!NHOM || MAN[NHOM]) for (const m of NHOM ? MAN[NHOM] : Object.values(MAN).flat()) viec.push(hanhTrinh(m).catch((e) => kt(`${m[0]}: chạy trọn hành trình`, false, String(e).slice(0, 400))));
if (!NHOM || NHOM === 'khac') viec.push(khac().catch((e) => kt('nhóm khác', false, String(e).slice(0, 400))));
await Promise.all(viec);
console.log(`${NHOM ?? 'tất cả'}: ${dat} đạt, ${hong} hỏng`);
await browser.close(); await server.close(); process.exit(hong ? 1 : 0);
