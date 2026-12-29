// Yönetim panelini tarayıcıda, bellekteki sahte bir GitHub ile dener.
// Önce: npm run build && npm run preview -- --port 4329   Sonra: node scripts/panel-ekran-test.mjs <görüntü klasörü> [islev] [edit] [duzen]
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const S = process.env.ADRES ?? 'http://localhost:4329', [D, ...istek] = process.argv.slice(2), yap = (a) => !istek.length || istek.includes(a); let kotu = 0;
if (!D) { console.log('Kullanım: node scripts/panel-ekran-test.mjs <görüntü klasörü> [islev] [edit] [duzen]'); process.exit(1); }
mkdirSync(D, { recursive: true });
const ok = (ad, k, ek = '') => { if (!k) kotu++; console.log(k ? 'TAMAM' : 'HATA ', ad, ek); }, bekle = (ms) => new Promise((r) => setTimeout(r, ms));

// --- sahte GitHub ---
const blob = new Map(), agac = new Map(), kayit = new Map(); let no = 0, bas = 'c0';
const koy = (b) => { const s = createHash('sha1').update(b).digest('hex'); blob.set(s, b); return s; };
const ilk = {}; for (const f of ['src/data/icerik.json', ...readdirSync('src/content/blog').map((x) => 'src/content/blog/' + x)]) ilk[f] = koy(readFileSync(f));
// yeni bölümler eklenmeden önceki bir kayıt: geçmişten dönülünce panel yine de açılmalı
const eski = JSON.parse(readFileSync('src/data/icerik.json', 'utf8')); for (const k of ['musaitlik', 'video', 'teklif', 'sorular', 'duyuru', 'duzen', 'takvim', 'yorumlar']) delete eski[k]; eski.hizmetler.liste.forEach((h) => { delete h.detay; delete h.maddeler; delete h.kategori; }); eski.galeri = { baslik: 'Galeri', liste: [] };
agac.set('t-eski', { ...ilk, 'src/data/icerik.json': koy(Buffer.from(JSON.stringify(eski))) }); kayit.set('eski', { tree: 't-eski', message: 'Çok eski kayıt' }); agac.set('t0', ilk); kayit.set('c0', { tree: 't0' });
function api(y, yol, g) {
  yol = yol.replace(/^\/repos\/[^/]+\/[^/]+/, '').replace(/\?.*/, ''); let m;
  if (yol === '') return { permissions: { push: true } };
  if (yol.startsWith('/git/ref/')) return { object: { sha: bas } };
  if ((m = yol.match(/^\/git\/commits\/(.+)/))) return { tree: { sha: kayit.get(m[1]).tree } };
  if ((m = yol.match(/^\/git\/trees\/(.+)/))) return { tree: Object.entries(agac.get(m[1]) ?? agac.get(kayit.get(m[1]).tree)).map(([path, sha]) => ({ path, sha, type: 'blob' })) };
  if ((m = yol.match(/^\/git\/blobs\/(.+)/))) return { content: blob.get(m[1]).toString('base64') };
  if (yol === '/git/blobs') return { sha: koy(Buffer.from(g.content, 'base64')) };
  if (yol === '/git/trees') { const t = { ...agac.get(g.base_tree) }; for (const x of g.tree) x.sha ? (t[x.path] = x.sha) : delete t[x.path]; const s = 't' + ++no; agac.set(s, t); return { sha: s }; }
  if (yol === '/git/commits') { const s = 'c' + ++no; kayit.set(s, { tree: g.tree, message: g.message }); return { sha: s }; }
  if (yol.startsWith('/git/refs/')) { bas = g.sha; return {}; }
  if (yol === '/commits') return [...kayit].reverse().map(([sha, k]) => ({ sha, commit: { message: k.message ?? 'İlk hal', committer: { date: '2026-12-25T20:00:00Z' } } }));
  throw new Error('bilinmeyen ' + y + yol);
}
const dosya = (p) => blob.get(agac.get(kayit.get(bas).tree)[p]), icerik = () => JSON.parse(dosya('src/data/icerik.json'));

// --- tarayıcı ---
const b = await puppeteer.launch({ headless: true, protocolTimeout: 170000, executablePath: process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(existsSync) }), p = await b.newPage(), hata = [];
p.on('pageerror', (e) => hata.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && hata.push(m.text())); p.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'Yaz Şenliği: “Büyük” Gece' : undefined));
await p.setViewport({ width: 1280, height: 860 }); await p.setRequestInterception(true);
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
p.on('request', (r) => {
  const u = new URL(r.url());
  if (u.host === 'api.github.com') {
    if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors });
    if (r.headers().authorization !== 'Bearer dogru') return r.respond({ status: 401, headers: cors, contentType: 'application/json', body: '{"message":"Bad credentials"}' });
    return r.respond({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(api(r.method(), u.pathname + u.search, r.postData() ? JSON.parse(r.postData()) : null)) });
  }
  if (u.pathname.endsWith('surum.json')) return r.respond({ contentType: 'application/json', body: JSON.stringify({ commit: bas }) });
  r.continue();
});
const sec = async (s, ...f) => (await p.$(s)).uploadFile(...f), git = (ad) => p.evaluate((ad) => { const x = [...document.querySelectorAll('#sekmeler button')].find((x) => x.textContent === ad); if (!x) throw new Error('menüde yok: ' + ad); x.click(); }, ad);
const yayin = async () => { const e = bas; await p.click('#yayinla'); for (let i = 0; i < 150 && bas === e; i++) await bekle(100); await p.waitForFunction(() => /^Yayında/.test(document.querySelector('#durum').textContent), { timeout: 15000 }); };
const tikla = (ad, kap = '#icerik') => p.evaluate((ad, kap) => { const x = [...document.querySelectorAll(kap + ' button')].find((x) => x.textContent.trim() === ad); if (!x) throw new Error('düğme yok: ' + ad); x.click(); }, ad, kap);
const alan = (etiket, deger, kap = '#icerik') => p.evaluate((etiket, deger, kap) => { const l = [...document.querySelectorAll(kap + ' label')].filter((x) => x.textContent === etiket).at(-1); if (!l) throw new Error('alan yok: ' + etiket); const i = document.getElementById(l.htmlFor); if (deger == null) return i.value; i.value = deger; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); }, etiket, deger, kap);
const anahtar = (etiket, kap = '#icerik') => p.evaluate((etiket, kap) => [...document.querySelectorAll(kap + ' .anahtar')].find((x) => x.querySelector('span').firstChild.textContent === etiket).querySelector('input').click(), etiket, kap);
const resim = (kap) => p.$eval(kap + ' .onizleme img', (x) => x.src);

await p.goto(S + '/yonetim/'); await p.type('#anahtar', 'yanlis'); await p.click('#giris [type=submit]');
await p.waitForFunction(() => /geçersiz/.test(document.querySelector('#giris-durum').textContent), { timeout: 5000 }).then(() => ok('yanlış anahtar uyarısı', true), () => ok('yanlış anahtar uyarısı', false)); await p.screenshot({ path: `${D}/panel-giris.png` });
await p.$eval('#anahtar', (x) => (x.value = '')); await p.type('#anahtar', 'dogru'); await p.click('#giris [type=submit]'); await p.waitForSelector('#panel:not([hidden])'); ok('giriş, kaydedilecek bir şey yok', await p.$eval('#yayinla', (x) => x.disabled));
await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#ff6d15' } }).jpeg().toFile(`${D}/yukle.jpg`);

if (yap('islev')) {
  const isler = await p.$$eval('.isler strong', (l) => l.map((x) => x.textContent)); ok('genel bakış eksikleri gösteriyor', isler.length >= 3 && isler.some((x) => /örnek/.test(x)), isler.join(', ')); await p.screenshot({ path: `${D}/panel-genel.png`, fullPage: true });
  // pop-up reklam
  await git('Pop-up reklam'); await anahtar('Reklam açık'); await sec('.medya input[type=file]', `${D}/yukle.jpg`); await p.waitForSelector('.onizleme img[src^=blob]', { timeout: 15000 }); await tikla('Nasıl göründüğüne bak'); await bekle(400); await p.screenshot({ path: `${D}/panel-onizleme.png` }); ok('reklam önizlemesi', await p.$eval('#deneme', (d) => d.open)); await p.click('#deneme-kapat');
  await yayin(); let v = icerik(); const m = await sharp(dosya('public/' + v.reklam.medya)).metadata(); ok('reklam açıldı, fotoğraf küçültülüp yüklendi', v.reklam.acik && m.format === 'webp' && m.width === 2200, `${v.reklam.medya} ${m.width}px`);
  // galeri: kategoriye toplu yükleme, düzenleme, sıralama, örnekleri kaldırma
  await git('Galeri'); const tum = v.galeri.liste.length; ok('galeri kareleri', (await p.$$('.kareler .kare')).length === tum, tum + ' kare'); await p.evaluate(() => [...document.querySelectorAll('.cipler button')].find((x) => x.textContent.startsWith('Düğün')).click()); await sec('#icerik input[multiple]', `${D}/yukle.jpg`, 'public/media/3b-dj.webp', 'package.json'); await p.waitForFunction(() => /package\.json/.test(document.querySelector('#icerik .medya .uyari').textContent), { timeout: 20000 }); await p.screenshot({ path: `${D}/panel-galeri.png` });
  await p.click('.kareler .kare'); await p.waitForSelector('.pencere[open]'); await bekle(200); await p.screenshot({ path: `${D}/panel-kare.png` }); await alan('Açıklama', 'Bizim düğün', '.pencere'); await tikla('Bir geriye al', '.pencere'); await tikla('Kapat', '.pencere'); await bekle(100); await tikla('Örnek fotoğrafları kaldır'); await p.$eval('[aria-label="YouTube bağlantısı"]', (x) => { x.value = 'https://youtu.be/dQw4w9WgXcQ'; x.dispatchEvent(new Event('change')); }); await yayin(); v = icerik();
  const kendi = JSON.parse(readFileSync('src/data/icerik.json', 'utf8')).galeri.liste.filter((x) => !x.ornek).length; // sitede zaten duran gerçek fotoğraflar
  ok('galeri kaydı', v.galeri.liste.length === 3 + kendi && v.galeri.liste.every((x) => !x.ornek) && /youtu/.test(v.galeri.liste[0].medya) && v.galeri.liste[2].aciklama === 'Bizim düğün' && v.galeri.liste[2].kategori === 'dugun' && !!dosya('public/' + v.galeri.liste[1].medya), JSON.stringify(v.galeri.liste));
  // hizmetler: video, ayrıntı, siteden seçme
  await git('Hizmetler'); await p.click('.liste summary'); await p.waitForSelector('.liste details[open] .medya input[type=file]'); await sec('.liste details[open] .medya input[type=file]', 'public/media/zafotek-intro-dikey.mp4'); await p.waitForSelector('.liste details[open] .onizleme video', { timeout: 20000 }); await alan('Neler dahil?', 'Ses\nIşık'); await p.screenshot({ path: `${D}/panel-hizmet.png` });
  await p.evaluate(() => document.querySelectorAll('.liste summary')[1].click()); await p.waitForFunction(() => document.querySelectorAll('.liste details')[1].querySelector('.medya')); await p.evaluate(() => [...document.querySelectorAll('.liste details')[1].querySelectorAll('button')].find((x) => x.textContent === 'Siteden seç').click()); await p.waitForSelector('.pencere[open] .kare'); await bekle(200); const secilen = await p.$eval('.pencere .kare', (x) => x.getAttribute('aria-label')); await p.click('.pencere .kare'); await bekle(200);
  await git('İletişim'); await alan('WhatsApp numarası', '0532 783 55 51'); await yayin(); v = icerik(); ok('hizmet karesine video, maddeler', v.hizmetler.liste[0].medya.endsWith('.mp4') && dosya('public/' + v.hizmetler.liste[0].medya).length > 1e6 && v.hizmetler.liste[0].maddeler === 'Ses\nIşık'); ok('siteden seçme', v.hizmetler.liste[1].medya.endsWith(secilen), secilen); ok('WhatsApp numarası düzeltildi', v.iletisim.whatsapp === '905327835551');
  // blog
  await git('Blog'); await tikla('Yeni yazı'); await alan('Kısa özet', 'Özet'); await yayin(); const y = dosya('src/content/blog/yaz-senligi-buyuk-gece.md')?.toString() ?? ''; ok('yeni blog yazısı', y.includes('baslik: "Yaz Şenliği: “Büyük” Gece"') && y.includes('ozet: "Özet"'));
  // takvim, yorumlar, sosyal hesaplar
  await git('Etkinlik takvimi'); await tikla('Etkinlik ekle'); await alan('Etkinlik adı', 'Yılbaşı gecesi'); await alan('Tarih', '2099-12-31'); await alan('Bilet ya da bilgi bağlantısı', 'javascript:alert(1)'); await git('Müşteri yorumları'); await tikla('Yorum ekle'); await alan('Yorum', 'Harikaydı'); await git('İletişim'); await alan('TikTok kullanıcı adı', 'https://www.tiktok.com/@zafotek?x=1'); await alan('YouTube kanal bağlantısı', 'youtube.com/@zafotek'); await p.evaluate(() => document.querySelector('#icerik .anahtar input').click());
  // dolu günler, düzen, sorular, duyuru, teklif seçenekleri
  await git('Dolu günler'); await p.click('.ay-git:last-child'); const gun = await p.$$eval('.ay-gun:not(:disabled)', (l) => [l[9], l[10]].map((x) => (x.click(), x.dataset.gun))); await bekle(100); await p.evaluate((g) => document.querySelector(`[data-gun="${g}"]`).click(), gun[1]); await bekle(100); ok('dolu gün işaretleme ve açma', (await p.$$('.gunler li')).length === 1 && (await p.$$('.ay-gun.dolu')).length === 1); await p.screenshot({ path: `${D}/panel-gunler.png` });
  await git('Ana sayfa düzeni'); const sira0 = await p.$$eval('.duzen .anahtar span', (l) => l.map((x) => x.firstChild.textContent)); await p.click('[aria-label="Galeri: yukarı"]'); ok('sıra değişince odak kaybolmuyor', await p.evaluate(() => document.activeElement.getAttribute('aria-label') === 'Galeri: yukarı')); await anahtar('Blog'); await p.screenshot({ path: `${D}/panel-duzen.png`, fullPage: true });
  await git('Sık sorulanlar'); await tikla('Soru ekle'); await alan('Soru', 'Deneme sorusu?'); await alan('Cevap', 'Deneme cevabı.'); await git('Duyuru şeridi'); await anahtar('Duyuru açık'); await alan('Yazı', 'Yılbaşı için son günler'); await git('Teklif formu'); await alan('Başka istekler', 'Sis makinesi'); await yayin(); v = icerik();
  ok('takvim, yorum, sosyal hesap kaydı', v.takvim.liste[0].tarih === '2099-12-31' && v.takvim.liste[0].link === '' && v.yorumlar.liste[0].metin === 'Harikaydı' && v.iletisim.tiktok === 'zafotek' && v.iletisim.youtube === 'https://youtube.com/@zafotek' && v.iletisim.wpDugme === false, JSON.stringify(v.iletisim));
  ok('dolu gün, düzen, soru, duyuru, teklif kaydı', v.musaitlik.dolu.join() === gun[0] && v.duzen.liste.findIndex((x) => x.id === 'galeri') === sira0.indexOf('Galeri') - 1 && v.duzen.liste.find((x) => x.id === 'blog').acik === false && v.sorular.liste.at(-1).soru === 'Deneme sorusu?' && v.duyuru.acik && v.teklif.ek === 'Sis makinesi', JSON.stringify([v.musaitlik.dolu, v.duyuru]));
  // yazı düzeltme, geri alma, hazır reklam, fotoğraf iyileştirme
  await git('Pop-up reklam'); await alan('Metin', 'herşey   hazır ,dugun icin yazın'); await tikla('Yazıları otomatik düzelt'); ok('yazı düzeltme', (await alan('Metin')) === 'Her şey hazır, düğün için yazın', await alan('Metin')); await p.screenshot({ path: `${D}/panel-duzelt.png` }); await tikla('Düzeltmeleri geri al'); ok('düzeltmeyi geri alma', (await alan('Metin')) === 'herşey   hazır ,dugun icin yazın'); await p.select('#hazir', '3'); ok('hazır reklam yazısı', /Yılbaşı/.test(await alan('Metin')));
  const r0 = await resim('#icerik'); await tikla('Işığı ve rengi iyileştir'); await p.waitForFunction((r) => document.querySelector('.onizleme img').src !== r, { timeout: 15000 }, r0); await tikla('İlk haline dön'); ok('fotoğraf iyileştirme ve geri dönüş', (await resim('#icerik')) === r0);
  // geçmiş
  await yayin(); await git('Geçmiş'); await p.waitForSelector('.yazi-liste button'); const sayi = await p.$$eval('.yazi-liste button', (l) => l.length); const don = async (i) => { await git('Geçmiş'); await p.waitForSelector('.yazi-liste button'); await p.evaluate((i) => [...document.querySelectorAll('.yazi-liste button')].at(i).click(), i); await p.waitForFunction(() => /Eski hal açıldı/.test(document.querySelector('#durum').textContent), { timeout: 10000 }); };
  await don(-1); await git('Ana sayfa düzeni'); ok('çok eski kayıt da açılıyor', (await p.$$('.duzen li')).length === 12); await git('Sık sorulanlar'); await git('Galeri'); await don(-2); await yayin(); v = icerik(); ok('geçmişten ilk hale dönüş', sayi >= 7 && !v.reklam.acik && v.galeri.liste.length === tum && !dosya('src/content/blog/yaz-senligi-buyuk-gece.md'), sayi + ' kayıt');
  await git('Giriş alanı'); await alan('Büyük başlık', 'x'); ok('kaydedilmemiş değişiklik uyarısı', await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; }));
}

if (yap('edit')) {
  await git('Otomatik edit'); await p.waitForSelector('.ed-stiller'); await sec('#icerik input[type=file][multiple]', `${D}/yukle.jpg`, 'public/media/3b-dj.webp', 'public/media/3b-sahne.webp', 'package.json'); await p.waitForFunction(() => document.querySelectorAll('.ed-kareler li').length === 3, { timeout: 30000 }); await bekle(900);
  const yazi = (ad) => p.evaluate((ad) => [...document.querySelectorAll('.ed label')].find((x) => x.firstChild.textContent === ad).querySelector('input').value, ad); await p.evaluate(() => { const i = [...document.querySelectorAll('.ed label')].find((x) => x.firstChild.textContent === 'İsimler ya da başlık').querySelector('input'); i.value = 'Ayşe ve Mehmet'; i.dispatchEvent(new Event('input')); }); ok('edit: isme göre yazı', (await yazi('Açılış yazısı')) === 'Ayşe ve Mehmet');
  const rad = (ad) => p.evaluate((ad) => [...document.querySelectorAll('.ed label')].find((x) => x.querySelector('span')?.textContent === ad).querySelector('input').click(), ad); await rad('Hızlı (720p)'); await rad('15 sn'); await bekle(500); await p.screenshot({ path: `${D}/panel-edit.png`, fullPage: true });
  await tikla('Videoyu hazırla'); await p.waitForSelector('.ed-sonuc video', { timeout: 120000 }); await bekle(300); await p.screenshot({ path: `${D}/panel-edit-sonuc.png` }); await git('Blog'); await git('Otomatik edit'); await p.waitForSelector('.ed-sonuc video', { timeout: 10000 }).then(() => ok('edit: ekran değişince sonuç kaybolmuyor', true), () => ok('edit: ekran değişince sonuç kaybolmuyor', false));
  await tikla('Galeriye ekle'); await p.waitForSelector('.kareler .kare video', { timeout: 30000 }); await yayin(); const v = icerik(), g = v.galeri.liste[0]; ok('edit: galeriye ekleme', g.aciklama.startsWith('Ayşe ve Mehmet') && g.medya.endsWith('.mp4') && dosya('public/' + g.medya).length > 5e5, `${g.medya} ${(dosya('public/' + g.medya).length / 1048576).toFixed(1)} MB`);
}

// her genişlikte her bölüm: taşma, üst üste binen ya da kesilen yazı
if (yap('duzen')) {
  const cakisma = () => p.evaluate(() => {
    const kapali = document.querySelector('.pencere[open]') ?? document.querySelector('#panel'), g = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility(); }, k = [];
    const l = [...kapali.querySelectorAll('button, a, label, h1, h2, h3, p, small, select, input:not([type=file], [type=checkbox], [type=radio]), textarea, strong, legend')].filter((e) => g(e) && !e.closest('.ed-alt'));
    if (document.documentElement.scrollWidth > innerWidth) k.push('sayfa taşıyor ' + document.documentElement.scrollWidth);
    for (const e of l) if (/^(BUTTON|A|STRONG|H1|H2|P)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') k.push('kesik: ' + e.textContent.slice(0, 30));
    const bas = document.querySelector('#panel > header'), kutu = l.map((e) => e.getBoundingClientRect());
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const r = kutu[i], q = kutu[j]; if (Math.min(r.right, q.right) - Math.max(r.left, q.left) <= 2 || Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) <= 2) continue; const x = l[i], y = l[j]; if (x.contains(y) || y.contains(x) || bas.contains(x) !== bas.contains(y)) continue; k.push('üst üste: ' + x.textContent.slice(0, 20) + ' / ' + y.textContent.slice(0, 20)); }
    return k.slice(0, 4);
  });
  const adlar = await p.$$eval('#sekmeler button', (l) => l.map((x) => x.textContent));
  for (const g of [320, 390, 600, 755, 761, 900, 1280, 1920]) {
    await p.setViewport({ width: g, height: 860 }); const k = [];
    for (const s of adlar) { await git(s); if (s === 'Otomatik edit') await p.waitForSelector('.ed-stiller'); await p.evaluate(() => document.querySelector('.liste summary')?.click()); await bekle(30); k.push(...(await cakisma()).map((x) => s + ' ' + x)); if (s === 'Galeri') { await p.click('.kareler .kare'); await bekle(50); k.push(...(await cakisma()).map((x) => 'kare penceresi ' + x)); await tikla('Kapat', '.pencere'); } }
    if (g < 761) { await p.click('#menu'); k.push(...(await cakisma()).map((x) => 'menü ' + x)); if (g === 390) await p.screenshot({ path: `${D}/panel-menu.png` }); await p.click('#menu'); }
    ok('düzen ' + g + ' piksel', !k.length, k.slice(0, 5).join(' | '));
  }
  await p.setViewport({ width: 390, height: 860 }); await git('Genel bakış'); await p.screenshot({ path: `${D}/panel-mobil.png`, fullPage: true }); await git('Galeri'); await bekle(400); await p.screenshot({ path: `${D}/panel-mobil-galeri.png` }); await git('Otomatik edit'); await bekle(800); await p.screenshot({ path: `${D}/panel-mobil-edit.png`, fullPage: true });
}
ok('sayfa hatası yok', !hata.length, hata.join(' | ')); await b.close(); console.log(kotu ? kotu + ' HATA' : 'HEPSİ TAMAM'); process.exit(kotu ? 1 : 0);
