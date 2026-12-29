// Derlenmiş siteyi gerçek tarayıcıda dener.
// Önce: npm run build && npm run preview -- --port 4329   Sonra: node scripts/test.mjs <görüntü klasörü> [sayfa] [baglanti] [intro] [form] [galeri] [bolum] [reklam]
// Bütün bölümleri dolu görmek için: node scripts/deneme.mjs   Sonra: ADRES=http://localhost:4331 DENEME=1 node scripts/test.mjs <görüntü klasörü> sayfa bolum reklam
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';

const S = process.env.ADRES ?? 'http://localhost:4329', [D, ...istek] = process.argv.slice(2), yap = (a) => !istek.length || istek.includes(a), DENEME = !!process.env.DENEME;
if (!D) { console.log('Kullanım: node scripts/test.mjs <görüntü klasörü> [sayfa] [baglanti] [intro] [form] [galeri] [bolum] [reklam]'); process.exit(1); }
mkdirSync(D, { recursive: true });
const icerik = JSON.parse(readFileSync(DENEME ? 'deneme/src/data/icerik.json' : 'src/data/icerik.json', 'utf8')), WA = `https://wa.me/${icerik.iletisim.whatsapp}?text=`;
let kotu = 0; const ok = (ad, k, ek = '') => { if (!k) kotu++; console.log(k ? 'TAMAM' : 'HATA ', ad, ek); }, bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const YOL = process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(existsSync);
const b = await puppeteer.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'], executablePath: YOL });

/** Yeni ve temiz bir pencere açar. gordu: intro oynamış sayılır. reklam: pop-up açık kalır. */
async function ac(w, h, yol, { gordu = true, reklam = false } = {}) {
  const c = await b.createBrowserContext(), p = await c.newPage(); p.hata = []; p.bitir = () => c.close();
  p.on('pageerror', (e) => p.hata.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/status of 404/.test(m.text()) && p.hata.push(m.text()));
  p.on('response', (r) => r.status() >= 400 && r.request().resourceType() !== 'document' && !r.url().includes('favicon.ico') && p.hata.push(r.status() + ' ' + r.url()));
  await p.setViewport({ width: w, height: h, isMobile: w < 600, hasTouch: w < 600 }); if (gordu) await p.evaluateOnNewDocument(() => { window.introGoruldu = true; });
  await p.goto(S + yol, { waitUntil: 'load' }); if (gordu && !reklam) { await bekle(250); await p.evaluate(() => document.getElementById('reklam')?.open && document.querySelector('#reklam .kapat').click()); } return p;
}
/** Taşan, kesilen ve üst üste binen yazılar */
const duzen = () => {
  const g = innerWidth, k = [], sabit = (e) => { for (; e; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true; return false; };
  if (document.documentElement.scrollWidth > g) k.push('sayfa taşıyor: ' + document.documentElement.scrollWidth);
  const yazi = [...document.querySelectorAll('h1, h2, h3, p, a, button, label, legend, dt, dd, summary, strong, small, blockquote, figcaption, time, input, select, textarea')].filter((e) => {
    const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.matches('.kare-ac, .atla, .gizli-yazi, [type=radio], [type=checkbox], [type=file]') && !sabit(e) && ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || e.matches('input, select, textarea'));
  });
  const kutu = yazi.map((e) => { if (e.matches('input, select, textarea')) return e.getBoundingClientRect(); const a = document.createRange(); a.selectNodeContents(e); return a.getBoundingClientRect(); }), ad = (e) => (e.textContent.trim() || e.name || e.tagName).slice(0, 28);
  yazi.forEach((e, i) => { const r = kutu[i]; if (r.right > g + 1 || r.left < -1) k.push('ekran dışında: ' + ad(e)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'hidden') k.push('kesik: ' + ad(e)); });
  for (let i = 0; i < yazi.length; i++) for (let j = i + 1; j < yazi.length; j++) { const r = kutu[i], q = kutu[j]; if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 3 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 4 && !yazi[i].contains(yazi[j]) && !yazi[j].contains(yazi[i])) k.push(`üst üste: ${ad(yazi[i])} / ${ad(yazi[j])}`); }
  for (const x of document.images) if (!x.naturalWidth) k.push('açılmayan resim: ' + x.src);
  for (const x of document.querySelectorAll('img:not([alt])')) k.push('açıklamasız resim: ' + x.src);
  for (const x of document.querySelectorAll('button, a[href]')) if (x.checkVisibility() && !x.textContent.trim() && !x.getAttribute('aria-label') && !x.querySelector('img[alt]:not([alt=""]), svg[aria-label], svg title')) k.push('adsız düğme: ' + x.outerHTML.slice(0, 70));
  for (const x of document.querySelectorAll('input:not([type=hidden]), select, textarea')) if (!x.labels?.length && !x.getAttribute('aria-label')) k.push('adsız alan: ' + x.name);
  return k;
};

if (yap('sayfa')) {
  const sayfalar = ['/', '/galeri/', '/video/', ...icerik.hizmetler.liste.map((h) => `/hizmetler/${h.id}/`), ...icerik.bolgeler.liste.map((b) => `/bolgeler/${b.id}/`), '/blog/', '/blog/mekana-sorulacak-on-soru/', '/teklif/', '/olmayan-sayfa/', '/yonetim/'], is = [320, 390, 768, 1024, 1440].flatMap((w) => sayfalar.map((y) => [w, y])), sonuc = new Map();
  await Promise.all([0, 1, 2].map(async () => { for (let i; (i = is.shift()); ) {
    const [w, y] = i, p = await ac(w, w < 600 ? 844 : 900, y); await p.evaluate(async () => { for (const x of document.images) { x.loading = 'eager'; await x.decode().catch(() => {}); } });
    const k = [...(await p.evaluate(duzen)), ...p.hata.map((x) => 'hata: ' + x)]; if (k.length) sonuc.set(`${w} ${y}`, k);
    if (w === 390 || w === 1440) await p.screenshot({ path: `${D}/${w}${y.replace(/\//g, '-')}.png`, fullPage: true }); await p.bitir();
  } }));
  for (const [ad, k] of sonuc) ok(ad, false, k.slice(0, 6).join(' | ')); ok(`${sayfalar.length} sayfa, 5 genişlik`, !sonuc.size);
}

if (yap('baglanti')) { // site içindeki bütün bağlantılar ve dosyalar açılıyor mu
  const taban = new URL(S), gorulen = new Map(), sira = [taban.pathname.replace(/\/$/, '') + '/'], kirik = []; let sayi = 0;
  const cek = async (y) => { if (!gorulen.has(y)) { const r = await fetch(new URL(y, taban), y.match(/\.\w{2,5}$/) ? { method: 'HEAD' } : {}); gorulen.set(y, { durum: r.status, html: /html/.test(r.headers.get('content-type') ?? '') ? await r.text() : '' }); } return gorulen.get(y); };
  const okunan = new Set(); for (let y; (y = sira.shift()); ) {
    if (okunan.has(y)) continue; okunan.add(y); const { html } = await cek(y);
    for (const [, ham] of html.matchAll(/(?:href|src|poster|data-src)="([^"]+)"/g)) {
      const u = new URL(ham.replaceAll('&amp;', '&'), new URL(y, taban)); if (u.host !== taban.host || !/^http/.test(u.protocol)) continue; sayi++; const h = await cek(u.pathname);
      if (h.durum !== 200) kirik.push(`${y} → ${u.pathname} (${h.durum})`); else if (u.hash && !h.html.includes(`id="${decodeURIComponent(u.hash.slice(1))}"`)) kirik.push(`${y} → ${u.pathname}${u.hash} yok`);
      if (h.html && !okunan.has(u.pathname)) sira.push(u.pathname);
    }
  }
  ok('kırık bağlantı yok', !kirik.length, `${okunan.size} sayfa, ${sayi} bağlantı ${[...new Set(kirik)].slice(0, 6).join(' | ')}`);
}

if (yap('intro')) await Promise.all([
  (async () => { // tıklamadan, sesli başlar, bitince kapanır
    const p = await ac(1280, 720, '/', { gordu: false }), v = () => p.$eval('#intro video', (v) => ({ t: v.currentTime, m: v.muted, p: v.paused, s: v.currentSrc.split('/').pop(), g: v.videoWidth })), reklamKapat = async () => { await bekle(700); await p.evaluate(() => document.getElementById('reklam')?.open && document.querySelector('#reklam .kapat').click()); };
    await p.waitForFunction(() => document.querySelector('#intro video').currentTime > 0.8, { timeout: 15000 }); let d = await v(); ok('intro kendiliğinden ve sesli başlıyor', !d.m && !d.p && d.g === 1920, JSON.stringify(d)); await p.screenshot({ path: `${D}/intro.png` });
    await p.$eval('#intro video', (v) => (v.currentTime = v.duration - 0.6)); await p.waitForFunction(() => !document.getElementById('intro').open, { timeout: 8000 }); ok('intro bitince kapanıyor', (await v()).p); await reklamKapat();
    await p.click('[data-intro]'); await bekle(500); ok('düğmeyle yeniden açılıyor', await p.$eval('#intro', (d) => d.open)); await p.keyboard.press('Escape'); await bekle(900); ok('Esc ile kapanıyor', !(await p.$eval('#intro', (d) => d.open)));
    await p.click('.ust nav a[href$="/blog/"]'); await p.waitForFunction(() => location.pathname.endsWith('/blog/')); await bekle(900); ok('sayfa geçişi', (await p.$eval('h1', (x) => x.textContent)) === 'Etkinlik rehberi');
    await p.click('.marka'); await p.waitForSelector('.kahraman'); await bekle(900); ok('dönüşte intro tekrar etmiyor', !(await p.$eval('#intro', (d) => d.open)));
    for (let i = 1; i < 3; i++) { await p.reload(); await p.waitForFunction(() => { const v = document.querySelector('#intro[open] video'); return v && !v.paused && v.currentTime > 0.3; }, { timeout: 10000 }).then(() => ok(`${i}. yenilemede intro yine açılıyor`, true), () => ok(`${i}. yenilemede intro yine açılıyor`, false)); }
    await p.click('.gec'); await bekle(800); ok('intro akışında hata yok', !p.hata.length && !(await p.$eval('#intro', (d) => d.open)), p.hata.join('|')); await p.bitir();
  })(),
  (async () => { // gerçek tarayıcı kuralı: ses için dokunuş ister
    const k = await puppeteer.launch({ headless: true, executablePath: YOL, args: ['--autoplay-policy=document-user-activation-required'] }), p = await k.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await p.goto(S + '/'); await p.waitForFunction(() => document.querySelector('#intro video').currentTime > 0.5, { timeout: 15000 });
    const o = () => p.evaluate(() => { const v = document.querySelector('#intro video'); return { m: v.muted, d: !document.querySelector('.ses-ac').hidden, s: v.currentSrc.split('/').pop() }; }); let x = await o(); ok('ses engelliyse sessiz başlayıp düğme gösteriyor', x.m && x.d && /dikey/.test(x.s), JSON.stringify(x)); await p.screenshot({ path: `${D}/intro-mobil.png` }); await p.click('.ses-ac'); x = await o(); ok('Sesi aç çalışıyor', !x.m && !x.d); await k.close();
  })(),
  (async () => { const c = await b.createBrowserContext(), p = await c.newPage(); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await p.goto(S + '/'); await bekle(400); ok('hareket azaltmada intro açılmıyor', !(await p.$eval('#intro', (d) => d.open))); await c.close(); })(),
]);

if (yap('form')) await Promise.all([
  (async () => { // telefonda baştan sona
    const p = await ac(390, 844, '/teklif/?hizmet=dj'), acik = () => p.$$eval('.adim', (l) => l.findIndex((x) => !x.hidden) + 1), gor = (x) => p.screenshot({ path: `${D}/teklif-${x}.png`, fullPage: true });
    await p.click('.menu-dugme'); ok('telefonda menü', await p.$eval('#menu', (n) => getComputedStyle(n).display === 'flex')); await p.screenshot({ path: `${D}/menu.png` }); await p.click('.menu-dugme');
    ok('form ilk adımda açılıyor', (await acik()) === 1); await p.click('[data-ileri]'); ok('tür seçmeden ilerlemiyor', (await acik()) === 1 && /türünü seçin/.test(await p.$eval('.form-uyari', (x) => x.textContent)));
    await p.click('.tur-kartlari label:first-child'); await bekle(700); ok('karta basınca sonraki adıma geçiyor', (await acik()) === 2);
    const gun = await p.$$eval('#tarih-sec .ay-gun:not(:disabled)', (l) => { l[4].click(); return l[4].dataset.gun; }); await p.select('[name=il]', 'Tekirdağ'); await p.select('[name=ilce]', 'Çorlu'); await p.evaluate(() => { document.querySelector('[value="Kır bahçesi"]').click(); document.querySelector('[value="100–200"]').click(); }); await gor(2); await p.click('[data-ileri]'); await bekle(400);
    ok('hizmet seçili geliyor', await p.$eval('[data-id=dj]', (x) => x.checked)); ok('etkinlik türleri ihtiyaç listesinde değil', !(await p.$('.ihtiyac [data-id=dugun]')) && (await p.$$('.ihtiyac label')).length === icerik.hizmetler.liste.filter((h) => !h.etkinlik).length); await p.evaluate(() => document.querySelector('[name=muzik]').click()); await gor(3); await p.click('[data-ileri]'); await bekle(400);
    await p.evaluate(() => { window.open = (u) => { window.acilan = u; }; }); await p.click('[type=submit]'); ok('adsız gönderilmiyor', /adınızı yazın/.test(await p.$eval('.form-uyari', (x) => x.textContent)) && !(await p.evaluate(() => window.acilan))); await p.type('[name=ad]', 'Deneme'); await p.click('[type=submit]'); await gor(4);
    const m = await p.$eval('#sonuc pre', (x) => x.textContent), [y, a, g] = gun.split('-'); ok('mesaj hazırlanıyor', m.includes('Ad: Deneme') && m.includes('Etkinlik: Düğün') && m.includes(`Tarih: ${g}.${a}.${y}`) && m.includes('Yer: Çorlu, Tekirdağ, kır bahçesi') && m.includes('Kişi sayısı: 100–200') && m.includes('İhtiyaç: DJ') && /Müzik: ./.test(m), m.replaceAll('\n', ' / ')); ok('WhatsApp doğru numarayla açılıyor', (await p.evaluate(() => window.acilan)) === WA + encodeURIComponent(m)); ok('formu örten düğme yok', !(await p.$('.wp, .cubuk')));
    await p.reload(); await bekle(300); ok('yarım kalan form hatırlanıyor', (await p.$eval('[name=ad]', (x) => x.value)) === 'Deneme' && (await p.$eval('[name=ilce]', (x) => x.value)) === 'Çorlu'); await p.evaluate(() => document.querySelector('[data-sifirla]').click()); await p.goto(S + '/teklif/'); await bekle(300); ok('baştan başla temizliyor', (await acik()) === 1 && !(await p.$eval('[name=ad]', (x) => x.value)) && !(await p.$('.ozet dt'))); ok('form hatasız', !p.hata.length, p.hata.join('|')); await p.bitir();
  })(),
  (async () => { // başka sayfalardan gelişler
    const p = await ac(1280, 800, '/teklif/?hizmet=kurumsal'); ok('kurumsal sayfasından gelince tür seçili', (await p.$eval('[name=tur]:checked', (x) => x.value)) === 'Kurumsal etkinlik' && (await p.$$eval('.adim', (l) => l.findIndex((x) => !x.hidden))) === 1); await p.bitir();
    const q = await ac(1280, 800, '/'); if (!(await q.$('#musaitlik'))) return q.bitir(); await q.evaluate(() => document.querySelector('#musaitlik').scrollIntoView()); const gun = await q.$$eval('#musaitlik .ay-gun:not(:disabled)', (l) => { l[7].click(); return l[7].dataset.gun; }); await q.evaluate(() => document.querySelector('.ay-sonuc a').click()); await q.waitForFunction(() => location.pathname.endsWith('/teklif/')); await bekle(700); ok('ana sayfadaki takvimden seçilen tarih forma geçiyor', (await q.$eval('[name=tarih]', (x) => x.value)) === gun, gun);
    await q.goto(S + '/#turler'); if (await q.$('#turler a')) { await q.evaluate(() => [...document.querySelectorAll('#turler a')].find((x) => /Kına/.test(x.textContent)).click()); await q.waitForFunction(() => location.pathname.endsWith('/teklif/')); await bekle(700); ok('“Ne planlıyorsunuz?” düğmesi türü seçiyor', (await q.$eval('[name=tur]:checked', (x) => x.value)) === 'Kına gecesi'); } ok('geçişler hatasız', !q.hata.length, q.hata.join('|')); await q.bitir();
  })(),
]);

if (yap('galeri')) await Promise.all([[1280, 800], [390, 844]].map(async ([w, h]) => {
  const p = await ac(w, h, '/galeri/'), gorunen = () => p.$$eval('.izgara li:not([hidden])', (l) => l.length), t = (x) => `${w} ${x}`; if (!icerik.galeri.liste.length) return p.bitir();
  ok(t('bütün kareler'), (await gorunen()) === icerik.galeri.liste.length, icerik.galeri.liste.length); const k = icerik.galeri.liste.map((g) => g.kategori).find(Boolean), say = icerik.galeri.liste.filter((g) => g.kategori === k).length;
  await p.click(`[data-suz=${k}]`); ok(t('süzgeç'), (await gorunen()) === say && new URL(p.url()).search === `?kategori=${k}`, `${k} ${say}`); await p.click('.izgara li:not([hidden]) .kare-ac'); await bekle(400); const sayac = () => p.$eval('.buyut-sayac', (x) => x.textContent); const s1 = await sayac(); await p.keyboard.press('ArrowRight'); await bekle(300); ok(t('büyütme ve sonraki kare'), (await p.$eval('#buyut', (d) => d.open)) && s1 !== (await sayac()), `${s1} → ${await sayac()}`); await p.click('#buyut .begen'); await p.screenshot({ path: `${D}/buyut-${w}.png` }); await p.keyboard.press('Escape'); await bekle(300); ok(t('Esc ile kapanıyor'), !(await p.$eval('#buyut', (d) => d.open)));
  await p.click('[data-suz=""]'); await p.evaluate(() => document.querySelectorAll('.izgara .begen')[1].click()); await bekle(100); const n = await p.evaluate(() => JSON.parse(localStorage.getItem('zafotek-begeni')).length); await p.click('[data-suz=begeni]'); ok(t('beğenilenler'), (await gorunen()) === n && /kare beğendiniz/.test(await p.$eval('.begeni-serit p', (x) => x.textContent)), n); await p.screenshot({ path: `${D}/begeni-${w}.png` });
  await p.evaluate(() => document.querySelector('.begeni-serit a').click()); await p.waitForFunction(() => location.pathname.endsWith('/teklif/')); await p.waitForSelector('.begenilen a', { timeout: 10000 }); const adres = await p.$eval('.begenilen a', (x) => x.href); await p.goto(adres); await bekle(300); ok(t('beğeni bağlantısı yalnızca o kareleri gösteriyor'), (await gorunen()) === n && !(await p.$eval('.secilenler', (x) => x.hidden)), adres.split('?')[1]); ok(t('galeri hatasız'), !p.hata.length, p.hata.join('|')); await p.bitir();
}));

if (yap('bolum')) {
  const g = await ac(1440, 900, '/'), m = await ac(390, 844, '/'), icinde = (s) => (p) => p.$eval(s, (x) => { const r = x.getBoundingClientRect(); return { h: [...(x.href ? [x] : x.querySelectorAll('a'))].map((a) => a.href), icinde: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.width > 0 }; }).catch(() => null);
  const wp = await icinde('.wp')(g), cb = await icinde('.cubuk')(m); ok('bilgisayarda sabit WhatsApp düğmesi', wp?.icinde && wp.h[0].startsWith(WA)); ok('telefonda Ara, WhatsApp, Teklif al çubuğu', cb?.icinde && cb.h[0].startsWith('tel:') && cb.h[1].startsWith(WA) && cb.h[2].endsWith('/teklif/')); ok('Instagram boşken bağlantısı yok', !!icerik.iletisim.instagram === !!(await g.$('footer a[href*=instagram]')));
  const sira = await g.$$eval('main > section[id]', (l) => l.map((x) => x.id)), beklenen = icerik.duzen.liste.filter((x) => x.acik).map((x) => x.id).filter((x) => sira.includes(x)); ok('ana sayfa sırası panelle aynı', beklenen.join() === sira.filter((x) => beklenen.includes(x)).join() && !icerik.duzen.liste.some((x) => !x.acik && sira.includes(x.id)), sira.join(' '));
  if (DENEME) {
    ok('geçmiş etkinlik gizli, gelecek görünür', await g.evaluate(() => { const l = [...document.querySelectorAll('#takvim h3')].map((x) => x.textContent); return l.length === 2 && !l.includes('Eski'); })); ok('yorumlar, videolar, ek bölümler', (await g.$$('#yorumlar figure')).length === 3 && (await g.$$('#filmler figure')).length === 2 && (await g.$$('.bant.ek')).length === 2); ok('duyuru şeridi', (await m.$eval('.duyuru', (x) => x.textContent)) === icerik.duyuru.metin);
    const dolu = icerik.musaitlik.dolu, f = await ac(1280, 800, '/teklif/?tur=D%C3%BC%C4%9F%C3%BCn&tarih=' + dolu[0]), kapali = (p, kap) => p.evaluate((kap, l) => { for (let i = 0; i < 4 && !document.querySelector(`${kap} [data-gun="${l[0]}"]`); i++) document.querySelector(`${kap} .ay-git:last-child`).click(); return l.every((d) => document.querySelector(`${kap} [data-gun="${d}"]`)?.disabled); }, kap, dolu); ok('dolu günler ana sayfada kapalı', await kapali(g, '#musaitlik')); ok('dolu günler formda kapalı, bağlantıyla da seçilmiyor', !(await f.$eval('[name=tarih]', (x) => x.value)) && (await kapali(f, '#tarih-sec'))); await f.bitir();
    for (const id of ['takvim', 'yorumlar', 'filmler', 'musaitlik', 'sorular']) for (const [ad, p] of [['g', g], ['m', m]]) { const e = await p.$('#' + id); await e.evaluate((x) => x.scrollIntoView()); await bekle(350); await e.screenshot({ path: `${D}/bolum-${id}-${ad}.png` }); }
  } else ok('boş bölümler görünmüyor', ['yorumlar', 'filmler'].every((id) => icerik[id].liste.length > 0 === sira.includes(id)) && (await g.$$('.bant.ek')).length === icerik.bolumler.liste.length);
  ok('bölümler hatasız', !g.hata.length && !m.hata.length, [...g.hata, ...m.hata].join('|')); await g.bitir(); await m.bitir();
}

if (yap('reklam')) {
  if (!icerik.reklam.acik) console.log('ATLANDI pop-up reklam: kapalı'); else {
    const p = await ac(1280, 720, '/', { gordu: false }), acildi = (q) => q.waitForFunction(() => document.getElementById('reklam').open, { timeout: 4000 }).then(() => true, () => false); ok('reklam intro bitene kadar bekliyor', !(await p.$eval('#reklam', (d) => d.open))); await bekle(600); await p.click('.gec'); ok('reklam intro biter bitmez geliyor', await acildi(p)); await bekle(500); await p.screenshot({ path: `${D}/reklam.png` });
    await p.click('#reklam .kapat'); ok('reklam kapanıyor', !(await p.$eval('#reklam', (d) => d.open))); await p.reload(); await bekle(600); await p.click('.gec'); ok('site yeniden açılınca yine geliyor', await acildi(p)); await p.bitir();
    const m = await ac(390, 844, '/blog/', { reklam: true }); await acildi(m); await bekle(500); await m.screenshot({ path: `${D}/reklam-mobil.png` }); ok('reklam telefonda ekrana sığıyor', await m.$eval('#reklam', (d) => { const r = d.getBoundingClientRect(); return d.open && r.left >= 0 && r.right <= 390 && r.height <= 844; })); await m.click('#reklam a.dugme'); await m.waitForFunction(() => location.pathname.endsWith('/teklif/')); await bekle(700); ok('reklam düğmesi teklife götürüyor, reklam tekrar çıkmıyor', !(await m.$eval('#reklam', (d) => d.open))); await m.bitir();
  }
}
await b.close(); console.log(kotu ? `${kotu} HATA` : 'HEPSİ TAMAM'); process.exit(kotu ? 1 : 0);
