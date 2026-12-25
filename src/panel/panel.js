// Yönetim paneli: giriş, değişiklik takibi, yayınlama ve menü. Ekranlar ekranlar.js'te, form alanları alanlar.js'te.
import { el } from '../lib/el.js';
import { duzenTamamla } from '../lib/duzen.js';
import { Depo, tarayiciIstegi, yaziYaz, ICERIK, BLOG, DEPO } from './depo.js';
import { P } from './durum.js';
import { GRUPLAR, SEMA } from './sema.js';
import { alan, duzeltAlani } from './alanlar.js';
import * as EK from './ekranlar.js';

const $ = (s) => document.querySelector(s), kopya = (x) => JSON.parse(JSON.stringify(x));
let ilk = null, yayinda = false;

// --- giriş ---
const hataMetni = (e) => e.durum === 401 ? 'Anahtar geçersiz ya da süresi dolmuş. Yeni bir anahtar oluşturun.' : e.durum === 403 || e.durum === 404 ? 'Bu anahtarın siteye yazma izni yok. Anahtarı oluştururken zafotek-presents deposunu ve Contents: Read and write iznini seçin.' : e instanceof TypeError ? 'GitHub’a ulaşılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.' : e.message;
const saklanan = () => { try { return localStorage.getItem('zafotek-anahtar') || sessionStorage.getItem('zafotek-anahtar'); } catch { return null; } };
function cikisYap() { try { localStorage.removeItem('zafotek-anahtar'); sessionStorage.removeItem('zafotek-anahtar'); } catch {} }
async function gir(anahtar, hatirla) {
  const d = $('#giris-durum'), b = $('#giris button'); d.textContent = 'Bağlanıyor…'; b.disabled = true;
  try {
    P.depo = new Depo(tarayiciIstegi(anahtar)); if (!(await P.depo.yetki())) throw Object.assign(new Error(), { durum: 403 }); await yukle();
    if (hatirla != null) { sessionStorage.setItem('zafotek-anahtar', anahtar); if (hatirla) localStorage.setItem('zafotek-anahtar', anahtar); }
    $('#giris').hidden = true; $('#panel').hidden = false; d.textContent = ''; ciz();
  } catch (e) { if (!e.durum && !(e instanceof TypeError && /fetch|network/i.test(e.message))) console.error(e); d.textContent = hataMetni(e); if (e.durum === 401) cikisYap(); } finally { b.disabled = false; }
}
const sirala = (l) => l.sort((a, b) => b.tarih.localeCompare(a.tarih) || a.sira - b.sira);
/** Eski bir kayıtta olmayan bölüm ve alanları varsayılan değerleriyle ekler. */
function tamamla(veri) {
  for (const s of SEMA) { veri[s.id] ??= {}; for (const a of s.alanlar) { if (a.t === 'liste') veri[s.id][a.k] ??= []; else if (a.vars != null) veri[s.id][a.k] ??= a.vars; } }
  veri.musaitlik.dolu ??= []; veri.duzen = { ...veri.duzen, liste: duzenTamamla(veri.duzen?.liste) }; return veri;
}
async function yukle() { const o = await P.depo.oku(); P.veri = tamamla(o.icerik); ilk = kopya(P.veri); P.yazilar = sirala(o.yazilar); P.ilkYazilar = kopya(P.yazilar); P.yuklenen.clear(); }

// --- değişiklik takibi ve yayın ---
function dosyalar() {
  const l = []; if (JSON.stringify(P.veri) !== JSON.stringify(ilk)) l.push({ yol: ICERIK, metin: JSON.stringify(P.veri, null, 2) + '\n', ad: 'site içeriği' });
  for (const y of P.yazilar) { const e = P.ilkYazilar.find((x) => x.id === y.id); if (!e || JSON.stringify(e) !== JSON.stringify(y)) l.push({ yol: `${BLOG}/${y.id}.md`, metin: yaziYaz(y), ad: `blog: ${y.baslik}` }); }
  for (const e of P.ilkYazilar) if (!P.yazilar.some((y) => y.id === e.id)) l.push({ yol: `${BLOG}/${e.id}.md`, sil: true, ad: `silinen yazı: ${e.baslik}` });
  const hepsi = JSON.stringify([P.veri, P.yazilar]); for (const [yol, f] of P.yuklenen) if (hepsi.includes(yol)) l.unshift({ yol: 'public/' + yol, b64: f.b64, ad: 'medya' }); return l;
}
P.degisti = () => { const n = dosyalar().length; $('#yayinla').disabled = !n || yayinda; if (!yayinda) $('#durum').textContent = n ? 'Kaydedilmemiş değişiklik var.' : 'Her şey kayıtlı.'; };
addEventListener('beforeunload', (e) => { if (P.veri && dosyalar().length) e.preventDefault(); });
async function yayinla() {
  const l = dosyalar(), bos = P.yazilar.find((y) => !y.baslik.trim() || !/^\d{4}-\d\d-\d\d$/.test(y.tarih)), durum = $('#durum');
  if (bos) { P.bolum = 'blog'; P.acikYazi = bos.id; ciz(); durum.textContent = 'Blog yazısının başlığı ve tarihi boş olamaz.'; return; }
  yayinda = true; $('#yayinla').disabled = true; $('#icerik').inert = true;
  try {
    const sha = await P.depo.kaydet(l.map(({ ad, ...d }) => d), `Panel: ${[...new Set(l.map((x) => x.ad))].join(', ').slice(0, 180)}`, (n, t) => { durum.textContent = `Yükleniyor: ${n} / ${t}`; });
    ilk = kopya(P.veri); P.ilkYazilar = kopya(P.yazilar); $('#icerik').inert = false; bekle(sha);
  } catch (e) { $('#icerik').inert = false; yayinda = false; $('#yayinla').disabled = false; durum.textContent = e.cakisma ? 'Site bu arada başka bir yerden değiştirilmiş. Metinlerinizi kopyalayıp sayfayı yenileyin.' : hataMetni(e); }
}
async function bekle(sha) {
  const d = $('#durum'), t0 = Date.now(); d.textContent = 'Kaydedildi. Site yenileniyor, bir iki dakika sürer.'; yayinda = false; $('#yayinla').disabled = !dosyalar().length; bekle.son = sha;
  while (Date.now() - t0 < 6 * 60e3) { await new Promise((r) => setTimeout(r, 5000)); if (bekle.son !== sha) return; try { const s = await (await fetch(`${P.kok}surum.json?t=${Date.now()}`, { cache: 'no-store' })).json(); if (s.commit === sha) { d.replaceChildren('Yayında. ', el('a', { href: P.kok, target: '_blank' }, 'Siteyi aç')); return; } } catch {} }
  d.replaceChildren('Kaydedildi, ama yayına çıktığı doğrulanamadı. ', el('a', { href: `https://github.com/${DEPO}/actions`, target: '_blank', rel: 'noopener' }, 'Yayın durumuna bak'));
}

// --- geçmiş ---
function gecmisEkrani() {
  const l = el('div', { className: 'yazi-liste' }, el('p', { className: 'bos' }, 'Yükleniyor…')), bilgi = el('p', { className: 'uyari', role: 'status' }), bicim = new Intl.DateTimeFormat('tr', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const don = async (c) => {
    if (dosyalar().length && !confirm('Kaydedilmemiş değişiklikler silinecek. Devam edilsin mi?')) return; bilgi.textContent = 'Eski hal açılıyor…';
    try { const e = await P.depo.eski(c.sha); P.veri = tamamla(e.icerik); P.yazilar = sirala(e.yazilar); P.git('genel'); $('#durum').textContent = dosyalar().length ? 'Eski hal açıldı. Siteye dönmesi için Kaydet ve yayınla deyin.' : 'Bu hal şu ankiyle aynı.'; } catch (x) { bilgi.textContent = hataMetni(x); }
  };
  P.depo.gecmis().then((g) => l.replaceChildren(...g.map((c, i) => el('button', { type: 'button', className: 'ikinci', disabled: !i, onclick: () => don(c) }, el('span', {}, el('strong', {}, bicim.format(new Date(c.tarih))), el('br'), i ? c.mesaj.replace(/^Panel: /, '') : 'Sitenin şu anki hali'))))).catch((e) => { l.replaceChildren(); bilgi.textContent = hataMetni(e); });
  return [el('h1', {}, 'Geçmiş'), el('p', {}, 'Bir şey bozulursa eski bir kayda dönün. Siz Kaydet ve yayınla diyene kadar site değişmez.'), l, bilgi];
}

// --- menü ve ekran ---
const OZEL = { genel: ['Genel bakış', EK.genelEkrani], galeri: ['Galeri', EK.galeriEkrani], musaitlik: ['Dolu günler', EK.musaitlikEkrani], duzen: ['Ana sayfa düzeni', EK.duzenEkrani], edit: ['Otomatik edit', EK.editEkrani], blog: ['Blog', EK.blogEkrani], hazir: ['Hazır filmler', EK.filmEkrani], gecmis: ['Geçmiş', gecmisEkrani] };
const adi = (id) => OZEL[id]?.[0] ?? SEMA.find((s) => s.id === id).ad, menu = (a) => { $('#panel > nav').classList.toggle('acik', a); $('#menu').setAttribute('aria-expanded', String(a)); };
function formEkrani(s) {
  const o = P.veri[s.id], reklam = s.id === 'reklam';
  return [el('h1', {}, s.ad), s.aciklama && el('p', {}, s.aciklama), duzeltAlani(() => [[o, s.alanlar]]), reklam && EK.hazirReklam(), ...s.alanlar.map((a) => alan(o, a)), reklam && el('button', { type: 'button', className: 'ikinci', onclick: EK.reklamDene }, 'Nasıl göründüğüne bak')];
}
function ciz() {
  P.ayril?.(); P.ayril = null; menu(false); $('#menu').textContent = adi(P.bolum);
  $('#sekmeler').replaceChildren(...GRUPLAR.flatMap(([grup, l]) => [grup && el('h2', {}, grup), ...l.map((id) => el('button', { type: 'button', 'aria-current': id === P.bolum ? 'true' : null, onclick: () => P.git(id) }, adi(id)))]).filter(Boolean));
  $('#icerik').replaceChildren(...(OZEL[P.bolum] ? OZEL[P.bolum][1]() : formEkrani(SEMA.find((s) => s.id === P.bolum))).flat().filter(Boolean)); $('#icerik').classList.toggle('genis', P.bolum === 'edit'); P.degisti();
}
P.ciz = ciz;

$('#giris').addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target); gir(String(f.get('anahtar')).trim(), !!f.get('hatirla')); });
$('#menu').addEventListener('click', () => menu($('#menu').getAttribute('aria-expanded') !== 'true')); $('#yayinla').addEventListener('click', yayinla);
$('#deneme-kapat').addEventListener('click', () => $('#deneme').close()); $('#deneme').addEventListener('close', () => $('#deneme-ic').replaceChildren());
$('#cikis').addEventListener('click', () => { if (dosyalar().length && !confirm('Kaydedilmemiş değişiklikler silinecek. Çıkılsın mı?')) return; cikisYap(); P.veri = null; location.reload(); });
if (saklanan()) gir(saklanan());
