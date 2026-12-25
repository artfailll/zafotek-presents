// Intro zaman çizelgesi (saniye). Görüntü ve müzik buradan beslenir; 120 BPM, vuruş = 0,5 sn.
export const VURUS = 0.5;
export const HARF_ANI = 4.5; // sahneler harflerin içine girer
export const PATLAMA = 7; // logo iner
export const INTRO_SURE = 11;
export const REKLAM_SURE = 24;
export const KAPANIS = 21; // reklamın son logosu

// önce altı 3B çekim, sonra harflerin içinde hızlanan kareler (animasyon/film.py ile aynı)
const kesimler = [0.5, 1.5, 2.5, 3, 3.5, 4];
for (let t = 4.5; t < 6; t += 0.125) kesimler.push(t);
for (let t = 6; t < 6.75; t += 0.25) kesimler.push(t);
export const KESIMLER = kesimler;

export const REKLAM = [
  { t: 11, cekim: 'dj', ust: 'DJ', alt: 'performansı' },
  { t: 13, cekim: 'mikrofon', ust: 'Canlı', alt: 'müzik' },
  { t: 15, cekim: 'yuzuk', ust: 'Düğün', alt: 've nişan' },
  { t: 17, cekim: 'sahne', ust: 'Kurumsal', alt: 'etkinlik' },
  { t: 19, cekim: 'hoparlor', ust: 'Ses, ışık', alt: 've sahne' },
];
