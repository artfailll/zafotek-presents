// Bütün arama ve yapay zekâ robotlarına açık. Yönetim paneli kendi içindeki noindex ile aramalardan uzak durur.
import type { APIRoute } from 'astro';
import { tamAdres } from '../lib/sema';
export const GET: APIRoute = ({ site }) => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${tamAdres('sitemap.xml', site)}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
