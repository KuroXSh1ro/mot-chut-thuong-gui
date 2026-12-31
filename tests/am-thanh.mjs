/** Thu bản nhạc và từng tiếng hiệu ứng ra tệp WAV (test-results/) rồi đo: có vỡ tiếng không, to nhỏ ra sao, đúng cao độ không. */
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('test-results', { recursive: true });
const s = await createServer({ logLevel: 'silent', server: { port: 4354, strictPort: true } }); await s.listen();
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage(); await p.goto('http://localhost:4354/');
const thu = (giay, viec) => p.evaluate(async ([giay, viec]) => {
  const { taoTieng } = await import('/src/nhac.ts'), ac = new OfflineAudioContext(1, 44100 * giay, 44100), g = ac.createGain(); g.gain.value = 0.9; g.connect(ac.destination);
  const t = taoTieng(ac, g);
  const canh = [];
  if (viec === 'bai-hat') { // ba bài thật, đi qua mọi cảnh, pháo hoa nổ chồng lên
    const { nhacTruong, BAI } = await import('/src/bai-hat.ts'), kho = {}, da = {};
    for (const b of Object.keys(BAI)) kho[b] = await new OfflineAudioContext(2, 1, 32000).decodeAudioData(await (await fetch('/nhac/' + BAI[b].tep + '.mp3')).arrayBuffer());
    let gio = 0; const nt = nhacTruong(ac, t, (b) => kho[b]); let cu = '';
    const lich = [['mo', 0], ['chinh', 6], ['lang', 60], ['nang', 85], ['dem', 110], ['tan', 114.5], ['tet', 115.8], ['cuoi', 135], ['ket', 155]];
    const xep = (k) => { while (lich.length && k >= lich[0][1] - 1e-6) { const [c] = lich.shift(); nt.dat(c, k); if (c === 'tan') t.tieng('tan', 0, k + 0.02); if (c === 'tet') { t.tieng('bung', 0, k + 0.02); for (let i = 0; i < 9; i++) t.tieng('no', 0.36, k + 1 + i * 0.7); } } nt.xep(k); if (nt.dang !== cu) canh.push([(cu = nt.dang), k]); };
    for (let k = 0.1; k < giay; k += 0.1) ac.suspend(k).then(() => { xep(k); ac.resume(); });
  } else
  if (viec === 'nhac') { // đi qua đủ các cảnh, xếp lịch cuốn chiếu như lúc chạy thật
    const dn = t.danNhac(), lich = [['chinh', 16], ['lang', 96], ['nang', 128], ['dem', 158], ['tet', 164.5], ['ket', 200]]; let at = 0, cu = '';
    const xep = (luc) => { while (at < Math.min(giay, luc + 1.2)) { while (lich.length && at >= lich[0][1]) { const [c] = lich.shift(); dn.dat(c); if (c === 'tet') { t.catDem(at); dn.nhay(); t.tieng('bung', 0, at); for (let i = 0; i < 9; i++) t.tieng('no', 0.36, at + 1 + i * 0.7); } } const a = at; at += dn.tiep(at); if (dn.canh !== cu) canh.push([(cu = dn.canh), +(a).toFixed(1)]); } };
    xep(0); for (let k = 0.5; k < giay; k += 0.5) ac.suspend(k).then(() => { xep(k); ac.resume(); });
  } else if (viec === 'but') t.but([[100, 140], [300, 160], [520, 120], [700, 170]]); else t.tieng(viec, viec === 'no' ? 0.36 : 3, 0.05);
  const bd = performance.now(), d = (await ac.startRendering()).getChannelData(0), o = new Int16Array(d.length); let dinh = 0; const muc = [];
  for (let i = 0; i < d.length; i++) { dinh = Math.max(dinh, Math.abs(d[i])); o[i] = Math.max(-1, Math.min(1, d[i])) * 32767; }
  for (let k = 0; k + 1 <= giay; k += giay > 10 ? 5 : giay) { let q = 0; const a = k * 44100, z = Math.min(d.length, a + (giay > 10 ? 5 : giay) * 44100); for (let i = a; i < z; i++) q += d[i] ** 2; muc.push(Math.round(10 * Math.log10(q / (z - a) + 1e-12))); }
  let c = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 8192) c += String.fromCharCode(...u.subarray(i, i + 8192));
  return { canh, tai: Math.round((performance.now() - bd) / giay / 10), dinh: +dinh.toFixed(2), muc, pcm: btoa(c) };
}, [giay, viec]);
const wav = (f, pcm) => { const d = Buffer.from(pcm, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(88200, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); writeFileSync(f, Buffer.concat([h, d])); };
let hong = 0;
for (const [v, g] of [['bai-hat', 185], ['nhac', 224], ...['lat', 'sap', 'nap', 'rut', 'cham', 'sao', 'dang', 'tan', 'bung', 'bay', 'no', 'lach', 'dong', 'vut', 'ting', 'but'].map((x) => [x, 3])]) {
  const r = await thu(g, v); if (g > 10) wav(`test-results/${v === 'nhac' ? 'nhac-du-phong' : 'nhac-nen'}.wav`, r.pcm);
  const ok = r.dinh < 0.99 && r.dinh > 0.005; if (!ok) hong++;
  console.log(ok ? 'đạt ' : 'HỎNG', v.padEnd(7), 'đỉnh', r.dinh, 'mức (dB)', r.muc.join(' '), g > 10 ? `| dựng tiếng chiếm ${r.tai}% thời gian thật | ${JSON.stringify(r.canh)}` : '');
}
// Dây đàn có đúng cao độ không: đo tần số bằng tự tương quan
const lech = await p.evaluate(async () => { const { taoTieng } = await import('/src/nhac.ts'); const ra = [];
  for (const m of [67, 72, 76, 81, 84]) { const ac = new OfflineAudioContext(1, 44100, 44100); let bat = null; const goc = ac.createBufferSource.bind(ac);
    taoTieng(ac, ac.destination); bat = null; ac.createBufferSource = () => { const s = goc(); const d = Object.getOwnPropertyDescriptor(AudioBufferSourceNode.prototype, 'buffer'); Object.defineProperty(s, 'buffer', { set(x) { if (x && Math.abs(x.duration - 2.2) < 0.01) bat ??= x; d.set.call(this, x); }, get() { return d.get.call(this); } }); return s; };
    window.__m = m; const t = taoTieng(ac, ac.destination); t.gayThu(m); if (!bat) { ra.push([m, null]); continue; }
    const x = bat.getChannelData(0).subarray(8000, 20000), f0 = 440 * 2 ** ((m - 69) / 12), T = 44100 / f0; let tot = -1, vt = 0; const c = (L) => { let q = 0; for (let i = 0; i < 8000; i++) q += x[i] * x[i + L]; return q; };
    for (let L = Math.round(T * 8 * 0.97); L <= Math.round(T * 8 * 1.03); L++) { const q = c(L); if (q > tot) { tot = q; vt = L; } } const a = c(vt - 1), z = c(vt + 1), tinh = vt + (a - z) / (2 * (a - 2 * tot + z)); ra.push([m, +(1200 * Math.log2((T * 8) / tinh)).toFixed(1)]); }
  return ra; });
console.log('lệch cao độ dây đàn (cent):', JSON.stringify(lech)); if (lech.some(([, c]) => c === null || Math.abs(c) > 8)) hong++;
await b.close(); await s.close(); process.exit(hong ? 1 : 0);
