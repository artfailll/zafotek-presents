// Derlenmiş siteyi gerçek tarayıcıda dener. Önce: npm run preview -- --port 4329   Sonra: node scripts/test.mjs <ekran görüntüsü klasörü>
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
const S = 'http://localhost:4329', D = process.argv[2], bekle = (ms) => new Promise((r) => setTimeout(r, ms)); let kotu = 0;
const ok = (ad, k, ek = '') => { if (!k) kotu++; console.log(k ? 'TAMAM' : 'HATA ', ad, ek); };
const b = await puppeteer.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'], executablePath: process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(existsSync) });
async function ac(w, h, yol, gordu = true) {
  const c = await b.createBrowserContext(), p = await c.newPage(); p.hata = [];
  p.on('pageerror', (e) => p.hata.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.hata.push(m.text())); p.on('response', (r) => r.status() >= 400 && p.hata.push(r.status() + ' ' + r.url()));
  await p.setViewport({ width: w, height: h }); if (gordu) await p.evaluateOnNewDocument(() => sessionStorage.setItem('intro', '1')); await p.goto(S + yol, { waitUntil: 'load' }); return p;
}
const sayfalar = ['/', '/blog/', '/blog/mekana-sorulacak-on-soru/', '/teklif/?hizmet=dj'];
await Promise.all([
  ...[[1440, 900], [390, 844]].map(async ([w, h]) => { for (const [i, y] of sayfalar.entries()) {
    const p = await ac(w, h, y); await p.evaluate(async () => { for (const x of document.images) { x.loading = 'eager'; await x.decode().catch(() => {}); } });
    const t = await p.evaluate(() => ({ s: document.documentElement.scrollWidth, i: innerWidth, k: [...document.images].filter((x) => !x.naturalWidth).length }));
    ok(`${w} ${y}`, t.s <= t.i && !t.k && !p.hata.length, JSON.stringify(t) + p.hata.join('|')); await p.screenshot({ path: `${D}/s${w}-${i}.png`, fullPage: true }); await p.close();
  } }),
  ...[320, 768, 1024].map(async (w) => { for (const y of sayfalar) { const p = await ac(w, 800, y); const s = await p.evaluate(() => document.documentElement.scrollWidth); ok(`taşma ${w} ${y}`, s <= w, s); await p.close(); } }),
  (async () => { // intro baştan sona
    const p = await ac(1280, 720, '/', false); ok('intro ilk ziyarette açık', await p.$eval('#intro', (d) => d.open)); await bekle(900); await p.screenshot({ path: `${D}/intro-kapi.png` });
    await p.evaluate(() => { const a = Audio.prototype.play ?? HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.m = this; return a.call(this); }; });
    await p.click('#intro-oynat'); const fps = await p.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t < 3000 ? requestAnimationFrame(f) : r(n / 3); }; f(); }));
    const m = await p.evaluate(() => ({ t: window.m.currentTime, d: window.m.paused })); ok('müzik çalıyor', !m.d && m.t > 1.5, `t=${m.t.toFixed(2)} kare/sn=${fps.toFixed(0)}`);
    await p.waitForFunction(() => !document.getElementById('intro').open, { timeout: 14000 }); ok('intro kendiliğinden kapanıyor', await p.evaluate(() => window.m.paused));
    await p.click('[data-intro]'); await bekle(500); await p.keyboard.press('Escape'); await bekle(900); ok('Esc ile kapanıyor', !(await p.$eval('#intro', (d) => d.open)));
    await p.click('.ust nav a[href="/blog/"]'); await p.waitForFunction(() => location.pathname === '/blog/'); await bekle(900); ok('sayfa geçişi', (await p.$eval('h1', (x) => x.textContent)) === 'Etkinlik rehberi');
    await p.click('.marka'); await p.waitForFunction(() => location.pathname === '/'); await bekle(900); ok('dönüşte intro tekrar etmiyor', !(await p.$eval('#intro', (d) => d.open)));
    await p.click('[data-intro]'); await bekle(700); ok('intro geçişten sonra da açılıyor', await p.$eval('#intro', (d) => d.open)); await p.click('#intro-gec'); ok('intro akışında hata yok', !p.hata.length, p.hata.join('|'));
  })(),
  (async () => { // form ve mobil menü
    const p = await ac(390, 844, '/teklif/?hizmet=dj'); await p.click('.menu-dugme'); ok('mobil menü', await p.$eval('#menu', (n) => getComputedStyle(n).display === 'flex')); await p.screenshot({ path: `${D}/menu.png` }); await p.click('.menu-dugme');
    ok('hizmet seçili geliyor', await p.$eval('[data-id=dj]', (x) => x.checked)); await p.type('[name=ad]', 'Deneme'); await p.select('[name=tur]', 'Düğün'); await p.type('[name=yer]', 'Beşiktaş'); await p.click('[type=submit]');
    const m = await p.$eval('#sonuc pre', (x) => x.textContent); ok('mesaj hazırlanıyor', /Ad: Deneme[\s\S]*Düğün[\s\S]*Beşiktaş[\s\S]*DJ performansı/.test(m)); ok('form hatasız', !p.hata.length, p.hata.join('|'));
  })(),
  (async () => { const p = await b.newPage(); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await p.goto(S); ok('hareket azaltmada intro açılmıyor', !(await p.$eval('#intro', (d) => d.open))); })(),
]);
await b.close(); console.log(kotu ? `${kotu} HATA` : 'HEPSİ TAMAM'); process.exit(kotu ? 1 : 0);
