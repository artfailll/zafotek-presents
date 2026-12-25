import { Depo, tarayiciIstegi, yaziYaz, adres, ICERIK, BLOG, DEPO } from './depo.js';
import { SEMA, YAZI } from './sema.js';
import { TURLER, REKLAMLAR, duzelt } from './hazir.js';
const $ = (s, k = document) => k.querySelector(s), KOK = document.body.dataset.kok; // site kökü, sonunda /
const el = (ad, oz = {}, ...c) => { const e = document.createElement(ad); for (const [k, v] of Object.entries(oz)) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); } e.append(...c.flat().filter((x) => x != null && x !== false)); return e; };
const kopya = (x) => JSON.parse(JSON.stringify(x)), YT = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/, videoMu = (p) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(p);
const EN_BUYUK = 45 * 1024 * 1024;
let depo, veri, ilk, yazilar, ilkYazilar, bolum = 'reklam', acikYazi = null, yayinda = false; const yuklenen = new Map(); // yol → { b64, url }

const hataMetni = (e) => e.durum === 401 ? 'Anahtar geçersiz ya da süresi dolmuş. Yeni bir anahtar oluşturun.' : e.durum === 403 || e.durum === 404 ? 'Bu anahtarın siteye yazma izni yok. Anahtarı oluştururken zafotek-presents deposunu ve Contents: Read and write iznini seçin.' : e instanceof TypeError ? 'GitHub’a ulaşılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.' : e.message;
const saklanan = () => { try { return localStorage.getItem('zafotek-anahtar') || sessionStorage.getItem('zafotek-anahtar'); } catch { return null; } };

async function gir(anahtar, hatirla) {
  const d = $('#giris-durum'), b = $('#giris button'); d.textContent = 'Bağlanıyor…'; b.disabled = true;
  try {
    depo = new Depo(tarayiciIstegi(anahtar)); if (!(await depo.yetki())) throw Object.assign(new Error(), { durum: 403 }); await yukle();
    if (hatirla != null) { sessionStorage.setItem('zafotek-anahtar', anahtar); if (hatirla) localStorage.setItem('zafotek-anahtar', anahtar); }
    $('#giris').hidden = true; $('#panel').hidden = false; d.textContent = ''; ciz();
  } catch (e) { d.textContent = hataMetni(e); if (e.durum === 401) cikisYap(); } finally { b.disabled = false; }
}
function cikisYap() { try { localStorage.removeItem('zafotek-anahtar'); sessionStorage.removeItem('zafotek-anahtar'); } catch {} }
const sirala = (l) => l.sort((a, b) => b.tarih.localeCompare(a.tarih) || a.sira - b.sira);
function tamamla(veri) { for (const s of SEMA) { veri[s.id] ??= {}; for (const a of s.alanlar) { if (a.t === 'liste') veri[s.id][a.k] ??= []; else if (a.vars != null) veri[s.id][a.k] ??= a.vars; } } return veri; }
async function yukle() { const o = await depo.oku(); veri = tamamla(o.icerik); ilk = kopya(veri); yazilar = sirala(o.yazilar); ilkYazilar = kopya(yazilar); yuklenen.clear(); }

// --- değişiklik takibi ---
function dosyalar() {
  const l = []; if (JSON.stringify(veri) !== JSON.stringify(ilk)) l.push({ yol: ICERIK, metin: JSON.stringify(veri, null, 2) + '\n', ad: 'site içeriği' });
  for (const y of yazilar) { const e = ilkYazilar.find((x) => x.id === y.id); if (!e || JSON.stringify(e) !== JSON.stringify(y)) l.push({ yol: `${BLOG}/${y.id}.md`, metin: yaziYaz(y), ad: `blog: ${y.baslik}` }); }
  for (const e of ilkYazilar) if (!yazilar.some((y) => y.id === e.id)) l.push({ yol: `${BLOG}/${e.id}.md`, sil: true, ad: `silinen yazı: ${e.baslik}` });
  const hepsi = JSON.stringify([veri, yazilar]); for (const [yol, f] of yuklenen) if (hepsi.includes(yol)) l.unshift({ yol: 'public/' + yol, b64: f.b64, ad: 'medya' }); return l;
}
function degisti() { const n = dosyalar().length; $('#yayinla').disabled = !n || yayinda; if (!yayinda) $('#durum').textContent = n ? 'Kaydedilmemiş değişiklik var.' : 'Her şey kayıtlı.'; }
const OZEL = [{ id: 'edit', ad: 'Otomatik edit', ekran: editEkrani }, { id: 'blog', ad: 'Blog', ekran: () => blog() }, { id: 'hazir', ad: 'Hazır filmler', ekran: () => filmEkrani() }, { id: 'gecmis', ad: 'Geçmiş', ekran: gecmisEkrani }], BOLUMLER = [OZEL[0], ...SEMA, ...OZEL.slice(1)];
addEventListener('beforeunload', (e) => { if (veri && dosyalar().length) e.preventDefault(); });

async function yayinla() {
  const l = dosyalar(), bos = yazilar.find((y) => !y.baslik.trim() || !/^\d{4}-\d\d-\d\d$/.test(y.tarih)); const durum = $('#durum');
  if (bos) { bolum = 'blog'; acikYazi = bos.id; ciz(); durum.textContent = 'Blog yazısının başlığı ve tarihi boş olamaz.'; return; }
  yayinda = true; $('#yayinla').disabled = true; $('#icerik').inert = true;
  try {
    const sha = await depo.kaydet(l.map(({ ad, ...d }) => d), `Panel: ${[...new Set(l.map((x) => x.ad))].join(', ').slice(0, 180)}`, (n, t) => { durum.textContent = `Yükleniyor: ${n} / ${t}`; });
    ilk = kopya(veri); ilkYazilar = kopya(yazilar); $('#icerik').inert = false; bekle(sha);
  } catch (e) { $('#icerik').inert = false; yayinda = false; $('#yayinla').disabled = false; durum.textContent = e.cakisma ? 'Site bu arada başka bir yerden değiştirilmiş. Metinlerinizi kopyalayıp sayfayı yenileyin.' : hataMetni(e); }
}
async function bekle(sha) {
  const d = $('#durum'), t0 = Date.now(); d.textContent = 'Kaydedildi. Site yenileniyor, bir iki dakika sürer.'; yayinda = false; $('#yayinla').disabled = !dosyalar().length; bekle.son = sha;
  while (Date.now() - t0 < 6 * 60e3) { await new Promise((r) => setTimeout(r, 5000)); if (bekle.son !== sha) return; try { const s = await (await fetch(`${KOK}surum.json?t=${Date.now()}`, { cache: 'no-store' })).json(); if (s.commit === sha) { d.replaceChildren('Yayında. ', el('a', { href: KOK, target: '_blank' }, 'Siteyi aç')); return; } } catch {} }
  d.replaceChildren('Kaydedildi, ama yayına çıktığı doğrulanamadı. ', el('a', { href: `https://github.com/${DEPO}/actions`, target: '_blank', rel: 'noopener' }, 'Yayın durumuna bak'));
}

// --- medya ---
const b64 = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(new Error('Dosya okunamadı.')); r.readAsDataURL(f); });
async function hazirla(f, yalniz) {
  const vid = f.type.startsWith('video/') || videoMu(f.name), foto = f.type.startsWith('image/');
  if (!vid && !foto) throw new Error('Yalnızca fotoğraf ya da video yükleyebilirsiniz.'); if (yalniz === 'video' && !vid) throw new Error('Buraya yalnızca video konabilir.'); if (yalniz === 'foto' && !foto) throw new Error('Buraya yalnızca fotoğraf konabilir.');
  let blob = f, uz = (f.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (vid) {
    if (f.size > EN_BUYUK) throw new Error(`Bu video ${Math.round(f.size / 1048576)} MB. En fazla 45 MB yüklenebilir. Daha uzun videoyu YouTube’a koyup bağlantısını yapıştırın.`);
    const url = URL.createObjectURL(f), v = document.createElement('video'); v.muted = true; const olur = await new Promise((ok) => { v.onloadeddata = () => ok(v.videoWidth > 0); v.onerror = () => ok(false); setTimeout(() => ok(v.readyState >= 2 && v.videoWidth > 0), 12000); v.src = url; }); URL.revokeObjectURL(url);
    if (!olur) throw new Error('Tarayıcı bu videoyu oynatamıyor. MP4 (H.264) olarak kaydedip yeniden deneyin.'); if (uz === 'mov' || uz === 'm4v') uz = 'mp4';
  } else if (uz !== 'gif' && uz !== 'svg') { // fotoğrafı küçült: en uzun kenar 2200 piksel
    let b; try { b = await createImageBitmap(f); } catch { throw new Error('Bu fotoğraf açılamadı. JPG ya da PNG olarak kaydedip yeniden deneyin.'); }
    const o = Math.min(1, 2200 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * o); c.height = Math.round(b.height * o); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.86)); uz = blob.type === 'image/webp' ? 'webp' : 'png';
  } else if (f.size > EN_BUYUK) throw new Error('Dosya çok büyük.');
  const yol = `media/yukleme/${Date.now().toString(36)}-${adres(f.name.replace(/\.[^.]+$/, '')) || 'medya'}.${uz}`; yuklenen.set(yol, { b64: await b64(blob), url: URL.createObjectURL(blob) }); return yol;
}
function onizle(p) {
  if (!p) return el('div', { className: 'bos' }, 'Henüz medya yok'); const y = p.match(YT); if (y) return el('img', { src: `https://i.ytimg.com/vi/${y[1]}/hqdefault.jpg`, alt: 'YouTube videosu' });
  const u = yuklenen.get(p)?.url ?? (/^https?:/.test(p) ? p : KOK + p); return videoMu(p) ? el('video', { src: u, muted: true, controls: true, playsInline: true, preload: 'metadata' }) : el('img', { src: u, alt: '' });
}
let no = 0;
function medyaAlani(o, a) {
  const id = `m${++no}`, uyari = el('p', { className: 'uyari', role: 'status' }), goster = el('div', { className: 'onizleme' }), link = el('input', { id, type: 'text', placeholder: a.yalniz === 'foto' ? 'ya da fotoğraf bağlantısı' : a.yalniz === 'video' ? 'ya da video dosyası bağlantısı' : 'ya da YouTube bağlantısı yapıştırın' });
  const yenile = () => { goster.replaceChildren(onizle(o[a.k])); link.value = /^https?:/.test(o[a.k] || '') ? o[a.k] : ''; kaldir.hidden = !o[a.k]; iyi.hidden = !/^media\/.*\.(webp|png|jpe?g)$/i.test(o[a.k] || ''); geriAl.hidden = true; degisti(); };
  const al = async (f) => { if (!f) return; uyari.textContent = 'Hazırlanıyor…'; try { o[a.k] = await hazirla(f, a.yalniz); uyari.textContent = ''; yenile(); } catch (e) { uyari.textContent = e.message; } };
  const sec = el('input', { type: 'file', accept: a.yalniz === 'foto' ? 'image/*' : a.yalniz === 'video' ? 'video/*' : 'image/*,video/*', onchange: (e) => { al(e.target.files[0]); e.target.value = ''; } }), kaldir = el('button', { type: 'button', className: 'ikinci', onclick: () => { o[a.k] = ''; yenile(); } }, 'Kaldır');
  link.addEventListener('change', () => { const v = link.value.trim(); uyari.textContent = ''; if (v && !/^https:\/\//.test(v)) { uyari.textContent = 'Bağlantı https:// ile başlamalı.'; return; } if (v && a.yalniz && YT.test(v)) { uyari.textContent = 'Buraya YouTube bağlantısı konamaz.'; return; } if (v || /^https?:/.test(o[a.k] || '')) { o[a.k] = v; yenile(); } });
  const iyi = el('button', { type: 'button', className: 'ikinci', onclick: async () => { const p = o[a.k]; iyi.disabled = true; uyari.textContent = 'Fotoğraf iyileştiriliyor…'; try { const f = await (await fetch(yuklenen.get(p)?.url ?? KOK + p)).blob(), b = await createImageBitmap(f), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d', { willReadFrequently: true }).drawImage(b, 0, 0); (await import('./edit.js')).iyilestir(c); const y = await hazirla(new File([await new Promise((r) => c.toBlob(r, 'image/png'))], 'iyi-' + p.split('/').pop().replace(/^[a-z0-9]+-/, ''), { type: 'image/png' })); if (o[a.k] === p) { o[a.k] = y; yenile(); geriAl.hidden = false; geriAl.onclick = () => { o[a.k] = p; yenile(); geriAl.hidden = true; }; } uyari.textContent = ''; } catch { uyari.textContent = 'Fotoğraf iyileştirilemedi.'; } iyi.disabled = false; } }, 'Işığı ve rengi iyileştir'), geriAl = el('button', { type: 'button', className: 'ikinci', hidden: true }, 'İlk haline dön');
  const k = el('div', { className: 'medya', ondragover: (e) => { e.preventDefault(); k.classList.add('ustunde'); }, ondragleave: () => k.classList.remove('ustunde'), ondrop: (e) => { e.preventDefault(); k.classList.remove('ustunde'); al(e.dataTransfer.files[0]); } }, goster, el('div', { className: 'medya-arac' }, el('label', { className: 'dosya' }, 'Dosya seç', sec), kaldir, iyi, geriAl, link), uyari);
  yenile(); return el('div', { className: 'alan' }, el('label', { htmlFor: id }, a.ad), a.yardim && el('small', {}, a.yardim), k);
}
function alan(o, a) {
  if (a.t === 'medya') return medyaAlani(o, a); if (a.t === 'liste') return liste(o, a); const id = `a${++no}`;
  if (a.t === 'anahtar') return el('label', { className: 'anahtar' }, el('input', { type: 'checkbox', checked: !!o[a.k], onchange: (e) => { o[a.k] = e.target.checked; degisti(); } }), el('span', {}, a.ad));
  const yaz = (e) => { o[a.k] = e.target.value; if (a.k === 'whatsapp') { let r = o[a.k].replace(/\D/g, '').replace(/^00/, ''); if (/^0?5\d{9}$/.test(r)) r = '90' + r.replace(/^0/, ''); o[a.k] = r; } if (a.k === 'instagram') o[a.k] = o[a.k].trim().replace(/^@|^https?:\/\/(www\.)?instagram\.com\/|\/.*$/g, ''); if (a.k === 'tiktok') o[a.k] = o[a.k].trim().replace(/^@|^https?:\/\/(www\.)?tiktok\.com\/@?|[/?].*$/g, ''); if (a.k === 'youtube' || a.k === 'facebook') { const v = o[a.k].trim(); o[a.k] = !v || /^https:\/\//.test(v) ? v : 'https://' + v.replace(/^http:\/\//, ''); } if (a.k === 'dugmeLink' || a.k === 'indir' || a.k === 'link') o[a.k] = /^\s*(javascript|data|vbscript):/i.test(o[a.k]) ? '' : o[a.k].trim(); degisti(); };
  const g = a.t === 'uzun' ? el('textarea', { id, rows: a.satir || 3, value: o[a.k] ?? '', oninput: yaz }) : a.t === 'secim' ? el('select', { id, onchange: (e) => { yaz(e); a.sonra?.(); } }, a.sec.map(([v, ad]) => el('option', { value: v, selected: o[a.k] === v }, ad))) : el('input', { id, type: a.t === 'tarih' ? 'date' : 'text', value: o[a.k] ?? '', oninput: yaz, onchange: () => a.sonra?.() });
  return el('div', { className: 'alan' }, el('label', { htmlFor: id }, a.ad), a.yardim && el('small', {}, a.yardim), g);
}
function liste(o, a) {
  const kap = el('div', { className: 'liste' }), l = o[a.k], uyari = el('p', { className: 'uyari', role: 'status' });
  const bosOge = () => { const x = Object.fromEntries(a.alanlar.map((q) => [q.k, ''])); return a.kimlik ? { id: 'h' + Date.now().toString(36), ...x } : x; };
  const dok = (ac = -1) => { kap.replaceChildren(...l.map((x, i) => {
    const git = (y) => { [l[i], l[i + y]] = [l[i + y], l[i]]; dok(); degisti(); }, baslik = el('strong', {}, x[a.isim] || `${a.tek} ${i + 1}`);
    const kucuk = el('span', { className: 'kucuk' }, x.medya ? onizle(x.medya) : ''); kucuk.querySelector('video')?.removeAttribute('controls');
    const d = el('details', { open: i === ac }, el('summary', {}, kucuk, baslik), el('div', { className: 'oge' }, el('div', { className: 'sirala' }, el('button', { type: 'button', className: 'ikinci', disabled: !i, onclick: () => git(-1) }, 'Yukarı taşı'), el('button', { type: 'button', className: 'ikinci', disabled: i === l.length - 1, onclick: () => git(1) }, 'Aşağı taşı'), el('button', { type: 'button', className: 'ikinci sil', onclick: () => { if (confirm(`“${x[a.isim] || a.tek}” silinsin mi?`)) { l.splice(i, 1); dok(); degisti(); } } }, 'Sil')), a.alanlar.map((q) => alan(x, q)))); return d; }));
    if (!l.length) kap.append(el('p', { className: 'bos' }, 'Henüz bir şey eklenmedi.')); };
  dok(); const ekle = el('button', { type: 'button', onclick: () => { l.push(bosOge()); dok(l.length - 1); degisti(); } }, `${a.tek} ekle`);
  const toplu = a.toplu && el('label', { className: 'dosya' }, 'Çoklu fotoğraf ve video yükle', el('input', { type: 'file', multiple: true, accept: 'image/*,video/*', onchange: async (e) => { const f = [...e.target.files], h = []; e.target.value = ''; for (const [i, x] of f.entries()) { uyari.textContent = `Hazırlanıyor: ${i + 1} / ${f.length}`; try { l.push({ ...bosOge(), medya: await hazirla(x) }); } catch (q) { h.push(`${x.name}: ${q.message}`); } } uyari.textContent = h.join(' '); dok(); degisti(); } }));
  return el('div', { className: 'alan' }, el('h2', {}, a.ad), kap, el('div', { className: 'medya-arac' }, ekle, toplu), uyari);
}

// --- yazıları otomatik düzelt ---
function yaziDuzelt(hedefler, ciz) { // hedefler: [nesne, alanlar]
  const once = [], gez = (o, l) => { for (const a of l) { if (a.t === 'liste') o[a.k].forEach((x) => gez(x, a.alanlar)); else if ((a.t === 'metin' || a.t === 'uzun') && typeof o[a.k] === 'string' && !DUZ.has(a.k)) { const y = duzelt(o[a.k], a.k !== 'konu'); if (y !== o[a.k]) { once.push([o, a.k, o[a.k], y]); o[a.k] = y; } } } }; hedefler.forEach(([o, l]) => gez(o, l)); ciz();
  const s = $('#duzelt-sonuc'); if (!s) return; if (!once.length) return s.replaceChildren('Düzeltilecek bir şey bulunamadı.'); s.replaceChildren(el('p', {}, `${once.length} alan düzeltildi. Yayınlamadan önce bir göz atın.`), el('ul', {}, once.slice(0, 8).map(([, , e, y]) => el('li', {}, el('del', {}, e.length > 90 ? e.slice(0, 90) + '…' : e), ' ', el('ins', {}, y.length > 90 ? y.slice(0, 90) + '…' : y)))), el('button', { type: 'button', className: 'ikinci', onclick: () => { once.forEach(([o, k, e]) => (o[k] = e)); ciz(); } }, 'Düzeltmeleri geri al')); s.focus();
}
const DUZ = new Set(['whatsapp', 'telefon', 'eposta', 'instagram', 'tiktok', 'youtube', 'facebook', 'dugmeLink', 'link', 'indir', 'saat', 'isim']);
const duzeltAlani = (hedefler) => el('div', { className: 'duzelt' }, el('button', { type: 'button', className: 'ikinci', onclick: () => yaziDuzelt(hedefler(), ciz) }, 'Yazıları otomatik düzelt'), el('div', { id: 'duzelt-sonuc', role: 'status', tabIndex: -1 }));

// --- otomatik edit ---
const E = { dosyalar: [], tur: 'dugun', oran: 'dikey', sure: '15', isim: '', baslik: '', alt: '', yazilar: '', slogan: 'DJ, canlı müzik ve organizasyon', muzik: true, duzelt: true, sonuc: null, calisiyor: false, dur: false, no: 0 };
function yaziSec(sonraki) { const t = TURLER[E.tur]; E.no = sonraki ? E.no + 1 : 0; const i = E.no % t.baslik.length, y = E.no % t.yazilar.length; if (E.isim.trim()) { E.baslik = duzelt(E.isim); E.alt = E.tur === 'genel' ? t.alt[i] : t.ad.toLocaleLowerCase('tr').replace(/^dj/, 'DJ'); } else { E.baslik = t.baslik[i]; E.alt = t.alt[i]; } E.yazilar = [...t.yazilar.slice(y), ...t.yazilar.slice(0, y)].join('\n'); }
yaziSec();
function editEkrani() {
  const uyari = el('p', { className: 'uyari', role: 'status' }), kareler = el('div', { className: 'kareler' }), yazi = el('div'), cikti = el('div', { className: 'cikti' });
  const S = (k, ad, sec, sonra) => alan(E, { k, ad, t: 'secim', sec, sonra }), dok = () => { kareler.replaceChildren(...E.dosyalar.map((d, i) => { const git = (y) => { [E.dosyalar[i], E.dosyalar[i + y]] = [E.dosyalar[i + y], E.dosyalar[i]]; dok(); }; return el('figure', {}, d.video ? el('video', { src: d.url, muted: true, playsInline: true, preload: 'metadata' }) : el('img', { src: d.url, alt: '' }), el('figcaption', {}, `${i + 1}`), el('div', {}, el('button', { type: 'button', className: 'ikinci', disabled: !i, 'aria-label': `${i + 1}. kareyi öne al`, onclick: () => git(-1) }, 'Öne'), el('button', { type: 'button', className: 'ikinci', disabled: i === E.dosyalar.length - 1, 'aria-label': `${i + 1}. kareyi geri al`, onclick: () => git(1) }, 'Geri'), el('button', { type: 'button', className: 'ikinci sil', 'aria-label': `${i + 1}. kareyi çıkar`, onclick: () => { URL.revokeObjectURL(d.url); E.dosyalar.splice(i, 1); dok(); } }, 'Çıkar'))); })); yap.disabled = !E.dosyalar.length || E.calisiyor; };
  const ekle = (l) => { const kotu = []; for (const f of l) { const video = f.type.startsWith('video/') || videoMu(f.name); if (!video && !f.type.startsWith('image/')) { kotu.push(f.name); continue; } if (E.dosyalar.length >= 40) { kotu.push(f.name); continue; } E.dosyalar.push({ f, video, url: URL.createObjectURL(f) }); } uyari.textContent = kotu.length ? `Eklenemedi: ${kotu.join(', ')}. En fazla 40 fotoğraf ya da video ekleyebilirsiniz.` : ''; dok(); };
  const yazCiz = () => yazi.replaceChildren(...[['baslik', 'Açılış yazısı'], ['alt', 'Altındaki yazı'], ['yazilar', 'Aradaki yazılar', 'uzun', 'Her satır ayrı bir yazı olur.'], ['slogan', 'Kapanış yazısı']].map(([k, ad, t = 'metin', yardim]) => alan(E, { k, ad, t, yardim, satir: 7 })));
  const yap = el('button', { type: 'button', onclick: calis }, 'Editi yap'), dur = el('button', { type: 'button', className: 'ikinci', hidden: true, onclick: () => { E.dur = true; dur.disabled = true; } }, 'Durdur');
  async function calis() {
    E.calisiyor = true; E.dur = false; dur.disabled = false; yap.disabled = true; dur.hidden = false; form.inert = true; const c = el('canvas', { 'aria-label': 'Hazırlanan edit' }), cubuk = el('progress', { max: 1, value: 0 }), yaz = el('p', { role: 'status' }, 'Başlıyor…'); cikti.replaceChildren(c, cubuk, yaz); cikti.scrollIntoView({ block: 'nearest' });
    try {
      const { editYap } = await import('./edit.js'), muzik = E.muzik ? await (await fetch(KOK + 'media/reklam.mp3')).arrayBuffer() : null; if (E.sonuc) URL.revokeObjectURL(E.sonuc.url);
      const r = await editYap({ dosyalar: E.dosyalar.map((d) => d.f), oran: E.oran, sure: +E.sure, baslik: E.baslik.trim(), alt: E.alt.trim(), yazilar: E.yazilar.split('\n'), slogan: E.slogan.trim(), telefon: veri.iletisim.telefon, muzik, duzelt: E.duzelt, goster: c, ilerle: (o, m) => { cubuk.value = o; yaz.textContent = m; }, iptal: () => E.dur });
      E.sonuc = { blob: r.blob, url: URL.createObjectURL(r.blob), oran: E.oran, ad: [E.baslik, E.alt].filter(Boolean).join(' '), not: [r.eksik && `${r.eksik} dosya bu süreye sığmadı. Daha uzun bir süre seçebilirsiniz.`, E.muzik && !r.sesli && 'Bu tarayıcı müziği ekleyemedi. Chrome ya da Edge ile deneyin.'].filter(Boolean).join(' ') }; sonucCiz();
    } catch (e) { cikti.replaceChildren(el('p', { className: 'uyari', role: 'status' }, e.iptal || /açılamadı|tarayıcı/.test(e.message) ? e.message : 'Edit hazırlanamadı. Daha az dosyayla ya da Chrome ile yeniden deneyin.')); if (!e.iptal) console.error(e); }
    E.calisiyor = false; form.inert = false; dur.hidden = true; dok();
  }
  function sonucCiz() {
    const r = E.sonuc; if (!r) return; const bilgi = el('p', { role: 'status' }, r.not), dosya = `${adres(r.ad) || 'zafotek-edit'}-${r.oran}.mp4`; const koy = async (is) => { try { r.yol ??= await hazirla(new File([r.blob], dosya, { type: 'video/mp4' }), 'video'); is(r.yol); degisti(); } catch (e) { bilgi.textContent = e.message; } };
    const git = (b) => { bolum = b; ciz(); scrollTo(0, 0); }; cikti.replaceChildren(el('h2', {}, 'Editiniz hazır'), el('video', { src: r.url, controls: true, playsInline: true }), bilgi, el('div', { className: 'medya-arac' }, el('a', { className: 'dosya', href: r.url, download: dosya }, `İndir (${(r.blob.size / 1048576).toFixed(0)} MB)`), el('button', { type: 'button', className: 'ikinci', onclick: () => koy((y) => { veri.galeri.liste.unshift({ medya: y, aciklama: r.ad }); git('galeri'); }) }, 'Galeriye ekle'), el('button', { type: 'button', className: 'ikinci', onclick: () => koy((y) => { veri.filmler.liste.unshift({ medya: y, kapak: '', aciklama: r.ad, indir: '' }); git('filmler'); }) }, 'Videolara ekle'), el('button', { type: 'button', className: 'ikinci', onclick: () => koy((y) => { veri.reklam.medya = y; git('reklam'); }) }, 'Pop-up reklama koy')));
  }
  const yenile = (s) => { yaziSec(s); yazCiz(); }, form = el('div', {}, el('div', { className: 'medya', ondragover: (e) => e.preventDefault(), ondrop: (e) => { e.preventDefault(); ekle(e.dataTransfer.files); } }, kareler, el('label', { className: 'dosya' }, 'Fotoğraf ve video seç', el('input', { type: 'file', id: 'edit-dosya', multiple: true, accept: 'image/*,video/*', onchange: (e) => { ekle([...e.target.files]); e.target.value = ''; } })), uyari),
    el('div', { className: 'yanyana' }, S('tur', 'Etkinlik türü', Object.entries(TURLER).map(([k, t]) => [k, t.ad]), () => yenile()), alan(E, { k: 'isim', ad: 'İsim', t: 'metin', sonra: () => yenile() }), S('oran', 'Biçim', [['dikey', 'Dikey (Reels, TikTok)'], ['yatay', 'Yatay (YouTube, ekran)'], ['kare', 'Kare (gönderi)']]), S('sure', 'Süre', [['15', '15 saniye'], ['21', '21 saniye'], ['29', '29 saniye']])), yazi, el('button', { type: 'button', className: 'ikinci', onclick: () => yenile(true) }, 'Başka yazılar öner'), el('div', { className: 'secenek' }, alan(E, { k: 'muzik', ad: 'Müzik ekle', t: 'anahtar' }), alan(E, { k: 'duzelt', ad: 'Fotoğrafların ışığını ve rengini iyileştir', t: 'anahtar' })));
  yazCiz(); dok(); sonucCiz(); return [el('h1', {}, 'Otomatik edit'), el('p', {}, 'Fotoğraf ve videoları seçin. En hareketli anlar bulunur, müziğe göre kesilir, yazılar ve logolu kapanış eklenir. Siz siteye ekleyene kadar dosyalarınız bu cihazda kalır.'), form, el('div', { className: 'medya-arac' }, yap, dur), cikti];
}

// --- hazır filmler: müşteriye değil, paylaşmak isteyene ---
const FILMLER = [['media/zafotek-reklam-dikey.mp4', 'media/kapak-reklam.webp', 'Reklam filmi, dikey', 'Instagram Reels, TikTok ve YouTube Shorts için. 24 saniye.'], ['media/zafotek-intro-dikey.mp4', 'media/kapak-dikey.webp', 'Intro, dikey', 'Instagram hikâyeleri ve kendi videolarınızın başı için. 11 saniye.'], ['media/zafotek-intro-yatay.mp4', 'media/3b-logo.webp', 'Intro, yatay', 'YouTube ve bilgisayar için. 11 saniye.'], ['media/zafotek-intro-4k.mp4', 'media/3b-logo.webp', 'Intro, yatay 4K', 'Etkinlikteki perde ve LED ekran için. 11 saniye.']];
const filmEkrani = () => [el('h1', {}, 'Hazır filmler'), el('p', {}, 'Sosyal medyada ya da etkinlikte kullanmak için indirin. Bu bölüm sitede görünmez.'), ...FILMLER.map(([m, k, ad, yazi]) => el('section', { className: 'film' }, el('video', { src: KOK + m, poster: KOK + k, controls: true, playsInline: true, preload: 'none' }), el('div', {}, el('h2', {}, ad), el('p', {}, yazi), el('a', { className: 'dosya', href: KOK + m, download: m.split('/').pop() }, 'İndir'))))];

// --- geçmiş ---
function gecmisEkrani() {
  const l = el('div', { className: 'yazi-liste' }, el('p', { className: 'bos' }, 'Yükleniyor…')), bilgi = el('p', { className: 'uyari', role: 'status' }), bicim = new Intl.DateTimeFormat('tr', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  depo.gecmis().then((g) => l.replaceChildren(...g.map((c, i) => el('button', { type: 'button', className: 'ikinci', disabled: !i, onclick: async () => { if (dosyalar().length && !confirm('Kaydedilmemiş değişiklikler silinecek. Devam edilsin mi?')) return; bilgi.textContent = 'Eski hal açılıyor…'; try { const e = await depo.eski(c.sha); veri = tamamla(e.icerik); yazilar = sirala(e.yazilar); bolum = 'reklam'; ciz(); $('#durum').textContent = dosyalar().length ? 'Eski hal açıldı. Siteye dönmesi için Kaydet ve yayınla deyin.' : 'Bu hal şu ankiyle aynı.'; } catch (x) { bilgi.textContent = hataMetni(x); } } }, el('span', {}, el('strong', {}, bicim.format(new Date(c.tarih))), el('br'), i ? c.mesaj.replace(/^Panel: /, '') : 'Sitenin şu anki hali'))))).catch((e) => { l.replaceChildren(); bilgi.textContent = hataMetni(e); });
  return [el('h1', {}, 'Geçmiş'), el('p', {}, 'Bir şey bozulursa eski bir kayda dönün. Siz Kaydet ve yayınla diyene kadar site değişmez.'), l, bilgi];
}

// --- ekran ---
function blog() {
  const y = yazilar.find((x) => x.id === acikYazi);
  if (y) return [el('button', { type: 'button', className: 'ikinci', onclick: () => { acikYazi = null; ciz(); } }, 'Tüm yazılara dön'), el('h1', {}, y.baslik || 'Yeni yazı'), duzeltAlani(() => [[y, YAZI]]), YAZI.map((a) => alan(y, a)), el('button', { type: 'button', className: 'ikinci sil', onclick: () => { if (confirm(`“${y.baslik || 'Yeni yazı'}” silinsin mi?`)) { yazilar.splice(yazilar.indexOf(y), 1); acikYazi = null; ciz(); } } }, 'Yazıyı sil')];
  return [el('h1', {}, 'Blog'), el('p', {}, 'Düzenlemek istediğiniz yazıyı seçin.'), el('div', { className: 'yazi-liste' }, yazilar.map((x) => el('button', { type: 'button', className: 'ikinci', onclick: () => { acikYazi = x.id; ciz(); } }, x.baslik || 'Yeni yazı'))), el('button', { type: 'button', onclick: () => {
    const b = prompt('Yazının başlığı:'); if (!b?.trim()) return; const k = adres(b) || 'yazi'; let id = k, i = 2; while (yazilar.some((x) => x.id === id) || ilkYazilar.some((x) => x.id === id)) id = `${k}-${i++}`; const n = new Date();
    yazilar.unshift({ id, baslik: b.trim(), ozet: '', konu: '', medya: '', tarih: `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`, sira: 0, govde: '' }); acikYazi = id; ciz(); } }, 'Yeni yazı')];
}
const hazirReklam = () => el('div', { className: 'alan' }, el('label', { htmlFor: 'hazir' }, 'Hazır yazı'), el('small', {}, 'Seçince başlık ve metin dolar, sonra değiştirebilirsiniz.'), el('select', { id: 'hazir', onchange: (e) => { const r = REKLAMLAR[e.target.value]; if (!r) return; veri.reklam.baslik = r.baslik; veri.reklam.metin = r.metin; ciz(); } }, el('option', { value: '' }, 'Seçin'), REKLAMLAR.map((r, i) => el('option', { value: i }, r.ad))));
function reklamDene() { const r = veri.reklam, d = $('#deneme'); $('#deneme-ic').replaceChildren(...[r.medya && onizle(r.medya), el('div', { className: 'reklam-yazi' }, r.baslik && el('h2', {}, r.baslik), r.metin && el('p', {}, r.metin), r.dugmeYazi && r.dugmeLink && el('span', { className: 'dugme' }, r.dugmeYazi))].filter(Boolean)); d.showModal(); }
const menu = (a) => { $('#panel > nav').classList.toggle('acik', a); $('#menu').setAttribute('aria-expanded', String(a)); };
function ciz() {
  menu(false); $('#menu').textContent = BOLUMLER.find((s) => s.id === bolum).ad;
  $('#sekmeler').replaceChildren(...BOLUMLER.map((s) => el('button', { type: 'button', 'aria-current': s.id === bolum ? 'true' : null, onclick: () => { bolum = s.id; acikYazi = null; ciz(); scrollTo(0, 0); } }, s.ad)));
  const s = SEMA.find((x) => x.id === bolum); $('#icerik').replaceChildren(...(s ? [el('h1', {}, s.ad), s.aciklama && el('p', {}, s.aciklama), duzeltAlani(() => [[veri[s.id], s.alanlar]]), s.id === 'reklam' && hazirReklam(), ...s.alanlar.map((a) => alan(veri[s.id], a)), s.id === 'reklam' && el('button', { type: 'button', className: 'ikinci', onclick: reklamDene }, 'Nasıl göründüğüne bak')] : OZEL.find((o) => o.id === bolum).ekran()).flat().filter(Boolean)); degisti();
}
$('#giris').addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target); gir(String(f.get('anahtar')).trim(), !!f.get('hatirla')); });
$('#menu').addEventListener('click', () => menu($('#menu').getAttribute('aria-expanded') !== 'true')); $('#yayinla').addEventListener('click', yayinla); $('#deneme-kapat').addEventListener('click', () => $('#deneme').close()); $('#deneme').addEventListener('close', () => $('#deneme-ic').replaceChildren());
$('#cikis').addEventListener('click', () => { if (dosyalar().length && !confirm('Kaydedilmemiş değişiklikler silinecek. Çıkılsın mı?')) return; cikisYap(); veri = null; location.reload(); });
if (saklanan()) gir(saklanan());
