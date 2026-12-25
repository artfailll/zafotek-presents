// Video hazırlama arayüzü. Hem sitedeki /video/ sayfası hem yönetim paneli kullanır. Ağır motor (motor.js) ilk dosyada yüklenir.
import { el } from '../lib/el.js';
import { HIZLAR, RENKLER, STILLER, stilBul } from './stiller.js';
import { BOYUT, SURELER, uygunSure } from './plan.js';
import { ETKINLIKLER, oner, tarihYazisi } from './metinler.js';
import { PARCALAR, sarkiAc } from './muzik.js';

const motor = () => import('./motor.js'), EN_COK = 80;
export const yeniDurum = (ek = {}) => { const d = { ogeler: [], tur: 'dugun', isim: '', tarih: '', no: 0, yaziVar: true, elle: false, stil: 'romantik', stilElle: false, renk: '', hiz: '', muzik: '', sarki: null, oran: 'dikey', sure: 'oto', kalite: navigator.deviceMemory && navigator.deviceMemory < 4 ? 'hizli' : 'yuksek', duzelt: true, akilli: true, kapanis: 'isim', slogan: 'DJ, canlı müzik ve organizasyon', telefon: '', kose: false, sonuc: null, ...ek }; Object.assign(d, oner(d)); if (!ek.stil) d.stil = ETKINLIKLER[d.tur].stil; return d; };

/**
 * @param {HTMLElement} kap
 * @param {{ kok: string, durum: object, panel?: boolean, ornekler?: { url: string, kategori: string, oran: number }[], ornekVideo?: string, sonuc?: (r: object) => (Node | string)[] }} s
 *   kok: site kökü. ornekler: "Örneklerle dene" düğmesinin fotoğrafları. ornekVideo: fotoğraf seçilmeden önce dönen film. sonuc: video hazır olunca eklenecek düğmeler
 */
export function editKur(kap, { kok, durum: E, panel = false, ornekler = [], ornekVideo = '', sonuc = () => [] }) {
  let oynayan = null, is = null, dinle = null, zaman = 0; const kimlik = 'e' + Math.random().toString(36).slice(2, 7);
  const uyari = el('p', { className: 'ed-uyari', role: 'alert' }), kareler = el('ul', { className: 'ed-kareler' }), tuvalKap = el('div', { className: 'ed-ekran' }), ekran = el('canvas', { 'aria-label': 'Videonun önizlemesi', role: 'img', onclick: () => oynaD.click() }), cubuk = el('progress', { max: 1, value: 0, hidden: true, 'aria-label': 'İlerleme' }), bilgi = el('p', { className: 'ed-bilgi', role: 'status' }), sonucKap = el('div', { className: 'ed-sonuc' });
  const ETK = Object.entries(ETKINLIKLER).filter(([, t]) => panel || !t.panel), stil = () => stilBul(E.stil), muzikSec = () => E.muzik || ETKINLIKLER[E.tur].muzik || stil().muzik, hizi = () => E.hiz || stil().hiz, suresi = () => (E.sure === 'oto' ? uygunSure(E.ogeler.length || 1, hizi()) : +E.sure), adSn = () => `${suresi()} saniye`;
  const hata = (m) => { uyari.textContent = m; };

  // --- küçük yapı taşları ---
  const kutu = (no, ad, ...c) => el('section', { className: 'ed-kutu' }, el('h2', {}, no && el('b', { 'aria-hidden': 'true' }, String(no)), ad), ...c);
  const secenekler = (k, ad, l, { cizim, sonra, sinif = 'ed-sec' } = {}) => el('fieldset', { className: sinif }, el('legend', {}, ad), ...l.map(([v, yazi]) => el('label', {}, el('input', { type: 'radio', name: `${kimlik}-${k}`, value: v, checked: E[k] === v, onchange: () => { E[k] = v; sonra?.(v); degisti(); } }), cizim?.(v), el('span', {}, yazi))));
  const metin = (k, ad, oz = {}, sonra) => { const g = el(oz.rows ? 'textarea' : 'input', { value: E[k], oninput: () => { E[k] = g.value; sonra?.(); degisti(); }, ...oz }); return [el('label', {}, ad, g), g]; };
  const anahtar = (k, ad, sonra) => el('label', { className: 'ed-anahtar' }, el('input', { type: 'checkbox', checked: E[k], onchange: (e) => { E[k] = e.target.checked; sonra?.(); degisti(); } }), el('span', {}, ad));

  // --- 1. fotoğraflar ---
  function kareCiz() {
    kareler.replaceChildren(...E.ogeler.map((o, i) => { const git = (y) => { [E.ogeler[i], E.ogeler[i + y]] = [E.ogeler[i + y], E.ogeler[i]]; kareCiz(); degisti(); }; return el('li', {}, o.kucuk, o.video && el('span', { className: 'ed-tur' }, 'Video'), el('div', {}, el('button', { type: 'button', disabled: !i, 'aria-label': `${i + 1}. kareyi öne al`, onclick: () => git(-1) }, '‹'), el('button', { type: 'button', 'aria-label': `${i + 1}. kareyi çıkar`, onclick: () => { E.ogeler.splice(i, 1); if (!E.ogeler.some((x) => x.f === o.f)) motor().then((m) => m.unut(o.f)); kareCiz(); degisti(); } }, '×'), el('button', { type: 'button', disabled: i === E.ogeler.length - 1, 'aria-label': `${i + 1}. kareyi sona al`, onclick: () => git(1) }, '›'))); }));
    bosNot.hidden = ornekDugme.hidden = !!E.ogeler.length; doluNot.hidden = !E.ogeler.length; doluNot.firstChild.textContent = `${E.ogeler.length} kare eklendi. İlk kare açılışta görünür.`;
  }
  async function ekle(dosyalar) {
    const l = [...dosyalar].filter((f) => /^(image|video)\//.test(f.type) || /\.(jpe?g|png|webp|heic|mp4|mov|webm|m4v)$/i.test(f.name)), kotu = []; if (!l.length) return hata('Yalnızca fotoğraf ve video ekleyebilirsiniz.'); hata(''); const { incele } = await motor(), yer = EN_COK - E.ogeler.length; dosyaSec.disabled = true;
    for (const [i, f] of l.slice(0, yer).entries()) { bilgi.textContent = `Fotoğraflar açılıyor: ${i + 1} / ${Math.min(l.length, yer)}`; try { E.ogeler.push(await incele(f)); } catch (e) { if (!e.beklenen) console.error(e); kotu.push(f.name); } if (i % 6 === 5) kareCiz(); }
    dosyaSec.disabled = false; bilgi.textContent = ''; hata([kotu.length && `Açılamadı: ${kotu.slice(0, 4).join(', ')}${kotu.length > 4 ? ` ve ${kotu.length - 4} dosya daha` : ''}. JPG, PNG ya da MP4 olarak kaydedip yeniden deneyin.`, l.length > yer && `En fazla ${EN_COK} kare eklenebilir, ${l.length - yer} dosya alınmadı.`].filter(Boolean).join(' ')); kareCiz(); degisti();
  }
  async function ornekle() {
    // türe uygun fotoğraflar; ekranın yönüne uyanlar öne alınır
    const uyar = (o) => (E.oran === 'dikey' ? o.oran < 1 : E.oran === 'yatay' ? o.oran > 1.2 : true), uygun = ETKINLIKLER[E.tur].kareler, grup = (k) => { const g = ornekler.filter((o) => o.kategori === k); return [...g.filter(uyar), ...g.filter((o) => !uyar(o))]; }, [ilk, ...diger] = uygun, l = [...new Set([...grup(ilk).slice(0, 6), ...diger.flatMap((k) => grup(k).slice(0, diger.length > 2 ? 2 : 3)), ...ornekler])].slice(0, 12); ornekDugme.disabled = true; bilgi.textContent = 'Örnek fotoğraflar getiriliyor…';
    try { await ekle(await Promise.all(l.map(async ({ url }) => { const y = await fetch(url); if (!y.ok) throw new Error(url); const b = await y.blob(); return new File([b], url.split('/').pop(), { type: b.type || 'image/webp' }); }))); } catch (e) { console.error(e); hata('Örnek fotoğraflar getirilemedi. İnternet bağlantınızı kontrol edin.'); } bilgi.textContent = ''; ornekDugme.disabled = false;
  }
  const dosyaSec = el('input', { type: 'file', multiple: true, accept: 'image/*,video/*', id: `${kimlik}-dosya`, onchange: (e) => { ekle(e.target.files); e.target.value = ''; } }), ornekDugme = el('button', { type: 'button', className: 'ed-ince', onclick: ornekle }, 'Örnek fotoğraflarla dene'), bosNot = el('p', {}, 'En iyi sonuç için 8 ile 30 arasında kare seçin. Dosyalarınız cihazınızdan çıkmaz.');
  const doluNot = el('p', { className: 'ed-dolu' }, el('span', {}, ''), el('button', { type: 'button', className: 'ed-yazi', onclick: () => { const l = E.ogeler; E.ogeler = []; motor().then((m) => l.forEach((o) => m.unut(o.f))); kareCiz(); degisti(); } }, 'Hepsini çıkar'));
  const birak = el('div', { className: 'ed-birak', ondragover: (e) => { e.preventDefault(); birak.classList.add('ustunde'); }, ondragleave: () => birak.classList.remove('ustunde'), ondrop: (e) => { e.preventDefault(); birak.classList.remove('ustunde'); ekle(e.dataTransfer.files); } }, kareler, el('div', { className: 'ed-dugmeler' }, el('label', { className: 'ed-dugme' }, 'Fotoğraf ve video seç', dosyaSec), ornekler.length > 3 && ornekDugme), bosNot, doluNot, uyari);

  // --- 2. stil ---
  const kartlar = new Map(STILLER.map((s) => [s.id, el('canvas', { 'aria-hidden': 'true' })])), stilKap = secenekler('stil', 'Stil', STILLER.map((s) => [s.id, s.ad]), { cizim: (id) => [el('img', { src: `${kok}media/stil/${id}.webp`, alt: '', loading: 'lazy', width: 240, height: 360 }), kartlar.get(id)], sonra: () => { E.stilElle = true; }, sinif: 'ed-stiller' });
  const renkKap = el('fieldset', { className: 'ed-renkler' }, el('legend', {}, 'Renk'), ...[['', 'Stilin rengi'], ...Object.entries(RENKLER).map(([k, r]) => [k, r.ad])].map(([v, ad]) => el('label', { title: ad }, el('input', { type: 'radio', name: `${kimlik}-renk`, value: v, checked: E.renk === v, onchange: () => { E.renk = v; degisti(); } }), el('span', { style: v ? `background:${RENKLER[v].v}` : '' }, el('i', {}, ad)))));

  // --- 3. yazılar ---
  const [isimAlan, isimG] = metin('isim', 'İsimler ya da başlık', { autocomplete: 'off', maxLength: 40 }, () => onerYaz()), [tarihAlan] = metin('tarih', 'Tarih', { type: 'date' }, () => onerYaz()), [baslikAlan, baslikG] = metin('baslik', 'Açılış yazısı', { maxLength: 40 }, () => { E.elle = true; }), [altAlan, altG] = metin('alt', 'Altındaki yazı', { maxLength: 50 }, () => { E.elle = true; }), [araAlan, araG] = metin('yazilar', 'Aradaki yazılar (her satır ayrı)', { rows: 7 }, () => { E.elle = true; });
  function onerYaz(zorla) { if (E.elle && !zorla) { if (E.isim.trim()) baslikG.value = E.baslik = E.isim.trim(); const t = tarihYazisi(E.tarih); if (t) altG.value = E.alt = t; return; } Object.assign(E, oner(E)); E.elle = false; baslikG.value = E.baslik; altG.value = E.alt; araG.value = E.yazilar; }
  const turSec = () => { isimG.placeholder = ETKINLIKLER[E.tur].ornek && `Örneğin ${ETKINLIKLER[E.tur].ornek}`; };
  const yaziIc = el('div', { className: 'ed-yazilar' }, el('div', { className: 'ed-iki' }, isimAlan, tarihAlan), el('details', {}, el('summary', {}, 'Yazıları kendim değiştireyim'), el('div', { className: 'ed-iki' }, baslikAlan, altAlan), araAlan, el('button', { type: 'button', className: 'ed-ince', onclick: () => { E.no++; onerYaz(true); degisti(); } }, 'Başka yazılar öner')));
  const yaziGor = () => { yaziIc.hidden = !E.yaziVar; };

  // --- 4. müzik ---
  const sarkiNot = el('p', { className: 'ed-not', role: 'status' }), sarkiSec = el('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.wav', onchange: async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; sarkiNot.textContent = 'Şarkının vuruşları bulunuyor…'; try { E.sarki = await sarkiAc(f); E.muzik = 'sarki'; sarkiYaz(); } catch (x) { if (!x.beklenen) console.error(x); sarkiNot.textContent = x.beklenen ? x.message : 'Bu şarkı açılamadı. MP3 ya da M4A bir dosya seçin.'; } muzikIsaret(); degisti(); } });
  const sarkiYaz = () => { sarkiNot.textContent = E.sarki ? `${E.sarki.ad}: dakikada ${Math.round(E.sarki.bpm)} vuruş. Kareler vuruşlara göre değişecek. Telifli şarkılar Instagram ve YouTube’da sessize alınabilir.` : ''; };
  const sus = () => { const ov = tuvalKap.querySelector('.ed-ornek video'); if (ov && !ov.muted) tuvalKap.querySelector('.ed-ornek button').click(); dinle?.ses.pause(); if (dinle) { dinle.b.setAttribute('aria-pressed', 'false'); clearTimeout(dinle.t); } dinle = null; };
  const dinlet = (p) => { const b = el('button', { type: 'button', className: 'ed-dinle', 'aria-pressed': 'false', 'aria-label': `${p.ad} müziğini dinle`, onclick: () => { const ayni = dinle?.b === b; sus(); if (ayni) return; durdur(); const ses = new Audio(kok + p.dosya); ses.currentTime = p.dongu[0]; ses.volume = 0.8; ses.play().catch(() => sus()); b.setAttribute('aria-pressed', 'true'); dinle = { ses, b, t: setTimeout(sus, 9500) }; } }); return b; };
  const muzikSatir = (v, ad, ek) => el('div', {}, el('label', {}, el('input', { type: 'radio', name: `${kimlik}-muzik`, value: v, onchange: () => { E.muzik = v; if (v === 'sarki' && !E.sarki) sarkiSec.click(); degisti(); } }), el('span', {}, ad)), ek);
  const muzikKap = el('fieldset', { className: 'ed-muzik' }, el('legend', {}, 'Müzik'), ...PARCALAR.map((p) => muzikSatir(p.id, p.ad, dinlet(p))), muzikSatir('sarki', 'Kendi şarkım', el('label', { className: 'ed-ince' }, 'Şarkı seç', sarkiSec)), muzikSatir('yok', 'Müziksiz'));
  const muzikIsaret = () => { const m = muzikSec(); muzikKap.querySelectorAll('input[type=radio]').forEach((x) => (x.checked = x.value === m)); };

  // --- 5. biçim ve ayrıntılar ---
  const bicim = secenekler('oran', 'Nerede paylaşacaksınız?', [['dikey', 'Hikâye ve Reels'], ['kare', 'Gönderi'], ['yatay', 'YouTube ve ekran']]), sureKap = secenekler('sure', 'Süre', [['oto', 'Otomatik'], ...SURELER.map((s) => [String(s), `${s} sn`])]), hizKap = secenekler('hiz', 'Karelerin hızı', [['', 'Stile göre'], ...Object.entries(HIZLAR)]);
  const [sloganAlan] = metin('slogan', 'Kapanış yazısı', { maxLength: 60 }), [telAlan] = metin('telefon', 'Kapanıştaki telefon', { maxLength: 20 });
  const ayrinti = el('details', { className: 'ed-kutu ed-ayrinti' }, el('summary', {}, 'Diğer ayarlar'), renkKap, hizKap, secenekler('kalite', 'Kalite', [['yuksek', 'Yüksek (1080p)'], ['hizli', 'Hızlı (720p)']]), anahtar('duzelt', 'Fotoğrafların ışığını ve rengini iyileştir'), anahtar('akilli', 'Yer yetmezse bulanık ve benzer kareleri ele'), panel && secenekler('kapanis', 'Kapanış', [['marka', 'Büyük Zafotek logosu ve telefon'], ['isim', 'İsim ve tarih']]), panel && el('div', { className: 'ed-iki' }, sloganAlan, telAlan), panel && anahtar('kose', 'Köşede Zafotek logosu dursun'));

  // --- önizleme ve kayıt ---
  const oynaD = el('button', { type: 'button', className: 'ed-dugme ed-beyaz', onclick: () => (oynayan || is === 'onizle' ? durdur() : onizle()) }, 'Önizle'), yapD = el('button', { type: 'button', className: 'ed-dugme', onclick: () => (is === 'kayit' ? (iptal = true) : yap()) }, 'Videoyu hazırla'); let iptal = false;
  const ayar = () => ({ ogeler: E.ogeler, oran: E.oran, sure: suresi(), stil: E.stil, renk: E.renk, hiz: E.hiz, yaziVar: E.yaziVar, baslik: E.baslik.trim(), alt: E.alt.trim(), yazilar: E.yazilar.split('\n'), kapanis: E.kapanis, isim: E.yaziVar ? E.isim.trim() || E.baslik.trim() : '', kapanisAlt: E.yaziVar ? tarihYazisi(E.tarih) || E.alt.trim() : '', slogan: E.slogan.trim(), telefon: E.telefon.trim(), tarih: E.tarih ? E.tarih.slice(2).split('-').reverse().join(' ') : '', kose: E.kose, muzik: muzikSec() === 'sarki' ? E.sarki ?? stil().muzik : muzikSec(), duzelt: E.duzelt, akilli: E.akilli });
  const gorunum = () => { const c = is === 'kayit'; oynaD.textContent = oynayan || is === 'onizle' ? 'Durdur' : 'Önizle'; oynaD.hidden = c; yapD.textContent = c ? 'Durdur' : 'Videoyu hazırla'; form.inert = c; kap.classList.toggle('ed-calisiyor', c); };
  function durdur() { iptal = true; oynayan?.dur(); oynayan = null; if (is === 'onizle') is = null; cubuk.hidden = is !== 'kayit'; gorunum(); }
  const bosMu = () => { if (E.ogeler.length) return false; hata('Önce fotoğraf seçin ya da örneklerle deneyin.'); birak.scrollIntoView({ block: 'center', behavior: 'smooth' }); dosyaSec.focus({ preventScroll: true }); return true; };
  const sonucKaldir = () => { if (E.sonuc) { URL.revokeObjectURL(E.sonuc.url); E.sonuc = null; } sonucKap.replaceChildren(); ekran.hidden = false; };
  async function onizle() {
    if (bosMu()) return; sus(); durdur(); sonucKaldir(); is = 'onizle'; iptal = false; gorunum(); bilgi.textContent = 'Önizleme hazırlanıyor…'; cubuk.hidden = false; cubuk.value = 0; tuvalKap.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); const benim = ++zaman, eski = () => iptal || benim !== zaman;
    try { const m = await motor(), s = await m.kur(ayar(), { kok, hedef: ekran, olcek: 0.5, ilerle: (o) => { cubuk.value = o; }, iptal: eski }); if (eski()) return s.kapat(); is = null; bilgi.textContent = elenenYaz(s); oynayan = m.oynat(s, { zaman: (t) => { cubuk.value = t / s.sure; }, bitti: () => { if (benim !== zaman) return; oynayan = null; cubuk.hidden = true; gorunum(); } }); }
    catch (e) { if (!e.iptal) { console.error(e); hata(e.beklenen ? e.message : 'Önizleme açılamadı. Sayfayı yenileyip yeniden deneyin.'); } if (benim === zaman) { is = null; bilgi.textContent = ''; cubuk.hidden = true; } } if (benim === zaman) gorunum();
  }
  const elenenYaz = (s) => { const n = E.ogeler.length, kul = new Set(s.plan.flatMap((p) => p.sira)).size; if (kul >= n) return `${Math.round(s.sure)} saniye, ${n} kare.`; return `${n} kareden ${E.akilli ? `en net ${kul} tanesi` : `ilk ${kul} tanesi`} kullanıldı.${suresi() < SURELER.at(-1) ? ' Daha fazlası için süreyi uzatın.' : ''}`; };
  const kalanYaz = (o, sn) => `Video hazırlanıyor: %${Math.round(o * 100)}${sn ? (sn > 90 ? `, yaklaşık ${Math.round(sn / 60)} dakika kaldı` : `, yaklaşık ${Math.max(1, sn)} saniye kaldı`) : ''}`;
  async function yap() {
    if (bosMu()) return; sus(); durdur(); sonucKaldir(); hata(''); is = 'kayit'; iptal = false; zaman++; gorunum(); cubuk.hidden = false; cubuk.value = 0; bilgi.textContent = 'Fotoğraflar hazırlanıyor…'; tuvalKap.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    try {
      const m = await motor(), a = ayar(), s = await m.kur(a, { kok, hedef: ekran, olcek: E.kalite === 'hizli' ? 2 / 3 : 1, ilerle: (o) => { cubuk.value = o * 0.08; }, iptal: () => iptal }), not = elenenYaz(s), { blob, sesli } = await m.kaydet(s, { ilerle: (o, sn) => { cubuk.value = 0.08 + 0.92 * o; bilgi.textContent = kalanYaz(o, sn); }, iptal: () => iptal });
      E.sonuc = { blob, url: URL.createObjectURL(blob), oran: a.oran, ad: [a.baslik, a.alt].filter(Boolean).join(' ') || 'Zafotek video', not: not + (a.muzik !== 'yok' && !sesli ? ' Bu tarayıcı müziği ekleyemedi, Chrome ya da Edge ile deneyin.' : '') }; bilgi.textContent = ''; sonucCiz(true);
    } catch (e) { if (e.iptal) bilgi.textContent = 'Durduruldu.'; else { console.error(e); bilgi.textContent = ''; hata(e.beklenen ? e.message : 'Video hazırlanamadı. Daha az kareyle ya da 720p kalitede yeniden deneyin.'); } }
    is = null; cubuk.hidden = true; gorunum(); if (!E.sonuc) durgun();
  }
  function sonucCiz(odak) {
    const r = E.sonuc; if (!r) return; const ad = (r.ad.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (h) => 'cgiosu'['çğıöşü'.indexOf(h)]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'zafotek-video').slice(0, 50) + `-${r.oran}.mp4`, dosya = new File([r.blob], ad, { type: 'video/mp4' }), baslik = el('h3', { tabIndex: -1 }, 'Videonuz hazır'); ekran.hidden = true; let paylas = null; try { if (navigator.canShare?.({ files: [dosya] })) paylas = el('button', { type: 'button', className: 'ed-dugme ed-beyaz', onclick: () => navigator.share({ files: [dosya] }).catch(() => {}) }, 'Paylaş'); } catch {}
    sonucKap.replaceChildren(baslik, el('video', { src: r.url, controls: true, playsInline: true, loop: true }), el('p', { className: 'ed-bilgi' }, r.not), el('div', { className: 'ed-dugmeler' }, el('a', { className: 'ed-dugme', href: r.url, download: ad }, `İndir (${Math.max(1, Math.round(r.blob.size / 1048576))} MB)`), paylas), ...sonuc({ ...r, dosya, dosyaAdi: ad })); if (odak) baslik.focus({ preventScroll: true });
  }
  const yan = el('div', { className: 'ed-yan' }, tuvalKap, el('div', { className: 'ed-alt' }, cubuk, bilgi, el('div', { className: 'ed-dugmeler ed-ana' }, oynaD, yapD)), sonucKap); tuvalKap.append(ekran); if (ornekVideo) tuvalKap.append(el('div', { className: 'ed-ornek' }, el('video', { src: ornekVideo, poster: ornekVideo.replace(/\.mp4$/, '.webp'), muted: true, loop: true, playsInline: true, autoplay: !matchMedia('(prefers-reduced-motion: reduce)').matches, preload: 'metadata', 'aria-label': 'Hazırlanmış bir örnek video' }), el('b', {}, 'Örnek'), el('button', { type: 'button', onclick: (e) => { const v = e.target.parentNode.querySelector('video'); v.muted = !v.muted; if (!v.muted) { sus(); v.currentTime = 0; v.play().catch(() => {}); } e.target.textContent = v.muted ? 'Sesi aç' : 'Sesi kapat'; } }, 'Sesi aç')));

  // --- görüntüyü güncel tut ---
  let sayac = 0;
  async function durgun() { // önizleme oynamıyorken seçilen stilin tek karesi
    const [W, H] = BOYUT[E.oran]; tuvalKap.dataset.oran = E.oran; if (is || oynayan || E.sonuc) return; const benim = ++sayac; ekran.width = W / 2; ekran.height = H / 2; const ilk = E.ogeler[0];
    tuvalKap.classList.toggle('bos', !ilk); const ov = tuvalKap.querySelector('video'); if (ov) { if (ilk) { ov.muted = true; ov.nextSibling.nextSibling.textContent = 'Sesi aç'; ov.pause(); } else if (ov.autoplay) ov.play().catch(() => {}); } if (!ilk) return; const m = await motor(); await m.fontlar(); if (benim !== sayac || is || oynayan) return; const [u, a] = E.yaziVar ? [E.baslik, E.alt] : ['', '']; m.stilKaresi(ekran, stil(), m.renkSec(E), ilk, u, a);
    for (const [i, s] of STILLER.entries()) { const c = kartlar.get(s.id), kw = E.oran === 'yatay' ? 288 : 240; c.width = kw; c.height = kw * (E.oran === 'yatay' ? 9 / 16 : E.oran === 'kare' ? 1 : 1.5); m.stilKaresi(c, s, RENKLER[s.id === E.stil && E.renk ? E.renk : s.renk], E.ogeler[i % Math.min(E.ogeler.length, 3)], u, a); if (i % 3 === 2) { await new Promise((r) => setTimeout(r)); if (benim !== sayac) return; } }
  }
  let bekle = 0; function degisti() { if (is === 'kayit') return; if (oynayan || is) durdur(); if (E.sonuc) sonucKaldir(); bilgi.textContent = E.ogeler.length ? `${adSn()}, ${E.ogeler.length} kare.` : ''; stilKap.classList.toggle('bos', !E.ogeler.length); muzikIsaret(); clearTimeout(bekle); bekle = setTimeout(durgun, 120); }
  const turKap = secenekler('tur', 'Ne kutluyorsunuz?', ETK.map(([k, t]) => [k, t.ad]), { sonra: (k) => { turSec(); onerYaz(); if (!E.stilElle) { E.stil = ETKINLIKLER[k].stil; stilKap.querySelectorAll('input').forEach((x) => (x.checked = x.value === E.stil)); } } });
  const form = el('div', { className: 'ed-ayar' }, kutu(1, 'Fotoğraflarınızı seçin', birak), kutu(2, 'Etkinliği ve stili seçin', turKap, stilKap), kutu(3, 'Yazıları ekleyin', anahtar('yaziVar', 'Videoda yazı olsun', yaziGor), yaziIc), kutu(4, 'Müzik ve boyut', muzikKap, sarkiNot, bicim, sureKap), ayrinti);
  kap.classList.add('ed'); kap.replaceChildren(form, yan); turSec(); yaziGor(); sarkiYaz(); kareCiz(); muzikIsaret(); stilKap.classList.toggle('bos', !E.ogeler.length); gorunum(); durgun(); sonucCiz(); if (E.ogeler.length && !E.sonuc) bilgi.textContent = `${adSn()}, ${E.ogeler.length} kare.`;
  if (typeof VideoEncoder === 'undefined') bilgi.textContent = 'Bu tarayıcı video kaydedemiyor. Güncel bir Chrome, Edge ya da Safari ile açın.';
  /** Ekrandan ayrılırken çağrılır: sesi ve önizlemeyi durdurur, çalışan kaydı iptal eder. */
  return { kapat() { sus(); durdur(); } };
}
