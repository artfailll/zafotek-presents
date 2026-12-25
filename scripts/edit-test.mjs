// Video sayfasını gerçek tarayıcıda, gerçek dosyalarla dener; çıkan MP4'ü ölçer ve kare tablosu çıkarır.
// Önce: npm run build && npm run preview -- --port 4329   Sonra: node scripts/edit-test.mjs <klasör> [sarki] [karisik] [kare] [sessaf] [iptal]
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { ffmpeg } from './ffmpeg.mjs';
import { vuruslar } from '../src/edit/muzik.js';

const [D, ...istek] = process.argv.slice(2), S = process.env.ADRES ?? 'http://localhost:4329'; let kotu = 0;
if (!D) { console.log('Kullanım: node scripts/edit-test.mjs <klasör> [sarki] [karisik] [kare] [sessaf] [iptal]'); process.exit(1); }
mkdirSync(D, { recursive: true });
const ok = (ad, k, ek = '') => { if (!k) kotu++; console.log(k ? 'TAMAM' : 'HATA ', ad, ek); }, bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const YOL = process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(existsSync);
const b = await puppeteer.launch({ headless: true, executablePath: YOL, protocolTimeout: 170000 });
const foto = (n) => readdirSync('public/media/galeri').filter((f) => f.endsWith('.webp')).slice(0, n).map((f) => `public/media/galeri/${f}`);

async function ac(once = () => {}) {
  const p = await b.newPage(); p.hata = []; p.on('pageerror', (e) => p.hata.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.hata.push(m.text()));
  await p.setViewport({ width: 1280, height: 900 }); await p.evaluateOnNewDocument(() => { window.introGoruldu = true; }); await p.evaluateOnNewDocument(once); await p.goto(S + '/video/'); await p.waitForSelector('.ed-stiller'); await bekle(500);
  await p.evaluate(() => document.getElementById('reklam')?.open && document.querySelector('#reklam .kapat').click());
  p.sec = (grup, ad) => p.evaluate((g, a) => { const l = [...document.querySelectorAll('#edit fieldset')].find((f) => f.querySelector('legend').textContent === g); [...l.querySelectorAll('label')].find((x) => x.querySelector('span')?.textContent === a).querySelector('input').click(); }, grup, ad);
  p.dugme = (t) => p.evaluate((t) => { const x = [...document.querySelectorAll('#edit button')].find((x) => x.textContent === t && !x.hidden); if (!x) throw new Error('düğme yok: ' + t); x.click(); }, t);
  p.yukle = async (l, n = l.length) => { await (await p.$('#edit input[type=file][multiple]')).uploadFile(...l); await p.waitForFunction((n) => document.querySelectorAll('.ed-kareler li').length === n && !document.querySelector('#edit input[type=file][multiple]').disabled, { timeout: 60000 }, n); };
  p.uyari = () => p.$eval('.ed-uyari', (x) => x.textContent);
  return p;
}
/** Kaydı başlatır, MP4'ü diske yazar ve ölçer. */
async function kaydet(p, ad) {
  const t0 = Date.now(); await p.dugme('Videoyu hazırla'); await p.waitForFunction(() => document.querySelector('.ed-sonuc video') || document.querySelector('.ed-uyari').textContent, { timeout: 165000, polling: 250 }); const uyari = await p.uyari(); if (uyari) return { uyari };
  const o = await p.evaluate(async () => {
    const a = document.querySelector('.ed-sonuc a[download]'), t = await (await fetch(a.href)).arrayBuffer(), v = document.querySelector('.ed-sonuc video'); if (!v.videoWidth) await new Promise((r) => (v.onloadedmetadata = r)); const d = new Uint8Array(t); let m = ''; for (let i = 0; i < d.length; i += 32768) m += String.fromCharCode(...d.subarray(i, i + 32768));
    let ses = 0; try { const c = (await new OfflineAudioContext(2, 1, 48000).decodeAudioData(t.slice(0))).getChannelData(0); for (const x of c) ses += x * x; ses = Math.sqrt(ses / c.length); } catch {} return { b: btoa(m), w: v.videoWidth, h: v.videoHeight, sure: v.duration, ses, dosya: a.download };
  });
  const y = `${D}/${ad}.mp4`; writeFileSync(y, Buffer.from(o.b, 'base64')); await ffmpeg(['-i', y, '-vf', `fps=${24 / o.sure},scale=-2:260,tile=12x2`, '-frames:v', '1', `${D}/${ad}.jpg`]); return { ...o, b: null, y, gecen: ((Date.now() - t0) / 1000).toFixed(1) };
}
/** Görüntünün birden değiştiği anlar (sn). */
async function kesimler(y) { await ffmpeg(['-i', y, '-vf', 'scale=32:18,format=gray', '-f', 'rawvideo', `${y}.raw`]); const d = readFileSync(`${y}.raw`), l = []; let son = -9; for (let n = 1; n < d.length / 576; n++) { let f = 0; for (let i = 0; i < 576; i++) f += Math.abs(d[n * 576 + i] - d[(n - 1) * 576 + i]); if (f / 576 > 14 && n - son > 6) { l.push(n / 30); son = n; } } return l; }

const senaryo = {
  // kendi şarkısı: tempo bulunuyor mu, kareler vuruşlarda mı değişiyor
  async sarki() {
    const s = `${D}/sarki.mp3`; await ffmpeg(['-i', 'public/media/edit-kulup.mp3', '-af', 'aresample=48000,atrim=0:16,aloop=loop=4:size=768000,atempo=1.066667,adelay=370:all=1,asetpts=N/SR/TB', '-b:a', '160k', s]);
    const p = await ac(); await p.yukle(foto(12)); await (await p.$('.ed-muzik input[type=file]')).uploadFile(s); await p.waitForFunction(() => /vuruş\./.test(document.querySelector('.ed-not').textContent), { timeout: 30000 }); const not = await p.$eval('.ed-not', (x) => x.textContent); ok('şarkının temposu', /dakikada 128 vuruş/.test(not), not);
    await p.sec('Stil', 'Siyah beyaz'); await p.sec('Karelerin hızı', 'Hızlı'); await p.sec('Süre', '15 sn'); await p.sec('Kalite', 'Hızlı (720p)'); const r = await kaydet(p, 'sarki'); ok('şarkılı video', r.w === 720 && r.h === 1280 && r.ses > 0.02 && Math.abs(r.sure - 15) < 1, JSON.stringify(r));
    await ffmpeg(['-i', r.y, '-ac', '1', '-ar', '11025', '-f', 's16le', `${r.y}.ses`]); const d = readFileSync(`${r.y}.ses`), i16 = new Int16Array(d.buffer, d.byteOffset, d.length >> 1), v = vuruslar(Float32Array.from(i16.subarray(0, 11025 * 12), (x) => x / 32768), 11025), k = (await kesimler(r.y)).filter((t) => t < 12), sapma = k.map((t) => { const f = ((t - v.ilk) % v.vurus + v.vurus * 1.5) % v.vurus - v.vurus / 2; return Math.round(f * 1000); });
    ok('kareler vuruşta değişiyor', Math.abs(v.bpm - 128) < 1 && k.length >= 8 && sapma.every((x) => Math.abs(x) <= 50), `${v.bpm.toFixed(1)} vuruş, sapma (ms): ${sapma.join(' ')}`); ok('sarki sayfa hatasız', !p.hata.length, p.hata.join(' | ')); await p.close();
  },
  // fotoğraf ve video birlikte, yatay
  async karisik() {
    const v1 = `${D}/v1.mp4`, v2 = `${D}/v2.mp4`; await ffmpeg(['-ss', '3', '-i', 'public/media/zafotek-intro-yatay.mp4', '-t', '5', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', v1]); await ffmpeg(['-ss', '2', '-i', 'public/media/zafotek-reklam-dikey.mp4', '-t', '3', '-vf', 'scale=720:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', v2]);
    const p = await ac(), f = foto(9); await p.yukle([f[0], v1, ...f.slice(1, 6), v2, ...f.slice(6)]); ok('videolar tanındı', (await p.$$('.ed-tur')).length === 2); await p.sec('Nerede paylaşacaksınız?', 'YouTube ve ekran'); await p.sec('Stil', 'Parti'); await p.sec('Müzik', 'Oyun havası'); await p.sec('Süre', '15 sn'); await p.sec('Kalite', 'Hızlı (720p)');
    const r = await kaydet(p, 'karisik'); ok('yatay karışık video', r.w === 1280 && r.h === 720 && r.ses > 0.02 && Math.abs(r.sure - 15) < 0.1, JSON.stringify(r)); ok('karisik sayfa hatasız', !p.hata.length, p.hata.join(' | ')); await p.close();
  },
  // çok fotoğraf, kare, yazısız ve müziksiz
  async kare() {
    const p = await ac(); await p.yukle(foto(40)); await p.sec('Nerede paylaşacaksınız?', 'Gönderi'); await p.sec('Stil', 'Zafotek'); await p.sec('Müzik', 'Müziksiz'); await p.sec('Süre', '21 sn'); await p.sec('Kalite', 'Hızlı (720p)'); await p.evaluate(() => [...document.querySelectorAll('.ed-anahtar')].find((x) => /yazı olsun/.test(x.textContent)).querySelector('input').click());
    const r = await kaydet(p, 'kare'); ok('kare, müziksiz video', r.w === 720 && r.h === 720 && !r.ses && Math.abs(r.sure - 21) < 0.1, JSON.stringify(r)); const y = await p.$eval('.ed-sonuc .ed-bilgi', (x) => x.textContent); ok('elenen kareler söyleniyor', /40 kareden en net \d+ tanesi kullanıldı/.test(y), y); ok('kare sayfa hatasız', !p.hata.length, p.hata.join(' | ')); await p.close();
  },
  // Firefox ve Safari'nin eski sürümleri gibi AAC yazamayan tarayıcı: yedek kodlayıcı inmeli, video yine müzikli olmalı
  async sessaf() {
    const p = await ac(() => { window.AudioEncoder = undefined; }); await p.yukle(foto(8)); await p.sec('Süre', '15 sn'); await p.sec('Kalite', 'Hızlı (720p)'); const r = await kaydet(p, 'sessaf'), m = r.y ? readFileSync(r.y).toString('latin1') : '';
    ok('yedek kodlayıcıyla müzikli video', r.ses > 0.02 && m.includes('mp4a') && Math.abs(r.sure - 15) < 0.1, JSON.stringify(r)); const y = await p.$eval('.ed-sonuc .ed-bilgi', (x) => x.textContent).catch(() => ''); ok('müzik uyarısı yok', !/müziği ekleyemedi/.test(y), y); ok('sessaf sayfa hatasız', !p.hata.length, p.hata.join(' | ')); await p.close();
  },
  // boş deneme, bozuk dosya, durdurma, yeniden önizleme
  async iptal() {
    const p = await ac(); await p.dugme('Videoyu hazırla'); ok('fotoğrafsız uyarı', /Önce fotoğraf/.test(await p.uyari()), await p.uyari());
    writeFileSync(`${D}/bozuk.jpg`, 'bozuk'); await p.yukle([...foto(5), `${D}/bozuk.jpg`], 5); ok('bozuk dosya adıyla söyleniyor', /bozuk\.jpg/.test(await p.uyari()), await p.uyari());
    await p.dugme('Videoyu hazırla'); await p.waitForFunction(() => /Video hazırlanıyor: %[1-9]/.test(document.querySelector('.ed-alt .ed-bilgi').textContent), { timeout: 60000 }); await p.dugme('Durdur'); await p.waitForFunction(() => /Durduruldu/.test(document.querySelector('.ed-alt .ed-bilgi').textContent), { timeout: 20000 }); ok('kayıt durduruluyor', !(await p.$('.ed-sonuc video')));
    await p.dugme('Önizle'); await p.waitForFunction(() => document.querySelector('.ed-alt progress').value > 0.05 && /kare/.test(document.querySelector('.ed-alt .ed-bilgi').textContent), { timeout: 30000 }); await p.sec('Stil', 'Neon'); await bekle(500); ok('stil değişince önizleme durur', await p.evaluate(() => [...document.querySelectorAll('.ed-ana button')].some((x) => x.textContent === 'Önizle')));
    const s = await p.evaluate(() => [...document.querySelectorAll('.ed-kareler canvas')].map((c) => c.toDataURL().length)); await p.evaluate(() => document.querySelector('.ed-kareler li:nth-child(2) button:first-child').click()); const y = await p.evaluate(() => [...document.querySelectorAll('.ed-kareler canvas')].map((c) => c.toDataURL().length)); ok('kare öne alınıyor', y[0] === s[1] && y[1] === s[0]); await p.dugme('×'); ok('kare çıkarılıyor', (await p.$$('.ed-kareler li')).length === 4); ok('iptal sayfa hatasız', !p.hata.length, p.hata.join(' | ')); await p.close();
  },
};
for (const ad of istek.length ? istek : Object.keys(senaryo)) await senaryo[ad]();
await b.close(); console.log(kotu ? `${kotu} HATA` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
