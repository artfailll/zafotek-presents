// Ana sayfadaki bölümler. Sırası ve görünürlüğü panelden değişir; burada yalnızca adları ve ilk sıraları durur.
export const ANA_BOLUMLER = [
  ['turler', 'Ne planlıyorsunuz?'], ['hizmetler', 'Hizmetler'], ['galeri', 'Galeri'], ['musaitlik', 'Tarih seçimi'], ['filmler', 'Videolar'], ['takvim', 'Etkinlik takvimi'],
  ['video', 'Video hazırlama'], ['yorumlar', 'Müşteri yorumları'], ['bolumler', 'Ek bölümler'], ['adimlar', 'Nasıl çalışıyoruz'], ['sorular', 'Sık sorulanlar'], ['blog', 'Blog'],
];
/** Bilinmeyenleri atar, eksik olanları sona ekler. */
export function duzenTamamla(liste = []) {
  const adlar = new Set(ANA_BOLUMLER.map(([id]) => id)), l = liste.filter((b) => adlar.has(b.id));
  return [...l, ...ANA_BOLUMLER.filter(([id]) => !l.some((b) => b.id === id)).map(([id]) => ({ id, acik: true }))];
}
