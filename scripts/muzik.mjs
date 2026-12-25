// Özgün intro ve reklam müziği: tamamen kodla sentezlenir, telifli örnek içermez. Kullanım: node scripts/muzik.mjs
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { ffmpeg } from './ffmpeg.mjs';
import { KESIMLER, HARF_ANI, PATLAMA, INTRO_SURE, REKLAM_SURE, REKLAM, KAPANIS } from '../src/lib/zaman.js';
function rasgele(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const SR = 44100, TAU = Math.PI * 2, hz = (n) => 440 * 2 ** ((n - 69) / 12);

function besteler(sure, reklam) {
  const N = Math.ceil(sure * SR), kuru = [new Float32Array(N), new Float32Array(N)], islak = [new Float32Array(N), new Float32Array(N)], r = rasgele(5);
  const ekle = (i, v, pan, yanki) => { if (i < 0 || i >= N) return; const l = v * Math.cos((pan + 1) * 0.785), s = v * Math.sin((pan + 1) * 0.785); kuru[0][i] += l; kuru[1][i] += s; islak[0][i] += l * yanki; islak[1][i] += s * yanki; };
  const zarf = (t, d, a, b) => Math.min(1, t / a) * Math.min(1, Math.max(0, (d - t) / b));
  // çoklu testere dişi: yaylı, bakır nefesli ve synth
  function testere(t0, d, n, g, { a = 0.02, b = 0.1, ses = 4, akort = 0.006, kes = 2500, kesSon = kes, pan = 0, yanki = 0.35, pompa = false } = {}) {
    const f = hz(n), faz = Array.from({ length: ses }, () => r()), ad = Math.round(d * SR), i0 = Math.round(t0 * SR);
    for (let v = 0; v < ses; v++) {
      const df = (f * (1 + akort * (ses > 1 ? (v / (ses - 1)) * 2 - 1 : 0))) / SR; let p = faz[v], l1 = 0, l2 = 0; const vp = pan + (ses > 1 ? ((v / (ses - 1)) * 2 - 1) * 0.6 : 0);
      for (let i = 0; i < ad; i++) {
        p += df; if (p >= 1) p -= 1; let x = 2 * p - 1; if (p < df) { const q = p / df; x -= q + q - q * q - 1; } else if (p > 1 - df) { const q = (p - 1) / df; x -= q * q + q + q + 1; }
        const t = i / SR, k = 1 - Math.exp((-TAU * (kes + (kesSon - kes) * (i / ad))) / SR); l1 += k * (x - l1); l2 += k * (l1 - l2);
        const pm = pompa ? 0.25 + 0.75 * Math.min(1, ((t0 + t) % 0.5) / 0.28) : 1; ekle(i0 + i, (l2 * g * pm * zarf(t, d, a, b)) / Math.sqrt(ses), Math.max(-1, Math.min(1, vp)), yanki);
      }
    }
  }
  function davul(t0, g, { f1 = 150, f2 = 45, d = 0.35, tik = 0.3, yanki = 0.1 } = {}) { let p = 0; const i0 = Math.round(t0 * SR); for (let i = 0; i < d * SR * 1.6; i++) { const t = i / SR, f = f2 + (f1 - f2) * Math.exp(-t * 28); p += f / SR; ekle(i0 + i, g * (Math.tanh(Math.sin(p * TAU) * 1.7) * Math.exp((-t / d) * 3) + (r() * 2 - 1) * tik * Math.exp(-t * 160)), 0, yanki); } }
  function gurultu(t0, d, g, { alt = 500, ust = 8000, sekil = (q) => (1 - q) ** 3, pan = 0, yanki = 0.2, kay = 0 } = {}) { let a = 0, b = 0; const i0 = Math.round(t0 * SR), n = Math.round(d * SR); for (let i = 0; i < n; i++) { const q = i / n, x = r() * 2 - 1, c = 2 ** (kay * q); a += (1 - Math.exp((-TAU * Math.min(16000, ust * c)) / SR)) * (x - a); b += (1 - Math.exp((-TAU * alt * c) / SR)) * (a - b); ekle(i0 + i, (a - b) * g * sekil(q), pan * (1 - 2 * q), yanki); } }
  const bom = (t, g = 1) => { davul(t, 0.95 * g, { f1: 110, f2: 32, d: 1.5, tik: 0.7, yanki: 0.35 }); gurultu(t, 2.6, 0.36 * g, { alt: 250, ust: 9000, yanki: 0.6 }); };
  const alkis = (t, g) => { for (const d of [0, 0.011, 0.023]) gurultu(t + d, d > 0.02 ? 0.18 : 0.02, g, { alt: 900, ust: 6500, yanki: 0.35 }); };

  // 1) açılış: uğultu + sayfa sesleri + yaylı ostinato
  testere(0, HARF_ANI, 26, 0.24, { a: 0.4, kes: 180, kesSon: 700, b: 0.2 }); gurultu(0, 0.5, 0.3, { sekil: (q) => q * q, kay: 2, alt: 300, ust: 1500 });
  KESIMLER.forEach((t, i) => gurultu(t - 0.02, t < HARF_ANI ? 0.3 : 0.09, t < HARF_ANI ? 0.4 : 0.2, { alt: 1400, ust: 9000, pan: i % 2 ? 0.8 : -0.8, sekil: (q) => Math.sin(q * Math.PI) ** 1.5, kay: 1 }));
  for (let t = 0.5; t < HARF_ANI; t += 0.5) davul(t, 0.62 + 0.05 * t, { f1: 130, f2: 52, d: 0.5, tik: 0.5, yanki: 0.35 });
  const oruntu = [50, 57, 53, 57, 50, 58, 57, 53];
  for (let i = 0; i < 48; i++) { const t = 0.5 + i * 0.125; if (t >= 6.5) break; const kok = t < 4.5 ? 0 : t < 5.5 ? -4 : -2, g = 0.09 + 0.1 * (t / 6.5); testere(t, 0.13, oruntu[i % 8] + kok + 12, g, { a: 0.004, b: 0.06, ses: 3, kes: 1400 + t * 550, pan: i % 2 ? 0.35 : -0.35 }); testere(t, 0.13, oruntu[i % 8] + kok, g, { a: 0.004, b: 0.06, ses: 2, kes: 1200 }); }
  for (const [t, a] of [[0.5, [38, 50, 57]], [2.5, [41, 53, 60]], [3.5, [36, 48, 55]]]) for (const n of a) testere(t, 0.9, n, 0.15, { a: 0.03, b: 0.5, kes: 900, kesSon: 400 });
  // 2) yükseliş
  for (const [t, d, a] of [[4.5, 1.05, [34, 46, 53, 58, 62]], [5.5, 1.1, [36, 48, 55, 60, 64]]]) for (const n of a) testere(t, d, n, 0.17, { a: 0.05, b: 0.15, kes: 1000, kesSon: 3600 });
  for (let t = 4.5, a = 0.25; t < 6.7; t += a) { a = t < 5.5 ? 0.25 : t < 6.2 ? 0.125 : 0.0625; gurultu(t, 0.12, 0.12 + 0.13 * (t - 4.5), { alt: 700, ust: 7000 }); davul(t, 0.24, { f1: 200, f2: 90, d: 0.12 }); }
  gurultu(4.5, 2.3, 0.3, { sekil: (q) => q ** 2.4 * (q > 0.97 ? (1 - q) / 0.03 : 1), kay: 3.5, alt: 300, ust: 1400 });
  // 3) logo: majör bakır nefesliler, ardından kulüp ritmi
  bom(PATLAMA); const son = reklam ? KAPANIS : INTRO_SURE;
  for (const [t, d, a] of [[7, 1.45, [38, 50, 57, 62, 66, 69]], [8.5, 0.45, [36, 48, 55, 64, 67, 72]], [9, reklam ? 1.9 : 2, [38, 50, 57, 66, 69, 74]]]) for (const n of a) testere(t, d, n, 0.15, { a: 0.025, b: reklam || t < 9 ? 0.12 : 1.5, kes: 3800, kesSon: 1500, yanki: 0.5 });
  for (const [t, d, n] of [[7, 0.72, 74], [7.75, 0.22, 76], [8, 0.47, 78], [8.5, 0.45, 79], [9, 1.7, 81]]) testere(t, d, n, 0.15, { a: 0.015, b: 0.12, kes: 4200, ses: 5, yanki: 0.55 });
  const bas = [[0, 38], [2, 34], [4, 36], [6, 31]];
  for (let t = PATLAMA; t < (reklam ? KAPANIS : 9.99); t += 0.5) {
    if (reklam && t >= KAPANIS - 0.5) break; davul(t, 0.8, { f1: 170, f2: 48, d: 0.3 }); if (Math.round((t - 7) * 2) % 2) alkis(t, 0.42); gurultu(t + 0.25, 0.07, 0.24, { alt: 6000, ust: 15000, pan: 0.2, yanki: 0.05 });
  }
  if (reklam) {
    for (let t = 11; t < KAPANIS - 0.25; t += 2) {
      const kok = bas[((t - 11) / 2) % 4][1], uc = kok === 38 ? [0, 7, 12, 16] : [0, 7, 12, 16];
      for (const x of uc) testere(t, 1.95, kok + 24 + x, 0.13, { ses: 5, akort: 0.009, kes: 2400, kesSon: 4600, pompa: true, b: 0.05 });
      for (let i = 0; i < 16; i++) testere(t + i * 0.125, 0.11, kok + (i % 4 === 3 ? 12 : 0), i % 4 ? 0.34 : 0.05, { ses: 1, kes: 420, b: 0.03, a: 0.004, yanki: 0 });
      [0, 3, 6, 8, 11, 14].forEach((s, i) => testere(t + s * 0.125, 0.2, 74 + [0, 4, 7, 5, 4, 0][i] + (kok === 34 ? -4 : kok === 36 ? -2 : 0), 0.13, { ses: 3, kes: 3600, a: 0.004, b: 0.12, yanki: 0.6 }));
    }
    for (const k of REKLAM) { gurultu(k.t - 0.22, 0.34, 0.4, { alt: 700, ust: 6000, pan: -0.8, sekil: (q) => Math.sin(q * Math.PI), kay: 1.5 }); davul(k.t, 0.4, { f1: 100, f2: 38, d: 0.7 }); }
    gurultu(19.5, 1.5, 0.34, { sekil: (q) => q ** 2, kay: 3, alt: 400, ust: 1500 }); bom(KAPANIS);
    for (const n of [38, 50, 57, 62, 66, 69, 74]) testere(KAPANIS, 2.8, n, 0.16, { a: 0.02, b: 2.2, kes: 4200, kesSon: 700, yanki: 0.6 });
  }
  // yankı: tarak + tümgeçiren süzgeçler
  for (let k = 0; k < 2; k++) {
    const gir = islak[k], top = new Float32Array(N);
    for (const d0 of [1557, 1617, 1491, 1422, 1277, 1356]) { const d = d0 + k * 23, buf = new Float32Array(d); let j = 0, s = 0; for (let i = 0; i < N; i++) { const o = buf[j]; s = o * 0.72 + s * 0.28; buf[j] = gir[i] + s * 0.86; top[i] += o / 6; if (++j === d) j = 0; } }
    for (const d0 of [225, 556, 441]) { const d = d0 + k * 23, buf = new Float32Array(d); let j = 0; for (let i = 0; i < N; i++) { const o = buf[j], x = top[i]; buf[j] = x + o * 0.5; top[i] = o - x * 0.5; if (++j === d) j = 0; } }
    for (let i = 0; i < N; i++) { const t = i / SR; let v = kuru[k][i] + top[i] * 0.85; if (t > 6.78 && t < PATLAMA - 0.005) v *= Math.max(0.04, 1 - (t - 6.78) / 0.08); kuru[k][i] = Math.tanh(v * 0.8) * Math.min(1, (sure - t) / 0.6); }
  }
  return kuru;
}
function wav([l, r], ad) { const n = l.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { b.writeInt16LE((l[i] * 32000) | 0, 44 + i * 4); b.writeInt16LE((r[i] * 32000) | 0, 46 + i * 4); } writeFileSync(ad, b); }

mkdirSync('public/media', { recursive: true });
await Promise.all([['intro', INTRO_SURE, false], ['reklam', REKLAM_SURE, true]].map(async ([ad, sure, rek]) => {
  const g = `public/media/${ad}.wav`; wav(besteler(sure, rek), g);
  await ffmpeg(['-i', g, '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-ar', '44100', '-b:a', '192k', `public/media/${ad}.mp3`]); rmSync(g); console.log(ad, 'hazır');
}));
