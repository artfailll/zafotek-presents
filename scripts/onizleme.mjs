// Seçili karelerden kontak baskı çıkarır: node scripts/onizleme.mjs <çıktı.jpg> <w> <h> <reklam 0|1> <sütun> t1 t2 ...
import sharp from 'sharp';
import { ac, sayfaAc } from './tarayici.mjs';
const [cikti, w, h, rek, sut, ...ts] = process.argv.slice(2), W = +w, H = +h, S = +sut;
const o = await ac(), p = await sayfaAc(o, W, H), par = [];
for (const [i, t] of ts.entries()) par.push({ input: Buffer.from(await p.evaluate((t, r) => window.kare(t, r), +t, rek === '1'), 'base64'), left: (i % S) * W, top: Math.floor(i / S) * H });
await o.kapat();
await sharp({ create: { width: W * S, height: H * Math.ceil(ts.length / S), channels: 3, background: '#000' } }).composite(par).jpeg({ quality: 88 }).toFile(cikti);
