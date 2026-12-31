/**
 * Nhạc nền và tiếng hiệu ứng, tạo trực tiếp bằng Web Audio, không dùng tệp âm thanh nào.
 * Bản phối tự viết cho lá thư. Mở đầu là lofi 84 nhịp/phút; vào thư thì chuyển sang nhạc Tết trẻ 112 nhịp/phút
 * (ba phách cũ vừa đúng một ô nhịp mới nên chuyển mà không khựng), đi theo từng cảnh:
 * mo: phong bì, chinh: các trang giấy, lang: những điều muốn nói, nang: lời chúc, dem: 2026 sắp tan, tet: 2027, ket: khép thư.
 */
import { khoBai, nhacTruong, type Canh as CanhThu } from './bai-hat.ts';

const NHIP = 60 / 84; // một phách, tính bằng giây
const tanSo = (m: number) => 440 * 2 ** ((m - 69) / 12);

const HOP_AM = [[53, 57, 60, 64], [55, 59, 62, 64], [52, 55, 59, 62], [55, 57, 60, 64], [53, 57, 60, 64], [55, 59, 62, 64], [52, 55, 60, 62], [52, 55, 60, 62]];
const TRAM = [41, 43, 40, 45, 41, 43, 36, 36];
/** Giai điệu tám ô nhịp: [phách, nốt], chỉ dùng năm nốt đô rê mi son la. */
const GIAI_DIEU: [number, number][][] = [
  [[0, 81], [1.5, 79], [2, 76], [3, 79]], [[0, 74], [1.5, 76], [2.5, 74]],
  [[0, 76], [1, 79], [2, 81], [3, 79]], [[0, 76], [2, 72], [3, 74]],
  [[0, 81], [1, 84], [1.5, 81], [2.5, 79]], [[0, 79], [1, 81], [1.5, 79], [2.5, 76], [3, 74]],
  [[0, 76], [1.5, 74], [2, 72], [3, 69]], [[0, 72], [2.5, 67], [3, 69]],
];
/** Mỗi khúc tám ô nhịp: có giai điệu, có trống, có rải hợp âm. */
const KHUC = [[1, 0, 0], [1, 1, 0], [0, 1, 1], [1, 1, 1], [0, 0, 1]];

/** Câu hát chính của đoạn Tết, tám ô nhịp 112. */
const CAU_TET: [number, number][][] = [
  [[0, 79], [0.5, 81], [1, 84], [2, 81], [2.5, 79], [3, 76]], [[0, 79], [1, 74], [1.5, 76], [2.5, 79]],
  [[0, 76], [0.5, 79], [1, 81], [2, 79], [2.5, 76], [3, 74]], [[0, 72], [1, 76], [1.5, 74], [2.5, 69]],
  [[0, 81], [0.5, 84], [1, 86], [2, 84], [2.5, 81], [3, 79]], [[0, 79], [0.5, 81], [1, 86], [2.5, 81], [3, 79]],
  [[0, 84], [1, 79], [1.5, 81], [2.5, 84], [3, 86]], [[0, 84], [2, 79], [2.5, 81], [3, 79]],
];
/** Sáo đáp lại, nốt dài: [phách, nốt, độ dài]. */
const CAU_SAO: [number, number, number][][] = [
  [[0, 84, 3]], [[0, 86, 1.5], [2, 83, 2]], [[0, 79, 3]], [[1, 81, 1], [2, 84, 2]],
  [[0, 81, 3]], [[0, 79, 1.5], [2, 86, 2]], [[0, 84, 3.6]], [[2, 79, 1], [3, 81, 1]],
];
const PHACH = 60 / 112;
export type Canh = 'mo' | 'chinh' | 'lang' | 'nang' | 'dem' | 'tet' | 'ket';

export type Tieng = 'lat' | 'sap' | 'nap' | 'rut' | 'giay' | 'cham' | 'sao' | 'dang' | 'tan' | 'bung' | 'bay' | 'no' | 'lach' | 'dong' | 'vut' | 'ting';

/** Phần tạo tiếng, tách riêng để bài kiểm tra thu được bản nhạc mà không cần loa. */
export function taoTieng(ac: BaseAudioContext, ra: AudioNode) {
  let giong = 0; // dịch cả đàn lẫn chuông theo giọng của bài hát đang phát
  const hz = (m: number) => tanSo(m + giong);
  const nen = ac.createDynamicsCompressor(); // chặn vỡ tiếng khi pháo hoa nổ dồn
  nen.threshold.value = -10; nen.ratio.value = 8; nen.attack.value = 0.003; nen.release.value = 0.2;
  // Bộ chặn mềm: dưới 0.6 giữ nguyên, trên đó bẻ cong dần, không bao giờ quá 0.95.
  const nho = ac.createGain(), chan = ac.createWaveShaper(); nho.gain.value = 0.4;
  chan.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = (i / 2048 - 1) / 0.4, a = Math.abs(x); return a < 0.6 ? x : Math.sign(x) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); });
  nen.connect(nho).connect(chan).connect(ra);
  const kenh = (g: number) => { const n = ac.createGain(); n.gain.value = g; n.connect(nen); return n; };
  const nhac = kenh(1), hieuUng = kenh(1.8);
  const dem = (giay: number, f: (i: number, n: number) => number) => {
    const n = Math.floor(ac.sampleRate * giay), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = f(i, n);
    return b;
  };
  const rnd = () => Math.random() * 2 - 1;
  const xi = dem(2, rnd);
  const vang = ac.createConvolver();
  vang.buffer = dem(2.2, (i, n) => rnd() * (1 - i / n) ** 3.2);
  const vangNhac = ac.createGain(); vangNhac.gain.value = 0.22; vang.connect(vangNhac).connect(nen);

  /** Dây đàn gảy (Karplus-Strong), tính một lần cho mỗi nốt. */
  const day = new Map<number, AudioBuffer>();
  const gay = (m: number) => {
    let b = day.get(m);
    if (!b) {
      const p = ac.sampleRate / tanSo(m) - 0.5, k = Math.floor(p), le = p - k, v = Float32Array.from({ length: k + 1 }, rnd);
      for (let j = 0; j < 2; j++) for (let i = 1; i <= k; i++) v[i] = (v[i] + v[i - 1]) / 2;
      let i0 = 0, truoc = 0;
      b = dem(2.2, (i, n) => {
        const a = v[i0], c = v[(i0 + 1) % (k + 1)], x = a * le + c * (1 - le); // nội suy để đúng cao độ
        v[i0] = (x + truoc) * 0.4985; truoc = x; i0 = (i0 + 1) % (k + 1);
        return x * Math.min(1, (n - i) / 2000);
      });
      day.set(m, b);
    }
    return b;
  };
  const tranh = (m: number, at: number, vol: number, luyen: boolean, ngan: boolean) => {
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = gay(m + giong); g.gain.value = vol;
    // Luyến từ nốt dưới lên, nốt dài thì rung nhẹ.
    if (luyen) { s.playbackRate.setValueAtTime(0.891, at); s.playbackRate.linearRampToValueAtTime(1, at + 0.09); }
    if (!ngan) for (let i = 0; i < 6; i++) s.playbackRate.linearRampToValueAtTime(i === 5 ? 1 : i % 2 ? 0.994 : 1.006, at + 0.35 + i * 0.09);
    s.connect(g); g.connect(nhac); g.connect(vang);
    s.start(at);
  };
  const not = (f: number, at: number, dai: number, vol: number, kieu: OscillatorType, cong: number, toi: AudioNode, am = false) => {
    const s = ac.createOscillator(), g = ac.createGain();
    s.type = kieu; s.frequency.value = f;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + cong); g.gain.exponentialRampToValueAtTime(0.0001, at + dai);
    s.connect(g); g.connect(toi); if (am) g.connect(vang);
    s.start(at); s.stop(at + dai + 0.02);
    return s;
  };
  /** Một luồng gió qua bộ lọc: nền của tiếng giấy, trống, pháo hoa. */
  const gio = (at: number, dai: number, vol: number, loc: BiquadFilterType, tu: number, den: number, toi: AudioNode, cong = 0.01, q = 0.7) => {
    const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = xi; s.loop = true; l.type = loc; l.Q.value = q;
    l.frequency.setValueAtTime(tu, at); l.frequency.exponentialRampToValueAtTime(den, at + dai);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + cong); g.gain.exponentialRampToValueAtTime(0.0001, at + dai);
    s.connect(l).connect(g).connect(toi);
    s.start(at, Math.random() * 1.5); s.stop(at + dai + 0.02);
  };
  const chuong = (m: number, at: number, vol: number, toi: AudioNode) => { not(hz(m), at, 1.8, vol, 'sine', 0.004, toi, true); not(hz(m) * 2.76, at, 0.5, vol * 0.25, 'sine', 0.002, toi); };

  /* ---------- Đoạn Tết 112 nhịp/phút ---------- */
  const bom = ac.createGain(); bom.connect(nhac); // hợp âm và bè trầm nhún xuống theo tiếng trống cái
  const kDem = ac.createGain(); kDem.connect(nhac); // đoạn nín thở trước 2027, cắt được ngay khi pháo hoa bung
  const trongCai = (at: number, vol: number, toi: AudioNode = nhac) => {
    const s = not(130, at, 0.24, vol, 'sine', 0.002, toi); s.frequency.setValueAtTime(130, at); s.frequency.exponentialRampToValueAtTime(46, at + 0.09);
    if (toi === nhac) { bom.gain.setValueAtTime(0.4, at); bom.gain.linearRampToValueAtTime(1, at + 0.3); }
  };
  const vo = (at: number, vol: number) => { for (const d of [0, 0.011, 0.024]) gio(at + d, d ? 0.13 : 0.03, vol, 'bandpass', 1700, 1300, nhac, 0.001, 0.9); };
  /** Trống lân: tùng (mặt trống) và cắc (vành trống). */
  const tung = (at: number, vol: number, toi: AudioNode = nhac) => { const s = not(150, at, 0.38, vol, 'sine', 0.002, toi); s.frequency.setValueAtTime(150, at); s.frequency.exponentialRampToValueAtTime(82, at + 0.12); gio(at, 0.06, vol * 0.5, 'lowpass', 1200, 400, toi, 0.001); };
  const cac = (at: number, vol: number, toi: AudioNode = nhac) => { not(980, at, 0.05, vol, 'triangle', 0.001, toi); gio(at, 0.03, vol * 0.8, 'bandpass', 2600, 2200, toi, 0.001, 2); };
  const chumChoe = (at: number, vol: number) => { gio(at, 1.5, vol, 'highpass', 5200, 7000, nhac, 0.003); gio(at, 0.7, vol * 0.5, 'bandpass', 3300, 3000, nhac, 0.002, 3); };
  /** Sáo trúc: có hơi thở, nốt dài thì ngân rung. */
  const thoi = (m: number, at: number, dai: number, vol: number) => {
    const g = ac.createGain(), r = ac.createOscillator(), rg = ac.createGain(), f = hz(m);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.07); g.gain.setValueAtTime(vol, at + dai * 0.7); g.gain.linearRampToValueAtTime(0, at + dai);
    g.connect(nhac); g.connect(vang);
    r.frequency.value = 5.2; rg.gain.setValueAtTime(0, at); rg.gain.linearRampToValueAtTime(14, at + Math.min(dai, 0.8)); r.connect(rg);
    for (const [k, v, w] of [[1, 1, 'sine'], [2, 0.16, 'triangle']] as const) {
      const s = ac.createOscillator(), a = ac.createGain(); s.type = w; a.gain.value = v;
      s.frequency.setValueAtTime(f * k * 0.944, at); s.frequency.exponentialRampToValueAtTime(f * k, at + 0.06);
      rg.connect(s.detune); s.connect(a).connect(g); s.start(at); s.stop(at + dai + 0.02);
    }
    r.start(at); r.stop(at + dai + 0.02);
    gio(at, dai, vol * 0.22, 'bandpass', f * 2, f * 2, nhac, 0.05, 3);
  };
  /** Cú vuốt dây đặc trưng của đàn tranh. */
  const vuot = (at: number, vol: number) => [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84].forEach((m, i) => tranh(m, at + i * 0.045, vol * (0.5 + i / 20), false, true));
  const dan = (hop: number[], at: number, dai: number, vol: number, sang: number) => {
    const l = ac.createBiquadFilter(), g = ac.createGain();
    l.type = 'lowpass'; l.Q.value = 0.8; l.frequency.setValueAtTime(sang, at); l.frequency.exponentialRampToValueAtTime(420, at + dai);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + dai);
    l.connect(g); g.connect(bom); g.connect(vang);
    hop.forEach((m, i) => { const s = ac.createOscillator(); s.type = 'sawtooth'; s.frequency.value = hz(m + (i ? 12 : 0)); s.detune.value = i * 4 - 6; s.connect(l); s.start(at); s.stop(at + dai + 0.02); });
  };
  const nenDay = (hop: number[], at: number, vol: number, toi: AudioNode) => hop.forEach((m) => { const s = ac.createOscillator(), g = ac.createGain(), d = 4 * PHACH; s.type = 'triangle'; s.frequency.value = hz(m); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.5); g.gain.setValueAtTime(vol, at + d - 0.1); g.gain.linearRampToValueAtTime(0, at + d + 0.5); s.connect(g); g.connect(toi); g.connect(vang); s.start(at); s.stop(at + d + 0.52); });

  /** Một ô nhịp của đoạn Tết. `noi`: ô cuối trước khi đổi cảnh, có dồn trống và vuốt dây. */
  const oTet = (canh: Canh, o: number, at: number, noi: boolean) => {
    const b = o % 8, khuc = Math.floor(o / 8) % 4, hop = HOP_AM[b], p = (k: number) => at + k * PHACH;
    const tet = canh === 'tet', chinh = canh === 'chinh', nang = canh === 'nang';
    if (canh === 'dem') { // chỉ còn nhịp tim, trống lân dồn dần
      const to = Math.min(1, (o + 1) / 3); nenDay([43, 55, 60, 62], at, 0.035, kDem);
      trongCai(p(0), 0.2, kDem); trongCai(p(0.5), 0.14, kDem); trongCai(p(2), 0.2, kDem); trongCai(p(2.5), 0.14, kDem);
      const buoc = o < 1 ? 1 : o < 2 ? 0.5 : 0.25; for (let k = 0; k < 4; k += buoc) tung(p(k), 0.1 * to * (0.6 + k / 10), kDem);
      return;
    }
    const nghi = chinh && khuc === 3 && b < 4, day4 = (tet || chinh) && !nghi; // bốn ô không trống cho tai nghỉ
    if (canh === 'lang' || canh === 'ket' || nghi) nenDay(hop, at, 0.036, bom);
    if (day4 && !noi) for (let k = 0; k < 4; k++) trongCai(p(k), tet ? 0.3 : 0.2);
    if (nang) { trongCai(p(0), 0.17); trongCai(p(2.5), 0.12); }
    if (day4) { vo(p(1), tet ? 0.13 : 0.075); vo(p(3), tet ? 0.13 : 0.075); }
    if (day4 || nang) for (let k = 0; k < 4; k += tet ? 0.25 : 0.5) gio(p(k), k % 1 === 0.5 ? 0.09 : 0.035, (k % 1 === 0.5 ? 0.04 : 0.018) * (nang ? 0.7 : 1), 'highpass', 7800, 7800, nhac, 0.002);
    if (tet || chinh || nang) {
      for (const k of nang ? [0, 1.5, 3] : [0, 0.75, 1.5, 2.5, 3.25]) dan(hop, p(k), 0.3, tet ? 0.05 : 0.032, tet ? 3000 : 1700);
      for (const k of nang ? [0, 2.5] : [0, 0.75, 1.5, 2.5, 3.5]) { not(hz(TRAM[b]), p(k), 0.42, tet ? 0.24 : 0.17, 'sine', 0.008, bom); not(hz(TRAM[b]) * 2, p(k), 0.3, 0.05, 'triangle', 0.006, bom); }
    }
    if (tet || (chinh && khuc % 2 === 1 && !nghi)) {
      const v = tet ? 0.2 : 0.09; for (const k of [0, 0.75, 1.5, 3]) tung(p(k), v); for (const k of [2, 2.5, 2.75, 3.5]) cac(p(k), v * 0.35);
    }
    if (tet && b % 4 === 0) chumChoe(p(0), 0.11);
    // Giai điệu: đàn tranh hát, sáo đáp; khúc ba nhắc lại câu mở đầu ở nhịp mới.
    const cau = tet || khuc === 0 ? CAU_TET : canh === 'ket' || khuc === 2 ? GIAI_DIEU : null;
    if ((tet || chinh || canh === 'ket') && cau) cau[b].forEach(([k, m], i, ds) => tranh(m, p(k) + Math.random() * 0.008, tet ? 0.3 : 0.24, i === 0 && b % 2 === 0, (ds[i + 1]?.[0] ?? 4) - k < 1));
    if (tet || canh === 'lang' || (chinh && khuc % 2 === 1)) CAU_SAO[b].forEach(([k, m, d]) => thoi(m, p(k), d * PHACH, tet ? 0.05 : 0.045));
    if (nang || canh === 'lang' || (chinh && khuc === 3)) for (let k = 0; k < 4; k += canh === 'lang' ? 1 : 0.5) tranh(hop[[0, 2, 1, 3, 2, 3, 1, 2][k * 2]] + 12, p(k), nang ? 0.13 : 0.1, false, true);
    if (noi) { for (let k = 2; k < 4; k += k < 3 ? 0.5 : 0.25) gio(p(k), 0.1, 0.03 + (k - 2) * 0.035, 'bandpass', 1900, 1500, nhac, 0.002, 0.6); vuot(p(3), 0.12); gio(p(0), 4 * PHACH, 0.045, 'bandpass', 400, 5000, nhac, 3.7 * PHACH, 1.2); }
  };
  /** Ô bắc cầu từ lofi sang nhạc Tết: dài đúng ba phách cũ, bằng bốn phách mới. */
  const bacCau = (at: number) => {
    const p = (k: number) => at + k * PHACH;
    [55, 60, 62, 67].forEach((m, i) => not(hz(m), at + i * 0.018, 4 * PHACH, 0.07, 'sine', 0.012, nhac, true));
    not(hz(43), at, 3.6 * PHACH, 0.16, 'sine', 0.02, nhac);
    for (let k = 0; k < 4; k++) trongCai(p(k), 0.09 + k * 0.03);
    for (let k = 1; k < 4; k += k < 3 ? 0.5 : 0.25) gio(p(k), 0.1, 0.02 + k * 0.018, 'bandpass', 1900, 1500, nhac, 0.002, 0.6);
    gio(at, 4 * PHACH, 0.06, 'bandpass', 350, 6000, nhac, 3.7 * PHACH, 1.2);
    vuot(p(3), 0.15);
  };

  /** Người dẫn nhạc: nhớ đang ở cảnh nào, chỉ đổi cảnh ở cuối câu. */
  const danNhac = () => {
    let canh: Canh = 'mo', muon: Canh = 'mo', o = 0;
    return {
      dat(c: Canh) { muon = c; },
      /** Vào thẳng cảnh đang chờ, không đợi hết câu. */
      nhay() { if (canh !== muon) { canh = muon; o = 0; } },
      get canh() { return canh; },
      get o() { return o; },
      /** Xếp lịch ô nhịp kế tiếp, trả về độ dài của nó. */
      tiep(at: number): number {
        const doi = muon !== canh;
        if (doi && (muon === 'dem' || canh === 'dem')) this.nhay();
        const noi = muon !== canh && o % 4 === 3;
        if (canh === 'mo' && !noi) { oNhip(o++, at); return 4 * NHIP; }
        if (canh === 'mo') bacCau(at); else {
          if (canh === 'dem' && !o) { kDem.gain.cancelScheduledValues(0); kDem.gain.setValueAtTime(1, at); }
          oTet(canh, o, at, noi);
        }
        o++;
        if (noi) this.nhay();
        return 4 * PHACH;
      },
    };
  };
  const catDem = (at: number) => { kDem.gain.cancelScheduledValues(at); kDem.gain.setTargetAtTime(0, at, 0.02); };

  /** Xếp lịch một ô nhịp lofi bắt đầu lúc `at`. */
  const oNhip = (o: number, at: number) => {
    const b = o % 8, [gd, trong, rai] = KHUC[Math.floor(o / 8) % KHUC.length], p = (k: number) => at + (k + (k % 1 === 0.5 ? 0.08 : 0)) * NHIP;
    HOP_AM[b].forEach((m, i) => {
      const f = hz(m);
      not(f, p(0) + i * 0.018, 2.5 * NHIP, 0.075, 'sine', 0.012, nhac, true); not(f * 2, p(0) + i * 0.018, 0.9, 0.018, 'triangle', 0.004, nhac);
      if (trong) not(f, p(2.5) + i * 0.012, 1.3 * NHIP, 0.05, 'sine', 0.01, nhac, true);
    });
    not(hz(TRAM[b]), p(0), 1.7 * NHIP, trong ? 0.26 : 0.17, 'sine', 0.012, nhac);
    not(hz(TRAM[b]) * 2, p(0), 0.6, 0.05, 'triangle', 0.008, nhac);
    if (trong) {
      not(hz(TRAM[b]), p(2.5), 1.2 * NHIP, 0.2, 'sine', 0.012, nhac);
      for (const k of [0, 2.5]) { const s = not(120, p(k), 0.26, 0.26, 'sine', 0.003, nhac); s.frequency.setValueAtTime(120, p(k)); s.frequency.exponentialRampToValueAtTime(44, p(k) + 0.1); }
      for (const k of [1, 3]) { gio(p(k), 0.17, 0.12, 'bandpass', 1900, 1300, nhac, 0.002, 0.6); not(210, p(k), 0.09, 0.09, 'triangle', 0.002, nhac); }
      for (let k = 0; k < 4; k += 0.5) gio(p(k), 0.05, k % 1 ? 0.045 : 0.026, 'highpass', 7500, 7500, nhac, 0.002);
    }
    if (rai) for (let k = 0; k < 4; k += 0.5) tranh(HOP_AM[b][[0, 2, 1, 3, 2, 3, 1, 2][k * 2]] + 12, p(k), 0.085, false, true);
    if (gd) GIAI_DIEU[b].forEach(([k, m], i, ds) => tranh(m, p(k) + Math.random() * 0.012, 0.3, i === 0 && b % 2 === 0, (ds[i + 1]?.[0] ?? 4) - k < 1));
    // Tiếng đĩa than lách tách rất khẽ
    for (let i = 0; i < 5; i++) gio(at + Math.random() * 4 * NHIP, 0.012, 0.02 + Math.random() * 0.03, 'bandpass', 2600, 2600, nhac, 0.001, 1.5);
  };

  const tieng = (ten: Tieng, k = 0, at = ac.currentTime + 0.02) => {
    const h = hieuUng;
    if (ten === 'lat') { gio(at, 0.5, 0.2, 'bandpass', 500, 2600, h, 0.16); gio(at + 0.42, 0.3, 0.12, 'bandpass', 2400, 700, h, 0.05); }
    if (ten === 'sap') { gio(at, 0.05, 0.5, 'bandpass', 2300, 900, h, 0.001, 1.6); gio(at + 0.045, 0.08, 0.26, 'bandpass', 3600, 1500, h, 0.001, 2); not(150, at, 0.12, 0.3, 'sine', 0.002, h); }
    if (ten === 'nap' || ten === 'giay') { gio(at, 0.42, 0.16, 'bandpass', 1300, 4200, h, 0.14, 0.9); gio(at + 0.2, 0.26, 0.09, 'highpass', 3200, 5200, h, 0.08); }
    if (ten === 'rut') gio(at, 0.85, 0.14, 'bandpass', 1500, 3300, h, 0.3, 1.1);
    if (ten === 'cham') { not(620, at, 0.09, 0.14, 'sine', 0.003, h, true); gio(at, 0.03, 0.08, 'highpass', 3000, 3000, h, 0.001); }
    if (ten === 'sao') chuong([72, 74, 76, 79, 81, 84, 88, 91][Math.min(7, k)], at, 0.13, h);
    if (ten === 'dang') { gio(at, 1.9, 0.1, 'bandpass', 260, 3000, h, 1.7, 1.4); [60, 67].forEach((m) => not(hz(m), at, 2.1, 0.05, 'sine', 1.6, h, true)); }
    if (ten === 'tan') for (let i = 0; i < 16; i++) chuong([84, 86, 88, 91, 93, 96][Math.floor(Math.random() * 6)], at + i * 0.07 + Math.random() * 0.04, 0.035 * (1 - i / 20), h);
    if (ten === 'bung') { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => chuong(m, at + i * 0.055, 0.1, h)); not(hz(36), at, 1.8, 0.3, 'sine', 0.01, h, true); }
    if (ten === 'bay') { const s = not(700, at, 0.85, 0.03, 'sine', 0.25, h); s.frequency.setValueAtTime(700, at); s.frequency.exponentialRampToValueAtTime(1900, at + 0.8); gio(at, 0.85, 0.05, 'bandpass', 900, 2600, h, 0.3, 2); }
    if (ten === 'no') { gio(at, 1.3, 0.6 * Math.min(1.1, k * 3), 'lowpass', 900, 70, h, 0.006); const s = not(95, at, 0.5, 0.4 * Math.min(1.1, k * 3), 'sine', 0.004, h); s.frequency.setValueAtTime(95, at); s.frequency.exponentialRampToValueAtTime(36, at + 0.35); }
    if (ten === 'lach') for (let i = 0; i < 26; i++) gio(at + 0.5 + Math.random() * 1.7, 0.03, 0.05 + Math.random() * 0.07, 'bandpass', 2500 + Math.random() * 3500, 2500, h, 0.001, 2);
    if (ten === 'dong') { const s = not(140, at, 0.22, 0.5, 'sine', 0.002, h); s.frequency.exponentialRampToValueAtTime(60, at + 0.12); gio(at, 0.09, 0.22, 'lowpass', 1400, 300, h, 0.001); }
    if (ten === 'vut') gio(at, 1.9, 0.11, 'bandpass', 380, 2900, h, 0.9, 1.2);
    if (ten === 'ting') [84, 88, 91, 96].forEach((m, i) => chuong(m, at + i * 0.11, 0.08, h));
  };
  /** Tiếng ngòi bút sột soạt khớp từng từ. Trả về hàm nhấc bút. */
  const but = (tu: [number, number][]) => {
    const g = ac.createGain(), l = ac.createBiquadFilter(), s = ac.createBufferSource(), t0 = ac.currentTime;
    s.buffer = xi; s.loop = true; l.type = 'bandpass'; l.frequency.value = 3400; l.Q.value = 0.8;
    g.gain.setValueAtTime(0, t0);
    for (const [d, dai] of tu) {
      const a = t0 + d / 1000, z = a + dai / 1000;
      g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.03 + Math.random() * 0.02, a + (z - a) * 0.3); g.gain.linearRampToValueAtTime(0, z);
      l.frequency.setValueAtTime(2700 + Math.random() * 1500, a);
    }
    s.connect(l).connect(g).connect(hieuUng);
    const cuoi = tu.at(-1)!;
    s.start(t0, Math.random()); s.stop(t0 + (cuoi[0] + cuoi[1]) / 1000 + 0.05);
    return () => { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, 0.02); s.stop(ac.currentTime + 0.15); };
  };
  /** Vuốt dây và một luồng gió dâng lên để nối hai bài. */
  const noi = (at: number, dai: number) => { vuot(at + dai - 0.5, 0.13); gio(at, dai, 0.05, 'bandpass', 400, 5000, nhac, dai * 0.92, 1.2); };
  return { danNhac, noi, dauVao: nhac as AudioNode, giong: (n: number) => { giong = n; }, catDem, tieng, but, gayThu: (m: number) => tranh(m, 0, 0.3, false, true) };
}

export function createAudio() {
  const ac = new AudioContext(), tong = ac.createGain();
  tong.gain.value = 0;
  tong.connect(ac.destination);
  const t = taoTieng(ac, tong);
  const kho = khoBai(), nt = nhacTruong(ac, t, kho.lay);
  let on = false, dangMo = false, hen = 0, nhacBut = () => {};
  const xep = () => nt.xep(ac.currentTime);
  // Cuộc gọi, báo thức hay ẩn tab có thể ngắt tiếng: tự bật lại khi trang hiện ra hoặc ở cú chạm kế tiếp.
  const lai = () => { if (on && !document.hidden && ac.state !== 'running') ac.resume().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend().catch(() => {}); else lai(); });
  ac.addEventListener('statechange', lai);
  document.addEventListener('click', lai);
  // iPhone đang gạt im lặng vẫn nghe được, vì người đọc đã tự bấm bật tiếng.
  const phien = (navigator as { audioSession?: { type: string } }).audioSession;
  return {
    async set(v: boolean) {
      on = v;
      clearInterval(hen);
      if (phien) phien.type = v ? 'playback' : 'auto';
      if (v) {
        dangMo = true;
        try { await ac.resume(); } finally { dangMo = false; }
        if (!on) return;
        xep();
        hen = window.setInterval(xep, 250);
        tong.gain.setTargetAtTime(0.9, ac.currentTime, 0.25);
      } else {
        tong.gain.setTargetAtTime(0, ac.currentTime, 0.12);
        setTimeout(() => { if (!on) void ac.suspend(); }, 700);
      }
    },
    canh(c: CanhThu) {
      nt.dat(c, ac.currentTime);
      // Bài kế tiếp được tải sẵn từ cảnh trước.
      const ke = c === 'mo' ? 'nam' : c === 'chinh' ? 'binh' : c === 'lang' || c === 'nang' ? 'tet' : null;
      if (ke && (on || dangMo || c === 'mo')) { if (c === 'chinh') kho.taiTruoc(ke); else kho.lay(ke); }
    },
    get dang() { return nt.dang; },
    tieng(ten: Tieng, k?: number) { if (on && (dangMo || ac.state === 'running')) t.tieng(ten, k); },
    but(tu: [number, number][]) { nhacBut(); nhacBut = () => {}; if (on && ac.state === 'running' && tu.length) nhacBut = t.but(tu); },
    nhacBut() { nhacBut(); nhacBut = () => {}; },
  };
}
