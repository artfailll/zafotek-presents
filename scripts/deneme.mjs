// Bütün bölümleri dolu bir deneme sürümünü deneme/ klasöründe derler ve http://localhost:4331 adresinde açar. Gerçek içeriğe dokunmaz.
// Önce: npm run build   Sonra: node scripts/deneme.mjs   Durdurmak için Ctrl+C
import { build, preview } from 'astro';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const K = 'deneme', gun = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
rmSync(K, { recursive: true, force: true }); mkdirSync(K); cpSync('src', `${K}/src`, { recursive: true });

const f = `${K}/src/data/icerik.json`, v = JSON.parse(readFileSync(f, 'utf8'));
Object.assign(v.reklam, { acik: true, siklik: 'her', baslangic: '', bitis: '' });
v.duyuru = { acik: true, metin: 'Yılbaşı geceniz için tarihinizi şimdiden ayırtın', link: 'teklif/' };
v.takvim.liste = [
  { ad: 'Yaz konseri ve uzun bir etkinlik adı', tarih: '2099-07-04', saat: '21.00', yer: 'Tekirdağ', medya: 'media/galeri/sahne-konfeti.webp', link: 'https://example.com' },
  { ad: 'Eski', tarih: '2020-01-01', saat: '', yer: '', medya: '', link: '' }, { ad: 'Yılbaşı gecesi', tarih: '2098-12-31', saat: '', yer: 'Çorlu', medya: '', link: '' },
];
v.yorumlar.liste = [
  { metin: 'Deneme yorumu. '.repeat(9).trim(), isim: 'Deneme A', etkinlik: 'Düğün', medya: 'media/galeri/dugun-kir.webp' },
  { metin: 'Kısa deneme.', isim: 'Deneme B', etkinlik: '', medya: '' }, { metin: 'Deneme yorumu. '.repeat(4).trim(), isim: '', etkinlik: 'Kına', medya: '' },
];
v.filmler.liste = [{ medya: 'media/ornek-edit.mp4', kapak: 'media/ornek-edit.webp', aciklama: 'Dikey deneme', indir: 'media/ornek-edit.mp4' }, { medya: 'media/zafotek-intro-yatay.mp4', kapak: '', aciklama: 'Yatay deneme', indir: '' }];
v.bolumler.liste = [{ medya: 'media/galeri/canli-saksafon.webp', baslik: 'Deneme bölümü', metin: 'Bir iki cümlelik deneme metni.', dugmeYazi: 'Galeriye bak', dugmeLink: 'galeri/' }, { medya: '', baslik: 'Fotoğrafsız bölüm', metin: 'Yalnızca yazı.', dugmeYazi: '', dugmeLink: '' }];
v.musaitlik.dolu = [40, 41, 45].map(gun); v.iletisim = { ...v.iletisim, instagram: 'zafotek', tiktok: 'zafotek', youtube: 'https://youtube.com/@zafotek', facebook: 'https://facebook.com/zafotek' };
const l = v.duzen.liste, i = l.findIndex((x) => x.id === 'sorular'); l.splice(1, 0, ...l.splice(i, 1)); l.find((x) => x.id === 'adimlar').acik = false; // sıra değişmiş, bir bölüm kapatılmış
writeFileSync(f, JSON.stringify(v, null, 2));

const ayar = { root: resolve(K), publicDir: resolve('public'), trailingSlash: 'always', configFile: false };
await build({ ...ayar, logLevel: 'error' });
await preview({ ...ayar, server: { port: 4331 }, logLevel: 'error' });
console.log('Deneme sürümü açık: http://localhost:4331');
