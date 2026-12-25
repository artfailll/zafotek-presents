// Fotoğrafların 640 piksellik kopyalarını ve ölçülerini hazırlar. Site bunlarla telefonda hızlı açılır, sayfa yüklenirken zıplamaz.
// Derlemeden önce kendiliğinden çalışır (npm run build, npm run dev).
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import sharp from 'sharp';

const KOK = 'public/', KUCUK = 'media/k/', GENISLIK = 640;
const dosyalar = readdirSync(KOK + 'media', { recursive: true })
  .map((f) => 'media/' + String(f).replaceAll('\\', '/'))
  .filter((f) => /\.(webp|jpe?g|png)$/i.test(f) && !f.startsWith(KUCUK));

const olculer = {};
let yeni = 0;
for (const f of dosyalar) {
  try {
    const { width, height, orientation = 1 } = await sharp(KOK + f).metadata();
    const [w, h] = orientation > 4 ? [height, width] : [width, height];
    olculer[f] = { w, h };
    if (w < GENISLIK * 1.3) continue;
    const k = KUCUK + f.slice(6).replace(/\.\w+$/, '.webp');
    if (!existsSync(KOK + k) || statSync(KOK + k).mtimeMs < statSync(KOK + f).mtimeMs) {
      mkdirSync(dirname(KOK + k), { recursive: true });
      await sharp(KOK + f).rotate().resize(GENISLIK).webp({ quality: 78 }).toFile(KOK + k);
      yeni++;
    }
    olculer[f].k = k;
  } catch (e) { console.warn('Atlandı:', f, e.message); } // bozuk bir fotoğraf yayını durdurmasın
}
writeFileSync('src/data/olculer.json', JSON.stringify(olculer));
console.log(`${dosyalar.length} fotoğraf ölçüldü, ${yeni} küçük kopya hazırlandı.`);
