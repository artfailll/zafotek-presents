// Panelin kendine özel ekranları. Yalnızca form olan bölümler sema.js'ten çizilir.
import { el } from '../lib/el.js';
import { ayTakvimi, bugun, uzunTarih } from '../lib/ay.js';
import { ANA_BOLUMLER } from '../lib/duzen.js';
import { KATEGORILER } from '../lib/kategoriler.js';
import { P } from './durum.js';
import { YAZI, SEMA } from './sema.js';
import { REKLAMLAR } from './hazir.js';
import { adres } from './depo.js';
import { alan, bosOge, duzeltAlani, hazirla, onizle, pencere, topluHazirla, YT } from './alanlar.js';

const dugme = (ad, onclick, sinif) => el('button', { type: 'button', className: sinif, onclick }, ad);
const sema = (id) => SEMA.find((s) => s.id === id);
const formAlanlari = (id) => sema(id).alanlar.filter((a) => a.t !== 'liste').map((a) => alan(P.veri[id], a));

// --- genel bakış: ne eksik, ne açık ---
function eksikler() {
  const v = P.veri, ornek = v.galeri.liste.filter((g) => g.ornek).length, l = v.galeri.liste.length;
  return [
    ornek > 0 && ['Galeride örnek fotoğraflar duruyor', `${ornek === l ? `${l} karenin hepsi örnek.` : `${l} karenin ${ornek} tanesi örnek.`} Kendi etkinlik fotoğraflarınızı ekleyin, sonra örnekleri tek tuşla kaldırın.`, 'galeri', 'Galeriyi aç'],
    !l && ['Galeri boş', 'Fotoğraf ekleyene kadar galeri sitede görünmez.', 'galeri', 'Fotoğraf ekle'],
    v.musaitlik.acik && !v.musaitlik.dolu.some((g) => g >= bugun()) && ['Dolu günler işaretli değil', 'Takvimde bütün günler seçilebiliyor. Dolu günlerinizi işaretleyin.', 'musaitlik', 'Günleri işaretle'],
    !v.yorumlar.liste.length && ['Müşteri yorumu yok', 'İzin veren gerçek müşterilerinizin yorumlarını ekleyin. Ekleyene kadar bölüm görünmez.', 'yorumlar', 'Yorum ekle'],
    !v.filmler.liste.length && ['Etkinlik videosu yok', 'Çektiğiniz videoları ya da otomatik editle hazırladıklarınızı ekleyin.', 'filmler', 'Video ekle'],
    !v.iletisim.instagram && ['Instagram hesabı yazılmamış', 'Kullanıcı adınızı yazınca sitenin altında bağlantısı çıkar.', 'iletisim', 'Hesabı yaz'],
    !v.iletisim.telefon && ['Telefon yazılmamış', 'Ziyaretçiler sizi arayamıyor.', 'iletisim', 'Telefonu yaz'],
  ].filter(Boolean);
}
export function genelEkrani() {
  const l = eksikler(), v = P.veri, git = (b) => () => P.git(b);
  const kisayol = [['Fotoğraf ekle', 'galeri'], ['Dolu gün işaretle', 'musaitlik'], ['Otomatik edit yap', 'edit'], ['Reklam hazırla', 'reklam'], ['Blog yazısı yaz', 'blog'], ['Eski bir hale dön', 'gecmis']];
  return [
    el('h1', {}, 'Genel bakış'), el('p', {}, 'Değişiklikler siz “Kaydet ve yayınla” diyene kadar sitede görünmez.'),
    el('div', { className: 'kisayol' }, kisayol.map(([ad, b]) => dugme(ad, git(b), 'ikinci'))),
    el('h2', {}, l.length ? 'Tamamlanacaklar' : 'Eksik bir şey yok'),
    l.length > 0 && el('ul', { className: 'isler' }, l.map(([ad, yazi, b, d]) => el('li', {}, el('div', {}, el('strong', {}, ad), el('p', {}, yazi)), dugme(d, git(b), 'ikinci')))),
    el('h2', {}, 'Açık olanlar'),
    ...[[v.intro, 'Intro girişte oynasın'], [v.reklam, 'Pop-up reklam'], [v.duyuru, 'Duyuru şeridi'], [v.musaitlik, 'Ana sayfada tarih takvimi'], [v.video, 'Müşteri video sayfası']].map(([o, ad]) => alan(o, { k: 'acik', ad, t: 'anahtar' })),
  ];
}

// --- galeri ---
let suz = '';
export function galeriEkrani() {
  const s = sema('galeri'), L = s.alanlar.find((a) => a.t === 'liste'), l = P.veri.galeri.liste, uyari = el('p', { className: 'uyari', role: 'status' }), kap = el('div', { className: 'kareler' }), cipler = el('div', { className: 'cipler', role: 'group', 'aria-label': 'Kategoriye göre göster' }), ornekKap = el('div');
  const uyan = (g) => !suz || (suz === 'yok' ? !g.kategori : g.kategori === suz), say = (k) => l.filter((g) => (k === 'yok' ? !g.kategori : g.kategori === k)).length;
  let suruklenen = null;
  const tasi = (g, yer) => { l.splice(l.indexOf(g), 1); l.splice(yer, 0, g); dok(); P.degisti(); };
  function dok() {
    const c = [['', `Hepsi (${l.length})`], ...KATEGORILER.filter((k) => say(k.id)).map((k) => [k.id, `${k.ad} (${say(k.id)})`]), ...(say('yok') ? [['yok', `Kategorisiz (${say('yok')})`]] : [])]; if (!c.some(([k]) => k === suz)) suz = '';
    cipler.replaceChildren(...c.map(([k, ad]) => el('button', { type: 'button', className: 'ikinci', 'aria-pressed': String(k === suz), onclick: () => { suz = k; dok(); } }, ad)));
    const ornek = l.filter((g) => g.ornek).length;
    ornekKap.replaceChildren(...(ornek ? [el('div', { className: 'bilgi' }, el('p', {}, `${ornek} örnek fotoğraf var. Sitede “Fotoğraflar örnek amaçlıdır” notu bu yüzden çıkıyor.`), dugme('Örnek fotoğrafları kaldır', () => { if (confirm(`${ornek} örnek fotoğraf galeriden kaldırılsın mı? Kendi eklediklerinize dokunulmaz.`)) { l.splice(0, l.length, ...l.filter((g) => !g.ornek)); dok(); P.degisti(); } }, 'ikinci sil'))] : []));
    const g = l.filter(uyan); kap.replaceChildren(...g.map((x) => {
      const b = el('button', { type: 'button', className: 'kare', draggable: true, onclick: () => ac(x), 'aria-label': `${x.aciklama || 'Kare'}, düzenle`, ondragstart: () => { suruklenen = x; }, ondragover: (e) => { if (suruklenen) { e.preventDefault(); b.classList.add('ustunde'); } }, ondragleave: () => b.classList.remove('ustunde'), ondrop: (e) => { e.preventDefault(); if (suruklenen && suruklenen !== x) tasi(suruklenen, l.indexOf(x)); suruklenen = null; } }, onizle(x.medya, true), el('span', {}, x.aciklama || 'Açıklama yok')); return b;
    }), ...(g.length ? [] : [el('p', { className: 'bos' }, 'Henüz kare eklenmedi.')]));
  }
  const ac = (x) => pencere(x.aciklama || 'Kare', (kapat) => [
    ...L.alanlar.map((a) => alan(x, a)),
    el('div', { className: 'medya-arac' }, dugme('En başa al', () => { kapat(); tasi(x, 0); }, 'ikinci'), dugme('Bir öne al', () => tasi(x, Math.max(0, l.indexOf(x) - 1)), 'ikinci'), dugme('Bir geriye al', () => tasi(x, Math.min(l.length - 1, l.indexOf(x) + 1)), 'ikinci'), dugme('Sil', () => { if (confirm(`“${x.aciklama || 'Kare'}” silinsin mi?`)) { l.splice(l.indexOf(x), 1); kapat(); P.degisti(); } }, 'ikinci sil')),
  ], () => { l.splice(0, l.length, ...l.filter((g) => g.medya)); dok(); P.degisti(); });
  const yeni = (medya) => ({ ...bosOge(L), medya, kategori: KATEGORILER.some((k) => k.id === suz) ? suz : '' });
  const ekle = async (f) => { const y = await topluHazirla([...f], uyari); l.unshift(...y.map(yeni)); dok(); P.degisti(); };
  const link = el('input', { type: 'text', placeholder: 'ya da YouTube bağlantısı yapıştırın', 'aria-label': 'YouTube bağlantısı', onchange: () => { const v = link.value.trim(); if (!v) return; if (!YT.test(v)) { uyari.textContent = 'Bu bir YouTube bağlantısı değil.'; return; } uyari.textContent = ''; link.value = ''; l.unshift(yeni(v)); dok(); P.degisti(); } });
  dok();
  return [el('h1', {}, s.ad), el('p', {}, s.aciklama), ornekKap, el('p', {}, 'Düzenlemek için kareye basın. Sırasını bilgisayarda sürükleyerek, telefonda karenin içindeki düğmelerle değiştirin. Bir kategori seçiliyken eklediğiniz kareler o kategoriye girer.'),
    el('div', { className: 'medya', ondragover: (e) => { if (!suruklenen) e.preventDefault(); }, ondrop: (e) => { if (suruklenen) return; e.preventDefault(); ekle(e.dataTransfer.files); } }, el('div', { className: 'medya-arac' }, el('label', { className: 'dosya dolu' }, 'Fotoğraf ve video ekle', el('input', { type: 'file', multiple: true, accept: 'image/*,video/*', onchange: (e) => { const f = [...e.target.files]; e.target.value = ''; ekle(f); } })), link), uyari), cipler, kap, el('h2', {}, 'Bölümün yazıları'), duzeltAlani(() => [[P.veri.galeri, s.alanlar]]), ...formAlanlari('galeri')];
}

// --- dolu günler ---
export function musaitlikEkrani() {
  const s = sema('musaitlik'), o = P.veri.musaitlik, kap = el('div'), l = el('ul', { className: 'gunler' });
  const degis = (g) => { o.dolu = o.dolu.includes(g) ? o.dolu.filter((x) => x !== g) : [...o.dolu, g].sort(); o.dolu = o.dolu.filter((x) => x >= bugun()); t.yenile({ dolu: o.dolu }); kap.querySelector(`[data-gun="${g}"]`)?.focus(); dok(); P.degisti(); };
  const dok = () => l.replaceChildren(...(o.dolu.filter((g) => g >= bugun()).map((g) => el('li', {}, uzunTarih(g), dugme('Aç', () => degis(g), 'ikinci')))));
  const t = ayTakvimi(kap, { dolu: o.dolu, doluSecilir: true, sec: degis }); dok();
  return [el('h1', {}, s.ad), el('p', {}, s.aciklama), el('p', {}, 'Dolu olan güne basın, turuncu olur. Yeniden basarsanız açılır.'), el('div', { className: 'takvim-kap' }, kap, el('div', {}, el('h2', {}, 'Dolu günler'), l)), ...formAlanlari('musaitlik')];
}

// --- ana sayfa düzeni ---
export function duzenEkrani() {
  const l = P.veri.duzen.liste, adlar = Object.fromEntries(ANA_BOLUMLER), kap = el('ol', { className: 'duzen' }), v = P.veri;
  const gizli = { galeri: !v.galeri.liste.length && 'galeri boş', filmler: !v.filmler.liste.length && 'video eklenmedi', takvim: !v.takvim.liste.some((e) => e.ad && e.tarih >= bugun()) && 'yaklaşan etkinlik yok', yorumlar: !v.yorumlar.liste.length && 'yorum eklenmedi', bolumler: !v.bolumler.liste.length && 'bölüm eklenmedi', sorular: !v.sorular.liste.length && 'soru eklenmedi', musaitlik: !v.musaitlik.acik && 'Dolu günler ekranında kapalı', video: !v.video.acik && 'Müşteri video sayfası ekranında kapalı' };
  const dok = (odak) => {
    kap.replaceChildren(...l.map((b, i) => {
      const git = (y) => () => { [l[i], l[i + y]] = [l[i + y], l[i]]; dok([i + y, y]); P.degisti(); };
      return el('li', {}, alan(b, { k: 'acik', ad: adlar[b.id], t: 'anahtar', yardim: b.acik && gizli[b.id] ? `Şu an görünmüyor: ${gizli[b.id]}.` : '', sonra: () => dok() }), el('div', {}, el('button', { type: 'button', className: 'ikinci', disabled: !i, 'aria-label': `${adlar[b.id]}: yukarı`, onclick: git(-1) }, '↑'), el('button', { type: 'button', className: 'ikinci', disabled: i === l.length - 1, 'aria-label': `${adlar[b.id]}: aşağı`, onclick: git(1) }, '↓')));
    })); if (odak) { const [i, y] = odak, d = kap.children[i].querySelectorAll('div button'), b = y < 0 ? d[0] : d[1]; (b.disabled ? d[y < 0 ? 1 : 0] : b).focus(); }
  };
  dok(); return [el('h1', {}, 'Ana sayfa düzeni'), el('p', {}, 'Bölümlerin sırasını değiştirin, istemediğinizi kapatın. Giriş alanı her zaman en üstte, teklif çağrısı en alttadır.'), kap];
}

// --- otomatik edit ---
let editDurum = null;
export function editEkrani() {
  const kap = el('div', {}, el('p', {}, 'Açılıyor…')); let ekran = null, gitti = false; P.ayril = () => { gitti = true; ekran?.kapat(); };
  import('../edit/arayuz.js').then(({ editKur, yeniDurum }) => {
    if (gitti) return; editDurum ??= yeniDurum({ kapanis: 'marka', kose: true, slogan: P.veri.video.slogan }); editDurum.telefon ||= P.veri.iletisim.telefon;
    const ornekler = P.veri.galeri.liste.filter((g) => /^media\/.*\.(webp|jpe?g|png)$/i.test(g.medya)).map((g) => ({ url: P.yuklenen.get(g.medya)?.url ?? P.kok + g.medya, kategori: g.kategori, oran: 1.5 }));
    ekran = editKur(kap, { kok: P.kok, durum: editDurum, panel: true, ornekler, ornekVideo: P.kok + 'media/ornek-edit.mp4', sonuc: (r) => {
      const bilgi = el('p', { className: 'uyari', role: 'status' }), koy = (is) => async (e) => { e.target.disabled = true; bilgi.textContent = 'Hazırlanıyor…'; try { r.yol ??= await hazirla(r.dosya, 'video'); is(r.yol); P.degisti(); } catch (x) { bilgi.textContent = x.message; e.target.disabled = false; } };
      return [el('div', { className: 'medya-arac' }, dugme('Galeriye ekle', koy((y) => { P.veri.galeri.liste.unshift({ medya: y, aciklama: r.ad, kategori: '', ornek: false }); P.git('galeri'); }), 'ikinci'), dugme('Videolara ekle', koy((y) => { P.veri.filmler.liste.unshift({ medya: y, kapak: '', aciklama: r.ad, indir: '' }); P.git('filmler'); }), 'ikinci'), dugme('Pop-up reklama koy', koy((y) => { P.veri.reklam.medya = y; P.git('reklam'); }), 'ikinci')), bilgi];
    } });
  }).catch((e) => { console.error(e); kap.replaceChildren(el('p', { className: 'uyari' }, 'Bu ekran açılamadı. Sayfayı yenileyip yeniden deneyin.')); });
  return [el('h1', {}, 'Otomatik edit'), el('p', {}, 'Fotoğraf ve videoları seçin. En hareketli anlar bulunur, müziğe göre kesilir, yazılar ve logolu kapanış eklenir. Siz siteye ekleyene kadar dosyalarınız bu cihazda kalır.'), kap];
}

// --- hazır filmler: müşteriye değil, paylaşmak isteyene ---
const FILMLER = [
  ['media/zafotek-reklam-dikey.mp4', 'media/kapak-reklam.webp', 'Reklam filmi, dikey', 'Instagram Reels, TikTok ve YouTube Shorts için. 24 saniye.'],
  ['media/zafotek-intro-dikey.mp4', 'media/kapak-dikey.webp', 'Intro, dikey', 'Instagram hikâyeleri ve kendi videolarınızın başı için. 11 saniye.'],
  ['media/zafotek-intro-yatay.mp4', 'media/3b-logo.webp', 'Intro, yatay', 'YouTube ve bilgisayar için. 11 saniye.'],
  ['media/zafotek-intro-4k.mp4', 'media/3b-logo.webp', 'Intro, yatay 4K', 'Etkinlikteki perde ve LED ekran için. 11 saniye.'],
];
export const filmEkrani = () => [el('h1', {}, 'Hazır filmler'), el('p', {}, 'Sosyal medyada ya da etkinlikte kullanmak için indirin. Bu bölüm sitede görünmez.'), ...FILMLER.map(([m, k, ad, yazi]) => el('section', { className: 'film' }, el('video', { src: P.kok + m, poster: P.kok + k, controls: true, playsInline: true, preload: 'none' }), el('div', {}, el('h2', {}, ad), el('p', {}, yazi), el('a', { className: 'dosya', href: P.kok + m, download: m.split('/').pop() }, 'İndir'))))];

// --- blog ---
export function blogEkrani() {
  const l = P.yazilar, y = l.find((x) => x.id === P.acikYazi), ac = (id) => { P.acikYazi = id; P.ciz(); scrollTo(0, 0); };
  if (y) return [dugme('Tüm yazılara dön', () => ac(null), 'ikinci'), el('h1', {}, y.baslik || 'Yeni yazı'), duzeltAlani(() => [[y, YAZI]]), YAZI.map((a) => alan(y, a)), dugme('Yazıyı sil', () => { if (confirm(`“${y.baslik || 'Yeni yazı'}” silinsin mi?`)) { l.splice(l.indexOf(y), 1); ac(null); } }, 'ikinci sil')];
  const yeni = () => {
    const b = prompt('Yazının başlığı:'); if (!b?.trim()) return; const k = adres(b) || 'yazi'; let id = k, i = 2; while (l.some((x) => x.id === id) || P.ilkYazilar.some((x) => x.id === id)) id = `${k}-${i++}`;
    l.unshift({ id, baslik: b.trim(), ozet: '', konu: '', medya: '', tarih: bugun(), sira: 0, govde: '' }); ac(id);
  };
  return [el('h1', {}, 'Blog'), el('p', {}, 'Düzenlemek istediğiniz yazıyı seçin.'), el('div', { className: 'yazi-liste' }, l.map((x) => dugme(x.baslik || 'Yeni yazı', () => ac(x.id), 'ikinci'))), dugme('Yeni yazı', yeni)];
}

// --- pop-up reklamın ekleri ---
export const hazirReklam = () => el('div', { className: 'alan' }, el('label', { htmlFor: 'hazir' }, 'Hazır yazı'), el('small', {}, 'Seçince başlık ve metin dolar, sonra değiştirebilirsiniz.'), el('select', { id: 'hazir', onchange: (e) => { const r = REKLAMLAR[e.target.value]; if (!r) return; P.veri.reklam.baslik = r.baslik; P.veri.reklam.metin = r.metin; P.ciz(); } }, el('option', { value: '' }, 'Seçin'), REKLAMLAR.map((r, i) => el('option', { value: i }, r.ad))));
export function reklamDene() { const r = P.veri.reklam, d = document.getElementById('deneme'); document.getElementById('deneme-ic').replaceChildren(...[r.medya && onizle(r.medya), el('div', { className: 'reklam-yazi' }, r.baslik && el('h2', {}, r.baslik), r.metin && el('p', {}, r.metin), r.dugmeYazi && r.dugmeLink && el('span', { className: 'dugme' }, r.dugmeYazi))].filter(Boolean)); d.showModal(); }
