// Video sayfasının örneklerini, sayfanın kendisini kullanarak üretir: sekiz stil kartı ve ana sayfadaki örnek film.
// Önce: npm run build && npm run preview -- --port 4329   Sonra: node scripts/edit-ornek.mjs [stil] [film]
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ffmpeg } from './ffmpeg.mjs';

const S = process.env.ADRES ?? 'http://localhost:4329', is = process.argv.slice(2), yap = (a) => !is.length || is.includes(a), D = mkdtempSync(join(tmpdir(), 'zafotek-'));
const YOL = process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(existsSync);
const b = await puppeteer.launch({ headless: true, executablePath: YOL, protocolTimeout: 170000 }), p = await b.newPage();
p.on('pageerror', (e) => console.log('HATA', e.message));
await p.evaluateOnNewDocument(() => { window.introGoruldu = true; });
await p.setViewport({ width: 1280, height: 900 });
await p.goto(S + '/video/');
await p.waitForSelector('.ed-stiller');
await new Promise((r) => setTimeout(r, 600));
await p.evaluate(() => document.getElementById('reklam')?.open && document.querySelector('#reklam .kapat').click());

const sec = (grup, ad) => p.evaluate((g, a) => { const l = [...document.querySelectorAll('#edit fieldset')].find((f) => f.querySelector('legend').textContent === g); [...l.querySelectorAll('label')].find((x) => x.querySelector('span').textContent === a).querySelector('input').click(); }, grup, ad);
const yaz = (ad, v) => p.evaluate((a, v) => { const g = [...document.querySelectorAll('#edit label')].find((x) => x.firstChild.textContent === a).querySelector('input'); g.value = v; g.dispatchEvent(new Event('input')); }, ad, v);
const dugme = (t) => p.evaluate((t) => [...document.querySelectorAll('#edit button')].find((x) => x.textContent === t)?.click(), t);
// telefonla çekilmiş gibi 3:4 dikey keser
const kirp = async (ad, x = 'attention') => { const y = join(D, ad + '.jpg'); if (!existsSync(y)) { const m = sharp(`public/media/galeri/${ad}.webp`), { width: w, height: h } = await m.metadata(); if (w / h > 0.76) await m.resize({ width: Math.round(h * 0.75), height: h, fit: 'cover', position: x }).jpeg({ quality: 94 }).toFile(y); else await m.jpeg({ quality: 94 }).toFile(y); } return y; };
const yukle = async (...l) => { await dugme('Hepsini çıkar'); await (await p.$('#edit input[type=file][multiple]')).uploadFile(...(await Promise.all(l.map((a) => kirp(...[a].flat()))))); await p.waitForFunction((n) => document.querySelectorAll('.ed-kareler li').length === n, {}, l.length); await new Promise((r) => setTimeout(r, 1100)); };

if (yap('stil')) {
  mkdirSync('public/media/stil', { recursive: true });
  for (const [stil, tur, foto, isim = '', tarih = ''] of [
    ['zafotek', 'Düğün', 'dugun-ilk-dans', 'Elif ve Can', '2027-06-12'], ['romantik', 'Nişan ve söz', 'nisan-el-ele'], ['sinema', 'Kına gecesi', 'nisan-kina'], ['neon', 'Parti ve DJ gecesi', 'dj-kabini'],
    ['parti', 'Doğum günü', 'parti-konfeti'], ['siyahbeyaz', 'Düğün', 'dugun-buket', 'Zeynep ve Emre', '2027-09-04'], ['retro', 'Mezuniyet', 'parti-eller'], ['sade', 'Kurumsal etkinlik', 'kurumsal-gala'],
  ]) {
    await sec('Ne kutluyorsunuz?', tur); await yaz('İsimler ya da başlık', isim); await yaz('Tarih', tarih); await yukle(foto);
    const v = await p.evaluate((s) => document.querySelector(`.ed-stiller input[value=${s}]`).parentNode.querySelector('canvas').toDataURL('image/png'), stil);
    await sharp(Buffer.from(v.split(',')[1], 'base64')).webp({ quality: 80 }).toFile(`public/media/stil/${stil}.webp`); console.log('stil', stil);
  }
}
if (yap('film')) {
  await sec('Ne kutluyorsunuz?', 'Düğün'); await sec('Stil', 'Zafotek'); await yaz('İsimler ya da başlık', 'Elif ve Can'); await yaz('Tarih', '2027-06-12'); await sec('Süre', '15 sn'); await sec('Kalite', 'Hızlı (720p)');
  // sıra yazılara göre: “İlk dans” dansın, “Işıklar altında” ışıklı salonun, “Pist hiç boş kalmadı” kalabalığın üstünde çıkar
  await yukle('dugun-gun-batimi', 'dugun-ilk-dans', ['nisan-yuzukler', 'centre'], 'canli-gitar', 'dugun-buket', 'dugun-kir', 'dugun-isikli-salon', 'canli-saksafon', 'parti-eller', 'parti-maytap', 'dj-kabini');
  await dugme('Videoyu hazırla'); await p.waitForSelector('.ed-sonuc a[download]', { timeout: 160000 });
  const v = await p.evaluate(async () => { const d = new Uint8Array(await (await fetch(document.querySelector('.ed-sonuc a[download]').href)).arrayBuffer()); let m = ''; for (let i = 0; i < d.length; i += 32768) m += String.fromCharCode(...d.subarray(i, i + 32768)); return btoa(m); });
  writeFileSync(join(D, 'e.mp4'), Buffer.from(v, 'base64'));
  await ffmpeg(['-i', join(D, 'e.mp4'), '-vf', 'scale=540:960:flags=lanczos:in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', 'public/media/ornek-edit.mp4']);
  await ffmpeg(['-ss', '1.3', '-i', join(D, 'e.mp4'), '-frames:v', '1', join(D, 'k.png')]); await sharp(join(D, 'k.png')).resize(540).webp({ quality: 78 }).toFile('public/media/ornek-edit.webp'); console.log('film tamam');
}
await b.close(); rmSync(D, { recursive: true });
