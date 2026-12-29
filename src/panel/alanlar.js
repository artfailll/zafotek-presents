// Panel formlarının parçaları: medya seçme, metin alanları, listeler ve yazı düzeltme.
import { el } from '../lib/el.js';
import { adres } from './depo.js';
import { P } from './durum.js';
import { duzelt } from './hazir.js';

export const YT = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/;
export const videoMu = (p) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(p);
const EN_BUYUK = 45 * 1024 * 1024;

// --- medya ---
const b64 = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(new Error('Dosya okunamadı.')); r.readAsDataURL(f); });
const oynuyorMu = async (f) => { const url = URL.createObjectURL(f), v = document.createElement('video'); v.muted = true; const olur = await new Promise((ok) => { v.onloadeddata = () => ok(v.videoWidth > 0); v.onerror = () => ok(false); setTimeout(() => ok(v.readyState >= 2 && v.videoWidth > 0), 12000); v.src = url; }); URL.revokeObjectURL(url); return olur; };
/** Dosyayı siteye uygun hale getirir ve yayınlanmak üzere bekletir. @returns {Promise<string>} sitedeki yolu */
export async function hazirla(f, yalniz) {
  const vid = f.type.startsWith('video/') || videoMu(f.name), foto = f.type.startsWith('image/');
  if (!vid && !foto) throw new Error('Yalnızca fotoğraf ya da video yükleyebilirsiniz.');
  if (yalniz === 'video' && !vid) throw new Error('Buraya yalnızca video konabilir.');
  if (yalniz === 'foto' && !foto) throw new Error('Buraya yalnızca fotoğraf konabilir.');
  let blob = f, uz = (f.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (vid) {
    if (f.size > EN_BUYUK) throw new Error(`Bu video ${Math.round(f.size / 1048576)} MB. En fazla 45 MB yüklenebilir. Daha uzun videoyu YouTube’a koyup bağlantısını yapıştırın.`);
    if (!(await oynuyorMu(f))) throw new Error('Tarayıcı bu videoyu oynatamıyor. MP4 (H.264) olarak kaydedip yeniden deneyin.');
    if (uz === 'mov' || uz === 'm4v') uz = 'mp4';
  } else if (uz !== 'gif' && uz !== 'svg') { // fotoğrafı küçült: en uzun kenar 2200 piksel
    let b; try { b = await createImageBitmap(f); } catch { throw new Error('Bu fotoğraf açılamadı. JPG ya da PNG olarak kaydedip yeniden deneyin.'); }
    const o = Math.min(1, 2200 / Math.max(b.width, b.height)), c = el('canvas', { width: Math.round(b.width * o), height: Math.round(b.height * o) });
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close();
    const yap = (tur) => new Promise((r) => c.toBlob(r, tur, 0.86)); blob = await yap('image/webp'); uz = 'webp';
    // Safari webp yazamaz, yerine çok büyük PNG verir: fotoğrafı beyaz zemine alıp JPEG yap
    if (blob.type !== 'image/webp') { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); blob = await yap('image/jpeg'); uz = 'jpg'; }
  } else if (f.size > EN_BUYUK) throw new Error('Dosya çok büyük.');
  const yol = `media/yukleme/${Date.now().toString(36)}-${adres(f.name.replace(/\.[^.]+$/, '')) || 'medya'}.${uz}`;
  P.yuklenen.set(yol, { b64: await b64(blob), url: URL.createObjectURL(blob) }); return yol;
}
export const medyaAdresi = (p) => P.yuklenen.get(p)?.url ?? (/^https?:/.test(p) ? p : P.kok + p);
export function onizle(p, kucuk = false) {
  if (!p) return el('div', { className: 'bos' }, kucuk ? '' : 'Henüz medya yok');
  const y = p.match(YT); if (y) return el('img', { src: `https://i.ytimg.com/vi/${y[1]}/hqdefault.jpg`, alt: 'YouTube videosu', loading: 'lazy' });
  return videoMu(p) ? el('video', { src: medyaAdresi(p) + (kucuk ? '#t=0.5' : ''), muted: true, controls: !kucuk, playsInline: true, preload: 'metadata' }) : el('img', { src: medyaAdresi(p), alt: '', loading: kucuk ? 'lazy' : 'eager' });
}
/** Ortada açılan pencere. icerik(kapat) içindekileri döndürür. */
export function pencere(baslik, icerik, kapaninca = () => {}) {
  const d = el('dialog', { className: 'pencere', 'aria-label': baslik, onclose: () => { d.remove(); kapaninca(); } }), kapat = () => d.close();
  d.append(el('div', { className: 'pencere-bas' }, el('h2', {}, baslik), el('button', { type: 'button', className: 'ikinci', onclick: kapat }, 'Kapat')), ...[icerik(kapat)].flat().filter(Boolean));
  document.body.append(d); d.showModal(); return d;
}
/** Sitede zaten olan bir fotoğrafı ya da videoyu seçtirir. */
const siteden = (yalniz) => new Promise((ok) => {
  let secilen = ''; const hepsi = [...new Set([...JSON.stringify([P.veri, P.yazilar]).matchAll(/"(media\/[^"\\]+\.(?:webp|png|jpe?g|mp4|webm))"/g)].map((m) => m[1]))].filter((p) => !yalniz || (yalniz === 'video') === videoMu(p));
  pencere('Siteden seç', (kapat) => el('div', { className: 'kareler' }, hepsi.map((p) => el('button', { type: 'button', className: 'kare', 'aria-label': p.split('/').pop(), onclick: () => { secilen = p; kapat(); } }, onizle(p, true)))), () => ok(secilen));
});

let no = 0;
function medyaAlani(o, a) {
  const id = `m${++no}`, uyari = el('p', { className: 'uyari', role: 'status' }), goster = el('div', { className: 'onizleme' });
  const link = el('input', { id, type: 'text', placeholder: a.yalniz === 'foto' ? 'ya da fotoğraf bağlantısı' : a.yalniz === 'video' ? 'ya da video dosyası bağlantısı' : 'ya da YouTube bağlantısı yapıştırın' });
  const yenile = () => { goster.replaceChildren(onizle(o[a.k])); link.value = /^https?:/.test(o[a.k] || '') ? o[a.k] : ''; kaldir.hidden = !o[a.k]; iyi.hidden = !/^media\/.*\.(webp|png|jpe?g)$/i.test(o[a.k] || ''); geriAl.hidden = true; P.degisti(); };
  const al = async (f) => { if (!f) return; uyari.textContent = 'Hazırlanıyor…'; try { o[a.k] = await hazirla(f, a.yalniz); uyari.textContent = ''; yenile(); } catch (e) { uyari.textContent = e.message; } };
  const sec = el('input', { type: 'file', accept: a.yalniz === 'foto' ? 'image/*' : a.yalniz === 'video' ? 'video/*' : 'image/*,video/*', onchange: (e) => { al(e.target.files[0]); e.target.value = ''; } });
  const kaldir = el('button', { type: 'button', className: 'ikinci', onclick: () => { o[a.k] = ''; yenile(); } }, 'Kaldır'), geriAl = el('button', { type: 'button', className: 'ikinci', hidden: true }, 'İlk haline dön');
  const secD = el('button', { type: 'button', className: 'ikinci', onclick: async () => { const y = await siteden(a.yalniz); if (y) { o[a.k] = y; uyari.textContent = ''; yenile(); } } }, 'Siteden seç');
  link.addEventListener('change', () => {
    const v = link.value.trim(); uyari.textContent = '';
    if (v && !/^https:\/\//.test(v)) { uyari.textContent = 'Bağlantı https:// ile başlamalı.'; return; }
    if (v && a.yalniz && YT.test(v)) { uyari.textContent = 'Buraya YouTube bağlantısı konamaz.'; return; }
    if (v || /^https?:/.test(o[a.k] || '')) { o[a.k] = v; yenile(); }
  });
  const iyi = el('button', { type: 'button', className: 'ikinci', onclick: async () => {
    const p = o[a.k]; iyi.disabled = true; uyari.textContent = 'Fotoğraf iyileştiriliyor…';
    try {
      const b = await createImageBitmap(await (await fetch(medyaAdresi(p))).blob()), c = el('canvas', { width: b.width, height: b.height }); c.getContext('2d', { willReadFrequently: true }).drawImage(b, 0, 0);
      (await import('../edit/foto.js')).iyilestir(c);
      const y = await hazirla(new File([await new Promise((r) => c.toBlob(r, 'image/png'))], 'iyi-' + p.split('/').pop().replace(/^[a-z0-9]+-/, ''), { type: 'image/png' }));
      if (o[a.k] === p) { o[a.k] = y; yenile(); geriAl.hidden = false; geriAl.onclick = () => { o[a.k] = p; yenile(); }; } uyari.textContent = '';
    } catch { uyari.textContent = 'Fotoğraf iyileştirilemedi.'; } iyi.disabled = false;
  } }, 'Işığı ve rengi iyileştir');
  const k = el('div', { className: 'medya', ondragover: (e) => { e.preventDefault(); k.classList.add('ustunde'); }, ondragleave: () => k.classList.remove('ustunde'), ondrop: (e) => { e.preventDefault(); k.classList.remove('ustunde'); al(e.dataTransfer.files[0]); } },
    goster, el('div', { className: 'medya-arac' }, el('label', { className: 'dosya' }, 'Dosya seç', sec), secD, kaldir, iyi, geriAl, link), uyari);
  yenile(); return el('div', { className: 'alan' }, el('label', { htmlFor: id }, a.ad), a.yardim && el('small', {}, a.yardim), k);
}

// --- metin, seçim, tarih, anahtar ---
const TEMIZ = {
  whatsapp: (v) => { let r = v.replace(/\D/g, '').replace(/^00/, ''); if (/^0?5\d{9}$/.test(r)) r = '90' + r.replace(/^0/, ''); return r; },
  instagram: (v) => v.trim().replace(/^@|^https?:\/\/(www\.)?instagram\.com\/|\/.*$/g, ''),
  tiktok: (v) => v.trim().replace(/^@|^https?:\/\/(www\.)?tiktok\.com\/@?|[/?].*$/g, ''),
  youtube: (v) => hesap(v), facebook: (v) => hesap(v), dugmeLink: (v) => baglanti(v), indir: (v) => baglanti(v), link: (v) => baglanti(v),
};
const hesap = (v) => { v = v.trim(); return !v || /^https:\/\//.test(v) ? v : 'https://' + v.replace(/^http:\/\//, ''); };
const baglanti = (v) => (/^\s*(javascript|data|vbscript):/i.test(v) ? '' : v.trim());
export function alan(o, a) {
  if (a.t === 'medya') return medyaAlani(o, a); if (a.t === 'liste') return liste(o, a); const id = `a${++no}`;
  if (a.t === 'anahtar') return el('label', { className: 'anahtar' }, el('input', { type: 'checkbox', checked: !!o[a.k], onchange: (e) => { o[a.k] = e.target.checked; P.degisti(); a.sonra?.(); } }), el('span', {}, a.ad, a.yardim && el('small', {}, a.yardim)));
  const yaz = (e) => { o[a.k] = TEMIZ[a.k]?.(e.target.value) ?? e.target.value; P.degisti(); };
  const g = a.t === 'uzun' ? el('textarea', { id, rows: a.satir || 3, value: o[a.k] ?? '', oninput: yaz })
    : a.t === 'secim' ? el('select', { id, onchange: (e) => { yaz(e); a.sonra?.(); } }, a.sec.map(([v, ad]) => el('option', { value: v, selected: (o[a.k] ?? '') === v }, ad)))
      : el('input', { id, type: a.t === 'tarih' ? 'date' : 'text', value: o[a.k] ?? '', oninput: yaz, onchange: () => a.sonra?.() });
  return el('div', { className: 'alan' }, el('label', { htmlFor: id }, a.ad), a.yardim && el('small', {}, a.yardim), g);
}
export const bosOge = (a) => ({ ...(a.kimlik ? { id: 'h' + Date.now().toString(36) } : {}), ...Object.fromEntries(a.alanlar.map((q) => [q.k, q.vars ?? (q.t === 'anahtar' ? false : '')])) });
/** Birden çok dosyayı sırayla hazırlar; olmayanların nedenini uyarıya yazar. */
export async function topluHazirla(dosyalar, uyari) {
  const l = [], h = []; for (const [i, x] of dosyalar.entries()) { uyari.textContent = `Hazırlanıyor: ${i + 1} / ${dosyalar.length}`; try { l.push(await hazirla(x)); } catch (q) { h.push(`${x.name}: ${q.message}`); } } uyari.textContent = h.join(' '); return l;
}
function liste(o, a) {
  const kap = el('div', { className: 'liste' }), l = o[a.k];
  const dok = (ac = -1) => {
    kap.replaceChildren(...l.map((x, i) => {
      const git = (y) => { [l[i], l[i + y]] = [l[i + y], l[i]]; dok(); P.degisti(); }, ic = el('div', { className: 'oge' });
      const doldur = () => { if (!ic.childElementCount) ic.append(el('div', { className: 'sirala' }, el('button', { type: 'button', className: 'ikinci', disabled: !i, onclick: () => git(-1) }, 'Yukarı taşı'), el('button', { type: 'button', className: 'ikinci', disabled: i === l.length - 1, onclick: () => git(1) }, 'Aşağı taşı'), el('button', { type: 'button', className: 'ikinci sil', onclick: () => { if (confirm(`“${x[a.isim] || a.tek}” silinsin mi?`)) { l.splice(i, 1); dok(); P.degisti(); } } }, 'Sil')), ...a.alanlar.map((q) => alan(x, q))); };
      const d = el('details', { open: i === ac, ontoggle: () => d.open && doldur() }, el('summary', {}, a.alanlar.some((q) => q.t === 'medya') && el('span', { className: 'kucuk' }, x.medya ? onizle(x.medya, true) : ''), el('strong', {}, x[a.isim] || `${a.tek} ${i + 1}`)), ic); if (i === ac) doldur(); return d;
    }));
    if (!l.length) kap.append(el('p', { className: 'bos' }, 'Henüz bir şey eklenmedi.'));
  };
  dok(); return el('div', { className: 'alan' }, el('h2', {}, a.ad), a.yardim && el('p', {}, a.yardim), kap, el('div', { className: 'medya-arac' }, el('button', { type: 'button', onclick: () => { l.push(bosOge(a)); dok(l.length - 1); P.degisti(); } }, `${a.tek} ekle`)));
}

// --- yazıları otomatik düzelt ---
const DUZ = new Set(['whatsapp', 'telefon', 'eposta', 'instagram', 'tiktok', 'youtube', 'facebook', 'dugmeLink', 'link', 'indir', 'saat', 'isim']);
function yaziDuzelt(hedefler) { // hedefler: [nesne, alanlar]
  const once = [], gez = (o, l) => { for (const a of l) { if (a.t === 'liste') o[a.k].forEach((x) => gez(x, a.alanlar)); else if ((a.t === 'metin' || a.t === 'uzun') && typeof o[a.k] === 'string' && !DUZ.has(a.k)) { const y = duzelt(o[a.k], a.k !== 'konu'); if (y !== o[a.k]) { once.push([o, a.k, o[a.k], y]); o[a.k] = y; } } } };
  hedefler.forEach(([o, l]) => gez(o, l)); P.ciz(); const s = document.getElementById('duzelt-sonuc'), kis = (m) => (m.length > 90 ? m.slice(0, 90) + '…' : m); if (!s) return; if (!once.length) return s.replaceChildren('Düzeltilecek bir şey bulunamadı.');
  s.replaceChildren(el('p', {}, `${once.length} alan düzeltildi. Yayınlamadan önce bir göz atın.`), el('ul', {}, once.slice(0, 8).map(([, , e, y]) => el('li', {}, el('del', {}, kis(e)), ' ', el('ins', {}, kis(y))))), el('button', { type: 'button', className: 'ikinci', onclick: () => { once.forEach(([o, k, e]) => (o[k] = e)); P.ciz(); } }, 'Düzeltmeleri geri al')); s.focus();
}
export const duzeltAlani = (hedefler) => el('div', { className: 'duzelt' }, el('button', { type: 'button', className: 'ikinci', onclick: () => yaziDuzelt(hedefler()) }, 'Yazıları otomatik düzelt'), el('div', { id: 'duzelt-sonuc', role: 'status', tabIndex: -1 }));
