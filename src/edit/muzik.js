// Edit müziği: hazır parçaları süreye göre dikişsiz keser, kendi şarkınızda vuruşları ve en güçlü bölümü bulur.
import { KAPANIS } from './plan.js';

const HZ = 48000;
/** dongu: tekrar eden bölüm, son: 3 saniyelik kapanışın başladığı yer (sn). Hepsinde ölçü 2 saniyedir. */
export const PARCALAR = [
  { id: 'enerjik', ad: 'Enerjik', dosya: 'media/reklam.mp3', dongu: [11, 21], son: 21, bastan: true },
  { id: 'romantik', ad: 'Romantik', dosya: 'media/edit-romantik.mp3', dongu: [0, 16], son: 16 },
  { id: 'kulup', ad: 'Kulüp', dosya: 'media/edit-kulup.mp3', dongu: [0, 16], son: 16 },
  { id: 'oyun', ad: 'Oyun havası', dosya: 'media/edit-oyun.mp3', dongu: [0, 16], son: 16 },
];
const indirilen = new Map();
async function indir(kok, p) { if (!indirilen.has(p.id)) indirilen.set(p.id, fetch(kok + p.dosya).then((r) => { if (!r.ok) throw new Error('Müzik indirilemedi. İnternet bağlantınızı kontrol edin.'); return r.arrayBuffer(); }).then((b) => new OfflineAudioContext(2, 1, HZ).decodeAudioData(b)).catch((e) => { indirilen.delete(p.id); throw e; })); return indirilen.get(p.id); }

/** @returns {Promise<{ ses: AudioBuffer|null, birim: number, govde: number, sure: number }>} govde: birim sayısı, sure: toplam saniye */
export async function muzikHazirla(kok, secim, sure) {
  const bos = { ses: null, birim: 1, govde: sure - KAPANIS, sure }; if (!secim || secim === 'yok') return bos;
  if (typeof secim === 'object') { // kendi şarkısı: { buffer, birim, ilk }
    const { buffer, birim, ilk } = secim, govde = Math.max(2, Math.round((sure - KAPANIS) / birim)), top = govde * birim + KAPANIS, bas = enGuclu(secim, top), o = new OfflineAudioContext(2, Math.round(top * HZ), HZ), q = o.createBufferSource(), g = o.createGain();
    q.buffer = buffer; q.connect(g).connect(o.destination); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, 0.04); g.gain.setValueAtTime(1, top - 1.6); g.gain.linearRampToValueAtTime(0, top - 0.02); q.start(0, bas); return { ses: await o.startRendering(), birim, govde, sure: top, bas, ilk };
  }
  const p = PARCALAR.find((x) => x.id === secim) ?? PARCALAR[0], m = await indir(kok, p), o = new OfflineAudioContext(2, Math.round(sure * HZ), HZ), e = 0.006, govde = sure - KAPANIS, [d0, d1] = p.dongu, L = d1 - d0, l = []; let t = 0; const k = govde % L;
  if (k) { l.push([p.bastan ? d0 : d1 - k, k]); t = k; } while (t < govde) { l.push([d0, L]); t += L; } l.push([p.son, KAPANIS]); t = 0;
  for (const [b, s] of l) { const g = o.createGain(), q = o.createBufferSource(), ilk = t === 0, son = t + s >= sure, x = ilk ? 0 : t - e, geri = ilk ? 0 : Math.min(e, b); q.buffer = m; q.connect(g).connect(o.destination); g.gain.setValueAtTime(ilk ? 1 : 0, x); if (!ilk) g.gain.linearRampToValueAtTime(1, t); if (son) { g.gain.setValueAtTime(1, sure - 0.35); g.gain.linearRampToValueAtTime(0, sure); } else { g.gain.setValueAtTime(1, t + s - e); g.gain.linearRampToValueAtTime(0, t + s); } q.start(t - geri, b - geri, s + geri); t += s; }
  return { ses: await o.startRendering(), birim: 1, govde, sure };
}

/** Kendi şarkısını açar, temposunu ve vuruşlarını bulur. */
export async function sarkiAc(dosya) {
  let buffer; try { buffer = await new OfflineAudioContext(2, 1, HZ).decodeAudioData(await dosya.arrayBuffer()); } catch { throw Object.assign(new Error('Bu şarkı açılamadı. MP3 ya da M4A bir dosya seçin.'), { beklenen: true }); }
  if (buffer.duration < 12) throw Object.assign(new Error('Şarkı en az 12 saniye olmalı.'), { beklenen: true });
  const R = 11025, uz = Math.min(buffer.duration, 420), o = new OfflineAudioContext(1, Math.floor(uz * R), R), q = o.createBufferSource(); q.buffer = buffer; q.connect(o.destination); q.start(); return { buffer, ad: dosya.name, ...vuruslar((await o.startRendering()).getChannelData(0), R) };
}
/** Vuruş aralığı (sn), ilk vuruşun yeri ve enerji eğrisi. Saf hesap; scripts/ altındaki denemede de kullanılır. */
export function vuruslar(x, R) {
  const A = 110, hz = R / A, n = Math.floor(x.length / A), bant = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], enerji = new Float32Array(n); let a = 0, b = 0; const ka = 1 - Math.exp(-2 * Math.PI * 150 / R), kb = 1 - Math.exp(-2 * Math.PI * 2000 / R);
  for (let i = 0; i < n; i++) { let e0 = 0, e1 = 0, e2 = 0; for (let j = i * A; j < (i + 1) * A; j++) { a += ka * (x[j] - a); b += kb * (x[j] - b); e0 += a * a; e1 += (b - a) ** 2; e2 += (x[j] - b) ** 2; } bant[0][i] = Math.log(1e-7 + e0 / A); bant[1][i] = Math.log(1e-7 + e1 / A); bant[2][i] = Math.log(1e-7 + e2 / A); enerji[i] = (e0 + e1 + e2) / A; }
  const ham = new Float32Array(n); for (let i = 2; i < n; i++) ham[i] = 1.4 * Math.max(0, bant[0][i] - bant[0][i - 2]) + Math.max(0, bant[1][i] - bant[1][i - 2]) + 0.6 * Math.max(0, bant[2][i] - bant[2][i - 2]);
  const vur = new Float32Array(n), P = Math.round(hz * 0.5); let t = 0; for (let i = 0; i < n + P; i++) { if (i < n) t += ham[i]; if (i - 2 * P >= 0) t -= ham[i - 2 * P]; const m = i - P; if (m >= 0 && m < n) vur[m] = Math.max(0, ham[m] - t / (2 * P)); }
  const al = (y) => { const i = Math.floor(y); return i < 0 || i + 1 >= n ? 0 : vur[i] + (vur[i + 1] - vur[i]) * (y - i); };
  // tempo: öz benzerlik, dakikada 70-165 vuruş; 120 çevresi hafifçe kayrılır
  const oz = (g) => { let s = 0; for (let i = 0; i + g + 1 < n; i++) s += vur[i] * al(i + g); return s / (n - g); }; let en = 0, iyi = hz * 0.5;
  for (let bpm = 70; bpm <= 165; bpm += 0.5) { const g = 60 / bpm * hz, s = (oz(g) + 0.6 * oz(2 * g) + 0.4 * oz(4 * g)) * Math.exp(-0.5 * (Math.log2(bpm / 118) / 0.75) ** 2); if (s > en) { en = s; iyi = g; } }
  // ince ayar: tarak bütün şarkıyla en iyi nerede örtüşüyor
  let v = iyi, ilk = 0, puan = -1; const N = Math.min(n, Math.round(hz * 90)), b0 = Math.floor((n - N) / 2); for (let o = -0.012; o <= 0.012; o += 0.0004) { const g = iyi * (1 + o); for (let f = 0; f < g; f += 1) { let s = 0; for (let i = b0 + f; i < b0 + N; i += g) s += al(i) + 0.5 * (al(i - 1) + al(i + 1)); s /= N / g; if (s > puan) { puan = s; v = g; ilk = b0 + f; } } }
  const vurus = v / hz, birim = vurus * Math.max(1, Math.round(1 / vurus)); return { vurus, bpm: 60 / vurus, birim, ilk: ((ilk / hz) % vurus + vurus) % vurus, enerji, hz, uzunluk: x.length / R };
}
/** Şarkının en güçlü bölümünün başladığı vuruş. */
function enGuclu({ enerji, hz, vurus, ilk, uzunluk }, sure) {
  const son = uzunluk - sure; if (son <= 0) return ilk; const top = new Float64Array(enerji.length + 1); for (let i = 0; i < enerji.length; i++) top[i + 1] = top[i] + Math.sqrt(enerji[i]);
  const ort = (a, b) => { const i = Math.max(0, Math.round(a * hz)), j = Math.min(enerji.length, Math.round(b * hz)); return j > i ? (top[j] - top[i]) / (j - i) : 0; }; let en = -1, bas = ilk;
  for (let t = ilk; t <= son; t += vurus * 4) { const s = ort(t, t + sure) + 0.35 * Math.max(0, ort(t, t + 6) - ort(t - 5, t)); if (s > en) { en = s; bas = t; } } return bas;
}
