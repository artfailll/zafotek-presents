// Derlenmiş siteyi gerçek tarayıcıda dener. Önce: npm run preview -- --port 4329   Sonra: node scripts/test.mjs <ekran görüntüsü klasörü>
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
const S = process.argv[3] ?? 'http://localhost:4329', D = process.argv[2], bekle = (ms) => new Promise((r) => setTimeout(r, ms)); let kotu = 0;
const ok = (ad, k, ek = '') => { if (!k) kotu++; console.log(k ? 'TAMAM' : 'HATA ', ad, ek); };
const YOL = process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(existsSync);
const b = await puppeteer.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'], executablePath: YOL });
const kapat = async (p) => { await bekle(250); await p.evaluate(() => document.getElementById('reklam')?.open && document.querySelector('#reklam .kapat').click()); };
async function ac(w, h, yol, gordu = true, reklam = false) { // reklam: pop-up açık kalsın
  const c = await b.createBrowserContext(), p = await c.newPage(); p.hata = [];
  p.on('pageerror', (e) => p.hata.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.hata.push(m.text())); p.on('response', (r) => r.status() >= 400 && !r.url().includes('favicon.ico') && p.hata.push(r.status() + ' ' + r.url()));
  await p.setViewport({ width: w, height: h }); if (gordu) await p.evaluateOnNewDocument(() => { window.introGoruldu = true; }); await p.goto(S + yol, { waitUntil: 'load' }); if (gordu && !reklam) await kapat(p); return p;
}
const sayfalar = ['/', '/blog/', '/blog/mekana-sorulacak-on-soru/', '/teklif/?hizmet=dj'];
await Promise.all([
  ...[[1440, 900], [390, 844]].map(async ([w, h]) => { for (const [i, y] of sayfalar.entries()) {
    const p = await ac(w, h, y); await p.evaluate(async () => { for (const x of document.images) { x.loading = 'eager'; await x.decode().catch(() => {}); } });
    const t = await p.evaluate(() => ({ s: document.documentElement.scrollWidth, i: innerWidth, k: [...document.images].filter((x) => !x.naturalWidth).length }));
    ok(`${w} ${y}`, t.s <= t.i && !t.k && !p.hata.length, JSON.stringify(t) + p.hata.join('|')); await p.screenshot({ path: `${D}/s${w}-${i}.png`, fullPage: true }); await p.close();
  } }),
  ...[320, 768, 1024].map(async (w) => { for (const y of sayfalar) { const p = await ac(w, 800, y); const s = await p.evaluate(() => document.documentElement.scrollWidth); ok(`taşma ${w} ${y}`, s <= w, s); await p.close(); } }),
  (async () => { // intro: tıklamadan, sesli başlar, bitince kapanır
    const p = await ac(1280, 720, '/', false), v = () => p.$eval('#intro video', (v) => ({ t: v.currentTime, m: v.muted, p: v.paused, s: v.currentSrc.split('/').pop(), g: v.videoWidth })); await p.waitForFunction(() => document.querySelector('#intro video').currentTime > 0.8, { timeout: 15000 });
    let d = await v(); ok('intro kendiliğinden ve sesli başlıyor', !d.m && !d.p && d.g === 1920, JSON.stringify(d)); await p.screenshot({ path: `${D}/intro.png` });
    await p.$eval('#intro video', (v) => (v.currentTime = v.duration - 0.6)); await p.waitForFunction(() => !document.getElementById('intro').open, { timeout: 8000 }); ok('intro bitince kapanıyor', (await v()).p); await kapat(p);
    await p.click('[data-intro]'); await bekle(500); ok('düğmeyle yeniden açılıyor', await p.$eval('#intro', (d) => d.open)); await p.keyboard.press('Escape'); await bekle(900); ok('Esc ile kapanıyor', !(await p.$eval('#intro', (d) => d.open)));
    await p.click('.ust nav a[href$="/blog/"]'); await p.waitForFunction(() => location.pathname.endsWith('/blog/')); await bekle(900); ok('sayfa geçişi', (await p.$eval('h1', (x) => x.textContent)) === 'Etkinlik rehberi');
    await p.click('.marka'); await p.waitForSelector('.kahraman'); await bekle(900); ok('dönüşte intro tekrar etmiyor', !(await p.$eval('#intro', (d) => d.open))); await p.click('[data-intro]'); await bekle(500); await p.click('.gec'); await bekle(800); for (let i = 1; i < 3; i++) { await p.reload(); await p.waitForFunction(() => { const v = document.querySelector('#intro[open] video'); return v && !v.paused && v.currentTime > 0.3; }, { timeout: 10000 }).then(() => ok(`${i}. yenilemede intro yine açılıyor`, true), () => ok(`${i}. yenilemede intro yine açılıyor`, false)); } await p.click('.gec'); await bekle(800); ok('intro akışında hata yok', !p.hata.length && !(await p.$eval('#intro', (d) => d.open)), p.hata.join('|'));
  })(),
  (async () => { // gerçek tarayıcı kuralı: ses için dokunuş ister
    const k = await puppeteer.launch({ headless: true, executablePath: YOL, args: ['--autoplay-policy=document-user-activation-required'] }), p = await k.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await p.goto(S + '/'); await p.waitForFunction(() => document.querySelector('#intro video').currentTime > 0.5, { timeout: 15000 });
    const o = () => p.evaluate(() => { const v = document.querySelector('#intro video'); return { m: v.muted, d: !document.querySelector('.ses-ac').hidden, s: v.currentSrc.split('/').pop() }; }); let x = await o(); ok('ses engelliyse sessiz başlayıp düğme gösteriyor', x.m && x.d && /dikey/.test(x.s), JSON.stringify(x)); await p.screenshot({ path: `${D}/intro-mobil.png` }); await p.click('.ses-ac'); x = await o(); ok('Sesi aç çalışıyor', !x.m && !x.d); await k.close();
  })(),
  (async () => { // pop-up reklam (yalnızca reklam açıkken derlenmiş sürümde)
    const p = await ac(1280, 720, '/', false); if (!(await p.$('#reklam'))) return console.log('ATLANDI pop-up: reklam kapalı'); ok('reklam intro bitene kadar bekliyor', !(await p.$eval('#reklam', (d) => d.open))); await bekle(600); await p.click('.gec'); await p.waitForFunction(() => document.getElementById('reklam').open, { timeout: 4000 }); await bekle(500); await p.screenshot({ path: `${D}/reklam.png` }); ok('reklam intro biter bitmez geliyor', true);
    await p.click('#reklam .kapat'); ok('reklam kapanıyor', !(await p.$eval('#reklam', (d) => d.open))); await p.reload(); await bekle(600); await p.click('.gec'); await p.waitForFunction(() => document.getElementById('reklam').open, { timeout: 4000 }).then(() => ok('site yeniden açılınca yine geliyor', true), () => ok('site yeniden açılınca yine geliyor', false));
    const m = await ac(390, 844, '/blog/', true, true); await bekle(600); await m.screenshot({ path: `${D}/reklam-mobil.png` }); ok('reklam mobilde ekrana sığıyor', await m.$eval('#reklam', (d) => { const r = d.getBoundingClientRect(); return d.open && r.left >= 0 && r.right <= 390 && r.height <= 844; })); await m.click('#reklam a.dugme'); await m.waitForFunction(() => location.pathname.endsWith('/teklif/')); await bekle(700); ok('reklam düğmesi teklife götürüyor, reklam tekrar çıkmıyor', !(await m.$eval('#reklam', (d) => d.open)));
  })(),
  (async () => { // takvim, yorumlar, WhatsApp düğmesi
    const p = await ac(390, 844, '/'), w = await p.$eval('.wp', (x) => { const r = x.getBoundingClientRect(); return { h: x.href, sag: r.right <= innerWidth, alt: r.bottom <= innerHeight }; }).catch(() => null); ok('sabit WhatsApp düğmesi', w && w.h.startsWith('https://wa.me/905327835551?text=') && w.sag && w.alt, JSON.stringify(w));
    if (process.env.DENEME) { ok('geçmiş etkinlik gizli, gelecek görünür', await p.evaluate(() => { const l = [...document.querySelectorAll('#takvim h3')].map((x) => x.textContent); return l.length === 2 && !l.includes('Eski'); })); ok('yorumlar', (await p.$$('#yorumlar figure')).length === 3); await p.evaluate(() => document.querySelector('#takvim').scrollIntoView()); await bekle(400); await p.screenshot({ path: `${D}/takvim-mobil.png` }); await p.setViewport({ width: 1440, height: 900 }); await p.evaluate(() => document.querySelector('#takvim').scrollIntoView()); await bekle(400); await p.screenshot({ path: `${D}/takvim.png` }); await p.evaluate(() => document.querySelector('#yorumlar').scrollIntoView()); await bekle(400); await p.screenshot({ path: `${D}/yorumlar.png` }); }
    else ok('boş bölümler görünmüyor', !(await p.$('#yorumlar')) || (await p.$$('#yorumlar figure')).length > 0);
  })(),
  (async () => { // form ve mobil menü
    const p = await ac(390, 844, '/teklif/?hizmet=dj'); await p.click('.menu-dugme'); ok('mobil menü', await p.$eval('#menu', (n) => getComputedStyle(n).display === 'flex')); await p.screenshot({ path: `${D}/menu.png` }); await p.click('.menu-dugme');
    ok('hizmet seçili geliyor', await p.$eval('[data-id=dj]', (x) => x.checked)); ok('etkinlik türleri ihtiyaç listesinde değil', !(await p.$('[data-id=dugun]')) && (await p.$$('.sec')).length === 4); await p.type('[name=ad]', 'Deneme'); await p.select('[name=tur]', 'Düğün'); await p.type('[name=yer]', 'Çorlu'); await p.evaluate(() => { window.open = (u) => { window.acilan = u; }; }); await p.click('[type=submit]');
    const m = await p.$eval('#sonuc pre', (x) => x.textContent); ok('teklif sayfasında WhatsApp düğmesi formu örtmüyor', !(await p.$('.wp'))); ok('mesaj hazırlanıyor', /Ad: Deneme[\s\S]*Düğün[\s\S]*Çorlu[\s\S]*İhtiyaç: DJ/.test(m)); ok('WhatsApp doğru numarayla açılıyor', (await p.evaluate(() => window.acilan)).startsWith('https://wa.me/905327835551?text='));
    const q = await ac(1280, 800, '/teklif/?hizmet=kurumsal'); ok('düğün ve kurumsal kartları etkinlik türünü seçiyor', (await q.$eval('[name=tur]', (x) => x.value)) === 'Kurumsal etkinlik');
    ok('form hatasız', !p.hata.length, p.hata.join('|'));
  })(),
  (async () => { const p = await b.newPage(); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await p.goto(S + '/'); ok('hareket azaltmada intro açılmıyor', !(await p.$eval('#intro', (d) => d.open))); })(),
]);
await b.close(); console.log(kotu ? `${kotu} HATA` : 'HEPSİ TAMAM'); process.exit(kotu ? 1 : 0);
