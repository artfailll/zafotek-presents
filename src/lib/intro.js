// Zafotek Presents intro motoru. ciz(ctx, W, H, t) saf bir fonksiyondur: aynı t her zaman aynı kareyi verir,
// bu yüzden sitede canlı oynar, scripts/video.mjs içinde kare kare videoya çevrilir.
import { RENK, YELE, GOVDE, HARFLER } from './logo.js';
import { sahneCiz, SAHNELER, rasgele } from './sahneler.js';
import { KESIMLER, HARF_ANI, PATLAMA, REKLAM, KAPANIS } from './zaman.js';

const kis = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ara = (t, a, b) => kis((t - a) / (b - a));
const cik = (x) => 1 - (1 - x) ** 4;
const gec = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const EGIM = 0.7735; // logodaki çapraz kenar: her 1 birim yükseklikte 0,7735 birim yatay
const YAZI = '"Montserrat Variable", Montserrat, sans-serif';

export function introKur({ W, H, tuval }) {
  const yele = new Path2D(YELE), govde = new Path2D(GOVDE), harf = new Path2D(HARFLER.join(''));
  const u = Math.min(W, H) / 100, dik = H > W;
  const kareler = SAHNELER.map((_, i) => { const k = tuval(W, H); sahneCiz(k.getContext('2d'), i, W, H); return k; });
  const r = rasgele(77);
  const kivilcim = Array.from({ length: 110 }, () => ({ a: r() * 6.283, h: 0.25 + r() * 0.95, b: 0.12 + r() * 0.5, o: 0.7 + r() * 2.2, s: r() }));
  const kor = Array.from({ length: 46 }, () => ({ x: r(), y: r(), v: 0.03 + r() * 0.09, b: 0.1 + r() * 0.3, f: r() * 6 }));
  const olcek = Math.min((W * (dik ? 0.86 : 0.7)) / 749, (H * 0.68) / 765); // tam logo

  const sahne = (ctx, i, z = 1) => { const w = W * z, h = H * z; ctx.drawImage(kareler[i % kareler.length], (W - w) / 2, (H - h) / 2, w, h); };

  // Logo açısıyla kesilen sayfa: p 0→1 ekranı kaplar
  function sayfa(ctx, p, yon, icerik, serit = RENK.beyaz) {
    const e = H * EGIM, x = -e + (1 - p) * (W + e);
    const kes = (d) => { ctx.beginPath(); if (yon > 0) { ctx.moveTo(x - d + e, 0); ctx.lineTo(W + e, 0); ctx.lineTo(W + e, H); ctx.lineTo(x - d, H); } else { ctx.moveTo(W - x + d, 0); ctx.lineTo(-e, 0); ctx.lineTo(-e, H); ctx.lineTo(W - x + d - e, H); } ctx.closePath(); };
    if (p < 1) { ctx.fillStyle = 'rgba(6,12,32,.45)'; kes(5 * u); ctx.fill(); ctx.fillStyle = serit; kes(2.2 * u); ctx.fill(); }
    ctx.save(); if (p < 1) { kes(0); ctx.clip(); } icerik(); ctx.restore();
  }
  function kesimBul(t) { let i = 0; while (i + 1 < KESIMLER.length && KESIMLER[i + 1] <= t) i++; return i; }
  function cevir(ctx, t) {
    const i = kesimBul(t), b = KESIMLER[i], s = (KESIMLER[i + 1] ?? b + 0.25) - b;
    const p = cik(ara(t, b, b + Math.min(0.24, s * 0.7)));
    if (i && p < 1) sahne(ctx, i - 1, 1.02);
    else if (!i) { ctx.fillStyle = '#060c20'; ctx.fillRect(0, 0, W, H); }
    sayfa(ctx, p, i % 2 ? 1 : -1, () => sahne(ctx, i, 1.14 - 0.12 * ara(t, b, b + s)), i % 3 ? RENK.beyaz : RENK.turuncu);
  }
  function zeminCiz(ctx, guc = 1) {
    ctx.fillStyle = RENK.lacivert; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.62);
    g.addColorStop(0, `rgba(58,87,165,${0.42 * guc})`); g.addColorStop(1, 'rgba(6,12,32,.75)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function isiklar(ctx, t, guc) {
    for (let i = 0; i < 6; i++) {
      const x = W * (0.04 + i * 0.184), a = Math.sin(t * 0.9 + i * 1.3) * 0.38 + (0.5 - x / W) * 0.6, uz = H * 1.25;
      ctx.save(); ctx.translate(x, H * 1.04); ctx.rotate(a);
      const g = ctx.createLinearGradient(0, 0, 0, -uz), c = i % 2 ? '255,109,21' : '190,208,255'; g.addColorStop(0, `rgba(${c},${0.3 * guc})`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-0.8 * u, 0); ctx.lineTo(0.8 * u, 0); ctx.lineTo(13 * u, -uz); ctx.lineTo(-13 * u, -uz); ctx.fill(); ctx.restore();
    }
  }
  // Harfler 2000x1125 logo koordinatlarında; k = kamera
  function kamera(ctx, s, mx, my, icerik) { ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-mx, -my); icerik(); ctx.restore(); }
  function kabartma(ctx, yol, derin, renk, kural, s = 1) { ctx.fillStyle = renk; const n = Math.min(90, Math.ceil(derin * Math.max(1, s / 1.8))); for (let j = n; j > 0; j--) { const i = (j / n) * derin; ctx.save(); ctx.translate(i * 0.62, i * 0.8); ctx.fill(yol, kural); ctx.restore(); } }

  function harfOlcek(t) {
    const p = gec(ara(t, HARF_ANI - 0.35, 6.6)), son = (W * (dik ? 0.88 : 0.74)) / 749;
    return [Math.exp(Math.log(son * 11) * (1 - p) + Math.log(son) * p) * (1 + 0.05 * ara(t, 6.4, 7)), p];
  }
  function harfDonemi(ctx, t) {
    zeminCiz(ctx, 0.8); isiklar(ctx, t, 0.6 * ara(t, 5.4, 6.4));
    const [s, p] = harfOlcek(t), mx = 1111 - 111 * p, my = 800 + 16 * p, i = kesimBul(t);
    kamera(ctx, s, mx, my, () => {
      kabartma(ctx, harf, 13, '#c43f06', 'evenodd', s);
      ctx.save(); ctx.clip(harf, 'evenodd');
      // yakın planda sahne ekranı doldurur, uzaklaşınca harflere yan yana dizilir; geçiş hep bir kesim anına denk gelir
      if (W / harfOlcek(KESIMLER[i])[0] < 420) { const bw = (W / s) * 1.04, bh = (H / s) * 1.04; ctx.drawImage(kareler[i % kareler.length], mx - bw / 2, my - bh / 2, bw, bh); }
      else { const adet = dik ? 6 : 4, bw = 764 / adet, bh = Math.max((bw * H) / W, 124), gw = (bh * W) / H; for (let k = 0; k < adet; k++) { ctx.save(); ctx.beginPath(); ctx.rect(618 + k * bw, 740, bw + 0.5, 150); ctx.clip(); ctx.drawImage(kareler[(i + k * 3) % kareler.length], 618 + (k + 0.5) * bw - gw / 2, 816 - bh / 2, gw, bh); ctx.restore(); } }
      const beyaz = ara(t, 6.45, 6.95); if (beyaz) { ctx.fillStyle = `rgba(255,255,255,${beyaz})`; ctx.fillRect(500, 700, 1000, 260); }
      ctx.restore();
      ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.min(3, (0.55 * u) / s); ctx.stroke(harf);
    });
  }
  function kivilcimlar(ctx, g, y) {
    if (g < 0 || g > 3) return;
    ctx.lineCap = 'round';
    for (const k of kivilcim) {
      const q = g / k.o; if (q >= 1) continue;
      const d = (1 - (1 - q) ** 3) * k.h * Math.max(W, H) * 0.62, x = W / 2 + Math.cos(k.a) * d, yy = y + Math.sin(k.a) * d * 0.8 + g * g * 5 * u, iz = (1 - q) * 5 * u;
      ctx.strokeStyle = k.s > 0.4 ? `rgba(255,109,21,${1 - q})` : `rgba(255,255,255,${1 - q})`; ctx.lineWidth = k.b * u;
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - Math.cos(k.a) * iz, yy - Math.sin(k.a) * iz); ctx.stroke();
    }
  }
  function korlar(ctx, t, guc) {
    for (const k of kor) { const y = (((k.y - t * k.v) % 1) + 1) % 1; ctx.fillStyle = `rgba(255,140,60,${guc * (0.35 + 0.35 * Math.sin(t * 3 + k.f))})`; ctx.beginPath(); ctx.arc((k.x + Math.sin(t * 0.6 + k.f) * 0.02) * W, y * H, k.b * u, 0, 7); ctx.fill(); }
  }
  function tamLogo(ctx, t, an, hizli, kapi) {
    const g = t - an, titre = Math.exp(-g * 7) * 1.5 * u;
    zeminCiz(ctx, 1 + Math.exp(-g * 3)); isiklar(ctx, t, 0.6 + 0.8 * Math.exp(-g * 2)); korlar(ctx, t, ara(g, 0.1, 0.8));
    ctx.save(); ctx.translate(Math.sin(g * 71) * titre, Math.cos(g * 57) * titre);
    const p = hizli ? 1 : cik(ara(g, 0, 0.55)), ilk = ((W * (dik ? 0.88 : 0.74)) / 749) * 1.05;
    const s = (ilk + (olcek - ilk) * p) * (1 + 0.012 * g) * (kapi ? 0.76 : 1), my = 816 + (562 - 816) * p + (kapi ? (H * 0.085) / s : 0);
    kamera(ctx, s, 1000, my, () => {
      kabartma(ctx, harf, Math.round(13 * (1 - ara(g, 0.1, 0.7))), '#c43f06', 'evenodd');
      ctx.fillStyle = '#fff'; ctx.fill(harf, 'evenodd');
      // amblem: gövde yukarıdan iner, yele birleşim yerinden uca savrulur
      const ib = cik(ara(g, 0, 0.34)); ctx.save(); ctx.translate(578.8, 6.2 - (1 - ib) * 900); ctx.scale(0.8235, 0.8235);
      ctx.fillStyle = '#fff'; ctx.fill(govde);
      const y = cik(ara(g, 0.3, 0.95));
      if (y > 0) { ctx.save(); if (y < 1) { ctx.beginPath(); ctx.moveTo(420, 560); ctx.arc(420, 560, 900, -0.2, -0.2 - 2.9 * y, true); ctx.closePath(); ctx.clip(); } ctx.fillStyle = RENK.turuncu; ctx.fill(yele); ctx.restore(); }
      ctx.restore();
      // PRESENTS, logodaki gibi iki yana yaslı
      ctx.font = `650 48.5px ${YAZI}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      [...'PRESENTS'].forEach((h, i) => { const q = cik(ara(g, 0.65 + i * 0.05, 1.25 + i * 0.05)); if (!q) return; const x = [622, 727, 832, 934, 1036, 1138, 1246, 1346][i]; ctx.globalAlpha = q; ctx.fillStyle = '#fff'; ctx.fillText(h, 1000 + (x - 1000) * (0.55 + 0.45 * q), 944); }); ctx.globalAlpha = 1;
      // ışık süzülmesi
      const sz = ara(g, 1.5, 2.5); if (sz > 0 && sz < 1) { ctx.save(); const hep = new Path2D(); hep.addPath(harf); hep.addPath(govde, new DOMMatrix([0.8235, 0, 0, 0.8235, 578.8, 6.2])); ctx.clip(hep, 'evenodd'); const x = 400 + sz * 1700; ctx.fillStyle = 'rgba(255,160,90,.75)'; ctx.beginPath(); ctx.moveTo(x, 960); ctx.lineTo(x + 70, 960); ctx.lineTo(x + 70 + 780 * EGIM, 180); ctx.lineTo(x + 780 * EGIM, 180); ctx.fill(); ctx.restore(); }
    });
    ctx.restore();
    kivilcimlar(ctx, g, H * 0.5);
    if (g < 1.1) { const q = cik(g / 1.1); ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - q)})`; ctx.lineWidth = 2.4 * u * (1 - q) + 0.1; ctx.beginPath(); ctx.ellipse(W / 2, H / 2, q * W * 0.75, q * W * 0.42, 0, 0, 7); ctx.stroke(); }
    if (g < 0.4) { ctx.fillStyle = `rgba(255,244,235,${(1 - g / 0.4) ** 2})`; ctx.fillRect(0, 0, W, H); }
  }
  // iki satır da şeridiyle birlikte ekrana sığsın
  function sigan(ctx, k) { ctx.font = `850 100px ${YAZI}`; const g = (m) => ctx.measureText(m).width + 157; return (W * 0.84 * 100) / Math.max(g(k.ust), g(k.alt) * 0.62); }
  function kart(ctx, t, i) {
    const k = REKLAM[i], g = t - k.t, vur = Math.exp(-((t % 0.5) * 9)) * 0.022;
    sahne(ctx, k.sahne, 1.1 - 0.03 * g + vur);
    ctx.fillStyle = 'rgba(8,16,41,.34)'; ctx.fillRect(0, 0, W, H);
    const boy = Math.min(dik ? 17.5 * u : 21 * u, sigan(ctx, k)), x0 = W * 0.08, y0 = H * (dik ? 0.6 : 0.56);
    [[k.ust, boy, RENK.turuncu, 0.08, y0], [k.alt, boy * 0.62, RENK.beyaz, 0.2, y0 + boy * 1.17]].forEach(([m, b, renk, d, y]) => {
      const q = cik(ara(g, d, d + 0.38)), c = ara(g, 1.78, 2); if (!q) return;
      ctx.font = `850 ${b}px ${YAZI}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      const w = ctx.measureText(m).width + b * 1.05, h = b * 1.22, e = h * 0.42, x = x0 - (1 - q) * W + c * c * W * 0.2;
      ctx.fillStyle = renk; ctx.beginPath(); ctx.moveTo(x + e, y - h * 0.79); ctx.lineTo(x + w + e, y - h * 0.79); ctx.lineTo(x + w, y + h * 0.21); ctx.lineTo(x, y + h * 0.21); ctx.fill();
      ctx.fillStyle = renk === RENK.beyaz ? RENK.lacivert : '#fff'; ctx.fillText(m, x + b * 0.62, y);
    });
  }

  return function ciz(ctx, t, { reklam = false, kapi = false } = {}) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    if (t < 0.5) { ctx.fillStyle = '#060c20'; ctx.fillRect(0, 0, W, H); const p = gec(ara(t, 0.05, 0.5)); ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-Math.atan(1 / EGIM)); ctx.fillStyle = RENK.turuncu; ctx.fillRect(-W * p, -0.35 * u * p, 2 * W * p, 0.7 * u * p); ctx.restore(); return; }
    if (t < HARF_ANI) return cevir(ctx, t);
    if (t < PATLAMA) return harfDonemi(ctx, t);
    if (!reklam || t < REKLAM[0].t) return tamLogo(ctx, t, PATLAMA, false, kapi);
    if (t < KAPANIS) {
      const i = Math.min(REKLAM.length - 1, Math.floor((t - REKLAM[0].t) / 2)), p = cik(ara(t, REKLAM[i].t, REKLAM[i].t + 0.36));
      if (p < 1) i ? kart(ctx, t, i - 1) : tamLogo(ctx, t, PATLAMA);
      return sayfa(ctx, p, i % 2 ? 1 : -1, () => kart(ctx, t, i), RENK.turuncu);
    }
    tamLogo(ctx, t, KAPANIS, true);
    const q = cik(ara(t, KAPANIS + 0.9, KAPANIS + 1.4)), b = (dik ? 4.6 : 4) * u;
    ctx.globalAlpha = q; ctx.font = `650 ${b}px ${YAZI}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffb885'; ctx.fillText('DJ, canlı müzik ve organizasyon', W / 2, H * (dik ? 0.83 : 0.945)); if (dik) ctx.fillText('İstanbul', W / 2, H * 0.83 + b * 1.5); ctx.globalAlpha = 1;
  };
}
