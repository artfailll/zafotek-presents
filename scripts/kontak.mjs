// Kareleri tek görselde dizer: node scripts/kontak.mjs <çıktı.jpg> <sütun> <genişlik> <dosyalar...>
import sharp from 'sharp';
const [c, s, w, ...d] = process.argv.slice(2), S = +s, W = +w; const g = await Promise.all(d.map((f) => sharp(f).resize({ width: W }).toBuffer({ resolveWithObject: true }))); const H = g[0].info.height;
await sharp({ create: { width: W * S, height: H * Math.ceil(d.length / S), channels: 3, background: '#000' } }).composite(g.map((x, i) => ({ input: x.data, left: (i % S) * W, top: Math.floor(i / S) * H }))).jpeg({ quality: 88 }).toFile(c);
