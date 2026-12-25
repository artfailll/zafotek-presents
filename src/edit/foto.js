// Fotoğraf inceleme ve iyileştirme. Hepsi tarayıcıda çalışır, fotoğraf hiçbir yere gönderilmez.
import { kis, tuval } from './cizim.js';

/** Işığı ve rengi dengeler; zaten iyi olan fotoğrafa neredeyse dokunmaz. */
export function iyilestir(c) {
  const x = c.getContext('2d', { willReadFrequently: true }), k = tuval(96, 96 * c.height / c.width), kx = k.getContext('2d', { willReadFrequently: true }); kx.drawImage(c, 0, 0, k.width, k.height);
  const o = kx.getImageData(0, 0, k.width, k.height).data, h = []; for (let i = 0; i < o.length; i += 4) if (o[i + 3] > 200) h.push(0.299 * o[i] + 0.587 * o[i + 1] + 0.114 * o[i + 2]);
  if (h.length < 50) return c; h.sort((a, b) => a - b);
  const q = (p) => h[Math.floor((h.length - 1) * p)], a = Math.min(q(0.01), 45), b = Math.max(q(0.99), 170); if (q(0.99) - q(0.01) < 12) return c;
  const orta = kis((q(0.5) - a) / (b - a), 0.05, 0.95), g = kis(Math.log(0.42) / Math.log(orta), 0.72, 1.08), lut = new Uint8ClampedArray(256).map((_, i) => 255 * kis((i - a) / (b - a)) ** g), d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const r = lut[p[i]], y = lut[p[i + 1]], m = lut[p[i + 2]], s = 0.299 * r + 0.587 * y + 0.114 * m; p[i] = s + (r - s) * 1.1; p[i + 1] = s + (y - s) * 1.1; p[i + 2] = s + (m - s) * 1.1; }
  x.putImageData(d, 0, 0); return c;
}

/** Netlik, ışık, benzerlik izi ve önemli yerin konumu. c: küçük resim */
export function olc(c) {
  const w = 128, h = Math.max(24, Math.round(w * c.height / c.width)), k = tuval(w, h), x = k.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); let isik = 0; for (let i = 0; i < g.length; i++) { g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; isik += g[i]; } isik /= g.length;
  let top = 0, kare = 0, n = 0, ax = 0, ay = 0, at = 0;
  for (let y = 1; y < h - 1; y++) for (let q = 1; q < w - 1; q++) {
    const i = y * w + q, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; top += l; kare += l * l; n++;
    // ten rengi ve belirgin kenarlar, yüzlerin ve asıl konunun olduğu yeri gösterir
    const r = d[i * 4], ye = d[i * 4 + 1], m = d[i * 4 + 2], ten = r > 80 && r > ye * 1.08 && ye > m * 0.95 && r - m > 18 && r - m < 130 ? 2.4 : 0, u = q / w - 0.5, v = y / h - 0.45, a = (Math.hypot(g[i + 1] - g[i - 1], g[i + w] - g[i - w]) / 40 + ten) ** 1.4 * Math.exp(-(u * u + v * v) * 3.2); ax += a * q; ay += a * y; at += a;
  }
  const iz = [0, 0], s = tuval(9, 8), sx = s.getContext('2d', { willReadFrequently: true }); sx.drawImage(k, 0, 0, 9, 8); const e = sx.getImageData(0, 0, 9, 8).data, p = (a, b) => e[(b * 9 + a) * 4] + e[(b * 9 + a) * 4 + 1] + e[(b * 9 + a) * 4 + 2]; for (let i = 0; i < 64; i++) if (p(i % 8, i >> 3) > p(i % 8 + 1, i >> 3)) iz[i >> 5] |= 1 << (i & 31);
  return { netlik: kare / n - (top / n) ** 2, isik, iz, odak: at ? [0.5 + (ax / at / w - 0.5) * 0.9, 0.5 + (ay / at / h - 0.5) * 0.9] : [0.5, 0.5] };
}
const acilmadi = (f) => Object.assign(new Error(`${f.name || 'Bir fotoğraf'} açılamadı. JPG ya da PNG olarak kaydedip yeniden deneyin.`), { beklenen: true });
/** Seçilen fotoğrafı küçültüp inceler: { kucuk, w, h, netlik, isik, iz, odak } */
export async function fotoIncele(f) {
  let b; try { b = await createImageBitmap(f); } catch { throw acilmadi(f); }
  const o = Math.min(1, 480 / Math.max(b.width, b.height)), kucuk = tuval(b.width * o, b.height * o), x = kucuk.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, kucuk.width, kucuk.height); const w = b.width, h = b.height; b.close(); return { kucuk, w, h, ...olc(kucuk) };
}
/** Videoda kullanılacak boyutta açar. */
export async function fotoAc(f, enUzun, duzelt) {
  let b; try { b = await createImageBitmap(f); } catch { throw acilmadi(f); }
  const o = Math.min(1, enUzun / Math.max(b.width, b.height)), c = tuval(b.width * o, b.height * o), x = c.getContext('2d', { willReadFrequently: duzelt }); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close(); if (duzelt) iyilestir(c); const kaynak = await createImageBitmap(c); c.width = c.height = 1; return kaynak;
}
