// Vektör logoyu verilen orijinallerle karşılaştırır: node scripts/logo-karsilastir.mjs <çıktı klasörü>
import sharp from 'sharp';
import { RENK, YELE, GOVDE, HARFLER } from '../src/lib/logo.js';
const cikti = process.argv[2];
const ikon = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" rx="230" fill="${RENK.lacivert}"/><path d="${YELE}" fill="${RENK.turuncu}"/><path d="${GOVDE}" fill="#fff"/></svg>`;
const yazi = `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1125"><rect width="2000" height="1125" fill="${RENK.lacivert}"/><path d="${HARFLER.join('')}" fill="#fff" fill-rule="evenodd"/></svg>`;
for (const [ad, svg, dosya, kutu] of [
  ['ikon', ikon, 'brand/zafotek-ikon.png', { left: 150, top: 190, width: 720, height: 640 }],
  ['yazi', yazi, 'brand/zafotek-presents.webp', { left: 610, top: 745, width: 780, height: 140 }],
]) {
  const oku = (g) => sharp(g).flatten({ background: '#fff' }).extract(kutu).raw().toBuffer({ resolveWithObject: true });
  const a = await oku(Buffer.from(svg)), b = await oku(dosya);
  const f = Buffer.alloc(a.data.length); let n = 0;
  for (let i = 0; i < f.length; i++) { f[i] = Math.abs(a.data[i] - b.data[i]); }
  for (let i = 0; i < f.length; i += 3) if (Math.max(f[i], f[i + 1], f[i + 2]) > 90) n++;
  console.log(ad, 'farklı piksel %', (100 * n / (f.length / 3)).toFixed(2), 'zemin', [...b.data.slice(0, 3)]);
  await sharp(f, { raw: a.info }).png().toFile(`${cikti}/fark-${ad}.png`);
}
