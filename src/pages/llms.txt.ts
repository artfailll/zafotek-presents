// Yapay zekâ asistanları için sitenin düz yazı özeti. İçerik panelden gelir, elle güncellemek gerekmez.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { bolgeler, hizmetler, icerik, iletisim, satirlar, sorular } from '../data/site';
import { sirala } from '../lib/blog';
import { soruCoz, tamAdres, tanim } from '../lib/sema';
export const GET: APIRoute = async ({ site }) => {
  const a = (p: string) => tamAdres(p, site), yazilar = sirala(await getCollection('blog'));
  const sss = [...sorular, ...hizmetler.flatMap((h) => soruCoz(h.sorular)), ...bolgeler.flatMap((b) => soruCoz(b.sorular))];
  const m = [
    '# Zafotek Presents', `> ${tanim()} ${icerik.kahraman.metin}`,
    ['## İletişim', iletisim.telefon && `- Telefon: ${iletisim.telefon}`, iletisim.whatsapp && `- WhatsApp: https://wa.me/${iletisim.whatsapp}`, iletisim.eposta && `- E-posta: ${iletisim.eposta}`, iletisim.instagram && `- Resmî Instagram hesabı: https://www.instagram.com/${iletisim.instagram}/`, `- Teklif formu: ${a('teklif/')}`, iletisim.bolge && `- Hizmet bölgesi: ${iletisim.bolge}`].filter(Boolean).join('\n'),
    '## Hizmetler\n' + hizmetler.map((h) => `- [${h.ad}](${a(`hizmetler/${h.id}/`)}): ${h.metin}${satirlar(h.maddeler).length ? ` Kapsam: ${satirlar(h.maddeler).join('; ')}.` : ''}`).join('\n'),
    bolgeler.length && '## Bölgeler\n' + bolgeler.map((b) => `- [${b.ad}](${a(`bolgeler/${b.id}/`)}): ${b.metin}`).join('\n'),
    '## Nasıl çalışıyoruz\n' + icerik.adimlar.liste.map((x, i) => `${i + 1}. ${x.baslik}: ${x.metin}`).join('\n'),
    yazilar.length && '## Rehber yazılar\n' + yazilar.map((y) => `- [${y.data.baslik}](${a(`blog/${y.id}/`)}): ${y.data.ozet}`).join('\n'),
    sss.length && '## Sık sorulanlar\n' + sss.map((s) => `### ${s.soru}\n${s.cevap}`).join('\n\n'),
  ];
  return new Response(m.filter(Boolean).join('\n\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
