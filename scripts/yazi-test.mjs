// Tarayıcı istemeyen hızlı denemeler: yazı düzeltme, edit planı, tempo bulma, hazır yazılar ve site içeriği.
// node scripts/yazi-test.mjs
import { existsSync, readFileSync } from 'node:fs';
import { ANA_BOLUMLER, duzenTamamla } from '../src/lib/duzen.js';
import { KATEGORILER } from '../src/lib/kategoriler.js';
import { TURLER } from '../src/lib/turler.js';
import { mesajYaz, ozetle } from '../src/lib/teklif.js';
import { ETKINLIKLER, oner } from '../src/edit/metinler.js';
import { PARCALAR, vuruslar } from '../src/edit/muzik.js';
import { bol, enCok, kapasite, KAPANIS, planla, sec, SURELER, uygunSure, yaziPlani } from '../src/edit/plan.js';
import { STILLER } from '../src/edit/stiller.js';
import { duzelt, REKLAMLAR } from '../src/panel/hazir.js';
import { GRUPLAR, SEMA } from '../src/panel/sema.js';

let kotu = 0;
const ok = (ad, k, ek = '') => { if (!k) kotu++; console.log(k ? 'TAMAM' : 'HATA ', ad, k ? '' : ek); };
const es = (ad, a, b) => ok(ad, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

// --- yazı düzeltme ---
for (const [ham, dogru] of [
  ['  herşey   hazır ,siz sadece eğlenin !!!  ', 'Her şey hazır, siz sadece eğlenin!'], ['dugun ve muzik icin dj', 'Düğün ve müzik için DJ'], ['ışıklar söner. intro başlar.', 'Işıklar söner. İntro başlar.'], ['MUZIK', 'MÜZİK'], ['', ''],
  ['Bakın https://a.com/Cok,guzel?x=dj ve zafotek@gmail.com', 'Bakın https://a.com/Cok,guzel?x=dj ve zafotek@gmail.com'], ['Saat 20.30, 1.500 kişi; 90’lar.', 'Saat 20.30, 1.500 kişi; 90’lar.'], ['12 nisan gecesi', '12 nisan gecesi'],
  ['## ara başlık\n\n- ilk madde\n- **kalın** yazı', '## Ara başlık\n\n- İlk madde\n- **kalın** yazı'], ['[Teklif alın](/teklif/)', '[Teklif alın](/teklif/)'],
]) es(`düzelt: ${JSON.stringify(ham).slice(0, 40)}`, duzelt(ham), dogru);
const v = JSON.parse(readFileSync('src/data/icerik.json', 'utf8')), metinler = [];
(function gez(o, k = '') { if (typeof o === 'string') metinler.push([k, o]); else if (o && typeof o === 'object') for (const [a, b] of Object.entries(o)) gez(b, `${k}.${a}`); })({ hizmetler: v.hizmetler, bolgeler: v.bolgeler, sorular: v.sorular, adimlar: v.adimlar, galeri: v.galeri.liste.map((g) => g.aciklama), hazir: REKLAMLAR.map((r) => [r.baslik, r.metin]) });
const bozulan = metinler.filter(([k, m]) => !/\.(id|medya|kategori|etkinlik)$/.test(k) && duzelt(m) !== m); ok('sitedeki yazılar zaten düzgün, düzeltici onları bozmuyor', !bozulan.length, bozulan.slice(0, 3).map(([k, m]) => `${k}: ${m} → ${duzelt(m)}`).join(' | '));

// --- site içeriği ---
const yollar = [...new Set([...JSON.stringify(v).matchAll(/"(media\/[^"]+)"/g)].map((m) => m[1]))], eksik = yollar.filter((y) => !existsSync('public/' + y)); ok(`içerikteki ${yollar.length} dosya yerinde`, !eksik.length, eksik.join(', '));
const kat = new Set(KATEGORILER.map((k) => k.id)); ok('galeri kareleri tam', v.galeri.liste.every((g) => g.medya && g.aciklama && kat.has(g.kategori)) && new Set(v.galeri.liste.map((g) => g.medya)).size === v.galeri.liste.length);
ok('hizmetler tam', v.hizmetler.liste.every((h) => h.id && h.ad && h.metin && h.detay && h.maddeler && (!h.kategori || kat.has(h.kategori)) && (!h.etkinlik || TURLER.includes(h.etkinlik)))); ok('her soru cevaplı', v.sorular.liste.every((s) => s.soru.endsWith('?') && s.cevap));
const menude = new Set(GRUPLAR.flatMap(([, l]) => l)); ok('panelde her bölümün ekranı var', SEMA.every((s) => menude.has(s.id))); es('eski düzen tamamlanıyor', duzenTamamla([{ id: 'blog', acik: false }, { id: 'yok', acik: true }]).map((x) => x.id), ['blog', ...ANA_BOLUMLER.map(([id]) => id).filter((x) => x !== 'blog')]);
const f = new FormData(); for (const [a, b] of [['tur', 'Düğün'], ['tarih', '2027-06-12'], ['saat', 'Akşam'], ['il', 'Tekirdağ'], ['ilce', 'Çorlu'], ['hizmet', 'DJ'], ['hizmet', 'Canlı müzik'], ['ad', ' Elif ']]) f.append(a, b);
es('teklif mesajı', mesajYaz(ozetle(f), 'https://a.b/?secim=x'), 'Merhaba Zafotek, teklif almak istiyorum.\n\nAd: Elif\nEtkinlik: Düğün\nTarih: 12.06.2027 Cumartesi, akşam\nYer: Çorlu, Tekirdağ\nİhtiyaç: DJ, Canlı müzik\nBeğendiğim kareler: https://a.b/?secim=x');

// --- hazır yazılar ---
const stiller = new Set(STILLER.map((s) => s.id)), parcalar = new Set(PARCALAR.map((p) => p.id));
ok('her etkinliğin yazıları tam', Object.values(ETKINLIKLER).every((t) => t.baslik.length === t.alt.length && t.yazilar.length === 7 && stiller.has(t.stil) && (!t.muzik || parcalar.has(t.muzik)) && t.kareler.every((k) => kat.has(k))));
es('isimli öneri', [oner({ tur: 'dugun', isim: 'Elif ve Can', tarih: '2027-06-12' })].map((x) => [x.baslik, x.alt])[0], ['Elif ve Can', '12 Haziran 2027']); es('iki satıra bölme', [bol('Pist hiç boş kalmadı'), bol('Alkış')], [['Pist hiç', 'boş kalmadı'], ['Alkış', '']]);
for (const s of STILLER) ok(`stil kartı: ${s.id}`, existsSync(`public/media/stil/${s.id}.webp`)); for (const p of PARCALAR) ok(`müzik: ${p.id}`, existsSync('public/' + p.dosya), p.dosya);

// --- edit planı: her hız, süre ve fotoğraf sayısında süre tam dolmalı, sığıyorsa her fotoğraf kullanılmalı ---
const hata = [];
for (const hiz of ['sakin', 'normal', 'hizli']) for (const s of SURELER) for (const duzenler of [[], ['uclu', 'ikili'], ['kartlar', 'kart']]) for (const adet of [1, 2, 3, 4, 5, 8, 12, 18, 25, 40, 60, 80]) {
  const govde = s - KAPANIS, p = planla({ adet, govde, hiz, duzenler, videolar: new Set(adet > 5 ? [3] : []) }), top = p.reduce((a, x) => a + x.sure, 0), kul = new Set(p.flatMap((x) => x.sira)), y = yaziPlani(p, Array.from({ length: 8 }, (_, i) => i), govde, hiz === 'sakin');
  if (Math.abs(top - govde) > 1e-6 || p.some((x) => x.sure < 0.5) || (adet <= kapasite(hiz, s) && kul.size !== adet) || y.some((a, i) => i && a.t < y[i - 1].son - 1e-6) || !p.every((x) => x.sira.every((i) => i < adet))) hata.push(`${hiz} ${s} ${duzenler} ${adet}`);
}
ok('edit planı', !hata.length, hata.slice(0, 5).join(' | ')); ok('süre önerisi', uygunSure(3, 'normal') === 15 && uygunSure(80, 'normal') === 59 && enCok({ hiz: 'normal', govde: 12, duzenler: ['uclu', 'ikili'] }) >= kapasite('normal', 15));
const r = sec([{ netlik: 10, isik: 100, iz: [1, 2] }, { netlik: 12, isik: 100, iz: [1, 3] }, { netlik: 1, isik: 100, iz: [500, 900] }, { netlik: 11, isik: 100, iz: [77, 1234] }, { netlik: 9, isik: 90, iz: [4095, 65535] }], 3); es('benzer ve bulanık kareler eleniyor', [r.kalan, [...r.elenen]], [[1, 3, 4], [[0, 'benzer'], [2, 'bulanık']]]);

// --- tempo: bilinen hızda üretilen seste vuruşlar bulunmalı ---
const R = 11025;
for (const bpm of [84, 105, 128, 152]) {
  const n = R * 60, x = new Float32Array(n), vur = 60 / bpm, ilk = 0.21; let z = 7; const g = () => ((z = (z * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let k = 0; ilk + k * vur < 59; k++) { const i0 = Math.round((ilk + k * vur) * R); for (let i = 0; i < R * 0.15; i++) x[i0 + i] += Math.sin(2 * Math.PI * 60 * i / R) * Math.exp(-i / R * 25) * 0.8 + (k % 2 ? g() * Math.exp(-i / R * 40) * 0.4 : 0); }
  for (let i = 0; i < n; i++) x[i] += 0.02 * g(); const s = vuruslar(x, R), kay = (((s.ilk - ilk) % s.vurus + s.vurus * 1.5) % s.vurus - s.vurus / 2) * 1000; ok(`tempo ${bpm}`, Math.abs(s.bpm - bpm) < 0.5 && Math.abs(kay) < 15, `${s.bpm} kayma ${kay}`);
}
console.log(kotu ? `${kotu} HATA` : 'HEPSİ TAMAM'); process.exit(kotu ? 1 : 0);
