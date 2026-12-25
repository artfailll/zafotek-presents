// Teklif formundaki seçimleri okunur bir özete ve mesaja çevirir.
import { gunOku } from './ay.js';

const tarihYaz = (s) => new Intl.DateTimeFormat('tr', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(gunOku(s)) + ' ' + new Intl.DateTimeFormat('tr', { weekday: 'long' }).format(gunOku(s));

/** @param {FormData} f → [{ ad, deger, adim }] yalnızca doldurulanlar */
export function ozetle(f) {
  const al = (k) => String(f.get(k) ?? '').trim(), hepsi = (k) => f.getAll(k).join(', ');
  const tarih = al('tarih') ? tarihYaz(al('tarih')) : al('tarihsiz') ? 'Henüz belli değil' : '';
  const il = al('il') === 'Başka bir il' ? al('baskaIl') || 'Başka bir il' : al('il');
  const yer = [al('ilce') && il ? `${al('ilce')}, ${il}` : il, al('mekanTuru').toLocaleLowerCase('tr'), al('mekan')].filter(Boolean).join(', ');
  return [
    ['Etkinlik', al('tur'), 1], ['Tarih', [tarih, al('saat').toLocaleLowerCase('tr')].filter(Boolean).join(', '), 2], ['Yer', yer, 2], ['Kişi sayısı', al('kisi'), 2],
    ['İhtiyaç', hepsi('hizmet'), 3], ['Müzik', hepsi('muzik'), 3], ['İstekler', hepsi('ek'), 3], ['Mutlaka çalsın', al('calsin'), 3], ['Çalmasın', al('calmasin'), 3],
    ['Ad', al('ad'), 4], ['Telefon', al('telefon'), 4], ['Not', al('not'), 4],
  ].filter(([, d]) => d).map(([ad, deger, adim]) => ({ ad, deger, adim }));
}
/** @param {{ ad: string, deger: string }[]} ozet @param {string} [kareler] beğenilen karelerin bağlantısı */
export function mesajYaz(ozet, kareler) {
  const bas = ozet.filter((x) => x.ad === 'Ad'), diger = ozet.filter((x) => x.ad !== 'Ad');
  return ['Merhaba Zafotek, teklif almak istiyorum.', '', ...[...bas, ...diger].map((x) => `${x.ad}: ${x.deger}`), ...(kareler ? [`Beğendiğim kareler: ${kareler}`] : [])].join('\n');
}
