// Karelerin çizimi: fotoğraf yerleşimi, geçişler, renk katmanları, yazılar ve kapanış. Önizleme ve kayıt aynı kodu kullanır.
import { YELE, GOVDE, HARFLER, YAZI_KUTU, AMBLEM_KUTU } from '../lib/logo.js';

export const SANS = '"Montserrat Variable", Montserrat, sans-serif', EL_YAZISI = '"Great Vibes", cursive';
const EGIM = 0.7735, YON = [[-1, 0.4], [1, -0.4], [0.3, 1], [-0.3, -1]], TAU = Math.PI * 2;
export const kis = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), cik = (v) => 1 - (1 - kis(v)) ** 4, yum = (v) => { const p = kis(v); return p * p * (3 - 2 * p); };
export const tuval = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const zar = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; // hep aynı sırayı veren rasgelelik
const saydam = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
const buyut = (m) => m.toLocaleUpperCase('tr');

// geçiş: [süre (sn), çizen]. once: önceki karenin son hali, ciz: yeni kareyi çizer, p: 0-1, k: kaçıncı geçiş
const GECIS = {
  duz: [0],
  flas: [0.14, (r, x, once, ciz, p) => { ciz(); x.fillStyle = `rgba(255,255,255,${0.6 * (1 - p)})`; x.fillRect(0, 0, r.W, r.H); }],
  erime: [0.7, (r, x, once, ciz, p) => { ciz(); x.globalAlpha = 1 - yum(p); x.drawImage(once, 0, 0); x.globalAlpha = 1; }],
  karanlik: [0.8, (r, x, once, ciz, p) => { if (p < 0.45) x.drawImage(once, 0, 0); else ciz(); x.fillStyle = `rgba(0,0,0,${p < 0.45 ? yum(p / 0.45) : 1 - yum((p - 0.45) / 0.55)})`; x.fillRect(0, 0, r.W, r.H); }],
  egik: [0.36, (r, x, once, ciz, p0, k) => { // logonun eğimiyle silinir, önünden renkli bir bant geçer
    const { W, H, u } = r, e = H * EGIM, a = cik(p0) * (W + e), sol = k % 2, yol = (d) => { x.beginPath(); if (sol) { x.moveTo(-e, 0); x.lineTo(a + d, 0); x.lineTo(a + d - e, H); x.lineTo(-e, H); } else { x.moveTo(W - a - d + e, 0); x.lineTo(W + e, 0); x.lineTo(W + e, H); x.lineTo(W - a - d, H); } x.closePath(); };
    x.drawImage(once, 0, 0); x.fillStyle = r.renk.v; yol(3 * u); x.fill(); x.save(); yol(0); x.clip(); ciz(); x.restore();
  }],
  seritler: [0.55, (r, x, once, ciz, p) => {
    const { W, H } = r, N = 5; x.drawImage(once, 0, 0);
    for (let i = 0; i < N; i++) { const q = cik((p * 1.5 - i * 0.12) / 0.9); if (!q) continue; x.save(); x.beginPath(); r.dikey ? r.bantYolu(x, i / N, (i + 1) / N) : r.seritYolu(x, i / N, (i + 1) / N); x.clip(); x.beginPath(); if (r.dikey) x.rect(i % 2 ? W * (1 - q) : 0, 0, W * q, H); else x.rect(0, i % 2 ? H * (1 - q) : 0, W, H * q); x.clip(); ciz(); x.restore(); }
  }],
  yakin: [0.34, (r, x, once, ciz, p) => { const e = cik(p); r.yakinda(x, 1.32 - 0.32 * e, ciz); if (p < 0.55) { x.globalAlpha = 1 - p / 0.55; r.yakinda(x, 1 + 0.6 * e, () => x.drawImage(once, 0, 0)); x.globalAlpha = 1; } }],
  kay: [0.42, (r, x, once, ciz, p, k) => { const e = cik(p), [a, b] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k % 4], { W, H } = r; x.drawImage(once, -a * e * W, -b * e * H); x.save(); x.translate(a * (1 - e) * W, b * (1 - e) * H); x.beginPath(); x.rect(0, 0, W, H); x.clip(); ciz(); x.restore(); }],
  kapi: [0.5, (r, x, once, ciz, p, k) => { const e = cik(p), { W, H } = r; ciz(); if (k % 2) { const y = H / 2 * (1 - e); x.drawImage(once, 0, 0, W, H / 2, 0, y - H / 2, W, H / 2); x.drawImage(once, 0, H / 2, W, H / 2, 0, H - y, W, H / 2); } else { const y = W / 2 * (1 - e); x.drawImage(once, 0, 0, W / 2, H, y - W / 2, 0, W / 2, H); x.drawImage(once, W / 2, 0, W / 2, H, W - y, 0, W / 2, H); } }],
  isik: [0.6, (r, x, once, ciz, p) => { const { W, H } = r; ciz(); x.globalAlpha = 1 - yum(p); x.drawImage(once, 0, 0); x.globalAlpha = Math.sin(p * Math.PI); x.globalCompositeOperation = 'screen'; const m = x.createRadialGradient(W * (0.15 + 0.8 * p), H * 0.35, 0, W * (0.15 + 0.8 * p), H * 0.35, Math.max(W, H) * 0.7); m.addColorStop(0, '#fff1c9'); m.addColorStop(0.35, '#ff8a2a'); m.addColorStop(1, 'rgba(120,10,0,0)'); x.fillStyle = m; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }],
  bozulma: [0.24, (r, x, once, ciz, p, k) => { const { W, H, u } = r; ciz(); const s = Math.floor(p * 5); for (let i = 0; i < 9; i++) { const y = H * i / 9, h = H / 9 + 1, d = (zar(i + s * 13, k + 1) - 0.5) * 26 * u * (1 - p); x.drawImage(x.canvas, 0, y, W, h, d, y, W, h); if (zar(i, s + k) > 0.62) { x.globalCompositeOperation = 'screen'; x.fillStyle = i % 2 ? 'rgba(255,0,120,.5)' : 'rgba(0,210,255,.5)'; x.fillRect(d, y, W, h * 0.5); x.globalCompositeOperation = 'source-over'; } } }],
};
export const gecisSuresi = (ad) => GECIS[ad][0];

export class Ressam {
  constructor(W, H, stil, renk) {
    Object.assign(this, { W, H, u: Math.min(W, H) / 100, dikey: H > W * 1.2, yatay: W > H * 1.2, stil, renk });
    this.kucuk = [24, 12, 6, 3].map((k) => tuval(W / k, H / k)); this.zeminler = new Map(); this.parca = {};
  }
  yakinda(x, o, ciz) { x.save(); x.translate(this.W / 2, this.H / 2); x.scale(o, o); x.translate(-this.W / 2, -this.H / 2); ciz(); x.restore(); }
  // eğik bant (dikey ekran) ve eğik şerit (yatay ekran); a ve b 0-1 arası sınırlar
  bantYolu(x, a, b) { const d = this.stil.egim * this.W * 0.09, { W, H } = this, k = (v, y) => (v <= 0 ? 0 : v >= 1 ? H : v * H + y); x.moveTo(0, k(a, d)); x.lineTo(W, k(a, -d)); x.lineTo(W, k(b, -d)); x.lineTo(0, k(b, d)); x.closePath(); }
  seritYolu(x, a, b) { const d = this.stil.egim * this.H * 0.12, { W, H } = this, k = (v, y) => (v <= 0 ? 0 : v >= 1 ? W : v * W + y); x.moveTo(k(a, d), 0); x.lineTo(k(b, d), 0); x.lineTo(k(b, -d), H); x.lineTo(k(a, -d), H); x.closePath(); }

  /** Fotoğrafın bulanık hali. Fotoğraflar için bir kez hesaplanır, videoda her karede. */
  bulanik(s, sakla) {
    if (sakla && this.zeminler.has(s)) return this.zeminler.get(s);
    const { W, H, kucuk } = this, [k] = kucuk, b = Math.max(W / s.width, H / s.height) / 24 * 1.1; k.getContext('2d').drawImage(s, k.width / 2 - s.width * b / 2, k.height / 2 - s.height * b / 2, s.width * b, s.height * b);
    for (let j = 1; j < 4; j++) { const q = kucuk[j], c = q.getContext('2d'), o = kucuk[j - 1], r = q.width / o.width / 2; c.globalAlpha = 1; c.drawImage(o, 0, 0, q.width, q.height); c.globalAlpha = 0.5; c.drawImage(o, r, r, q.width, q.height); c.drawImage(o, -r, -r, q.width, q.height); }
    if (!sakla) return kucuk[3]; const z = tuval(kucuk[3].width, kucuk[3].height); z.getContext('2d').drawImage(kucuk[3], 0, 0); if (this.zeminler.size > 6) this.zeminler.delete(this.zeminler.keys().next().value); this.zeminler.set(s, z); return z;
  }
  /** Medyayı kutuya yerleştirir. Önemli yeri (odak) kadrajda tutar, yavaşça yaklaşır. tam: kutuyu her zaman doldur. */
  yerlestir(x, m, [kx, ky, kw, kh], { p = 0.5, i = 0, darbe = 0, tam = false } = {}) {
    const s = m.kaynak; if (!s) { x.fillStyle = this.renk.k; x.fillRect(kx, ky, kw, kh); return; }
    const sw = s.width, sh = s.height, kapla = Math.max(kw / sw, kh / sh), sig = Math.min(kw / sw, kh / sh), dolu = tam || sig / kapla > 0.56, z = (i % 2 ? 1.14 - 0.08 * p : 1.06 + 0.08 * p) + darbe, yon = YON[i % 4];
    if (!dolu) { const b = this.bulanik(s, !m.video), g = 1.12 - 0.06 * p; x.drawImage(b, kx - kw * (g - 1) / 2, ky - kh * (g - 1) / 2, kw * g, kh * g); x.fillStyle = 'rgba(6,10,24,.42)'; x.fillRect(kx, ky, kw, kh); }
    const o = (dolu ? kapla : Math.min(kapla, sig * 1.35)) * z, w = sw * o, h = sh * o, yer = (boy, kutu, od, y) => { const bos = boy - kutu; return bos <= 0 ? -bos / 2 : kis(kutu / 2 - od * boy + y * bos * (p - 0.5) * 0.5, -bos, 0); };
    x.drawImage(s, kx + yer(w, kw, m.odak[0], yon[0]), ky + yer(h, kh, m.odak[1], yon[1]), w, h);
  }
  /** Bir planın içeriği: tek kare, eğik paneller ya da masaya düşen kartlar. l: medyalar, g: geçen süre, once: önceki kare */
  icerik(x, plan, l, g, no, darbe, once) {
    const { W, H, u, renk, stil } = this, p = kis(g / plan.sn), k = no + plan.tur;
    if (plan.duzen === 'tek') return this.yerlestir(x, l[0], [0, 0, W, H], { p, i: k, darbe });
    if (plan.duzen === 'ikili' || plan.duzen === 'uclu') {
      const n = l.length, pay = stil.egim * (this.dikey ? W * 0.09 / H : H * 0.12 / W); if (once) x.drawImage(once, 0, 0); else { x.fillStyle = renk.k; x.fillRect(0, 0, W, H); }
      l.forEach((m, i) => {
        const q = cik((g - i * 0.1) / 0.4); if (!q) return; const a = i / n, b = (i + 1) / n, kay = (1 - q) * (i % 2 ? 1 : -1), bas = Math.max(0, a - pay), son = Math.min(1, b + pay); x.save(); x.translate(this.dikey ? kay * W : 0, this.dikey ? 0 : kay * H); x.beginPath(); this.dikey ? this.bantYolu(x, a, b) : this.seritYolu(x, a, b); x.save(); x.clip();
        this.yerlestir(x, m, this.dikey ? [0, bas * H, W, (son - bas) * H] : [bas * W, 0, (son - bas) * W, H], { p, i: k + i, tam: true, darbe }); x.restore(); x.lineWidth = 1.1 * u; x.strokeStyle = i % 2 ? '#fff' : renk.v; x.lineJoin = 'miter'; x.stroke(); x.restore();
      }); return;
    }
    // kart ve kartlar: bulanık zemin üstünde beyaz çerçeveli baskılar
    const z = this.bulanik(l[0].kaynak, true), g2 = 1.15 - 0.08 * p; x.globalAlpha = once ? cik(g / 0.3) : 1; if (once && x.globalAlpha < 1) { const a = x.globalAlpha; x.globalAlpha = 1; x.drawImage(once, 0, 0); x.globalAlpha = a; } x.drawImage(z, W / 2 - W * g2 / 2, H / 2 - H * g2 / 2, W * g2, H * g2); x.globalAlpha = 1; x.fillStyle = saydam(renk.k, 0.45 * (once ? cik(g / 0.3) : 1)); x.fillRect(0, 0, W, H);
    const cok = l.length > 1, yer = !cok ? [[0.5, this.dikey ? 0.44 : 0.5, -2.2]] : this.dikey ? [[0.4, 0.25, -7], [0.6, 0.49, 5], [0.42, 0.73, -3]] : [[0.2, 0.5, -6], [0.5, 0.48, 3], [0.8, 0.51, -3]], en = this.dikey ? (cok ? 62 : 80) * u : this.yatay ? (cok ? 50 : 104) * u : (cok ? 48 : 70) * u;
    l.forEach((m, i) => {
      const q = cok ? cik((g - i * Math.min(0.45, plan.sn / 5)) / 0.45) : 1; if (!q) return; const s = m.kaynak, oran = kis(s.width / s.height, 0.78, 1.5), kw = oran >= 1 ? en : en * oran, kh = oran >= 1 ? en / oran : en, c = 2 * u, alt = stil.filtre === 'retro' ? 8 * u : c, [ox, oy, aci] = yer[i];
      x.save(); x.translate(W * ox, H * oy); x.rotate((aci + (1 - q) * (i % 2 ? 14 : -14) + (p - 0.5) * 1.2) * Math.PI / 180); const o = (1 + 0.5 * (1 - q)) * (1 + 0.03 * p); x.scale(o, o); x.globalAlpha = kis(q * 2);
      x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(-kw / 2 - c + 1.4 * u, -kh / 2 - c + 2.2 * u, kw + 2 * c, kh + c + alt); x.fillStyle = '#fdfbf6'; x.fillRect(-kw / 2 - c, -kh / 2 - c, kw + 2 * c, kh + c + alt); x.beginPath(); x.rect(-kw / 2, -kh / 2, kw, kh); x.clip(); this.yerlestir(x, m, [-kw / 2, -kh / 2, kw, kh], { p, i: k + i, tam: true }); x.restore();
    }); x.globalAlpha = 1;
  }
  gecis(x, ad, once, ciz, g, k) { const [sure, f] = GECIS[ad]; if (!f || !once || g >= sure) ciz(); else f(this, x, once, ciz, kis(g / sure), k); }

  // --- renk katmanları ---
  kat(x, op, dolgu, alfa = 1) { x.globalCompositeOperation = op; x.globalAlpha = alfa; if (dolgu === 'kendisi') x.drawImage(x.canvas, 0, 0); else { x.fillStyle = dolgu; x.fillRect(0, 0, this.W, this.H); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  gecisli(x, ad, yap) { return (this.parca[ad] ??= yap()); }
  kenar(x, a) { const { W, H } = this, g = this.gecisli(x, 'kenar' + a, () => { const m = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.56); m.addColorStop(0, 'rgba(4,7,18,0)'); m.addColorStop(1, `rgba(4,7,18,${a})`); return m; }); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  cizgi(x, ad, yon, ...renkler) { return this.gecisli(x, ad, () => { const m = x.createLinearGradient(...yon); renkler.forEach((r, i) => m.addColorStop(i / (renkler.length - 1), r)); return m; }); }
  kum(x, n, a) { const k = this.gecisli(x, 'kum', () => { const c = tuval(220, 220), q = c.getContext('2d'), d = q.createImageData(220, 220); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 128 + (zar(i, 3) - 0.5) * 230; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); return x.createPattern(c, 'repeat'); }), f = Math.floor(n / 2), o = Math.max(1, this.u / 7); x.save(); x.scale(o, o); x.translate(-Math.floor(zar(f, 1) * 220), -Math.floor(zar(f, 2) * 220)); x.globalCompositeOperation = 'overlay'; x.globalAlpha = a; x.fillStyle = k; x.fillRect(0, 0, this.W / o + 220, this.H / o + 220); x.restore(); }
  toplar(x, t, adet, a) { // süzülen ışık topları
    const { W, H, u, renk } = this, b = this.gecisli(x, 'top', () => { const c = tuval(160, 160), q = c.getContext('2d'), m = q.createRadialGradient(80, 80, 0, 80, 80, 78); m.addColorStop(0, saydam(renk.a, 0.5)); m.addColorStop(0.78, saydam(renk.a, 0.42)); m.addColorStop(0.92, saydam(renk.a, 0.85)); m.addColorStop(1, saydam(renk.a, 0)); q.fillStyle = m; q.fillRect(0, 0, 160, 160); return c; });
    x.globalCompositeOperation = 'screen'; for (let i = 0; i < adet; i++) { const r = (3 + 10 * zar(i, 1) ** 2) * u, y = H * (1.1 - ((zar(i, 2) + t * (0.018 + 0.03 * zar(i, 3))) % 1.2)), xx = W * zar(i, 4) + Math.sin(t * 0.6 + i) * 3 * u; x.globalAlpha = a * (0.35 + 0.65 * zar(i, 5)) * (0.65 + 0.35 * Math.sin(t * 1.4 + i * 2)); x.drawImage(b, xx - r, y - r, r * 2, r * 2); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  }
  konfeti(x, t, adet) { const { W, H, u, renk } = this, l = [renk.v, '#ffffff', renk.a, '#ffd23f', '#3ec7ff']; for (let i = 0; i < adet; i++) { const y = ((zar(i, 6) + t * (0.12 + 0.16 * zar(i, 7))) % 1.15 - 0.08) * H, xx = (zar(i, 8) + Math.sin(t * 1.6 + i) * 0.03) * W, b = (1 + 1.5 * zar(i, 9)) * u; x.save(); x.translate(xx, y); x.rotate(t * (2 + 3 * zar(i, 10)) + i); x.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 4 + i * 1.3))); x.fillStyle = l[i % l.length]; x.fillRect(-b / 2, -b * 0.8, b, b * 1.6); x.restore(); } }
  /** Fotoğrafların üstüne gelen renk ve efektler. t: saniye, n: kare numarası */
  filtre(x, t, n, tarih) {
    const { W, H, u, renk } = this;
    switch (this.stil.filtre) {
      case 'temiz': this.kenar(x, 0.34); break;
      case 'romantik': this.kat(x, 'soft-light', '#ffb48a', 0.42); this.kat(x, 'screen', this.cizgi(x, 'r1', [0, 0, W, H], 'rgba(255,186,150,.34)', 'rgba(255,150,170,.04)', 'rgba(255,205,150,.24)')); this.kenar(x, 0.3); this.toplar(x, t, 26, 0.55); break;
      case 'sinema': this.kat(x, 'soft-light', 'kendisi', 0.35); this.kat(x, 'soft-light', this.cizgi(x, 's1', [0, 0, 0, H], '#12808f', '#5d6a78', '#f0913f'), 0.62); this.kat(x, 'multiply', '#f3ead9', 0.55); this.kenar(x, 0.62); this.kum(x, n, 0.1); { const b = this.dikey ? H * 0.075 : H * 0.11; x.fillStyle = '#000'; x.fillRect(0, 0, W, b); x.fillRect(0, H - b, W, b + 1); } break;
      case 'neon': this.kat(x, 'soft-light', 'kendisi', 0.4); this.kat(x, 'soft-light', this.cizgi(x, 'n1', [0, 0, W, H], renk.v, '#3a4bff', '#ff2a9d'), 0.75); this.kat(x, 'screen', this.cizgi(x, 'n2', [0, 0, W, H * 0.9], saydam(renk.v, 0.42), 'rgba(20,10,60,0)', 'rgba(0,190,255,.34)'), 0.75 + 0.25 * Math.sin(t * Math.PI * 2)); this.kenar(x, 0.6); { x.save(); x.strokeStyle = renk.a; x.lineWidth = 0.45 * u; x.shadowColor = renk.v; x.shadowBlur = 3.4 * u; x.strokeRect(4 * u, 4 * u, W - 8 * u, H - 8 * u); x.strokeRect(4 * u, 4 * u, W - 8 * u, H - 8 * u); x.restore(); } break;
      case 'parti': this.kat(x, 'soft-light', 'kendisi', 0.5); x.globalCompositeOperation = 'screen'; [[renk.v, 0], ['#3a7bff', 2.1], ['#ffb300', 4.2]].forEach(([r, f], i) => { const a = t * 1.7 + f, cx = W * (0.5 + 0.48 * Math.sin(a)), cy = H * (0.4 + 0.42 * Math.cos(a * 0.8 + i)), m = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.42); m.addColorStop(0, saydam(r, 0.4)); m.addColorStop(1, saydam(r, 0)); x.fillStyle = m; x.fillRect(0, 0, W, H); }); x.globalCompositeOperation = 'source-over'; this.kenar(x, 0.3); this.konfeti(x, t, 34); break;
      case 'siyahbeyaz': this.kat(x, 'saturation', '#808080'); this.kat(x, 'soft-light', 'kendisi', 0.65); this.kenar(x, 0.6); this.kum(x, n, 0.2); break;
      case 'retro': this.kat(x, 'saturation', '#8c8078', 0.3); this.kat(x, 'soft-light', '#ff9a4a', 0.5); this.kat(x, 'multiply', '#ffeccb', 0.85); this.kat(x, 'lighten', '#2c1d33'); { const s = 0.5 + 0.5 * Math.sin(t * 0.9), m = x.createRadialGradient(W * (1.02 - 0.12 * s), H * (0.2 + 0.5 * s), 0, W, H * (0.2 + 0.5 * s), Math.max(W, H) * 0.5); m.addColorStop(0, `rgba(255,120,30,${0.45 + 0.2 * s})`); m.addColorStop(1, 'rgba(200,30,0,0)'); this.kat(x, 'screen', m); } this.kenar(x, 0.45); this.kum(x, n, 0.26);
        { const k = 3 * u, r = 5 * u; x.fillStyle = '#0b0807'; x.beginPath(); x.rect(0, 0, W, H); x.roundRect?.(k, k, W - 2 * k, H - 2 * k, r); x.fill('evenodd'); if (tarih) { x.font = `700 ${3.7 * u}px ${SANS}`; x.textAlign = 'right'; x.fillStyle = '#ffa63d'; x.shadowColor = '#ff5a00'; x.shadowBlur = 1.6 * u; x.fillText(tarih, W - 8 * u, H - (this.dikey ? 14 : 8.5) * u); x.shadowBlur = 0; x.shadowColor = 'transparent'; } } break;
    }
  }

  // --- yazılar ---
  olc(x, m, font, enBoy, enGenis, ara = 0) { x.font = font(100); try { x.letterSpacing = `${100 * ara}px`; } catch {} const w = x.measureText(m).width || 1; const b = Math.min(enBoy, enGenis * 100 / w); x.font = font(b); try { x.letterSpacing = `${b * ara}px`; } catch {} return b; }
  golge(x, a = 0.78, bas = 0.42) { const { W, H } = this, s = this.gecisli(x, 'golge' + a + bas, () => { const m = x.createLinearGradient(0, H * bas, 0, H); m.addColorStop(0, 'rgba(5,8,20,0)'); m.addColorStop(1, `rgba(5,8,20,${a})`); return m; }); x.fillStyle = s; x.fillRect(0, 0, W, H); }
  /** ust ve alt: iki satırlık yazı. g: başlayalı geçen süre, kalan: bitmesine kalan süre */
  yazi(x, ust, alt, g, kalan) { if (!ust && !alt) return; x.save(); this['yazi_' + this.stil.yazi](x, ust || alt, ust ? alt : '', g, kalan, kis(kalan / 0.22)); x.restore(); try { x.letterSpacing = '0px'; } catch {} }
  yazi_levha(x, ust, alt, g, kalan) {
    const { W, H, u, renk } = this; this.golge(x, 0.8 * kis(kalan / 0.2) * kis(g / 0.2) > 0.4 ? 0.8 : 0.4); x.textAlign = 'left'; x.font = `850 100px ${SANS}`; const en = (m) => x.measureText(m).width + 157, boy = Math.min(16 * u, W * 0.84 * 100 / Math.max(en(ust), alt ? en(alt) * 0.62 : 0)), y0 = H * (this.dikey ? 0.7 : alt ? 0.76 : 0.86);
    [[ust, boy, renk.v, renk.y, 0.06, y0], [alt, boy * 0.62, renk.v === '#ffffff' ? renk.k2 : '#fff', renk.v === '#ffffff' ? '#fff' : renk.k, 0.18, y0 + boy * 1.17]].forEach(([m, b, zemin, yazi, d, y]) => { const p = cik((g - d) / 0.38), q = kis((0.16 - kalan) / 0.16) ** 2; if (!m || !p) return; x.font = `850 ${b}px ${SANS}`; const w = x.measureText(m).width + b * 1.05, h = b * 1.22, e = h * 0.42, l = W * 0.08 - (1 - p) * W + q * W * 1.1; x.fillStyle = zemin; x.beginPath(); x.moveTo(l + e, y - h * 0.79); x.lineTo(l + w + e, y - h * 0.79); x.lineTo(l + w, y + h * 0.21); x.lineTo(l, y + h * 0.21); x.fill(); x.fillStyle = yazi; x.fillText(m, l + b * 0.62, y); });
  }
  yazi_zarif(x, ust, alt, g, kalan, son) {
    const { W, H, u, renk } = this, y = H * (this.dikey ? 0.73 : 0.8); x.globalAlpha = kis(g / 0.5) * son; this.golge(x, 0.62); x.textAlign = 'center'; const b = this.olc(x, ust, (k) => `400 ${k}px ${EL_YAZISI}`, 19 * u, W * 0.84), w = x.measureText(ust).width, q = yum(g / 1.1);
    x.save(); x.beginPath(); x.rect(W / 2 - w / 2 - b * 0.3, y - b * 1.2, (w + b * 0.6) * q, b * 1.8); x.clip(); x.shadowColor = 'rgba(20,8,4,.55)'; x.shadowBlur = 2.6 * u; x.fillStyle = '#fffaf2'; x.fillText(ust, W / 2, y); x.restore();
    if (alt) { const p = yum((g - 0.5) / 0.6), c = 16 * u * p; x.globalAlpha *= p; x.fillStyle = renk.v; x.fillRect(W / 2 - c / 2, y + b * 0.36, c, 0.35 * u); this.olc(x, buyut(alt), (k) => `650 ${k}px ${SANS}`, 3.9 * u, W * 0.8, 0.2); x.fillStyle = '#fff'; x.fillText(buyut(alt), W / 2 + 0.4 * u, y + b * 0.36 + 7 * u); }
  }
  yazi_altyazi(x, ust, alt, g, kalan, son) {
    const { W, H, u, renk } = this, y = H * (this.dikey ? 0.8 : 0.78), p = yum(g / 0.7); x.globalAlpha = p * son; this.golge(x, 0.55, 0.55); x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 1.6 * u; this.olc(x, buyut(ust), (k) => `700 ${k}px ${SANS}`, 6.6 * u, W * 0.82, 0.16 + 0.05 * p); x.fillStyle = '#fff'; x.fillText(buyut(ust), W / 2, y);
    if (alt) { x.globalAlpha = yum((g - 0.35) / 0.6) * son; this.olc(x, alt, (k) => `600 ${k}px ${SANS}`, 4.2 * u, W * 0.8, 0.03); x.fillStyle = renk.v; x.fillText(alt, W / 2, y + 7 * u); }
  }
  yazi_neon(x, ust, alt, g, kalan, son) {
    const { W, H, u, renk } = this, yanik = g > 0.42 || (g > 0.05 && g < 0.1) || (g > 0.18 && g < 0.28), y = H * (this.dikey ? 0.71 : 0.78); this.golge(x, 0.7); x.globalAlpha = (yanik ? 1 : 0.22) * son; x.textAlign = 'center'; x.lineJoin = 'round';
    const yak = (m, b, yy, r) => { x.shadowColor = r; x.shadowBlur = (yanik ? 6 : 1) * u; x.strokeStyle = r; x.lineWidth = b * 0.13; x.strokeText(m, W / 2, yy); x.strokeText(m, W / 2, yy); x.shadowBlur = 0; x.fillStyle = '#fff'; x.fillText(m, W / 2, yy); };
    const b = this.olc(x, ust, (k) => `850 ${k}px ${SANS}`, 15 * u, W * 0.82); yak(ust, b, y, renk.v); if (alt && g > 0.2) { const c = this.olc(x, alt, (k) => `700 ${k}px ${SANS}`, 7.4 * u, W * 0.78); yak(alt, c, y + 11.5 * u, '#17c8ff'); }
  }
  yazi_buyuk(x, ust, alt, g, kalan, son) {
    const { W, H, u, renk } = this, l = [...ust.replace(/ (ve|ile|&) /gi, ' $1\u00a0').split(' '), ...(alt ? [alt] : [])].reduce((a, k) => { const s = a.at(-1); if (s && a.length < 4 && k !== alt && (s + ' ' + k).length <= 9) a[a.length - 1] = s + ' ' + k; else a.push(k); return a; }, []).slice(0, 4), boy = l.map((m) => this.olc(x, buyut(m), (k) => `900 ${k}px ${SANS}`, (this.yatay ? 17 : 25) * u, W * 0.86, -0.03)), ara = (i) => boy[i] * 0.78 + (i ? boy[i - 1] * 0.17 : 0), top = boy.reduce((a, _, i) => a + ara(i), 0); let y = H * (this.dikey ? 0.82 : 0.93) - top; this.golge(x, 0.72, 0.3); x.textAlign = 'left';
    l.forEach((m, i) => { const b = boy[i], q = cik((g - 0.04 - i * 0.25) / 0.22); y += ara(i); if (!q) return; x.save(); x.globalAlpha = kis(q * 1.6) * son; x.translate(W * 0.07, y); const o = 1 + 0.45 * (1 - q); x.scale(o, o); x.font = `900 ${b}px ${SANS}`; try { x.letterSpacing = `${-0.03 * b}px`; } catch {} x.fillStyle = i === l.length - 1 && l.length > 1 ? renk.v : '#fff'; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 2 * u; x.fillText(buyut(m), 0, 0); x.restore(); });
  }
  yazi_daktilo(x, ust, alt, g, kalan, son) {
    const { W, H, u } = this, y = H * (this.dikey ? 0.76 : 0.78), hep = [ust, alt].filter(Boolean), kac = Math.floor(g * 22); this.golge(x, 0.6); x.globalAlpha = son; x.textAlign = 'left'; x.shadowColor = 'rgba(255,110,20,.75)'; x.shadowBlur = 2.2 * u; let gecen = 0;
    hep.forEach((m, i) => { const b = this.olc(x, m, (k) => `750 ${k}px ${SANS}`, (i ? 5.4 : 8.8) * u, W * 0.78), yaz = m.slice(0, Math.max(0, kac - gecen)), yy = y + (i ? 9 * u : 0); x.fillStyle = i ? '#ffd9a8' : '#fff4dd'; x.fillText(yaz, W * 0.1, yy); if (kac >= gecen && (kac < gecen + m.length || (i === hep.length - 1 && Math.floor(g * 3) % 2 === 0))) x.fillRect(W * 0.1 + x.measureText(yaz).width + 0.8 * u, yy - b * 0.72, b * 0.09, b * 0.86); gecen += m.length; });
  }
  yazi_ince(x, ust, alt, g, kalan, son) {
    const { W, H, u, renk } = this, y = H * (this.dikey ? 0.75 : 0.83), p = cik(g / 0.5); this.golge(x, 0.6); x.globalAlpha = p * son; x.textAlign = 'left'; const b = this.olc(x, ust, (k) => `750 ${k}px ${SANS}`, 9 * u, W * 0.78, -0.01), h = b * 0.95 + (alt ? 6.4 * u : 0); x.fillStyle = renk.v; x.fillRect(W * 0.08, y - b * 0.8, 0.9 * u, h * p); x.fillStyle = '#fff'; x.fillText(ust, W * 0.08 + 3.6 * u + (1 - p) * 5 * u, y);
    if (alt) { const q = cik((g - 0.15) / 0.5); x.globalAlpha = q * son; this.olc(x, alt, (k) => `550 ${k}px ${SANS}`, 4.7 * u, W * 0.76); x.fillStyle = renk.a; x.fillText(alt, W * 0.08 + 3.6 * u + (1 - q) * 5 * u, y + 6.6 * u); }
  }

  // --- logo ve kapanış ---
  amblem(x, sol, ust, en, p = 1) { const o = en / AMBLEM_KUTU.w; x.save(); x.translate(sol, ust); x.scale(o, o); x.translate(-AMBLEM_KUTU.x, -AMBLEM_KUTU.y); x.fillStyle = '#fff'; x.fill(new Path2D(GOVDE)); x.globalAlpha *= p; x.fillStyle = '#ff6d15'; x.fill(new Path2D(YELE)); x.restore(); return AMBLEM_KUTU.h * o; }
  harfler(x, orta, ust, en, p = () => 1) { const o = en / YAZI_KUTU.w; HARFLER.forEach((h, i) => { const q = p(i); x.save(); x.globalAlpha *= q; x.translate(orta - en / 2, ust + (1 - q) * 5 * this.u); x.scale(o, o); x.translate(-YAZI_KUTU.x, -YAZI_KUTU.y); x.fillStyle = '#fff'; x.fill(new Path2D(h)); x.restore(); }); return YAZI_KUTU.h * o; }
  kose(x) { const { W, u } = this; x.save(); x.shadowColor = 'rgba(5,10,26,.6)'; x.shadowBlur = 1.3 * u; this.amblem(x, W - 17 * u, (this.dikey ? 14 : 6) * u, 11 * u); x.restore(); }
  satir(x, m, font, b, renk, y, p) { if (!m || !p) return; x.save(); x.globalAlpha *= p; this.olc(x, m, font, b, this.W * 0.86); x.fillStyle = renk; x.textAlign = 'center'; x.fillText(m, this.W / 2, y + (1 - p) * 3 * this.u); x.restore(); }
  huzmeler(x, g) { const { W, H, u, renk } = this; x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.26 + Math.sin(g * 1.3 + i * 1.7) * 0.12, bas = W * (i + 0.5) / 6, r = Math.hypot(W, H) * 0.8, q = x.createLinearGradient(bas, 0, bas + Math.sin(a) * r, r); q.addColorStop(0, i % 2 ? saydam(renk.v, 0.5) : 'rgba(110,150,255,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.beginPath(); x.moveTo(bas - u, 0); x.lineTo(bas + u, 0); x.lineTo(bas + Math.sin(a + 0.08) * r, r); x.lineTo(bas + Math.sin(a - 0.08) * r, r); x.fill(); } x.restore(); }
  /** Kapanış. a.kapanis 'marka': büyük Zafotek logosu ve telefon; 'isim': çiftin ya da etkinliğin adı, altta küçük logo. */
  kapanis(x, g, a, m, n) {
    const { W, H, u, renk, yatay, dikey } = this, dik = (r) => { const s = x.createLinearGradient(0, 0, 0, H); s.addColorStop(0, renk.k); s.addColorStop(1, renk.k2); x.fillStyle = s; x.globalAlpha = r; x.fillRect(0, 0, W, H); x.globalAlpha = 1; };
    if (a.kapanis === 'marka') {
      dik(1); this.huzmeler(x, g); const k = (yatay ? 34 : dikey ? 46 : 36) * u, ah = AMBLEM_KUTU.h * k / AMBLEM_KUTU.w, ust = H * (dikey ? 0.29 : yatay ? 0.1 : 0.12), z = 1 + 0.5 * (1 - cik(g / 0.3)); x.save(); x.translate(W / 2, ust + ah / 2); x.scale(z, z); this.amblem(x, -k / 2, -ah / 2, k, cik((g - 0.15) / 0.3)); x.restore();
      const y1 = ust + ah + 5 * u, y2 = y1 + this.harfler(x, W / 2, y1, k * 1.22, (i) => cik((g - 0.2 - i * 0.04) / 0.35)); x.save(); x.textAlign = 'center'; x.globalAlpha = cik((g - 0.5) / 0.4); x.font = `700 ${3.1 * u}px ${SANS}`; try { x.letterSpacing = `${2.2 * u}px`; } catch {} x.fillStyle = '#fff'; x.fillText('PRESENTS', W / 2, y2 + 6.4 * u); x.restore();
      this.satir(x, a.slogan, (b) => `650 ${b}px ${SANS}`, 4.2 * u, '#fff', y2 + (yatay ? 15 : 20) * u, cik((g - 0.7) / 0.4)); this.satir(x, a.telefon, (b) => `800 ${b}px ${SANS}`, 8.4 * u, renk.v === '#ffffff' ? '#ff6d15' : renk.v, y2 + (yatay ? 25 : 31) * u, cik((g - 0.85) / 0.4)); return;
    }
    if (m?.kaynak) { const z = this.bulanik(m.kaynak, !m.video), o = 1.16 - 0.03 * g; x.drawImage(z, W / 2 - W * o / 2, H / 2 - H * o / 2, W * o, H * o); dik(0.74); } else dik(1);
    if (this.stil.filtre === 'parti') this.konfeti(x, g + 3, 46); else if (this.stil.filtre === 'siyahbeyaz' || this.stil.filtre === 'retro') this.kum(x, n, 0.16); else this.toplar(x, g + 5, 20, 0.5);
    const el = this.stil.yazi === 'zarif', y = H * (dikey ? 0.43 : 0.42), b = (el ? 21 : 12.5) * u, ad = this.stil.yazi === 'buyuk' ? buyut(a.isim) : a.isim; if (ad) { x.save(); const s = 1 + 0.12 * (1 - cik(g / 0.6)); x.translate(W / 2, y); x.scale(s, s); x.translate(-W / 2, -y); this.satir(x, ad, (k) => (el ? `400 ${k}px ${EL_YAZISI}` : `850 ${k}px ${SANS}`), b, '#fff', y, yum(g / 0.6)); x.restore(); }
    const p = yum((g - 0.35) / 0.5), c = 20 * u * p; if (ad) { x.fillStyle = renk.v; x.fillRect(W / 2 - c / 2, y + 6 * u, c, 0.5 * u); } this.satir(x, a.kapanisAlt, (k) => `650 ${k}px ${SANS}`, 5 * u, renk.a, y + 14.5 * u, p);
    // isim yazılmadıysa logo ortaya ve büyük gelir
    const o = (ad ? 1 : 1.7) * u, q = cik((g - (ad ? 0.7 : 0.25)) / 0.5), ly = H * (!ad ? 0.42 : dikey ? 0.8 : 0.78); x.save(); x.globalAlpha = q; const h = this.amblem(x, W / 2 - 19 * o, ly, 9 * o); this.harfler(x, W / 2 + 6.6 * o, ly + h / 2 - 2 * o, 26 * o); x.restore(); this.satir(x, a.slogan, (k) => `600 ${k}px ${SANS}`, 3.1 * o, '#fff', ly + h + 5.4 * o, q);
  }
}
