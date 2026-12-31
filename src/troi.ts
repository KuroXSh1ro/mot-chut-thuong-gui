/** Bầu trời: sao, bụi sáng, pháo hoa. Canvas 2D để chạy được trong mọi trình duyệt nhúng. */
type Mau = [string, string];
interface Tia { a: number; len: number; tw: number }
interface Phao { x: number; y: number; r: number; at: number; mau: Mau; tia: Tia[]; ru: boolean }
interface Bui { x: number; y: number; vx: number; vy: number; at: number; life: number; s: number }

const MAU: Mau[] = [['255,214,140', '255,150,60'], ['255,240,214', '255,204,128'], ['255,190,110', '226,92,66'], ['206,218,255', '255,226,170']];
const DAI = 4; // số đoạn mờ dần của một vệt sáng

export function taoTroi(canvas: HTMLCanvasElement, calm: boolean, onTieng: (t: 'bay' | 'no' | 'lach', k: number) => void) {
  const g = canvas.getContext('2d')!;
  let tinh = 0; // giảm chuyển động: thời điểm đứng yên của bầu trời
  let W = 0, H = 0, d = 1, raf = 0, last = 0, cuon = 0, trung = 0;
  let nen = document.createElement('canvas');
  const quang = document.createElement('canvas');
  quang.width = quang.height = 128;
  {
    const q = quang.getContext('2d')!, l = q.createRadialGradient(64, 64, 0, 64, 64, 64);
    l.addColorStop(0, 'rgba(255,214,150,.9)'); l.addColorStop(0.25, 'rgba(255,180,96,.32)'); l.addColorStop(1, 'rgba(255,160,70,0)');
    q.fillStyle = l; q.fillRect(0, 0, 128, 128);
  }
  const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
  const sao = Array.from({ length: 26 }, () => ({ x: rnd(), y: rnd(), p: rnd(6.3), s: rnd(2.2, 1) }));
  const bui = Array.from({ length: 18 }, () => ({ x: rnd(), y: rnd(), v: rnd(0.014, 0.005), p: rnd(6.3), s: rnd(3, 1.2) }));
  let phao: Phao[] = [], vun: Bui[] = [];
  let hen: number[] = [];

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h)));
    W = canvas.width = Math.round(w * d); H = canvas.height = Math.round(h * d);
    nen = document.createElement('canvas');
    nen.width = W; nen.height = Math.round(H * 1.25);
    const n = nen.getContext('2d')!;
    const so = Math.min(420, (w * h) / 2600);
    for (let i = 0; i < so; i++) {
      const s = rnd() ** 4 * 1.7 + 0.55;
      n.fillStyle = `rgba(${Math.random() < 0.3 ? '255,226,176' : '214,224,255'},${rnd(0.8, 0.18)})`;
      n.beginPath(); n.arc(rnd(W), rnd(nen.height), s * d * 0.75, 0, 7); n.fill();
    }
    ve(performance.now());
  }

  const no = (e: number) => 1 - Math.exp(-2.7 * e);
  function vePhao(p: Phao, t: number) {
    const life = p.ru ? 4 : 2.9, e = t - p.at;
    if (e < 0) {
      // Vệt bay lên
      const u = 1 + e / 0.95; if (u < 0) return;
      const y = (k: number) => H + (p.y - H) * (1 - (1 - k) ** 2);
      g.strokeStyle = `rgba(255,214,150,${0.8 * Math.min(1, -e * 5)})`; g.lineWidth = 2 * d;
      g.beginPath(); g.moveTo(p.x, y(u)); g.lineTo(p.x, y(Math.max(0, u - 0.09))); g.stroke();
      return;
    }
    if (e > life) return;
    const mo = Math.min(1, e / 0.1) * (1 - Math.max(0, (e / life - 0.4) / 0.6) ** 1.5);
    const roi = p.r * (p.ru ? 0.34 : 0.2);
    const at = (r: Tia, s: number): [number, number] => {
      const k = no(s) * r.len * p.r;
      return [p.x + Math.cos(r.a) * k, p.y + Math.sin(r.a) * k + roi * s * s * 0.42];
    };
    if (e < 1) { g.globalAlpha = (1 - e) * 0.5; const R = p.r * 1.7; g.drawImage(quang, p.x - R, p.y - R, 2 * R, 2 * R); g.globalAlpha = 1; }
    const vet = (p.ru ? 0.85 : 0.42) / DAI;
    for (let b = DAI - 1; b >= 0; b--) {
      const t0 = e - b * vet, t1 = Math.max(0, t0 - vet);
      if (t0 <= 0) continue;
      g.strokeStyle = `rgba(${b < 2 ? p.mau[0] : p.mau[1]},${mo * (1 - b / DAI) ** 1.4 * 0.95})`;
      g.lineWidth = (2.3 - b * 0.38) * d;
      g.beginPath();
      for (const r of p.tia) { const A = at(r, t1), B = at(r, t0); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); }
      g.stroke();
    }
    g.fillStyle = `rgba(255,246,222,${mo})`;
    const s = 2.6 * d;
    g.beginPath();
    for (const r of p.tia) { if (e > 1 && Math.sin(t * 17 + r.tw) < 0) continue; const A = at(r, e); g.rect(A[0] - s / 2, A[1] - s / 2, s, s); }
    g.fill();
  }

  function ve(ms: number) {
    const t = calm ? tinh : ms / 1000;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, W, H);
    g.drawImage(nen, 0, -(nen.height - H) * cuon);
    g.globalCompositeOperation = 'lighter';
    for (const s of sao) {
      const a = calm ? 0.6 : 0.35 + 0.65 * Math.abs(Math.sin(t * 0.55 + s.p));
      const r = s.s * d * 4.2;
      g.globalAlpha = a * 0.6; g.drawImage(quang, s.x * W - r, s.y * H - r, 2 * r, 2 * r);
      g.globalAlpha = a; g.fillStyle = '#fff3d8'; g.beginPath(); g.arc(s.x * W, s.y * H, s.s * d * 0.6, 0, 7); g.fill();
    }
    for (const b of bui) {
      const y = 1 - ((b.y + t * b.v) % 1), r = b.s * d * 3;
      g.globalAlpha = 0.5 * Math.sin(y * Math.PI) * (0.6 + 0.4 * Math.sin(t + b.p));
      g.drawImage(quang, (b.x + 0.02 * Math.sin(t * 0.3 + b.p)) * W - r, y * H - r, 2 * r, 2 * r);
    }
    g.globalAlpha = 1;
    phao = phao.filter((p) => t - p.at < 4);
    phao.forEach((p) => vePhao(p, t));
    vun = vun.filter((v) => t - v.at < v.life);
    g.fillStyle = 'rgb(255,214,140)';
    for (const v of vun) {
      const e = t - v.at; if (e < 0) { g.globalAlpha = 1; g.fillRect(v.x, v.y, v.s, v.s); continue; }
      const x = v.x + (v.vx * e + Math.sin(e * 3 + v.s * 9) * 9 * d * e), y = v.y + v.vy * e * e;
      g.globalAlpha = (1 - e / v.life) ** 0.8;
      g.fillRect(x, y, v.s, v.s);
    }
    g.globalAlpha = 1;
  }
  function vong(ms: number) {
    raf = 0;
    if (document.hidden || calm) return;
    // Lúc trời yên chỉ cần 30 khung/giây.
    if (ms - last >= (phao.length || vun.length || trung ? 10 : 30)) { last = ms; trung = Math.max(0, trung - 1); ve(ms); }
    raf = requestAnimationFrame(vong);
  }
  const chay = () => { if (!raf && !calm) raf = requestAnimationFrame(vong); };
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange', chay);
  resize(); chay();

  const phong = (x: number, y: number, r: number, tre: number, i: number, ru = false) => {
    const n = W / d < 600 ? 120 : 170;
    phao.push({ x: x * W, y: y * H, r: r * Math.min(W, H * 0.8), at: performance.now() / 1000 + tre, mau: MAU[i % MAU.length], ru,
      tia: Array.from({ length: n }, (_, k) => ({ a: (k / n) * 6.283 + rnd(0.1), len: 0.35 + 0.65 * Math.sqrt(rnd()), tw: rnd(6.3) })) });
    if (!calm && tre >= 0) {
      if (tre > 0.9) hen.push(window.setTimeout(() => onTieng('bay', r), (tre - 0.9) * 1000));
      hen.push(window.setTimeout(() => { onTieng('no', r); if (ru) onTieng('lach', r); }, tre * 1000));
    }
  };
  return {
    cuonDen(k: number) { cuon = k; trung = 4; if (calm) ve(performance.now()); },
    /** Con số tan thành bụi sáng bay lên. Lấy hình chữ bằng cách vẽ lại nó rồi đọc điểm ảnh. */
    tan(o: DOMRect, chu: string, font: string, coChu: number) {
      if (calm) return;
      const c = document.createElement('canvas'), k = 0.5;
      c.width = Math.ceil(o.width * k); c.height = Math.ceil(o.height * k);
      const q = c.getContext('2d', { willReadFrequently: true })!;
      q.font = `${coChu * k}px ${font}`; q.textBaseline = 'alphabetic';
      const m = q.measureText(chu);
      q.lineWidth = 2; q.strokeText(chu, 0, (c.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
      q.fillText(chu, 0, (c.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
      const px = q.getImageData(0, 0, c.width, c.height).data, diem: [number, number][] = [];
      for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (px[(y * c.width + x) * 4 + 3] > 90) diem.push([x / k, y / k]);
      const t = performance.now() / 1000, so = Math.min(420, diem.length);
      for (let i = 0; i < so; i++) {
        const [x, y] = diem[Math.floor((i / so) * diem.length)];
        vun.push({ x: (o.left + x) * d, y: (o.top + y) * d, vx: rnd(26, -26) * d, vy: -rnd(330, 120) * d, at: t + (y / o.height) * 0.7 + rnd(0.15), life: rnd(1.9, 1.1), s: rnd(3, 1.4) * d });
      }
      chay();
    },
    phaoHoa() {
      if (calm) {
        // Giảm chuyển động: pháo hoa hiện như một tấm ảnh.
        phao = []; tinh = performance.now() / 1000; phong(0.24, 0.17, 0.2, -0.85, 0, true); phong(0.78, 0.2, 0.17, -0.7, 1); phong(0.55, 0.1, 0.11, -0.6, 2);
        ve(performance.now()); return;
      }
      ([[0.5, 0.2, 0.36, 0, 0, 1], [0.2, 0.25, 0.22, 1.1, 1], [0.82, 0.2, 0.24, 1.6, 2], [0.36, 0.14, 0.2, 2.5, 3], [0.7, 0.3, 0.2, 2.9, 0], [0.14, 0.42, 0.18, 3.5, 2],
        [0.86, 0.44, 0.18, 3.9, 1], [0.5, 0.16, 0.32, 4.7, 0, 1], [0.12, 0.2, 0.2, 5.5, 1], [0.9, 0.24, 0.2, 5.8, 3], [0.24, 0.2, 0.24, 7, 3], [0.78, 0.17, 0.24, 7.5, 2], [0.3, 0.24, 0.3, 9.2, 0, 1], [0.72, 0.22, 0.3, 9.6, 1, 1], [0.5, 0.13, 0.36, 10.1, 0, 1]] as number[][])
        .forEach(([x, y, r, tre, i, ru]) => phong(x + rnd(0.04, -0.04), y, r, tre, i, !!ru));
      chay();
    },
    dung() { hen.forEach(clearTimeout); hen = []; phao = []; vun = []; if (calm) ve(performance.now()); },
  };
}
