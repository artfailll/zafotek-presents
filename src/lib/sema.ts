// Arama motorları ve yapay zekâ aramaları için sayfa bilgileri (schema.org).
import { hizmetler, icerik, iletisim, yol } from '../data/site';
import { ILCELER } from './ilceler.js';

export type SoruCevap = { soru: string; cevap: string };
/** Paneldeki "Sorular" kutusunu ayırır: ilk satır soru, altı cevap, aralarında boş satır. */
export const soruCoz = (m = ''): SoruCevap[] => m.replace(/\r/g, '').split(/\n\s*\n/).map((b) => { const [soru = '', ...c] = b.trim().split('\n'); return { soru: soru.trim(), cevap: c.join(' ').trim() }; }).filter((s) => s.soru && s.cevap);
/** Sayfa içine güvenle yazılan JSON. */
export const semaYaz = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c');

export const tamAdres = (p: string, site?: URL) => (site ? new URL(yol(p), site).href : yol(p));
export const illeriBul = () => (iletisim.bolge ? iletisim.bolge.split(/,| ve /).map((b) => b.trim()).filter(Boolean) : []);
const il = (ad: string) => ({ '@type': 'AdministrativeArea', name: ad, containedInPlace: { '@type': 'Country', name: 'Türkiye' } });

/** Aynı adı taşıyan başka işlerle karışmasın diye tek cümlelik tanım. */
export const tanim = () => `Zafotek Presents, ${iletisim.bolge ? iletisim.bolge + ' bölgesinde ' : ''}DJ, canlı müzik, ses, ışık, sahne ve organizasyon hizmeti veren müzik ve etkinlik ekibidir.`;

export function kurumSemasi(site: URL | undefined, sosyal: string[]) {
  const a = (p: string) => tamAdres(p, site), tel = iletisim.whatsapp ? '+' + iletisim.whatsapp : iletisim.telefon || undefined;
  return [
    { '@type': 'Organization', '@id': a('') + '#kurum', name: 'Zafotek Presents', alternateName: 'Zafotek', url: a(''), logo: { '@type': 'ImageObject', url: a('logo-512.png'), width: 512, height: 512 }, image: a('og.jpg'),
      description: `${tanim()} ${icerik.kahraman.metin}`, disambiguatingDescription: tanim(), slogan: icerik.kahraman.baslik, areaServed: illeriBul().map(il), telephone: tel, email: iletisim.eposta || undefined, knowsAbout: hizmetler.map((h) => h.ad), sameAs: sosyal.length ? sosyal : undefined,
      contactPoint: tel ? { '@type': 'ContactPoint', telephone: tel, contactType: 'customer service', areaServed: 'TR', availableLanguage: 'Turkish' } : undefined,
      hasOfferCatalog: { '@type': 'OfferCatalog', name: icerik.hizmetler.baslik, itemListElement: hizmetler.map((h) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: h.ad, description: h.metin, url: a(`hizmetler/${h.id}/`) } })) } },
    { '@type': 'WebSite', '@id': a('') + '#site', name: 'Zafotek Presents', alternateName: ['Zafotek', 'zafotek.com'], url: a(''), inLanguage: 'tr', publisher: { '@id': a('') + '#kurum' } },
  ];
}
export const hizmetSemasi = (site: URL | undefined, ad: string, aciklama: string, sayfa: string, iller = illeriBul()) => ({ '@type': 'Service', name: ad, serviceType: ad, description: aciklama, url: tamAdres(sayfa, site), provider: { '@id': tamAdres('', site) + '#kurum' }, areaServed: iller.map(il) });
export const soruSemasi = (l: SoruCevap[]) => ({ '@type': 'FAQPage', mainEntity: l.map((s) => ({ '@type': 'Question', name: s.soru, acceptedAnswer: { '@type': 'Answer', text: s.cevap } })) });
export const izSemasi = (site: URL | undefined, iz: [string, string][]) => ({ '@type': 'BreadcrumbList', itemListElement: [['Ana sayfa', ''], ...iz].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: tamAdres(p, site) })) });
export const ilceler = (ad: string): string[] => (ILCELER as Record<string, string[]>)[ad] ?? [];
