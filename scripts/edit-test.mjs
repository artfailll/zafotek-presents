// Otomatik editi panelde gerçek dosyalarla dener, çıkan MP4'ü ölçer ve kare tablosu çıkarır:
// node scripts/edit-test.mjs <klasör> <dikey|yatay|kare> <15|21|29> <dosya...>
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { ffmpeg } from './ffmpeg.mjs';

const [D, oran, sure, ...dosyalar] = process.argv.slice(2), S = process.env.ADRES ?? 'http://localhost:4329';
mkdirSync(D, { recursive: true });
const YOL = process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(existsSync);
const b = await puppeteer.launch({ headless: true, executablePath: YOL, protocolTimeout: 170000 }), p = await b.newPage(), hata = [];
p.on('pageerror', (e) => hata.push(e.message));
p.on('console', (m) => m.type() === 'error' && hata.push(m.text()));
await p.setViewport({ width: 1280, height: 900 });
await p.setRequestInterception(true);
const baslik = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, icerik = readFileSync('src/data/icerik.json').toString('base64');
p.on('request', (r) => {
  const u = new URL(r.url());
  if (u.host !== 'api.github.com') return r.continue();
  if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: baslik });
  const y = u.pathname;
  let g = { permissions: { push: true } };
  if (y.includes('/git/ref/')) g = { object: { sha: 'c' } };
  if (y.includes('/git/trees/')) g = { tree: [{ path: 'src/data/icerik.json', sha: 'i', type: 'blob' }] };
  if (y.includes('/git/blobs/')) g = { content: icerik };
  r.respond({ headers: baslik, contentType: 'application/json', body: JSON.stringify(g) });
});
await p.goto(S + '/yonetim/');
await p.type('#anahtar', 'x');
await p.click('#giris [type=submit]');
await p.waitForSelector('#panel:not([hidden])');
await p.evaluate(() => [...document.querySelectorAll('#sekmeler button')].find((x) => x.textContent === 'Otomatik edit').click());
await (await p.$('#edit-dosya')).uploadFile(...dosyalar);
const sec = await p.$$('#icerik select');
await sec[1].select(oran);
await sec[2].select(sure);
await new Promise((r) => setTimeout(r, 600));
await p.screenshot({ path: `${D}/panel-${oran}.png`, fullPage: true });
const t = Date.now();
await p.evaluate(() => [...document.querySelectorAll('#icerik button')].find((x) => x.textContent === 'Editi yap').click());
await p.waitForFunction(() => document.querySelector('.cikti video, .cikti .uyari'), { timeout: 160000, polling: 250 });
const gecen = ((Date.now() - t) / 1000).toFixed(1), yazi = await p.$eval('.cikti', (x) => x.innerText);
const v = await p.evaluate(async () => {
  const v = document.querySelector('.cikti video');
  if (!v) return null;
  const f = new Uint8Array(await (await fetch(v.src)).arrayBuffer());
  let s = '';
  for (let i = 0; i < f.length; i += 32768) s += String.fromCharCode(...f.subarray(i, i + 32768));
  return btoa(s);
});
await b.close();
if (!v) { console.log('HATA', oran, yazi, hata.join(' | ')); process.exit(1); }
const cikti = `${D}/${oran}-${sure}.mp4`;
await writeFile(cikti, Buffer.from(v, 'base64'));
await ffmpeg(['-i', cikti, '-vf', `fps=${24 / +sure},scale=-2:${oran === 'dikey' ? 400 : 260},tile=8x3`, '-frames:v', '1', `${D}/${oran}-${sure}.jpg`]);
console.log(`${hata.length ? 'HATA ' : 'TAMAM'} ${oran} ${sure} sn, ${gecen} saniyede hazırlandı`, hata.join(' | '), yazi.replace(/\s+/g, ' '));
process.exit(hata.length ? 1 : 0);
