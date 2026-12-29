// Arama motorları için sayfa listesi.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { bolgeler, galeri, hizmetler, icerik, yol } from '../data/site';

export const GET: APIRoute = async ({ site }) => {
  const yazilar = await getCollection('blog');
  const sayfalar = ['', ...hizmetler.map((h) => `hizmetler/${h.id}/`), ...bolgeler.map((b) => `bolgeler/${b.id}/`), ...(galeri.liste.length ? ['galeri/'] : []), ...(icerik.video.acik ? ['video/'] : []), 'teklif/', 'blog/', ...yazilar.map((y) => `blog/${y.id}/`)];
  const gun = new Map(yazilar.map((y) => [`blog/${y.id}/`, y.data.tarih.toISOString().slice(0, 10)])); // yalnızca gerçekten bilinen tarihler yazılır
  const tam = (p: string) => new URL(yol(p), site ?? 'http://localhost').href, kareler = galeri.liste.filter((g) => !g.ornek && /^media\/.*\.(webp|jpe?g|png)$/i.test(g.medya)); // Google Görseller’e yalnızca kendi fotoğraflarımız bildirilir
  const adresler = sayfalar.map((s) => `  <url><loc>${new URL(yol(s), site ?? 'http://localhost').href}</loc>${gun.has(s) ? `<lastmod>${gun.get(s)}</lastmod>` : ''}${s === 'galeri/' ? kareler.map((g) => `<image:image><image:loc>${encodeURI(tam(g.medya))}</image:loc></image:image>`).join('') : ''}</url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${adresler}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
};
