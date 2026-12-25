// Galeri filtreleri. Galeri, hizmet sayfaları ve panel buradan beslenir.
// teklif: "Bu tarzda teklif al" düğmesinin formda seçeceği şey.
export const KATEGORILER = [
  { id: 'dugun', ad: 'Düğün', teklif: 'tur=Düğün' },
  { id: 'nisan', ad: 'Nişan ve kına', teklif: 'tur=Nişan ya da söz' },
  { id: 'dj', ad: 'DJ', teklif: 'hizmet=dj' },
  { id: 'canli', ad: 'Canlı müzik', teklif: 'hizmet=canli-muzik' },
  { id: 'sahne', ad: 'Ses, ışık ve sahne', teklif: 'hizmet=teknik' },
  { id: 'parti', ad: 'Doğum günü ve parti', teklif: 'tur=Doğum günü' },
  { id: 'kurumsal', ad: 'Kurumsal', teklif: 'tur=Kurumsal etkinlik' },
];
/** Karenin kısa kimliği: dosya adı. Beğeniler ve paylaşılan bağlantılar bunu kullanır. */
export const kareKimligi = (medya) => medya.split(/[?#]/)[0].split('/').filter(Boolean).pop().replace(/\.\w+$/, '');
