/**
 * Panelin ortak durumu. Alanlar ve ekranlar veriyi buradan okur, bir şey değiştirince P.degisti() çağırır.
 * ciz ve degisti işlevlerini panel.js doldurur.
 */
export const P = {
  kok: document.body.dataset.kok, // site kökü, sonunda /
  depo: null, veri: null, yazilar: [], ilkYazilar: [],
  bolum: 'genel', acikYazi: null,
  yuklenen: new Map(), // yol → { b64, url }: yayınlanana kadar bekleyen dosyalar
  ayril: null, // açık ekran kapanırken çağrılır (ses, önizleme gibi şeyleri durdurur)
  ciz() {}, degisti() {},
  git(bolum) { P.bolum = bolum; P.acikYazi = null; P.ciz(); scrollTo(0, 0); },
};
