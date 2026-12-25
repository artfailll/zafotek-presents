// Edit planı: hangi kare ne zaman, nasıl görünecek. Saf hesap, tarayıcıya ihtiyaç duymaz.
export const BOYUT = { dikey: [1080, 1920], kare: [1080, 1080], yatay: [1920, 1080] }, SURELER = [15, 21, 29, 45, 59], KARE = 30, KAPANIS = 3;

// Kesim ritimleri, birim başına. Hazır müziklerde birim 1 saniyedir; kendi şarkınızda vuruşlara göre bulunur.
const DESEN = {
  sakin: [[4, 3, 3, 2], [3, 2, 3, 2, 2], [2]],
  normal: [[2, 1, 1, 2, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1, 2, 1, 1, 2], [1]],
  hizli: [[1, 1, 0.5, 0.5, 1, 1, 0.5, 0.5, 1, 1], [1, 0.5, 0.5]],
};
const KAC = { tek: 1, kart: 1, ikili: 2, uclu: 3, kartlar: 3 };
/** Deseni baştan sona tekrarlar, son parçayı süreye tam oturtur. */
function doldur(desen, govde) {
  const l = []; let t = 0, i = 0;
  while (t < govde - 1e-6) { let s = Math.min(desen[i++ % desen.length], govde - t); if (govde - t - s < 0.5) s = govde - t; l.push(s); t += s; }
  return l;
}
/** Bu hızda ve sürede rahatça görünen fotoğraf sayısı. Sakin hızda toplu kareler de hesaba katılır, yoksa video gereksiz uzar. */
export const kapasite = (hiz, sure) => (hiz === 'sakin' ? Math.floor(doldur(DESEN.sakin[1], sure - KAPANIS).length * 1.3) : doldur(DESEN[hiz][0], sure - KAPANIS).length);
/** Fotoğraf sayısına yakışan süre. */
export const uygunSure = (adet, hiz) => SURELER.find((s) => kapasite(hiz, s) >= adet) ?? SURELER.at(-1);

/**
 * @param {{ adet: number, govde: number, hiz: string, duzenler?: string[], videolar?: Set<number>, ters?: number }} a
 *   govde: kapanış dışındaki birim sayısı. ters: yönü ekrana uymayan fotoğrafların oranı; toplu kareler bunları boşluksuz gösterir
 * @returns {{ t: number, sure: number, duzen: string, sira: number[], tur: number }[]}
 */
export function planla({ adet, govde, hiz, duzenler = [], videolar = new Set(), ters = 0 }) {
  // toplu kareler: çok fotoğraf varsa sığdırmak, azsa akışı canlandırmak için
  const toplu = adet >= 4 ? duzenler.filter((d) => KAC[d] > 1) : [], adaylar = (l) => l.map((s, i) => (s >= 1.5 && i ? i : -1)).filter((i) => i > 0), yari = (l) => Math.ceil(adaylar(l).length / 2);
  const alir = (l) => l.length + (toplu.length ? Array.from({ length: yari(l) }, (_, k) => KAC[toplu[k % toplu.length]] - 1).reduce((x, y) => x + y, 0) : 0);
  let l; for (const d of DESEN[hiz]) { l = doldur(d, govde); if (adet <= alir(l)) break; }
  if (toplu.length && adet > alir(l)) l = birlestir(l, Math.ceil((adet - l.length) / 1.5)); // kısa kareleri ikişer ikişer toplu kareye çevirir
  const aday = adaylar(l);
  const diz = (kac) => {
    const yer = new Set(Array.from({ length: kac }, (_, k) => aday[Math.floor((k + 0.5) * aday.length / kac)])), plan = []; let t = 0, no = 0, borc = 0, k = 0;
    l.forEach((sure, i) => {
      if (yer.has(i)) borc++;
      let duzen = 'tek', sira = [no % adet];
      if (borc && i && sure >= 1.5) { const d = toplu[k % toplu.length], s = Array.from({ length: KAC[d] }, (_, j) => (no + j) % adet); if (!s.some((x) => videolar.has(x))) { duzen = d; sira = s; borc--; k++; } } // sırada video varsa toplu kare bir sonraki yere kayar
      if (duzen === 'tek' && duzenler.includes('kart') && i % 3 === 2 && sure >= 1 && !videolar.has(sira[0])) duzen = 'kart';
      plan.push({ t, sure, duzen, sira, tur: Math.floor(no / adet) }); no += sira.length; t += sure;
    });
    return { plan, no };
  };
  if (!toplu.length) return diz(0).plan;
  let kac = Math.min(aday.length, ters > 0.5 && adet >= 6 ? yari(l) : Math.max(1, Math.round(aday.length / 4))), p = diz(kac);
  while (p.no < adet && kac < aday.length) p = diz(++kac);
  return p.plan;
}
/** Bu ayarlarla en çok kaç fotoğraf görünür. */
export function enCok(a) { const kul = (adet) => new Set(planla({ ...a, adet, videolar: undefined }).flatMap((p) => p.sira)).size; let n = kul(200); while (n > 1 && kul(n) < n) n--; return n; }
function birlestir(l, kac) {
  const y = [...l]; let i = y.length - 2;
  while (kac > 0 && i > 1) { if (y[i] + y[i + 1] <= 2) { y.splice(i, 2, y[i] + y[i + 1]); kac--; i -= 4; } else i--; }
  return y;
}

/** Yazıların zamanı. Toplu karelerin üstüne yazı gelmez. */
export function yaziPlani(plan, yazilar, govde, sakin) {
  const boy = sakin ? 4 : 2, l = []; if (!yazilar.length) return l;
  const bos = []; for (let t = 0; t + 2 <= govde + 1e-6; t += boy) if (!plan.some((p) => KAC[p.duzen] > 1 && p.t < t + boy - 1e-6 && p.t + p.sure > t + 1e-6)) bos.push(t);
  const [ilk, ...diger] = yazilar, son = (t) => Math.min(govde, t + boy, ...plan.filter((p) => KAC[p.duzen] > 1 && p.t >= t + 2).map((p) => p.t)); l.push({ t: 0, son: son(0), yazi: ilk });
  const yer = bos.filter((t) => t > 0), n = Math.min(diger.length, yer.length);
  for (let i = 0; i < n; i++) { const t = yer[Math.floor(i * yer.length / n)]; l.push({ t, son: son(t), yazi: diger[i] }); }
  return l;
}
/** Yazıyı büyük ve küçük iki satıra böler. */
export function bol(m) {
  const k = String(m).trim().split(/\s+/).filter(Boolean); if (k.length < 2) return [k[0] ?? '', ''];
  const n = k.join(' ').length; let en = 1, fark = Infinity;
  for (let i = 1; i < k.length; i++) { const f = Math.abs(k.slice(0, i).join(' ').length - n * 0.42) + (k[i - 1].length < 3 ? 3 : 0); if (f < fark) { fark = f; en = i; } }
  return [k.slice(0, en).join(' '), k.slice(en).join(' ')];
}

/**
 * Yer yetmiyorsa bulanık ve birbirinin aynısı olanları eler, sırayı bozmaz.
 * @param {{ netlik?: number, isik?: number, iz?: number[], video?: boolean }[]} l
 * @returns {{ kalan: number[], elenen: Map<number, string> }}
 */
export function sec(l, kac) {
  const elenen = new Map(), fark = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) { let x = a[i] ^ b[i]; while (x) { n += x & 1; x >>>= 1; } } return n; };
  if (l.length <= kac) return { kalan: l.map((_, i) => i), elenen };
  const net = l.map((o) => o.netlik ?? 1e9), orta = [...net].sort((a, b) => a - b)[Math.floor(net.length / 2)] || 1, puan = l.map((o, i) => (o.video ? 3 : Math.min(2, net[i] / orta) - (o.isik < 28 || o.isik > 236 ? 0.8 : 0)));
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < Math.min(l.length, i + 6); j++) if (!elenen.has(i) && !elenen.has(j) && l[i].iz && l[j].iz && fark(l[i].iz, l[j].iz) <= 7) elenen.set(puan[i] < puan[j] ? i : j, 'benzer');
  let kalan = l.map((_, i) => i).filter((i) => !elenen.has(i));
  if (kalan.length < kac) { const geri = [...elenen.keys()].sort((a, b) => puan[b] - puan[a]).slice(0, kac - kalan.length); geri.forEach((i) => elenen.delete(i)); kalan = [...kalan, ...geri].sort((a, b) => a - b); }
  while (kalan.length > kac) { const i = kalan.reduce((a, b) => (puan[b] < puan[a] ? b : a)); elenen.set(i, puan[i] < 0.6 ? 'bulanık' : 'sığmadı'); kalan = kalan.filter((x) => x !== i); }
  return { kalan, elenen };
}
