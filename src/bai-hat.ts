/**
 * Người chỉ huy nhạc: mở đầu bằng lofi tự viết, rồi nối ba bài hát theo cảnh trong thư.
 * Mọi điểm cắt đều nằm đúng phách; bài nào chưa tải được thì bản tự viết trong nhac.ts chơi thay.
 */
import type { Canh as CanhTuViet, taoTieng } from './nhac.ts';

/** tan: số 6 vừa tan, câu lấy đà vang lên. cuoi: trang thư cuối. */
export type Canh = CanhTuViet | 'tan' | 'cuoi';
export type TenBai = 'nam' | 'binh' | 'tet';
/** Thời gian tính bằng giây trong tệp đã cắt. o: độ dài một ô nhịp; goc: đầu ô nhịp thứ nhất; lap: hai điểm giống hệt nhau để nối vòng. */
interface Bai { tep: string; o: number; goc: number; vao: number; lap: [number, number]; giong: number }
const O1 = 240 / 130, O2 = 240 / 114;
export const BAI: Record<TenBai, Bai> = {
  nam: { tep: 'nam-qua', o: O1, goc: 0.05, vao: 0.05, lap: [0.05 + 38 * O1, 0.05 + 80 * O1], giong: 2 },
  binh: { tep: 'binh-an', o: O2, goc: 0.05, vao: 0.05, lap: [0.05 + 18 * O2, 0.05 + 78 * O2], giong: 0 },
  tet: { tep: 'tet-dong-day', o: 2, goc: 0.05, vao: 2.05, lap: [2.05, 66.05], giong: -3 },
};
const DOAN_KET = 66.25; // đoạn kết của bài Tết trong tệp
/** Từ lúc số 6 tan tới lúc số 7 hiện: câu lấy đà dài đúng chừng này. */
export const LAY_DA = 1.3;
const CUA_CANH: Record<Canh, TenBai | null> = { mo: null, chinh: 'nam', lang: 'binh', nang: 'binh', dem: null, tan: 'tet', tet: 'tet', cuoi: 'tet', ket: 'tet' };
const MUC: Record<Canh, number> = { mo: 0, chinh: 0.3, lang: 0.26, nang: 0.29, dem: 0, tan: 0.42, tet: 0.42, cuoi: 0.24, ket: 0.4 };
const TU_VIET = (c: Canh): CanhTuViet => (c === 'tan' ? 'dem' : c === 'cuoi' ? 'chinh' : c);

/** Trả về bài đã giải mã, `undefined` khi còn đang tải, `null` khi không tải được. */
export type LayBai = (b: TenBai) => AudioBuffer | null | undefined;

export function nhacTruong(ac: BaseAudioContext, t: ReturnType<typeof taoTieng>, lay: LayBai) {
  const dn = t.danNhac();
  let muon: Canh = 'mo', sau = 0, batDau = false;
  let dia: ReturnType<typeof phat> | null = null;

  function phat(ten: TenBai, buf: AudioBuffer, at: number, tu: number, vao: number, ket = false) {
    const b = BAI[ten], s = ac.createBufferSource(), loc = ac.createBiquadFilter(), g = ac.createGain(), gui = ac.createGain(), tre = ac.createDelay(1), lai = ac.createGain(), mong = ac.createBiquadFilter();
    s.buffer = buf;
    if (!ket) { s.loop = true; [s.loopStart, s.loopEnd] = b.lap; }
    loc.type = 'lowpass'; loc.frequency.value = 16000; loc.Q.value = 0.3;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(MUC[muon], at + vao);
    // Tiếng vọng chỉ mở ra lúc rời bài, để câu hát tan đi thay vì đứt.
    gui.gain.value = 0; tre.delayTime.value = b.o * 0.1875; lai.gain.value = 0.5; mong.type = 'highpass'; mong.frequency.value = 500;
    s.connect(loc).connect(g).connect(t.dauVao);
    g.connect(gui).connect(mong).connect(tre).connect(t.dauVao); tre.connect(lai).connect(tre);
    s.start(at, tu);
    s.onended = () => setTimeout(() => { for (const n of [g, gui, mong, tre, lai]) n.disconnect(); }, 5000);
    const cho = (x: number) => { let p = tu + x - at; if (!ket && p > b.lap[1]) p = b.lap[0] + ((p - b.lap[0]) % (b.lap[1] - b.lap[0])); return p; };
    return {
      ten, ket,
      /** Thời điểm đầu câu kế tiếp (câu dài n ô nhịp), sớm nhất là x. */
      bien(x: number, n: number) { const c = b.o * n, d = (((cho(x) - (ket ? DOAN_KET : b.goc)) % c) + c) % c; return x + (c - d); },
      muc(v: number, x: number, dai: number) { g.gain.cancelScheduledValues(x); g.gain.setTargetAtTime(v, x, dai / 3); },
      /** Rời bài lúc x: đục dần trong `truoc` giây, dừng, để lại tiếng vọng. */
      ra(x: number, truoc: number) {
        loc.frequency.setValueAtTime(16000, x - truoc); loc.frequency.exponentialRampToValueAtTime(700, x);
        gui.gain.setValueAtTime(0, x - truoc * 0.5); gui.gain.linearRampToValueAtTime(0.5, x);
        g.gain.setTargetAtTime(0, x, 0.025); s.stop(x + 0.25);
      },
    };
  }
  const doiGiong = () => { t.giong(muon === 'mo' && lay('nam') !== null ? BAI.nam.giong : muon === 'dem' && lay('tet') ? BAI.tet.giong : dia ? BAI[dia.ten].giong : 0); };

  return {
    get dang() { return dia ? dia.ten + (dia.ket ? '-ket' : '') : dn.canh; },
    dat(c: Canh, now: number) {
      const cu = muon;
      muon = c;
      if (CUA_CANH[c]) lay(CUA_CANH[c]);
      if (!batDau) return;
      const x = now + 0.02;
      if (c === 'tan' || c === 'tet') {
        const buf = lay('tet');
        if (dia?.ten === 'tet' && !dia.ket) dia.muc(MUC[c], x, 0.6);
        else if (buf) {
          if (dia) dia.ra(x + 0.05, 0.04); else t.catDem(x + 0.05);
          dia = phat('tet', buf, x, BAI.tet.vao - (c === 'tan' ? LAY_DA : 0), 0.05);
        } else if (c === 'tet' && !dia) { t.catDem(x); dn.dat('tet'); dn.nhay(); sau = x + 0.02; }
      } else if (dia?.ten === 'tet' && c === 'ket' && !dia.ket) {
        const y = dia.bien(now + 0.1, 1), buf = lay('tet');
        if (buf) { dia.muc(0, y, 0.12); dia.ra(y + 0.4, 0.01); dia = phat('tet', buf, y, DOAN_KET, 0.05, true); }
      } else if (dia && CUA_CANH[c] === dia.ten) {
        if (dia.ket) { dia.ra(x + 0.05, 0.04); const buf = lay('tet'); dia = buf ? phat('tet', buf, x, BAI.tet.vao, 0.3) : null; sau = x; } else dia.muc(MUC[c], x, cu === 'tet' ? 5 : 3);
      }
      doiGiong();
    },
    /** Gọi đều đặn: xếp lịch nhạc cho khoảng 1,2 giây tới. */
    xep(now: number) {
      if (sau < now + 0.02) sau = now + 0.08;
      while (sau < now + 1.2) {
        const ten = CUA_CANH[muon], buf = ten ? lay(ten) : null;
        if (dia) {
          if (ten === dia.ten || (ten && buf === undefined)) return; // đúng bài rồi, hoặc bài mới còn đang tải
          const x = dia.bien(now + 0.3, muon === 'dem' ? 1 : 4);
          if (x > now + 1.2 && x - now > BAI[dia.ten].o + 0.3) return;
          dia.ra(x, Math.min(BAI[dia.ten].o, x - now - 0.05));
          if (ten && buf) { t.noi(x - BAI[dia.ten].o / 2, BAI[dia.ten].o / 2); dia = phat(ten, buf, x, BAI[ten].vao, 0.25); doiGiong(); return; }
          dia = null; dn.dat(TU_VIET(muon)); dn.nhay(); sau = x; doiGiong();
          if (sau >= now + 1.2) return;
        } else if (ten && buf) {
          const vao = () => { dia = phat(ten, buf, sau, muon === 'ket' ? DOAN_KET : BAI[ten].vao, 0.3, muon === 'ket'); doiGiong(); };
          if (!batDau || dn.canh === 'dem') { if (batDau) t.catDem(sau); batDau = true; vao(); return; }
          const cuoi = dn.o % 4 === 3, dai = dn.tiep(sau); // chờ hết câu bốn ô rồi mới vào bài
          sau += dai;
          if (cuoi) { t.noi(sau - 1.1, 1.1); vao(); return; }
          continue;
        } else if (ten && buf === undefined && muon !== 'tan') {
          if (!batDau) { sau = now + 0.1; return; } // bật tiếng giữa thư: đợi bài tải xong
        } else { dn.dat(TU_VIET(muon)); if (!batDau) dn.nhay(); }
        if (!batDau) { batDau = true; doiGiong(); }
        sau += dn.tiep(sau);
      }
    },
  };
}

/** Tải từng bài khi gần tới lượt; giải mã ở 32 kHz và chỉ giữ hai bài để nhẹ máy. */
export function khoBai() {
  const tiet = !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData; // đang tiết kiệm dữ liệu
  const kho = new Map<TenBai, AudioBuffer | null | undefined>(), tep = new Map<TenBai, Promise<ArrayBuffer>>(), thu: TenBai[] = [];
  const tai = (b: TenBai) => {
    let p = tep.get(b);
    if (!p) {
      p = fetch(`${import.meta.env.BASE_URL}nhac/${BAI[b].tep}.mp3`).then((r) => { if (!r.ok) throw new Error(`${r.status} ${r.url}`); return r.arrayBuffer(); });
      p.catch(() => {});
      tep.set(b, p);
    }
    return p;
  };
  const lay: LayBai = (b) => {
    if (tiet) return null;
    if (kho.has(b)) return kho.get(b);
    kho.set(b, undefined);
    thu.push(b);
    if (thu.length > 2) { const cu = thu.shift()!; kho.delete(cu); }
    tai(b).then((d) => { tep.delete(b); return new OfflineAudioContext(2, 1, 32000).decodeAudioData(d); })
      .then((x) => { if (kho.has(b)) kho.set(b, x); }, (e) => { console.warn('Không tải được nhạc', e); if (kho.has(b)) kho.set(b, null); });
    return undefined;
  };
  return { lay, taiTruoc: (b: TenBai) => { if (!tiet && !kho.has(b)) void tai(b); } };
}
