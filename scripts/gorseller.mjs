// Site görselleri: sahneler, video kapakları, paylaşım görseli, simgeler. node scripts/gorseller.mjs
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { ac, sayfaAc } from './tarayici.mjs';
import { RENK, YELE, GOVDE, HARFLER } from '../src/lib/logo.js';
const AD = ['istanbul', 'dj', 'canli-muzik', 'lazer', 'gitar', 'disko', 'dugun', 'hoparlor', 'havai-fisek', 'sahne'], M = 'public/media/';
const o = await ac(), b64 = (s) => Buffer.from(s, 'base64');
const [p, d, g] = await Promise.all([sayfaAc(o, 1600, 900), sayfaAc(o, 1080, 1920), sayfaAc(o, 1200, 630)]);
for (const [i, ad] of AD.entries()) await sharp(b64(await p.evaluate((i) => window.sahne(i), i))).webp({ quality: 82 }).toFile(`${M}sahne-${ad}.webp`);
await sharp(b64(await p.evaluate(() => window.kare(10, false)))).webp({ quality: 82 }).toFile(M + 'kapak-yatay.webp');
await sharp(b64(await d.evaluate(() => window.kare(13.9, true)))).webp({ quality: 80 }).toFile(M + 'kapak-reklam.webp');
await sharp(b64(await d.evaluate(() => window.kare(10, false)))).webp({ quality: 80 }).toFile(M + 'kapak-dikey.webp');
await sharp(b64(await g.evaluate(() => window.kare(10, false)))).jpeg({ quality: 88 }).toFile('public/og.jpg');
await o.kapat();
const ikon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="230" fill="${RENK.lacivert}"/><path d="${YELE}" fill="${RENK.turuncu}"/><path d="${GOVDE}" fill="#fff"/></svg>`;
writeFileSync('public/favicon.svg', ikon); writeFileSync('brand/zafotek-ikon.svg', ikon);
writeFileSync('brand/zafotek-logo-beyaz.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="616 170 769 714"><g transform="translate(578.8 6.2) scale(.8235)"><path d="${YELE}" fill="${RENK.turuncu}"/><path d="${GOVDE}" fill="#fff"/></g><path d="${HARFLER.join('')}" fill="#fff" fill-rule="evenodd"/></svg>`);
await sharp(Buffer.from(ikon)).resize(180).png().toFile('public/apple-touch-icon.png');
console.log('görseller hazır');
