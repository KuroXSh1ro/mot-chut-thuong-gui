/**
 * Tự cuộn theo nhịp đọc. Máy quay chỉ đi xuống, đưa từng đoạn vào tầm mắt rồi đứng yên cho bút viết;
 * viết xong thì đợi người đọc, rồi mới đi tiếp. Mọi mốc thời gian đếm theo khung hình nên ẩn tab là dừng.
 */
export type Kieu = 'giay' | 'ghim' | 'chon' | 'nam' | 'khep';
export interface Nhip { el: HTMLElement; kieu: Kieu; dau?: boolean; lang?: number }
type Cho = (ms: number) => boolean;

interface Tuy {
  nhip: Nhip[];
  /** Viết một đoạn, trả về số mili giây tới khi viết xong. */
  viet(e: HTMLElement): number;
  /** Đoạn thư đáp lại, nếu người đọc đã chọn câu trả lời. */
  dap(): HTMLElement | null;
  doiTrangThai(chay: boolean, het: boolean): void;
}

const soTu = (e: Element) => e.querySelectorAll('.tu').length;
/** Thời gian đọc thêm sau khi bút dừng. */
const doc = (e: Element) => 600 + soTu(e) * 52;
const nghi = (ms: number): Cho => { let con = ms; return (d) => (con -= d) <= 0; };

export function taoTuCuon(o: Tuy) {
  let chay = false, raf = 0, truoc = 0, v = 0, y = 0;
  let dich: Nhip | null = null, tien = 0, tongViet = 0; // tien/tongViet: bút đã viết tới đâu
  let dangHoi = false, daDoc: HTMLElement | null = null; // đoạn đáp đã được đọc hết
  let kich: Generator<Cho, void> | null = null, cho: Cho | null = null;

  /** Còn phải cuộn xuống bao nhiêu điểm ảnh để thấy rõ đoạn đang đọc. */
  function conLai(n: Nhip): number {
    const vh = innerHeight, max = document.documentElement.scrollHeight - document.documentElement.clientHeight - scrollY;
    if (n.kieu === 'khep') return max;
    const r = n.el.getBoundingClientRect(), h = r.height;
    const phan = tongViet ? Math.min(1, tien / tongViet) : 0;
    let e: number;
    if (n.kieu === 'giay' || n.kieu === 'chon') {
      const tr = n.el.closest<HTMLElement>('.trang')!;
      // Trang đã ghim ở cuối thì cả đoạn cuối đang nằm trong màn hình, cuộn nữa là trang sau đè lên.
      if (tr.style.top && tr.getBoundingClientRect().top <= parseFloat(tr.style.top) + 1) return 0;
      const thay = h <= vh * 0.6 ? h : Math.min(h, Math.max(vh * 0.35, h * phan + vh * 0.12));
      e = r.top + thay - vh * (n.dau ? 0.5 : 0.8);
    } else if (n.kieu === 'nam') {
      e = r.top + h / 2 - vh * 0.42;
    } else if (n.el.classList.contains('dai')) {
      const cao = (n.el.firstElementChild as HTMLElement).offsetHeight;
      e = phan ? r.top + cao * phan - vh * 0.62 : r.top - vh * 0.2;
    } else e = r.top - parseFloat((n.el.firstElementChild as HTMLElement).style.top) + vh * 0.25; // chữ đã ghim và hiện rõ
    return Math.min(e, max);
  }
  const toi: Cho = () => !dich || conLai(dich) < 3;

  /** Đoạn đầu tiên người đọc chưa đọc, tính từ chỗ đang đứng. */
  function batDau(): number {
    const vh = innerHeight, trang = [...document.querySelectorAll('.trang')];
    const nay = trang.findLastIndex((t) => t.getBoundingClientRect().top < vh * 0.55);
    for (let i = 0; i < o.nhip.length; i++) {
      const n = o.nhip[i], r = n.el.getBoundingClientRect(), t = n.el.closest('.trang');
      if (n.kieu === 'khep') return document.querySelector('#khep.k5') ? o.nhip.length : i;
      if (r.bottom < vh * 0.12 || (t && trang.indexOf(t) < nay)) continue;
      if (n.kieu === 'ghim') {
        const c = n.el.firstElementChild as HTMLElement;
        if (r.bottom < parseFloat(c.style.top) + c.offsetHeight + vh * 0.16) continue; // đã mờ đi
        return i;
      }
      if (n.kieu === 'nam') { if (r.bottom < vh * 0.3 || document.querySelector('#nam-moi.b4')) continue; return i; }
      if (n.kieu === 'chon' ? o.dap() && o.dap() === daDoc : !n.el.classList.contains('cho') && r.bottom < vh * 0.86) continue;
      return i;
    }
    return o.nhip.length;
  }

  function* dien(i: number, moi: boolean): Generator<Cho, void> {
    if (!moi) yield nghi(500);
    for (; i < o.nhip.length; i++) {
      const n = o.nhip[i];
      tien = tongViet = 0;
      dich = n;
      yield toi;
      if (n.kieu === 'nam') {
        // Đợi pháo hoa nở xong. Bấm bắn lại thì đợi lại từ đầu.
        let ngam = 0;
        yield (d) => (ngam = document.querySelector('#nam-moi.b4') ? ngam + d : 0) > 8000;
        continue;
      }
      if (n.kieu === 'khep') { yield () => !!document.querySelector('#khep.k5'); return; }
      if (n.kieu === 'chon') {
        dangHoi = true;
        o.viet(n.el);
        const het = nghi(12000); // không chọn cũng không sao, thư đi tiếp
        yield (d) => het(d) || !!o.dap();
        for (let p = o.dap(); p; ) {
          const nay: HTMLElement = p, ms = o.viet(nay);
          dich = { el: nay, kieu: 'giay' };
          tien = 0; tongViet = ms || 1;
          const xong = nghi(ms + doc(nay) + 900);
          yield (d) => o.dap() !== nay || xong(d);
          p = o.dap() === nay ? null : o.dap();
          if (!p) daDoc = nay;
        }
        dangHoi = false;
        continue;
      }
      if (n.lang) yield nghi(700); // khựng lại một nhịp trước câu quan trọng
      const ms = o.viet(n.el);
      tien = 0; tongViet = ms || 1;
      yield nghi(ms + doc(n.el) + (n.lang ?? 0) * 1000);
    }
  }

  function khung(ts: number) {
    if (!chay) return;
    raf = requestAnimationFrame(khung);
    const ms = Math.min(100, ts - truoc), d = ms / 1000, vh = innerHeight;
    truoc = ts;
    if (ms <= 0) return;
    tien += ms;
    // Máy quay: tăng tốc từ từ, chậm dần khi gần tới, không bao giờ đi ngược.
    const e = dich ? conLai(dich) : 0;
    const muon = e < 1 ? 0 : Math.max(12, Math.min(vh * 0.62, e * 2.4));
    v = muon > v ? Math.min(muon, v + vh * 0.9 * d) : muon;
    if (v) {
      if (Math.abs(scrollY - y) > 3) y = scrollY;
      y += Math.min(e, v * d);
      scrollTo(0, y);
    } else y = scrollY;
    if (!cho || cho(ms)) {
      const k = kich!.next();
      if (k.done) { dung(true); return; }
      cho = k.value;
    }
  }

  function dung(het = false) {
    if (!chay) return;
    chay = false;
    cancelAnimationFrame(raf);
    v = 0;
    o.doiTrangThai(false, het);
  }
  return {
    get chay() { return chay; },
    get dangHoi() { return chay && dangHoi; },
    batDau(moi = false) {
      if (chay) return;
      const i = batDau();
      if (i >= o.nhip.length) { o.doiTrangThai(false, true); return; }
      chay = true; dangHoi = false; cho = null; dich = null; v = 0; y = scrollY;
      kich = dien(i, moi);
      truoc = performance.now();
      raf = requestAnimationFrame(khung);
      o.doiTrangThai(true, false);
    },
    dung,
  };
}
