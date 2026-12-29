// Fotoğrafların 640 piksellik kopyalarını ve ölçülerini hazırlar. Site bunlarla telefonda hızlı açılır, sayfa yüklenirken zıplamaz.
// WhatsApp, Instagram ve Facebook’ta paylaşılan sayfalar için 1200x630 JPEG de hazırlar (hizmet, bölge ve blog görselleri).
// Derlemeden önce kendiliğinden çalışır (npm run build, npm run dev).
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import sharp from 'sharp';

const KOK = 'public/', KUCUK = 'media/k/', GENISLIK = 640;
const dosyalar = readdirSync(KOK + 'media', { recursive: true })
  .map((f) => 'media/' + String(f).replaceAll('\\', '/'))
  .filter((f) => /\.(webp|jpe?g|png)$/i.test(f) && !f.startsWith(KUCUK));

const { hizmetler, bolgeler } = JSON.parse(readFileSync('src/data/icerik.json', 'utf8')), BLOG = 'src/content/blog/';
const paylasilan = new Set([...hizmetler.liste, ...(bolgeler?.liste ?? [])].map((x) => x.medya).concat(readdirSync(BLOG).filter((f) => f.endsWith('.md')).map((f) => readFileSync(BLOG + f, 'utf8').match(/^medya:\s*["']?(media\/[^"'\r\n]+)/m)?.[1])));
const eskimis = (k, f) => !existsSync(KOK + k) || statSync(KOK + k).mtimeMs < statSync(KOK + f).mtimeMs;

const olculer = {};
let yeni = 0;
for (const f of dosyalar) {
  try {
    const { width, height, orientation = 1 } = await sharp(KOK + f).metadata();
    const [w, h] = orientation > 4 ? [height, width] : [width, height];
    olculer[f] = { w, h };
    if (paylasilan.has(f)) {
      const p = KUCUK + 'paylas/' + f.slice(6).replace(/\.\w+$/, '.jpg');
      if (eskimis(p, f)) { mkdirSync(dirname(KOK + p), { recursive: true }); await sharp(KOK + f).rotate().resize(1200, 630, { fit: 'cover' }).flatten({ background: '#0e1b3d' }).jpeg({ quality: 82, mozjpeg: true }).toFile(KOK + p); yeni++; }
      olculer[f].p = p;
    }
    if (w < GENISLIK * 1.3) continue;
    const k = KUCUK + f.slice(6).replace(/\.\w+$/, '.webp');
    if (eskimis(k, f)) {
      mkdirSync(dirname(KOK + k), { recursive: true });
      await sharp(KOK + f).rotate().resize(GENISLIK).webp({ quality: 78 }).toFile(KOK + k);
      yeni++;
    }
    olculer[f].k = k;
  } catch (e) { console.warn('Atlandı:', f, e.message); } // bozuk bir fotoğraf yayını durdurmasın
}
writeFileSync('src/data/olculer.json', JSON.stringify(olculer));
console.log(`${dosyalar.length} fotoğraf ölçüldü, ${yeni} küçük kopya hazırlandı.`);
