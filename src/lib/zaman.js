// Intro zaman çizelgesi (saniye). Görüntü ve müzik buradan beslenir; 120 BPM, vuruş = 0,5 sn.
export const VURUS = 0.5;
export const HARF_ANI = 4.5; // sahneler harflerin içine girer
export const PATLAMA = 7; // logo iner
export const INTRO_SURE = 11;
export const REKLAM_SURE = 24;
export const KAPANIS = 21; // reklamın son logosu

const kesimler = [];
for (let t = 0.5; t < 2.5; t += 0.5) kesimler.push(t);
for (let t = 2.5; t < 3.5; t += 0.25) kesimler.push(t);
for (let t = 3.5; t < 6; t += 0.125) kesimler.push(t);
for (let t = 6; t < 6.75; t += 0.25) kesimler.push(t);
export const KESIMLER = kesimler;

export const REKLAM = [
  { t: 11, sahne: 1, ust: 'DJ', alt: 'performansı' },
  { t: 13, sahne: 2, ust: 'Canlı', alt: 'müzik' },
  { t: 15, sahne: 6, ust: 'Düğün', alt: 've nişan' },
  { t: 17, sahne: 9, ust: 'Kurumsal', alt: 'etkinlik' },
  { t: 19, sahne: 7, ust: 'Ses, ışık', alt: 've sahne' },
];
