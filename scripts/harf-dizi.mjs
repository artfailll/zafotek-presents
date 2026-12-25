// ZAFOTEK harflerinin içinde akan kareler: node scripts/harf-dizi.mjs <çekim kareleri klasörü> <çıktı klasörü> <yatay|dikey>
import sharp from 'sharp';
import { mkdirSync, readdirSync } from 'node:fs';
import { KESIMLER } from '../src/lib/zaman.js';
const [K, C, yon] = process.argv.slice(2), dik = yon === 'dikey', AD = ['sahne', 'dj', 'disko', 'mikrofon', 'yuzuk', 'hoparlor']; mkdirSync(C, { recursive: true });
const son = (a) => { const l = readdirSync(`${K}/${a}`).filter((x) => /^\d+\.jpg$/.test(x)).sort(); return `${K}/${a}/${l[Math.floor(l.length * 0.6)]}`; }, aydin = (g) => g.modulate({ brightness: 1.35, saturation: 1.1 });
await Promise.all(Array.from({ length: 75 }, async (_, i) => {
  const f = 135 + i, t = f / 30 + 1e-6; let k = 0; while (k + 1 < KESIMLER.length && KESIMLER[k + 1] <= t) k++; const n = k - KESIMLER.indexOf(4.5); let g;
  if (t < 5.62) g = aydin(sharp(son(AD[(n + 6) % 6]))).resize(dik ? 1080 : 2560, dik ? 1920 : 1440, { fit: 'cover' });
  else { const W = 3056, H = 520, P = 6, w = Math.ceil(W / P); g = sharp({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite(await Promise.all(Array.from({ length: P }, async (_, j) => ({ input: await aydin(sharp(son(AD[(n + j * 5 + 6) % 6]))).resize(w, H, { fit: 'cover' }).toBuffer(), left: Math.min(j * w, W - w), top: 0 })))); }
  await g.jpeg({ quality: 92 }).toFile(`${C}/${String(f).padStart(4, '0')}.jpg`);
}));
