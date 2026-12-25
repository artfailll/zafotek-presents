// Video hazırlama aracının müzikleri. Tamamen kodla sentezlenir, telifli örnek içermez.
// node scripts/edit-muzik.mjs [romantik|kulup|oyun]
// Her dosya: 0-16 sn dikişsiz döngü, 16-19 sn kapanış. Ölçüler 2 saniyedir, src/edit/muzik.js kesimleri buna göre yapar.
import { writeFileSync, rmSync } from 'node:fs';
import { ffmpeg } from './ffmpeg.mjs';

const SR = 44100, TAU = Math.PI * 2, DONGU = 16, SON = 3, hz = (n) => 440 * 2 ** ((n - 69) / 12);

function studyo(tohum) {
  // döngü iki kez çalınır, yalnızca ikincisi saklanır: böylece yankılar başa sarınca da kesilmez
  const N = Math.ceil((DONGU * 2 + SON) * SR), sol = new Float32Array(N), sag = new Float32Array(N), oda = new Float32Array(N);
  let a = tohum;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ekle = (i, v, pan, yanki) => { if (i < 0 || i >= N) return; sol[i] += v * Math.cos((pan + 1) * 0.785); sag[i] += v * Math.sin((pan + 1) * 0.785); oda[i] += v * yanki; };

  /** Yumuşak keçeli piyano: hafif uyumsuz üst sesler, iki aşamalı sönüm. */
  function piyano(t0, sure, n, g, pan = 0, yanki = 0.35) {
    const f = hz(n), i0 = Math.round(t0 * SR), uz = Math.round((sure + 0.5) * SR), bos = Math.round(sure * SR);
    for (let k = 1; k <= 12; k++) {
      const fk = f * k * Math.sqrt(1 + 0.00035 * k * k); if (fk > 9000) break;
      const T = 3.4 / (1 + 0.34 * k) * (330 / f) ** 0.35, gen = g * Math.abs(Math.sin(Math.PI * k * 0.13)) * Math.exp(-k * 0.24) / k ** 0.55;
      for (const [kay, pay] of [[-0.12, 0.55], [0.17, 0.45]]) {
        const w = TAU * (fk + kay * k ** 0.5) / SR, s = Math.exp(-1 / (T * SR)), c = 2 * s * Math.cos(w), s2 = s * s; let y1 = 0, y2 = -Math.sin(w) / s * gen * pay;
        for (let i = 0; i < uz; i++) { const y = c * y1 - s2 * y2; y2 = y1; y1 = y; ekle(i0 + i, y * Math.min(1, i / 130) * (i > bos ? Math.exp(-(i - bos) / 5200) : 1), pan, yanki); }
      }
    }
    let q = 0; for (let i = 0; i < 1400; i++) { q += 0.06 * (r() * 2 - 1 - q); ekle(i0 + i, q * g * 0.5 * Math.exp(-i / 260), pan, yanki); }
  }
  /** Kalın testere dişi topluluğu: yaylı zemin, akor vuruşu, bas. */
  function testere(t0, sure, n, g, { a: at = 0.02, b = 0.1, ses = 5, akort = 0.007, kes = 2500, kesSon = kes, rez = 0.2, pan = 0, yanki = 0.35, pompa = 0 } = {}) {
    const f = hz(n), i0 = Math.round(t0 * SR), uz = Math.round((sure + b) * SR), don = Math.round(sure * SR);
    for (let v = 0; v < ses; v++) {
      const o = ses > 1 ? v / (ses - 1) * 2 - 1 : 0, df = f * (1 + akort * o) / SR; let p = r(), d1 = 0, d2 = 0;
      for (let i = 0; i < uz; i++) {
        p += df; if (p >= 1) p -= 1; let x = 2 * p - 1; if (p < df) { const q = p / df; x -= q + q - q * q - 1; } else if (p > 1 - df) { const q = (p - 1) / df; x -= q * q + q + q + 1; }
        const t = i / SR, F = 2 * Math.sin(Math.PI * Math.min(0.16, (kes + (kesSon - kes) * Math.min(1, i / don)) / SR)); d1 += F * (x - d1 - (1 - rez) * 1.6 * d2); d2 += F * d1; // durum değişkenli süzgeç
        const z = Math.min(1, t / at) * (i > don ? Math.max(0, 1 - (i - don) / (b * SR)) ** 2 : 1), pm = pompa ? 1 - pompa * (1 - Math.min(1, ((t0 + t) % 0.5) / 0.3)) ** 2 : 1;
        ekle(i0 + i, d2 * g * z * pm / Math.sqrt(ses), Math.max(-1, Math.min(1, pan + o * 0.65)), yanki);
      }
    }
  }
  /** Bağlama gibi çekmeli tel (Karplus-Strong), ince teli bir oktav üstte. */
  function tel(t0, sure, n, g, { parlak = 0.62, sonum = 0.9955, pan = 0, yanki = 0.18 } = {}) {
    for (const [ok, gg, kay] of [[0, 1, 0], [0, 0.7, 0.0016], [12, 0.33, -0.0009]]) {
      const f = hz(n + ok) * (1 + kay), L = SR / f - 0.5, M = Math.ceil(L) + 2, b = new Float32Array(M), i0 = Math.round((t0 + (ok ? 0.004 : kay ? 0.008 : 0)) * SR), uz = Math.round((sure + 0.09) * SR), don = sure * SR; let q = 0;
      for (let i = 0; i < M; i++) { q += parlak * (r() * 2 - 1 - q); b[i] = q; } const kop = Float32Array.from(b), ye = Math.round(L * 0.17); for (let i = 0; i < M; i++) b[i] = kop[i] - kop[(i + ye) % M] * 0.8;
      let yaz = 0, son = 0; for (let i = 0; i < uz; i++) { let oku = yaz - L; if (oku < 0) oku += M; const j = Math.floor(oku), e = oku - j, x = b[j % M] * (1 - e) + b[(j + 1) % M] * e, y = sonum * (x + son) / 2; son = x; b[yaz] = y; yaz = (yaz + 1) % M; ekle(i0 + i, x * g * gg * (i > don ? Math.exp(-(i - don) / 700) : 1), pan, yanki); }
    }
  }
  /** Klarnet benzeri nefesli: tek sayılı üst sesler, geç gelen titreşim, notaya kayarak giriş. */
  function nefes(t0, sure, n, g, { once = n, pan = 0, yanki = 0.4 } = {}) {
    const i0 = Math.round(t0 * SR), uz = Math.round((sure + 0.06) * SR), don = sure * SR; let p = 0, h = 0;
    for (let i = 0; i < uz; i++) {
      const t = i / SR, m = once + (n - once) * Math.min(1, t / 0.045) + 0.22 * Math.sin(TAU * 5.6 * t) * Math.min(1, Math.max(0, t - 0.14) / 0.2); p += hz(m) / SR; h += 0.25 * (r() * 2 - 1 - h);
      const x = Math.sin(TAU * p) + 0.42 * Math.sin(TAU * 3 * p) + 0.2 * Math.sin(TAU * 5 * p) + 0.12 * Math.sin(TAU * 2 * p) + 0.09 * Math.sin(TAU * 7 * p) + 0.05 * Math.sin(TAU * 4 * p) + h * 0.12;
      ekle(i0 + i, x * g * Math.min(1, t / 0.018) * (i > don ? Math.max(0, 1 - (i - don) / (0.06 * SR)) : 1) * (0.86 + 0.14 * Math.min(1, t / 0.2)), pan, yanki);
    }
  }
  function can(t0, n, g, pan = 0, sure = 2.4) { const f = hz(n), i0 = Math.round(t0 * SR); for (let i = 0; i < sure * SR; i++) { const t = i / SR; ekle(i0 + i, Math.sin(TAU * f * t + 1.6 * Math.exp(-t * 5) * Math.sin(TAU * f * 3.5 * t)) * g * Math.exp(-t * 2.6) * Math.min(1, t / 0.002), pan, 0.7); } }
  function davul(t0, g, { f1 = 160, f2 = 46, d = 0.3, tik = 0.25, yanki = 0.04, dus = 30 } = {}) { let p = 0; const i0 = Math.round(t0 * SR); for (let i = 0; i < d * SR * 1.7; i++) { const t = i / SR; p += (f2 + (f1 - f2) * Math.exp(-t * dus)) / SR; ekle(i0 + i, g * (Math.tanh(Math.sin(p * TAU) * 1.5) * Math.exp(-t / d * 3) + (r() * 2 - 1) * tik * Math.exp(-t * 220)), 0, yanki); } }
  function gurultu(t0, sure, g, { alt = 500, ust = 8000, sekil = (q) => (1 - q) ** 3, pan = 0, yanki = 0.15, kay = 0 } = {}) { let p = 0, q = 0; const i0 = Math.round(t0 * SR), n = Math.round(sure * SR); for (let i = 0; i < n; i++) { const o = i / n, x = r() * 2 - 1, c = 2 ** (kay * o); p += (1 - Math.exp(-TAU * Math.min(17000, ust * c) / SR)) * (x - p); q += (1 - Math.exp(-TAU * alt * c / SR)) * (p - q); ekle(i0 + i, (p - q) * g * sekil(o), pan, yanki); } }
  const alkis = (t, g, yanki = 0.3) => { for (const d of [0, 0.012, 0.024]) gurultu(t + d, d > 0.02 ? 0.17 : 0.02, g, { alt: 900, ust: 6500, yanki }); };
  // darbuka: düm (gövde), tek (kenar), ka (hafif kenar)
  const dum = (t, g) => { davul(t, g, { f1: 175, f2: 82, d: 0.34, tik: 0.2, dus: 42, yanki: 0.16 }); davul(t, g * 0.35, { f1: 260, f2: 168, d: 0.16, tik: 0, dus: 60, yanki: 0.1 }); };
  const tek = (t, g, pan = 0.15) => { const i0 = Math.round(t * SR); for (let i = 0; i < 0.12 * SR; i++) { const s = i / SR; ekle(i0 + i, g * (0.5 * Math.sin(TAU * 612 * s) * Math.exp(-s * 55) + 0.34 * Math.sin(TAU * 1130 * s) * Math.exp(-s * 80)), pan, 0.16); } gurultu(t, 0.07, g * 0.9, { alt: 1800, ust: 9500, pan, yanki: 0.16, sekil: (q) => (1 - q) ** 5 }); };

  /** Yankı (gürültüden türetilmiş oda) + yumuşak sınırlama; döngünün ikinci turu ve kapanış döner. */
  function bitir(oran, uzunluk) {
    const M = 2 ** Math.ceil(Math.log2(N + uzunluk * SR)), g1 = new Float64Array(M), g2 = new Float64Array(M), o1 = new Float64Array(M), o2 = new Float64Array(M); g1.set(oda);
    let p1 = 0, p2 = 0, kare = 0; for (let i = 0; i < uzunluk * SR; i++) { const t = i / SR, s = Math.exp(-t * 6.9 / uzunluk) * Math.min(1, t / 0.012), k = 0.5 * Math.exp(-t * 1.6) + 0.06; p1 += k * (r() * 2 - 1 - p1); p2 += k * (r() * 2 - 1 - p2); o1[i] = p1 * s; o2[i] = p2 * s; kare += o1[i] ** 2; }
    const n = 1 / Math.sqrt(kare); for (let i = 0; i < M; i++) { o1[i] *= n; o2[i] *= n; }
    fft(g1, g2); fft(o1, o2); for (let i = 0; i < M; i++) { const x = g1[i] * o1[i] - g2[i] * o2[i]; g2[i] = g1[i] * o2[i] + g2[i] * o1[i]; g1[i] = x; } fft(g2, g1); // gerçek ve sanal yer değiştirince ters dönüşüm
    const bas = DONGU * SR, uz = N - bas, c = [new Float32Array(uz), new Float32Array(uz)]; for (let k = 0; k < 2; k++) { const kuru = k ? sag : sol, isl = k ? g2 : g1; for (let i = 0; i < uz; i++) { const kal = (uz - i) / SR; c[k][i] = Math.tanh((kuru[bas + i] + isl[bas + i] / M * oran) * 0.85) * Math.min(1, kal / 0.5); } }
    return c;
  }
  return { piyano, testere, tel, nefes, can, davul, gurultu, alkis, dum, tek, bitir, r };
}
function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let s = 2; s <= n; s <<= 1) { const h = s >> 1, wr = Math.cos(TAU / s), wi = -Math.sin(TAU / s); for (let i = 0; i < n; i += s) { let c = 1, d = 0; for (let j = i; j < i + h; j++) { const k = j + h, x = re[k] * c - im[k] * d, y = re[k] * d + im[k] * c; re[k] = re[j] - x; im[k] = im[j] - y; re[j] += x; im[j] += y; const t = c * wr - d * wi; d = c * wi + d * wr; c = t; } } }
}

const PARCALAR = {
  romantik() { // re majör, dakikada 60 vuruş: D A Bm G, dörder saniye
    const s = studyo(11), AKOR = [[50, 57, 62, 66, 69], [45, 57, 61, 64, 69], [47, 54, 59, 62, 66], [43, 55, 59, 62, 67]], KOK = [38, 33, 35, 31];
    const EZGI = [[[0, 1.5, 78], [1.5, 0.5, 76], [2, 2, 74]], [[0, 1.5, 76], [1.5, 0.5, 73], [2, 2, 69]], [[0, 1, 74], [1, 0.5, 73], [1.5, 0.5, 74], [2, 2, 71]], [[0, 1, 71], [1, 1, 74], [2, 1.5, 76], [3.5, 0.5, 74]]];
    for (let tur = 0; tur < 2; tur++) for (let i = 0; i < 4; i++) {
      const t = tur * DONGU + i * 4, a = AKOR[i];
      [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 3].forEach((k, j) => s.piyano(t + j * 0.25, 1.5, a[k], (j % 8 ? 0.15 : 0.21) + 0.012 * s.r(), (k - 2) * 0.16, 0.4));
      s.piyano(t, 3.6, KOK[i], 0.3, -0.1, 0.25); for (const [d, u, n] of EZGI[i]) { s.piyano(t + d, u + 0.6, n, 0.34, 0.12, 0.55); if (u >= 1.5) s.can(t + d, n + 12, 0.02, 0.4); }
      for (const n of a.slice(1)) s.testere(t, 3.7, n, i > 1 ? 0.085 : 0.06, { a: 1.1, b: 0.9, ses: 6, akort: 0.008, kes: 700, kesSon: i > 1 ? 1500 : 1000, rez: 0.05, yanki: 0.7 });
      s.testere(t, 3.8, KOK[i], 0.12, { a: 0.3, b: 0.4, ses: 2, akort: 0.003, kes: 240, rez: 0, yanki: 0.1 });
      if (i > 1) for (let j = 0; j < 16; j++) s.gurultu(t + j * 0.25, 0.09, j % 4 === 2 ? 0.05 : 0.026, { alt: 5200, ust: 13000, pan: j % 2 ? 0.45 : -0.45, yanki: 0.3 });
    }
    const t = DONGU * 2; [38, 50, 57, 62, 66, 69, 74].forEach((n, i) => s.piyano(t + i * 0.055, 2.9, n, 0.3, (i - 3) * 0.15, 0.6)); s.can(t + 0.45, 90, 0.03, 0.3, 2.5); for (const n of [50, 57, 62, 66]) s.testere(t, 1.7, n, 0.085, { a: 0.4, b: 1.2, ses: 6, kes: 1200, kesSon: 500, rez: 0.05, yanki: 0.8 });
    return s.bitir(0.55, 2.8);
  },
  kulup() { // la minör house, dakikada 120 vuruş: Am F C G
    const s = studyo(23), AKOR = [[57, 60, 64, 69], [53, 57, 60, 65], [55, 60, 64, 67], [55, 59, 62, 67]], KOK = [33, 29, 36, 31];
    for (let olcu = 0; olcu < 16; olcu++) {
      const t = olcu * 2, i = olcu % 4, dolu = olcu % 8 > 3, a = AKOR[i];
      for (let v = 0; v < 4; v++) { const b = t + v * 0.5; s.davul(b, 0.95, { f1: 185, f2: 47, d: 0.27, tik: 0.3 }); if (v % 2) s.alkis(b, 0.4); s.gurultu(b + 0.25, 0.17, 0.2, { alt: 6500, ust: 15000, pan: 0.15, yanki: 0.08 }); for (const h of [0.125, 0.375]) s.gurultu(b + h, 0.045, 0.085, { alt: 7500, ust: 16000, pan: -0.25, yanki: 0.04 }); }
      for (let j = 0; j < 16; j++) if (j % 4) s.testere(t + j * 0.125, 0.09, KOK[i] + (j % 4 === 2 ? 12 : 0), j % 4 === 2 ? 0.5 : 0.36, { a: 0.004, b: 0.04, ses: 1, kes: 620, kesSon: 260, rez: 0.45, yanki: 0 });
      for (const j of [0, 3, 6, 10, 13]) for (const n of a) s.testere(t + j * 0.125, 0.13, n + 12, 0.15, { a: 0.003, b: 0.12, ses: 5, akort: 0.01, kes: 3600, kesSon: 1300, rez: 0.3, yanki: 0.45, pompa: 0.5 });
      for (const n of a) s.testere(t, 1.96, n, 0.075, { a: 0.05, b: 0.06, ses: 6, akort: 0.012, kes: dolu ? 1500 : 800, kesSon: dolu ? 2600 : 1300, rez: 0.1, yanki: 0.4, pompa: 0.85 });
      if (dolu) [[0, 76], [2, 72], [4, 76], [6, 79], [7, 76], [10, 72], [12, 74], [14, 72]].forEach(([j, n], k) => { const m = n + (i === 1 ? (n === 74 ? 0 : n === 79 ? -2 : n === 76 ? 1 : 0) : i === 3 ? (n === 72 ? -1 : n === 76 ? -2 : 0) : 0); for (const [d, g] of [[0, 0.17], [0.375, 0.07], [0.75, 0.03]]) s.testere(t + j * 0.125 + d, 0.11, m, g, { a: 0.003, b: 0.14, ses: 3, akort: 0.006, kes: 4600, kesSon: 1800, rez: 0.25, pan: k % 2 ? 0.35 : -0.35, yanki: 0.5 }); });
      if (olcu % 8 === 7) { for (let j = 0; j < 8; j++) s.alkis(t + 1 + j * 0.125, 0.12 + 0.035 * j, 0.2); s.gurultu(t, 2, 0.26, { sekil: (q) => q ** 2.2, kay: 2.6, alt: 600, ust: 2400, yanki: 0.3 }); }
    }
    const t = DONGU * 2; s.davul(t, 1, { f1: 130, f2: 36, d: 1, tik: 0.5, yanki: 0.3 }); s.gurultu(t, 2.2, 0.3, { alt: 400, ust: 11000, yanki: 0.5 }); for (const n of [33, 45, 57, 60, 64, 69, 76]) s.testere(t, 1.1, n, 0.17, { a: 0.004, b: 1.4, ses: 6, akort: 0.01, kes: 4200, kesSon: 700, rez: 0.15, yanki: 0.7 });
    return s.bitir(0.4, 1.6);
  },
  oyun() { // re hicaz oyun havası, düm tek tek düm tek
    const s = studyo(37), O = 0.125;
    const EZGI = [
      [[2, 69], [1, 69], [1, 70], [2, 69], [2, 67], [2, 66], [2, 67], [4, 69]], [[2, 67], [1, 67], [1, 69], [2, 67], [2, 66], [2, 63], [2, 66], [4, 62]],
      [[2, 74], [1, 74], [1, 72], [2, 70], [2, 69], [2, 67], [2, 69], [4, 70]], [[2, 69], [2, 67], [2, 66], [2, 63], [4, 62], [2, 62], [2, 62]],
      [[1, 66], [1, 67], [2, 69], [2, 69], [1, 70], [1, 69], [2, 67], [2, 66], [4, 67]], [[1, 63], [1, 66], [2, 67], [2, 67], [1, 69], [1, 67], [2, 66], [2, 63], [4, 66]],
      [[2, 69], [1, 70], [1, 69], [2, 67], [1, 69], [1, 67], [2, 66], [1, 67], [1, 66], [4, 63]], [[2, 66], [2, 63], [2, 62], [2, 60], [4, 62], [4, 62]],
    ], KOK = [38, 38, 43, 38, 38, 36, 43, 38];
    for (let olcu = 0; olcu < 16; olcu++) {
      const t = olcu * 2, i = olcu % 8;
      dumTek: for (const [j, g, v] of [[0, 1, 'd'], [2, 0.75, 't'], [3, 0.24, 'k'], [6, 0.8, 't'], [8, 0.92, 'd'], [10, 0.26, 'k'], [11, 0.3, 'k'], [12, 0.82, 't'], [14, 0.3, 'k'], [15, 0.36, 'k']]) { if (v === 'd') s.dum(t + j * O, 0.8 * g); else s.tek(t + j * O, 0.42 * g, v === 'k' ? -0.2 : 0.2); continue dumTek; }
      if (i % 4 === 3) for (const [j, g] of [[12.5, 0.3], [13, 0.4], [13.5, 0.45], [14.5, 0.55], [15.5, 0.6]]) s.tek(t + j * O, 0.42 * g, j % 1 ? -0.2 : 0.2);
      for (const j of [4, 12]) s.alkis(t + j * O, 0.3, 0.35); for (let j = 0; j < 16; j += 2) s.gurultu(t + j * O, 0.05, j % 4 ? 0.1 : 0.05, { alt: 7000, ust: 15000, pan: 0.4, yanki: 0.1 });
      for (const [j, n] of [[0, 0], [6, 0], [8, 7], [12, 0], [14, 0]]) s.testere(t + j * O, 0.2, KOK[i] + n - (n && KOK[i] === 43 ? 12 : 0), 0.42, { a: 0.005, b: 0.07, ses: 2, akort: 0.003, kes: 520, kesSon: 220, rez: 0.2, yanki: 0.03 });
      let j = 0, once = null; for (const [u, n] of EZGI[i]) { for (let k = 0; k < u; k++) s.tel(t + (j + k) * O, O * 0.96, n, k ? 0.3 : 0.5, { pan: -0.28 }); if (i > 3) s.nefes(t + j * O, u * O * 0.94, n, 0.115, { once: once ?? n - 1, pan: 0.22 }); once = n; j += u; }
    }
    const t = DONGU * 2; [[0, 62], [0.25, 62], [0.5, 62]].forEach(([d, n], i) => { s.dum(t + d, 0.9); s.alkis(t + d, 0.36, 0.4); s.tel(t + d, i === 2 ? 1.6 : 0.2, n, 0.6, { sonum: 0.998, yanki: 0.4 }); s.tel(t + d, i === 2 ? 1.6 : 0.2, n - 12, 0.5, { sonum: 0.998, pan: 0.2, yanki: 0.4 }); s.tel(t + d, i === 2 ? 1.6 : 0.2, n + 7, 0.4, { sonum: 0.998, pan: -0.3, yanki: 0.4 }); s.nefes(t + d, i === 2 ? 1.1 : 0.2, n + 12, 0.1, { once: n + 11, yanki: 0.6 }); s.testere(t + d, i === 2 ? 0.8 : 0.18, 38, 0.42, { a: 0.005, b: 0.3, ses: 2, kes: 480, kesSon: 200, yanki: 0.1 }); });
    for (let i = 0; i < 6; i++) s.tek(t + 0.26 + i * 0.04, 0.12 + 0.03 * i); return s.bitir(0.34, 1.3);
  },
};

function wav([l, r], ad) { const n = l.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) { b.writeInt16LE((l[i] * 32000) | 0, 44 + i * 4); b.writeInt16LE((r[i] * 32000) | 0, 46 + i * 4); } writeFileSync(ad, b); }
const secilen = process.argv.slice(2).filter((x) => PARCALAR[x]);
for (const ad of secilen.length ? secilen : Object.keys(PARCALAR)) {
  const t = Date.now(), g = `public/media/edit-${ad}.wav`; wav(PARCALAR[ad](), g);
  await ffmpeg(['-i', g, '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-ar', '44100', '-b:a', '160k', `public/media/edit-${ad}.mp3`]); rmSync(g); console.log(ad, 'hazır', ((Date.now() - t) / 1000).toFixed(1), 'sn');
}
