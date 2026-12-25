// Arama motorları için sayfa listesi.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { galeri, hizmetler, icerik, yol } from '../data/site';

export const GET: APIRoute = async ({ site }) => {
  const yazilar = await getCollection('blog');
  const sayfalar = ['', ...hizmetler.map((h) => `hizmetler/${h.id}/`), ...(galeri.liste.length ? ['galeri/'] : []), ...(icerik.video.acik ? ['video/'] : []), 'teklif/', 'blog/', ...yazilar.map((y) => `blog/${y.id}/`)];
  const adresler = sayfalar.map((s) => `  <url><loc>${new URL(yol(s), site ?? 'http://localhost').href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${adresler}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
};
