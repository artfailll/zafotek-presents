// Edit stilleri ve renkleri. Yeni bir stil eklemek için buraya bir satır yazmak yeterli; çizimleri cizim.js yapar.
// gecis: kareler arası geçişler, sırayla. yazi: yazı biçimi. duzen: toplu ve çerçeveli kareler. filtre: renk ve efekt katmanı.
export const STILLER = [
  { id: 'zafotek', ad: 'Zafotek', renk: 'turuncu', hiz: 'normal', muzik: 'enerjik', yazi: 'levha', filtre: 'temiz', gecis: ['egik', 'seritler', 'egik', 'yakin'], kisa: ['flas'], duzen: ['uclu', 'ikili'], egim: 1, nabiz: 0.012 },
  { id: 'romantik', ad: 'Romantik', renk: 'altin', hiz: 'sakin', muzik: 'romantik', yazi: 'zarif', filtre: 'romantik', gecis: ['erime'], kisa: ['erime'], duzen: ['kartlar', 'kart'], egim: 0, nabiz: 0 },
  { id: 'sinema', ad: 'Sinema', renk: 'altin', hiz: 'sakin', muzik: 'romantik', yazi: 'altyazi', filtre: 'sinema', gecis: ['karanlik', 'erime'], kisa: ['erime'], duzen: [], egim: 0, nabiz: 0 },
  { id: 'neon', ad: 'Neon', renk: 'mor', hiz: 'normal', muzik: 'kulup', yazi: 'neon', filtre: 'neon', gecis: ['yakin', 'bozulma', 'seritler'], kisa: ['bozulma', 'flas'], duzen: ['uclu', 'ikili'], egim: 1, nabiz: 0.02 },
  { id: 'parti', ad: 'Parti', renk: 'gul', hiz: 'hizli', muzik: 'kulup', yazi: 'buyuk', filtre: 'parti', gecis: ['kay', 'yakin', 'seritler'], kisa: ['flas', 'kay'], duzen: ['uclu', 'kartlar', 'ikili'], egim: 1, nabiz: 0.025 },
  { id: 'siyahbeyaz', ad: 'Siyah beyaz', renk: 'turuncu', hiz: 'normal', muzik: 'enerjik', yazi: 'buyuk', filtre: 'siyahbeyaz', gecis: ['kay', 'kapi'], kisa: ['duz'], duzen: ['ikili', 'uclu'], egim: 0, nabiz: 0.008 },
  { id: 'retro', ad: 'Retro', renk: 'turuncu', hiz: 'normal', muzik: 'enerjik', yazi: 'daktilo', filtre: 'retro', gecis: ['isik', 'duz'], kisa: ['duz'], duzen: ['kartlar', 'kart'], egim: 0, nabiz: 0 },
  { id: 'sade', ad: 'Sade', renk: 'beyaz', hiz: 'normal', muzik: 'enerjik', yazi: 'ince', filtre: 'temiz', gecis: ['kay', 'erime'], kisa: ['duz'], duzen: ['ikili'], egim: 0, nabiz: 0 },
];
// v: vurgu, y: vurgu üstündeki yazı, a: açık ton, k ve k2: kapanışın koyu zemini
export const RENKLER = {
  turuncu: { ad: 'Turuncu', v: '#ff6d15', y: '#0e1b3d', a: '#ffc9a3', k: '#060c20', k2: '#16306f' },
  altin: { ad: 'Altın', v: '#e3b45c', y: '#1d1405', a: '#f8e6bd', k: '#110c05', k2: '#3b2a10' },
  gul: { ad: 'Gül', v: '#ff5c8a', y: '#2a0614', a: '#ffd3e0', k: '#1a0610', k2: '#5e1a38' },
  mor: { ad: 'Mor', v: '#b45cff', y: '#170430', a: '#e6ccff', k: '#0c0520', k2: '#3c1573' },
  mavi: { ad: 'Mavi', v: '#38b6ff', y: '#04192b', a: '#c8eaff', k: '#04101f', k2: '#0e3f70' },
  yesil: { ad: 'Yeşil', v: '#3ddc84', y: '#04200f', a: '#c9f7dc', k: '#04130b', k2: '#0e4a2d' },
  beyaz: { ad: 'Beyaz', v: '#ffffff', y: '#11151f', a: '#ffffff', k: '#0b0e16', k2: '#2a3145' },
};
export const HIZLAR = { sakin: 'Sakin', normal: 'Normal', hizli: 'Hızlı' };
export const stilBul = (id) => STILLER.find((s) => s.id === id) ?? STILLER[0];
