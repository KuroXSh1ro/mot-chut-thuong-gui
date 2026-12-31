import * as N from './noi-dung.ts';
import { createAudio, type Tieng } from './nhac.ts';
import type { Canh } from './bai-hat.ts';
import { taoTroi } from './troi.ts';
import { taoTuCuon, type Kieu, type Nhip } from './tu-cuon.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const root = document.documentElement;
/** Máy báo giảm chuyển động thì thư chạy bản tĩnh, trừ khi người đọc tự bấm xem đủ hiệu ứng (nhớ cho lần sau). */
const mayGiam = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nho = (v?: string) => { try { if (v !== undefined) localStorage.setItem('hieu-ung', v); return localStorage.getItem('hieu-ung'); } catch { return null; } };
const calm = mayGiam && nho() !== 'du';
root.classList.toggle('du-hieu-ung', mayGiam && !calm);
const doi = (ms: number) => new Promise<void>((r) => setTimeout(r, calm ? 0 : ms));

function el(tag: string, cls = '', ...con: (Node | string)[]): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...con);
  return e;
}

/* ---------- Tên người nhận: thêm #Lan vào cuối đường dẫn ---------- */
function tenNhan(): string {
  try {
    const s = decodeURIComponent(location.hash.slice(1).split(/[?&]/)[0]).normalize('NFC').replace(/[_+]/g, ' ').trim();
    return /^[\p{L}\p{M} .'-]{1,30}$/u.test(s) ? s : 'bạn';
  } catch { return 'bạn'; }
}
const ten = tenNhan();
let nhac: ReturnType<typeof createAudio> | null = null;
/** Nhạc theo cảnh đang hiện trên màn hình. */
let canhNhac: Canh = 'mo';
function doiNhac(vh: number) {
  const tren = (s: string, k = 0.6) => document.querySelector(s)!.getBoundingClientRect().top < vh * k;
  const nam = $('nam-moi').classList;
  let c: Canh = 'mo';
  if (root.classList.contains('da-mo')) {
    c = tren('#khep') ? 'ket' : tren('.cuoi-thu') ? 'cuoi' : nam.contains('b3') ? 'tet' : nam.contains('b2') ? 'tan' : nam.contains('b1') ? 'dem' : tren('.chuc-dan') ? 'nang' : tren('.noi') ? 'lang' : 'chinh';
    if ((c === 'tet' || c === 'tan' || c === 'dem') && !tren('#nam-moi', 1)) c = 'nang';
  }
  if (c === canhNhac) return;
  canhNhac = root.dataset.nhac = c;
  nhac?.canh(c);
}
const tieng = (t: Tieng, k?: number) => nhac?.tieng(t, k);

/* ---------- Chữ hiện như đang viết ---------- */
/** Một đoạn chữ viết tay, tách thành từng từ. */
function chu(text: string, tag = 'p', cls = ''): HTMLElement {
  const trong = el('span');
  text.split(' ').forEach((w, i) => { if (i) trong.append(' '); trong.append(el('span', 'tu', w)); });
  // Trình đọc màn hình đọc nguyên câu, không đọc từng từ rời.
  trong.setAttribute('aria-hidden', 'true');
  const e = el(tag, `tay ${cls} cho`.replace(/\s+/g, ' '), trong, el('span', 'an', text));
  xem.observe(e);
  return e;
}
const vietXong = new WeakMap<Element, number>(); // lúc bút viết xong từng đoạn
let daMo = false; // phong bì mở xong và đã biết thư tự cuộn hay không
let vuaDung = -1e9; // lúc thư ngừng tự cuộn
let ranh = 0; // thời điểm cây bút viết xong đoạn trước
/** Viết một đoạn; trả về số mili giây tới khi viết xong. Khi thư tự cuộn thì bút đi chậm hơn và ngừng lâu hơn ở dấu câu. */
function viet(e: Element, tuDong = false): number {
  // Đoạn đang viết dở (vừa dừng rồi đi tiếp): trả về phần còn lại.
  if (!e.classList.contains('cho')) return e.classList.contains('viet') ? Math.max(0, vietXong.get(e)! - performance.now()) : 0;
  xem.unobserve(e);
  e.classList.remove('cho');
  if (calm) return 0;
  const now = performance.now();
  let t = tuDong ? 120 : Math.max(120, Math.min(ranh - now, now - vuaDung < 600 ? 12000 : 1400)); // vừa dừng thì đoạn dưới đợi đoạn đang viết xong
  if (e.classList.contains('chon')) return 800;
  const net: [number, number][] = [];
  for (const w of e.querySelectorAll<HTMLElement>('.tu')) {
    const c = w.textContent!, dai = (34 + c.length * 15) * (tuDong ? 1.5 : 1);
    net.push([t, dai]);
    w.style.setProperty('--d', `${Math.round(t)}ms`);
    w.style.setProperty('--t', `${dai}ms`);
    const ngung = /\.\.\.$/.test(c) ? 650 : /:$/.test(c) ? 550 : /[.?!]$/.test(c) ? 280 : /,$/.test(c) ? 130 : 0;
    t += dai + (tuDong ? ngung : ngung && 90);
  }
  e.classList.add('viet');
  ranh = now + t + 160;
  vietXong.set(e, now + t);
  nhac?.but(net);
  return t;
}
/** Chạm vào đoạn đang viết dở thì hiện luôn cả đoạn, cho người đọc nhanh. */
$('thu').addEventListener('click', (e) => {
  if (!(e.target as Element).closest('button')) { document.querySelectorAll('.viet').forEach((x) => x.classList.remove('viet')); ranh = 0; nhac?.nhacBut(); }
});
const xem = new IntersectionObserver((es) => {
  if (!daMo) return;
  for (const e of es) {
    if (e.isIntersecting) { if (!tuCuon.chay) viet(e.target); }
    else if (e.boundingClientRect.bottom < 0 && e.target.classList.contains('cho')) { e.target.classList.remove('cho'); xem.unobserve(e.target); }
  }
}, { rootMargin: '0px 0px -14% 0px' });

/* ---------- Dựng lá thư ---------- */
const thu = $('thu');
let soTrang = 0;
function trang(...con: Node[]): HTMLElement {
  soTrang++;
  const so = el('span', 'so-trang tay', String(soTrang));
  so.setAttribute('aria-hidden', 'true');
  return el('article', 'trang', el('div', '', so, ...con));
}
let dapDangViet: HTMLElement | null = null;
function hoiTham(): Node[] {
  const { hoi, dan, traLoi } = N.HOI_THAM;
  const dap = el('div', 'dap');
  dap.setAttribute('aria-live', 'polite');
  const nut = traLoi.map((c) => {
    const b = el('button', '', c.chon) as HTMLButtonElement;
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      nut.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const p = chu(c.dap);
      dap.replaceChildren(p);
      ranh = 0;
      tieng('cham');
      if (!tuCuon.dangHoi) tuCuon.dung(); // chọn muộn, thư đã đi tiếp: ở lại với câu trả lời
      dapDangViet = p;
      viet(p, tuCuon.chay);
    });
    return b;
  });
  const hang = el('div', 'chon cho', ...nut);
  hang.setAttribute('role', 'group');
  hang.setAttribute('aria-label', hoi);
  xem.observe(hang);
  return [chu(hoi, 'h2'), chu(dan), hang, dap];
}

/* ---------- Chữ đứng yên giữa trời ---------- */
/** Đoạn chữ ghim tại chỗ: hiện ra, đợi đọc, rồi mờ đi, chứ không trôi theo trang. */
const cacGhim: HTMLElement[] = [];
function ghim(e: HTMLElement): HTMLElement {
  xem.unobserve(e);
  e.classList.add('ghim');
  cacGhim.push(e);
  return e;
}
function xepGhim() {
  const vh = innerHeight, ngang = vh < 480 && innerWidth > vh;
  for (const e of cacGhim) {
    const c = e.firstElementChild as HTMLElement, h = c.offsetHeight;
    // Chữ phóng quá to, cao hơn màn hình thì đành cuộn như thường.
    e.classList.toggle('dai', h > vh * 0.9);
    c.style.top = `${Math.round(e.matches('li') && !ngang ? Math.min(vh * 0.47, vh * 0.95 - h) : vh * 0.49 - h / 2)}px`;
  }
}
function theoGhim(vh: number) {
  for (const e of cacGhim) {
    const r = e.getBoundingClientRect();
    if (r.bottom < -vh || r.top > 2 * vh) continue;
    const c = e.firstElementChild as HTMLElement, dai = e.classList.contains('dai'), top = parseFloat(c.style.top);
    const vao = (dai ? vh * 0.7 : top) - r.top, con = dai ? r.bottom : r.bottom - top - c.offsetHeight;
    c.style.opacity = String(dai ? 1 : Math.max(0, Math.min(1, vao / (vh * 0.1), con / (vh * 0.14))));
    if (daMo && !tuCuon.chay && e.classList.contains('cho') && vao > vh * 0.02) { if (con > 0) viet(e); else e.classList.remove('cho'); }
  }
}

const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag: string, attrs: Record<string, string | number>) => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};
/** Bảy sao và các nét nối; nét thuộc về lời chúc nào thì hiện cùng lời chúc đó. */
const SAO = [[62, 58], [341, 52], [335, 247], [58, 242], [203, 163], [128, 206], [272, 211]];
const NET: [number, number, number][] = [[0, 1, 1], [1, 2, 2], [2, 3, 3], [3, 0, 3], [0, 4, 4], [4, 1, 4], [3, 5, 5], [5, 4, 5], [2, 6, 6], [6, 4, 6]];
function loiChuc(): HTMLElement {
  const s = svg('svg', { viewBox: '0 0 400 300' });
  const net = NET.map(([a, b, i]) => ({ i, e: s.appendChild(svg('path', { d: `M${SAO[a]}L${SAO[b]}`, pathLength: 1 })) }));
  const sao = SAO.map(([x, y]) => {
    const g = s.appendChild(svg('g', {}));
    g.append(svg('circle', { cx: x, cy: y, r: 15 }), svg('circle', { cx: x, cy: y, r: 3.6 }));
    return g;
  });
  const chom = el('div', 'chom');
  chom.setAttribute('aria-hidden', 'true');
  chom.append(s);
  const ds = N.LOI_CHUC.map((c) => ghim(chu(c, 'li')));
  const ket = ghim(chu(N.LOI_CHUC_KET, 'li', 'sao-cuoi'));
  let sang = -1;
  const thap = (n: number) => {
    if (n > sang) { sang = n; tieng('sao', n); }
    sao.forEach((g, i) => g.classList.toggle('on', i <= n)); net.forEach((x) => x.e.classList.toggle('on', x.i <= n)); };
  cuonTheo.push((vh) => {
    let n = -1;
    [...ds, ket].forEach((li, i) => {
      if (li.getBoundingClientRect().top < Math.min(vh * 0.7, parseFloat((li.firstElementChild as HTMLElement).style.top)) + 1) n = i;
    });
    thap(n);
  });
  return el('section', 'chuc', chom, el('ol', '', ...ds, ket));
}

function namMoi(): HTMLElement {
  const sau = el('span', 'sau', '6'), bay = el('span', 'bay', '7');
  const so = el('p', 'nam tay', el('span', '', '202'), el('span', 'cuoi', sau, bay));
  so.setAttribute('role', 'img');
  so.setAttribute('aria-label', '2026 thành 2027');
  const lai = el('button', 'nut', 'Bắn pháo hoa lần nữa') as HTMLButtonElement;
  lai.type = 'button';
  const s = el('section', '', el('p', 'nm-dan tay', N.NAM_MOI.dan), el('p', 'nm-phu', N.NAM_MOI.phu), so,
    el('div', 'nm-sau', el('h2', 'nm-chuc tay', N.NAM_MOI.chuc), el('p', 'nm-ket tay', N.NAM_MOI.ket), lai));
  s.id = 'nam-moi';
  s.tabIndex = -1;
  let lan = 0;
  const dien = async () => {
    const l = ++lan, con = () => l === lan;
    troi.dung();
    s.className = '';
    void s.offsetWidth;
    s.classList.add('b1');
    doiNhac(innerHeight);
    // Viết xong 2026 thì lặng một nhịp trước khi số 6 tan.
    await doi(2500); if (!con()) return;
    tieng('dang');
    await doi(2000); if (!con()) return;
    const f = getComputedStyle(so);
    troi.tan(sau.getBoundingClientRect(), '6', f.fontFamily, parseFloat(f.fontSize));
    s.classList.add('b2');
    doiNhac(innerHeight);
    tieng('tan');
    await doi(1300); if (!con()) return;
    s.classList.add('b3');
    doiNhac(innerHeight);
    tieng('bung');
    await doi(450); if (!con()) return;
    troi.phaoHoa();
    await doi(1300); if (!con()) return;
    s.classList.add('b4');
  };
  lai.addEventListener('click', () => { s.focus({ preventScroll: true }); if (!tuCuon.chay) so.scrollIntoView({ block: 'center', behavior: calm ? 'instant' : 'smooth' }); void dien(); });
  khiThay(so, () => void dien());
  return s;
}

/** Ngôi sao mà phong bì hóa thành: điểm sáng nhất của cả lá thư. */
function saoMoi(): HTMLElement {
  const s = svg('svg', { viewBox: '-100 -100 200 200' });
  const loang = (id: string, moc: [number, string, number][]) => {
    const g = svg('radialGradient', { id, gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: 100 });
    g.append(...moc.map(([o, c, a]) => svg('stop', { offset: o, 'stop-color': c, 'stop-opacity': a })));
    return g;
  };
  s.append(loang('quang', [[0, '#ffe9b8', 0.95], [0.12, '#ffcf7d', 0.6], [0.38, '#ff9f45', 0.2], [1, '#ff8a30', 0]]), loang('tia', [[0, '#ffffff', 1], [0.25, '#fff3cf', 1], [1, '#ffc566', 0.1]]));
  const TIA = 'M0-98C2.500-12 9-3 74 0C9 3 2.500 12 0 98C-2.500 12-9 3-74 0C-9-3-2.500-12 0-98Z';
  const lop = (cls: string, ...con: SVGElement[]) => { const g = svg('g', { class: cls }); g.append(...con); return g; };
  s.append(
    lop('s-quang', svg('circle', { r: 98, fill: 'url(#quang)' })),
    lop('s-vong', svg('circle', { r: 30 })),
    lop('s-bui', ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 6.283 + 0.2, d = i % 2 ? 62 : 84; return svg('circle', { cx: Math.cos(a) * d, cy: Math.sin(a) * d, r: i % 2 ? 1.1 : 1.7 }); })),
    lop('s-cheo', svg('path', { d: TIA, fill: 'url(#tia)', transform: 'rotate(45) scale(.46)' })),
    lop('s-tia', svg('path', { d: TIA, fill: 'url(#tia)' })),
    svg('circle', { r: 7.5, fill: '#fff' }));
  const e = el('span', 'sao-moi');
  e.append(s);
  return e;
}

function ketThu(): HTMLElement[] {
  const ky = el('p', 'tay ky', el('b', '', N.CHU_KY || N.NGUOI_GUI || 'Bạn của bạn'));
  const cuoi = el('section', 'cuoi-thu', trang(...N.KET_THU.map((c) => chu(c)), ky, ...N.TAI_BUT.map((c) => chu(c))));
  const pb = el('div', 'pb', document.querySelector('.pb-sau')!.cloneNode(true));
  pb.setAttribute('aria-hidden', 'true');
  const len = el('div', 'bay-len', pb, saoMoi());
  const lai = el('button', 'nut', 'Đọc lại từ đầu') as HTMLButtonElement;
  lai.type = 'button';
  lai.addEventListener('click', () => { history.scrollRestoration = 'manual'; location.reload(); });
  const khep = el('section', '', len, el('p', 'loi-cuoi tay', 'Một chút thương, gửi bạn.'), lai);
  khep.id = 'khep';
  khiThay(pb, async () => {
    if (calm) troi.dung();
    for (const [c, ms, t] of [['k1', 500, 'rut'], ['k2', 1050, 'nap'], ['k3', 850, 'dong'], ['k4', 900, 'vut'], ['k5', 2500, 'ting']] as const) { await doi(ms); khep.classList.add(c); tieng(t); }
    theoCuon();
  });
  return [cuoi, khep];
}

const cuonTheo: ((vh: number) => void)[] = [];
/** Chạy f một lần khi phần tử lên tới nửa trên màn hình. Chỉ xét chiều dọc, để chữ phóng to vẫn chạy. */
function khiThay(e: Element, f: () => void) {
  const io = new IntersectionObserver((es) => { if (root.classList.contains('da-mo') && es.some((x) => x.isIntersecting)) { io.disconnect(); f(); } }, { rootMargin: '-10% 0px -50% 0px' });
  io.observe(e);
}

const chong = el('section', 'chong',
  trang(chu(`Gửi ${ten},`), ...N.TRANG_1.map((c) => chu(c))),
  trang(...hoiTham()),
  trang(...N.TRANG_3.map((c, i) => chu(c, i ? 'p' : 'h2'))),
  trang(...N.TRANG_4.map((c, i) => chu(c, i ? 'p' : 'h2'))));
const noi = el('section', 'noi giua', ...N.MUON_NOI.map((c) => ghim(chu(c))));
const troi = taoTroi($<HTMLCanvasElement>('troi'), calm, (t, k) => tieng(t, k));
thu.append(chong, noi, el('section', 'chuc-dan giua', ghim(chu(N.LOI_CHUC_DAN))), loiChuc(), namMoi(), ...ketThu());

$('pb-den').textContent = `Gửi ${ten}`;
$('pb-den').classList.toggle('dai', ten.length > 9);
$('pb-tu').textContent = N.NGUOI_GUI ? `Từ: ${N.NGUOI_GUI}` : 'Từ: một người hay nhớ mà ít nói';

/* Các trang giấy xếp chồng: trang dài hơn màn hình thì đọc hết mới dừng lại cho trang sau phủ lên. */
const cacTrang = [...chong.querySelectorAll<HTMLElement>('.trang')];
let rong = 0;
function xepGiay() {
  const vh = innerHeight;
  if (innerWidth === rong && matchMedia('(pointer: coarse)').matches) return; // thanh địa chỉ co giãn, không xếp lại
  rong = innerWidth;
  xepGhim();
  theoCuon();
  cacTrang.forEach((t, i) => { t.style.top = `${Math.round(Math.min(vh * 0.1 + i * 7, vh - t.offsetHeight - vh * 0.09))}px`; });
}
const doCao = new ResizeObserver(() => { rong = 0; xepGiay(); });
[chong, noi].forEach((e) => doCao.observe(e));
addEventListener('resize', xepGiay);

var cho = false; // var: xepGiay có thể gọi theoCuon trước dòng này
function theoCuon() {
  if (cho) return;
  cho = true;
  requestAnimationFrame(() => {
    cho = false;
    const vh = innerHeight;
    troi.cuonDen(Math.min(1, scrollY / Math.max(1, root.scrollHeight - vh)));
    root.classList.toggle('tat-den', root.classList.contains('da-mo') && noi.getBoundingClientRect().top < vh * 0.6 && $('khep').previousElementSibling!.getBoundingClientRect().top > vh * 0.5);
    root.classList.toggle('sao-len', $('khep').classList.contains('k5') && $('khep').getBoundingClientRect().top < vh * 0.5);
    doiNhac(vh);
    theoGhim(vh);
    cuonTheo.forEach((f) => f(vh));
  });
}
addEventListener('scroll', theoCuon, { passive: true });

/* ---------- Tự cuộn ---------- */
/** Báo lại cho bộ quan sát những đoạn đang nằm sẵn trong màn hình mà chưa viết. */
const nhinLai = () => { document.querySelectorAll('.cho:not(.ghim)').forEach((e) => { xem.unobserve(e); xem.observe(e); }); theoCuon(); };
const nutCuon = $('cuon'), nhan = $('cuon-nhan');
let henNhan = 0, daNhac = false;
function nhacNho(c: string, ms: number) {
  clearTimeout(henNhan);
  nhan.textContent = c;
  nhan.classList.add('hien');
  henNhan = window.setTimeout(() => nhan.classList.remove('hien'), ms);
}
const nhipDoc: Nhip[] = [...document.querySelectorAll<HTMLElement>('.trang > div > .cho, .noi > .cho, .chuc-dan > .cho, .chuc .cho, .nam, #khep')].map((e) => {
  const kieu: Kieu = e.id === 'khep' ? 'khep' : e.matches('.nam') ? 'nam' : e.matches('.chon') ? 'chon' : e.closest('.trang') ? 'giay' : 'ghim';
  const c = e.querySelector('.an')?.textContent ?? '';
  return { el: e, kieu, dau: kieu === 'giay' && !!e.previousElementSibling?.matches('.so-trang'), lang: Object.entries(N.LANG_LAI).find(([k]) => c.startsWith(k))?.[1] };
});
const tuCuon = taoTuCuon({
  nhip: nhipDoc,
  viet: (e) => viet(e, true),
  dap: () => dapDangViet,
  doiTrangThai(chay, het) {
    nutCuon.setAttribute('aria-pressed', String(chay));
    nutCuon.classList.toggle('het', het);
    if (chay) { if (!daNhac) nhacNho('Thư tự cuộn. Chạm vào giấy để dừng.', 4500); else nhan.classList.remove('hien'); daNhac = true; return; }
    nhan.classList.remove('hien');
    if (!het) { vuaDung = performance.now(); nhinLai(); nhacNho('Chạm để thư tự cuộn tiếp', 3500); }
  },
});
nutCuon.addEventListener('click', () => { if (tuCuon.chay) tuCuon.dung(); else tuCuon.batDau(); });
/** Người đọc động tay vào thì nhường ngay. */
const trenNut = (e: Event) => !!(e.target as Element | null)?.closest?.('button');
let dongTay = false;
const nhuong = () => {
  dongTay = true;
  if (nutCuon.classList.contains('het')) nutCuon.classList.remove('het');
  tuCuon.dung();
};
addEventListener('wheel', nhuong, { passive: true });
let cham = [0, 0];
addEventListener('touchstart', (e) => { cham = [e.touches[0].clientX, e.touches[0].clientY]; if (!trenNut(e)) nhuong(); }, { passive: true });
// Ngón tay hơi rung khi bấm nút thì chưa phải là vuốt.
addEventListener('touchmove', (e) => { if (!trenNut(e) || Math.hypot(e.touches[0].clientX - cham[0], e.touches[0].clientY - cham[1]) > 10) nhuong(); }, { passive: true });
// Đi bằng bàn phím hoặc trình đọc màn hình vào trong thư thì cũng nhường.
thu.addEventListener('focusin', (e) => { if (e.target !== thu && (e.target as Element).matches(':focus-visible')) nhuong(); });
addEventListener('mousedown', (e) => { if (!trenNut(e)) nhuong(); });
addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', 'Escape'].includes(e.key) || (e.key === ' ' && !trenNut(e))) nhuong(); });

/* Tiếng lật giấy khi một trang mới trượt vào. */
const latGiay = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && root.classList.contains('da-mo')) { latGiay.unobserve(e.target); tieng('giay'); } }), { rootMargin: '0px 0px -30% 0px' });
document.querySelectorAll('.trang').forEach((t, i) => { if (i) latGiay.observe(t); });

/* ---------- Mở phong bì ---------- */
history.scrollRestoration = 'manual';
const pb = $<HTMLButtonElement>('phong-bi');
pb.addEventListener('click', async (e) => {
  if (pb.classList.contains('lat')) return;
  if (dangBat()) phatTieng(true);
  scrollTo(0, 0);
  const mo = $('mo-dau');
  const chamTay = e.detail > 0; // mở bằng bàn phím hoặc trình đọc màn hình thì để người đọc tự cuộn
  mo.classList.add('dang-mo');
  pb.classList.add('lat'); tieng('lat');
  await doi(1050); pb.classList.add('vo'); tieng('sap');
  await doi(380); pb.classList.add('mo-nap'); tieng('nap');
  await doi(700); pb.classList.add('rut'); tieng('rut');
  await doi(850); mo.classList.add('xong');
  root.classList.remove('niem');
  void thu.offsetHeight; // để trang giấy hiện dần chứ không bật ra
  root.classList.add('da-mo');
  thu.inert = false;
  thu.tabIndex = -1;
  thu.focus({ preventScroll: true });
  root.classList.toggle('co-cuon', !calm);
  dongTay = false;
  await doi(700);
  daMo = true;
  if (!calm && chamTay && !dongTay) tuCuon.batDau(true); else nhinLai();
  theoCuon();
});
addEventListener('hashchange', () => location.reload());

if (mayGiam) {
  const n = $('hieu-ung'), doi2 = calm ? 'du' : 'giam';
  n.hidden = false;
  n.textContent = calm ? 'Xem đủ hiệu ứng' : 'Giảm chuyển động';
  if (calm) $('goi-y').textContent = 'Máy bạn đang để chế độ giảm chuyển động';
  // Trình duyệt chặn lưu trữ thì không nhớ được lựa chọn, nút cũng vô dụng.
  if (nho(nho() ?? 'giam') === null) n.hidden = true;
  n.addEventListener('click', () => { nho(doi2); location.reload(); });
}

/* ---------- Nhạc và tiếng hiệu ứng: mặc định bật ---------- */
const nut = $('nhac'), moTieng = $('mo-tieng');
const ghiTieng = (on: boolean) => {
  nut.setAttribute('aria-pressed', String(on));
  moTieng.setAttribute('aria-pressed', String(on));
  moTieng.textContent = on ? 'Âm thanh đang bật' : 'Bật âm thanh';
};
/** Tiếng bật sẵn, nhưng trình duyệt chỉ cho phát sau cú chạm đầu tiên: lúc mở phong bì. */
const phatTieng = (on: boolean) => {
  ghiTieng(on);
  // Tạo âm thanh ngay trong cú chạm, vì Safari không cho phát nếu phải chờ tải.
  const hong = (e: unknown) => { console.warn(e); ghiTieng(false); };
  try { nhac ??= createAudio(); nhac.canh(canhNhac); nhac.set(on).catch(hong); } catch (e) { hong(e); }
};
const dangBat = () => nut.getAttribute('aria-pressed') === 'true';
nut.addEventListener('click', () => phatTieng(!dangBat()));
moTieng.addEventListener('click', () => phatTieng(!dangBat()));
ghiTieng(true);
