// Introda sayfa gibi çevrilen on çizim. Hepsi logonun renkleriyle, birim = kısa kenarın %1'i.
import { RENK } from './logo.js';
const L = RENK.lacivert, T = RENK.turuncu, B = '#fff', L2 = '#1c3168', L3 = '#3a57a5', K = '#c43f06', S = '#ffb885';
const TAU = Math.PI * 2;

export function rasgele(tohum) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const daire = (c, x, y, r, renk) => { c.fillStyle = renk; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const halka = (c, x, y, r, renk, k) => { c.strokeStyle = renk; c.lineWidth = k; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
const kutu = (c, x, y, w, h, renk, r = 0) => { c.fillStyle = renk; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const cokgen = (c, renk, ...n) => { c.fillStyle = renk; c.beginPath(); for (let i = 0; i < n.length; i += 2) c.lineTo(n[i], n[i + 1]); c.closePath(); c.fill(); };
const zemin = (c, X, Y, a, b) => { const g = c.createLinearGradient(0, -Y, 0, Y); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(-X, -Y, 2 * X, 2 * Y); };
function isinlar(c, x, y, renk, adet, faz = 0) {
  c.fillStyle = renk;
  for (let i = 0; i < adet; i++) {
    const a = faz + (i / adet) * TAU, b = a + TAU / adet / 2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 300, y + Math.sin(a) * 300); c.lineTo(x + Math.cos(b) * 300, y + Math.sin(b) * 300); c.fill();
  }
}
// Çizgi roman noktaları: yön = 1 aşağıya, -1 yukarıya doğru büyür
function noktalar(c, X, Y, renk, yon = 1, en = 1.25) {
  c.fillStyle = renk; c.beginPath();
  for (let y = -Y, s = 0; y < Y + 3; y += 2.4, s++) {
    const k = (y / Y) * yon, r = Math.max(0, k) * en;
    if (r < 0.12) continue;
    for (let x = -X + (s % 2) * 1.4; x < X + 3; x += 2.8) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
  }
  c.fill();
}
function insan(c, x, y, b, renk, kol) {
  daire(c, x, y - b * 0.98, b * 0.14, renk);
  kutu(c, x - b * 0.17, y - b * 0.8, b * 0.34, b * 1.2, renk, b * 0.13);
  c.strokeStyle = renk; c.lineWidth = b * 0.095; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [s, k] of [[-1, kol], [1, 1 - kol * 0.5]]) {
    c.beginPath(); c.moveTo(x + s * b * 0.12, y - b * 0.7); c.lineTo(x + s * b * (0.3 + 0.08 * k), y - b * (0.8 + 0.25 * k)); c.lineTo(x + s * b * (0.22 + 0.12 * k), y - b * (1.1 + 0.42 * k)); c.stroke();
  }
}
function kalabalik(c, X, Y, renk, b, tohum) {
  const r = rasgele(tohum);
  for (let x = -X - 4; x < X + 6; x += b * 0.62) insan(c, x + r() * 3, Y + b * (0.12 + r() * 0.2), b * (0.9 + r() * 0.25), renk, r());
}
const minare = (c, x, y, h, renk) => { kutu(c, x - 0.8, y - h, 1.6, h, renk); kutu(c, x - 1.5, y - h * 0.68, 3, 1.2, renk); cokgen(c, renk, x - 1.2, y - h, x, y - h - 7, x + 1.2, y - h); };
const kubbe = (c, x, y, r, renk) => { c.fillStyle = renk; c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.fill(); };

function istanbul(c, X, Y) {
  zemin(c, X, Y, T, S); daire(c, 8, 2, 30, '#fff3e6'); noktalar(c, X, Y, '#e2540a', -1);
  // uzak kıyı
  c.fillStyle = K; c.beginPath(); c.moveTo(-X, 24); for (let x = -X; x <= X + 4; x += 4) c.lineTo(x, 19 + Math.sin(x * 0.11) * 3); c.lineTo(X, 30); c.lineTo(-X, 30); c.fill();
  // köprü
  c.strokeStyle = L2; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-X, 13); c.lineTo(X, 13); c.stroke();
  const k1 = -8, k2 = 44;
  c.lineWidth = 0.7; c.beginPath(); c.moveTo(-X, 8); c.quadraticCurveTo(-24, 8, k1, -14); c.quadraticCurveTo((k1 + k2) / 2, 34, k2, -14); c.quadraticCurveTo(60, 8, X, 9); c.stroke();
  c.lineWidth = 0.3; c.beginPath(); for (let x = k1 + 4; x < k2; x += 4) { const q = (x - k1) / (k2 - k1); c.moveTo(x, -14 + 96 * q * (1 - q)); c.lineTo(x, 13); } c.stroke();
  for (const x of [k1, k2]) { kutu(c, x - 1.6, -15, 1.1, 42, L2); kutu(c, x + 0.5, -15, 1.1, 42, L2); kutu(c, x - 1.6, -4, 3.2, 1.1, L2); }
  kutu(c, -X, 27, 2 * X, Y, L3); c.fillStyle = '#fff3e6';
  for (let i = 0; i < 9; i++) c.fillRect(8 - (22 - i * 1.7), 29 + i * 2.3, 44 - i * 3.4, 0.7);
  // Galata Kulesi, ön plan
  const g = -30;
  kutu(c, g - 8.5, -12, 17, 70, L); kutu(c, g - 10, -14, 20, 3, L); kutu(c, g - 7.5, -23, 15, 10, L); kutu(c, g - 9, -24.5, 18, 2, L);
  cokgen(c, L, g - 8.5, -24, g, -45, g + 8.5, -24); kutu(c, g - 0.3, -50, 0.6, 7, L);
  for (let i = 0; i < 4; i++) kutu(c, g - 6 + i * 3.5, -20.5, 1.7, 4.8, T, 0.8);
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) kutu(c, g + s * 3.4 - 0.8, -5 + r * 11, 1.6, 3.6, T, 0.8);
  c.fillStyle = L; for (let x = -X, i = 0; x < X; x += 7, i++) { const h = 7 + ((i * 37) % 11) * (x > 0 ? 0.6 : 1); c.fillRect(x, Y - h, 7.2, h); }
  kubbe(c, 58, Y - 9, 9, L); minare(c, 46, Y, 34, L); minare(c, 71, Y, 34, L);
}
function dj(c, X, Y) {
  zemin(c, X, Y, L, L2); kutu(c, -X - 5, -36, 2 * X + 10, 74, '#0a1330', 3);
  const ax = Math.min(47, X * 0.98);
  for (const s of [-1, 1]) {
    const x = s * ax;
    kutu(c, x - 33, -33, 66, 68, L3, 3); daire(c, x, 0, 30, '#060c20');
    for (let r = 13; r < 29; r += 1.9) halka(c, x, 0, r, '#26386f', 0.35);
    c.fillStyle = 'rgba(255,255,255,.2)'; for (const a of [-0.9, 2.24]) { c.beginPath(); c.moveTo(x, 0); c.arc(x, 0, 29, a, a + 0.42); c.fill(); }
    daire(c, x, 0, 11, s < 0 ? T : B); daire(c, x, 0, 1.2, L);
    c.strokeStyle = B; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 27, -27); c.lineTo(x + 25, 4); c.lineTo(x + 17, 15); c.stroke(); daire(c, x + 27, -27, 4, B); daire(c, x + 27, -27, 2, T);
  }
  kutu(c, -14.5, -36, 29, 74, L, 2); halka(c, 0, 0, 0.01, B, 0.1);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const x = -9 + k * 9, y = -29 + i * 8; daire(c, x, y, 2.7, i === 3 ? T : B); c.strokeStyle = L; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(i * 1.7 + k) * 2.4, y + Math.sin(i * 1.7 + k) * 2.4); c.stroke(); }
  for (let k = 0; k < 3; k++) { const x = -9 + k * 9; kutu(c, x - 0.5, 3, 1, 21, '#26386f'); kutu(c, x - 2.7, [8, 15, 6][k], 5.4, 3.4, k === 1 ? T : B, 0.6); }
  kutu(c, -10, 30.5, 20, 1, '#26386f'); kutu(c, 2, 28.2, 3.4, 5.6, B, 0.6);
  noktalar(c, X, Y, 'rgba(255,109,21,.55)', 1);
}
function mikrofon(c, X, Y) {
  zemin(c, X, Y, T, T); isinlar(c, 6, -12, '#ff8b41', 18, 0.1); noktalar(c, X, Y, K, 1);
  c.save(); c.translate(6, -12); c.rotate(0.55);
  cokgen(c, L, -9, 20, 9, 20, 5.5, 110, -5.5, 110); cokgen(c, L3, -9, 20, -4.500, 20, -3, 110, -5.500, 110);
  kutu(c, -12, 14, 24, 8, L, 2); kutu(c, -12, 16.500, 24, 1.6, T);
  daire(c, 0, 0, 20, B); c.save(); c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.clip();
  daire(c, 7, 6, 22, '#d5dcf0'); daire(c, -3, -3, 19, B); c.strokeStyle = L; c.lineWidth = 0.6;
  c.beginPath(); for (let i = -40; i < 44; i += 3.3) { c.moveTo(i - 20, -20); c.lineTo(i + 20, 20); c.moveTo(i + 20, -20); c.lineTo(i - 20, 20); } c.stroke(); c.restore();
  kutu(c, -20.5, -2, 41, 4, L, 1); halka(c, 0, 0, 20, L, 1.6); c.restore();
  c.strokeStyle = B; c.lineWidth = 2; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(6, -12, 28 + i * 7, Math.PI * 0.86, Math.PI * 1.3); c.stroke(); }
}
function lazer(c, X, Y) {
  zemin(c, X, Y, '#081029', L2);
  for (let i = 0; i < 13; i++) { const x = -X + (i / 12) * 2 * X; cokgen(c, i % 3 ? 'rgba(255,109,21,.75)' : 'rgba(255,255,255,.85)', -0.5, -26, 0.5, -26, x * 1.7 + 3, Y, x * 1.7 - 1, Y); }
  daire(c, 0, -26, 5, B); daire(c, 0, -26, 9, 'rgba(255,255,255,.25)');
  noktalar(c, X, Y, 'rgba(255,109,21,.8)', 1); kalabalik(c, X, Y - 8, L3, 24, 4); kalabalik(c, X, Y, '#060c20', 36, 9);
}
function gitar(c, X, Y) {
  zemin(c, X, Y, B, B); noktalar(c, X, Y, S, 1); isinlar(c, -20, 14, 'rgba(255,184,133,.35)', 14);
  c.save(); c.rotate(-0.62); c.translate(-6, 6);
  const govde = (k, r) => { c.fillStyle = r; c.beginPath(); c.moveTo(-44 * k, 0); c.bezierCurveTo(-46 * k, -34 * k, -14 * k, -31 * k, -6 * k, -19 * k); c.bezierCurveTo(0, -13 * k, 8 * k, -28 * k, 21 * k, -24 * k); c.bezierCurveTo(14 * k, -12 * k, 14 * k, 12 * k, 25 * k, 25 * k); c.bezierCurveTo(8 * k, 28 * k, 0, 13 * k, -6 * k, 19 * k); c.bezierCurveTo(-14 * k, 31 * k, -46 * k, 34 * k, -44 * k, 0); c.fill(); };
  c.save(); c.translate(3, 4); govde(1, L); c.restore(); govde(1, T); c.save(); c.translate(-1.5, 0); govde(0.82, L); c.restore();
  kutu(c, 6, -3.6, 95, 7.2, L2); for (let i = 0; i < 12; i++) kutu(c, 22 + i * 6, -3.6, 0.5, 7.2, S);
  for (const x of [-22, -9]) kutu(c, x, -7, 5.4, 14, B, 1); kutu(c, -33, -6, 3, 12, S, 1);
  c.strokeStyle = B; c.lineWidth = 0.35; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-32, -2.700 + i * 1.08); c.lineTo(101, -2.700 + i * 1.08); c.stroke(); }
  daire(c, -20, 17, 2.4, S); daire(c, -13, 19, 2.4, S); c.restore();
}
function disko(c, X, Y) {
  zemin(c, X, Y, L2, L); isinlar(c, 0, -4, 'rgba(255,109,21,.5)', 11, 0.2); isinlar(c, 0, -4, 'rgba(255,255,255,.14)', 7, 0.5);
  kutu(c, -0.5, -Y, 1, Y, B); const R = 29, r = rasgele(3);
  daire(c, 0, -4, R, L);
  for (let i = -7; i < 7; i++) {
    const f1 = (i / 14) * Math.PI, f2 = ((i + 0.9) / 14) * Math.PI, y1 = Math.sin(f1) * R, y2 = Math.sin(f2) * R, w1 = Math.cos(f1) * R, w2 = Math.cos(f2) * R;
    for (let j = -7; j < 7; j++) {
      const a = Math.sin((j / 14) * Math.PI), b = Math.sin(((j + 0.9) / 14) * Math.PI), isik = -a * 0.5 - f1 * 0.45 + r() * 0.9;
      cokgen(c, isik > 0.75 ? B : isik > 0.35 ? S : isik > 0 ? T : isik > -0.35 ? L3 : L2, a * w1, y1 - 4, b * w1, y1 - 4, b * w2, y2 - 4, a * w2, y2 - 4);
    }
  }
  c.fillStyle = B; for (const [x, y, b] of [[-15, -20, 9], [36, -30, 6], [-44, 22, 7], [41, 26, 5]]) { c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? b * 0.13 : b, a = (i / 8) * TAU; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
  noktalar(c, X, Y, 'rgba(255,109,21,.8)', 1);
}
function dugun(c, X, Y) {
  zemin(c, X, Y, S, '#fff1e4'); daire(c, 0, 4, 38, T); noktalar(c, X, Y, 'rgba(196,63,6,.5)', -1);
  for (const [y, s] of [[-Y + 2, 15], [-Y + 9, 20]]) { c.strokeStyle = L; c.lineWidth = 0.45; c.beginPath(); c.moveTo(-X, y); c.quadraticCurveTo(-X / 2, y + s, 0, y); c.quadraticCurveTo(X / 2, y + s, X, y); c.stroke(); for (let i = 1; i < 18; i++) { const q = (i % 9) / 9; if (!q) continue; const x = (i < 9 ? -X : 0) + q * X; daire(c, x, y + 2 * s * q * (1 - q) + 1.3, 1.5, B); } }
  // çift
  c.fillStyle = B; c.beginPath(); c.moveTo(3, -10); c.bezierCurveTo(9, -10, 10, -3, 10, 2); c.bezierCurveTo(16, 18, 30, 34, 41, 42); c.lineTo(-7, 42); c.bezierCurveTo(-2, 26, 2, 12, 2, 2); c.fill();
  c.strokeStyle = S; c.lineWidth = 0.7; for (const q of [0, 1, 2]) { c.beginPath(); c.moveTo(7, 6); c.quadraticCurveTo(8 + q * 5, 24, 4 + q * 11, 41); c.stroke(); }
  c.fillStyle = L; c.beginPath(); c.moveTo(-13, -14); c.bezierCurveTo(-5, -17, 1, -13, 2, -7); c.lineTo(1, 14); c.lineTo(-1, 42); c.lineTo(-7, 42); c.lineTo(-7.5, 18); c.lineTo(-11, 42); c.lineTo(-17, 42); c.lineTo(-15, 12); c.fill();
  daire(c, -5, -21, 5, L); daire(c, 5.5, -17, 4.5, L2); daire(c, 9, -19.5, 3.3, L2);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 3.4; c.strokeStyle = L; c.beginPath(); c.moveTo(-11, -10); c.lineTo(-18, -13); c.lineTo(-26, -23); c.stroke(); c.lineWidth = 2.1; c.strokeStyle = B; c.beginPath(); c.moveTo(4, -8); c.lineTo(-8, -9); c.lineTo(-25, -23.5); c.stroke();
  c.lineWidth = 3; c.strokeStyle = L; c.beginPath(); c.moveTo(-3, -7); c.lineTo(3, 0); c.lineTo(10, -1); c.stroke();
  kutu(c, -X, 42, 2 * X, Y, L); const r = rasgele(8); for (let i = 0; i < 46; i++) { c.save(); c.translate((r() * 2 - 1) * X, (r() * 2 - 1) * Y * 0.85); c.rotate(r() * 6); kutu(c, -1, -0.5, 2, 1, [B, L, K][i % 3]); c.restore(); }
}
function hoparlor(c, X, Y) {
  zemin(c, X, Y, T, K); noktalar(c, X, Y, '#ff9a57', -1);
  for (let x = -Math.ceil(X / 46) * 46; x <= X + 46; x += 46) {
    kutu(c, x - 21.5, -Y - 2, 43, 2 * Y + 4, L, 2); kutu(c, x - 19.5, -Y, 39, 2 * Y, L2, 2);
    for (let y = -Math.ceil(Y / 44) * 44 + 22; y < Y + 30; y += 44) {
      daire(c, x, y, 17.5, L); halka(c, x, y, 16.4, B, 1); daire(c, x, y, 13.6, L3); daire(c, x + 1, y + 1.4, 11, L2); daire(c, x, y, 6, T); daire(c, x - 1.6, y - 1.8, 2.2, S);
      for (let i = 0; i < 4; i++) daire(c, x + Math.cos(i * TAU / 4 + 0.785) * 22, y + Math.sin(i * TAU / 4 + 0.785) * 22, 0.9, B);
    }
  }
}
function havai(c, X, Y) {
  zemin(c, X, Y, '#081029', L3); const r = rasgele(21);
  for (const [x, y, b, renk] of [[-26, -18, 27, T], [24, -25, 22, B], [2, 2, 14, S], [58, -4, 19, T], [-66, 0, 17, B]]) {
    c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, e = b * (0.8 + r() * 0.25); c.strokeStyle = renk; c.lineWidth = 0.75; c.beginPath(); c.moveTo(x + Math.cos(a) * e * 0.3, y + Math.sin(a) * e * 0.3); c.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e + e * 0.05); c.stroke(); daire(c, x + Math.cos(a) * e * 1.09, y + Math.sin(a) * e * 1.09, 0.95, i % 2 ? renk : B); }
  }
  kutu(c, -X, 30, 2 * X, Y, L2); c.fillStyle = 'rgba(255,109,21,.7)'; for (let i = 0; i < 26; i++) c.fillRect((r() * 2 - 1) * X, 31 + r() * (Y - 31), 4 + r() * 13, 0.7);
  // Kız Kulesi
  c.fillStyle = '#060c20'; c.beginPath(); c.ellipse(0, 32, 24, 4, 0, 0, TAU); c.fill(); kutu(c, -16, 20, 32, 12, '#060c20'); cokgen(c, '#060c20', -18, 21, 0, 15, 18, 21); kutu(c, -6, 0, 12, 24, '#060c20'); kutu(c, -7.5, -1.5, 15, 2.4, '#060c20'); kutu(c, -4, -8, 8, 8, '#060c20'); c.fillStyle = '#060c20'; c.beginPath(); c.moveTo(-5, -7.5); c.quadraticCurveTo(0, -11, 0, -20); c.quadraticCurveTo(0, -11, 5, -7.5); c.fill(); kutu(c, -0.3, -25, 0.6, 8, '#060c20');
  for (const x of [-11, -5.5, 3.500, 9]) kutu(c, x, 24, 2, 4, T, 1); kutu(c, -1, 6, 2, 4, T, 1); kutu(c, -2.2, -5.500, 1.5, 3, T); kutu(c, 0.8, -5.500, 1.5, 3, T);
}
function sahne(c, X, Y) {
  zemin(c, X, Y, L, '#0a1330');
  for (let i = 0; i < 7; i++) { const x = -X * 0.86 + (i / 6) * X * 1.72, h = -x * 0.75 + (i % 2 ? 14 : -14); cokgen(c, i % 2 ? 'rgba(255,109,21,.62)' : 'rgba(255,255,255,.3)', x - 1.5, -33, x + 1.5, -33, h + 15, 30, h - 15, 30); }
  c.strokeStyle = B; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-X, -43); c.lineTo(X, -43); c.moveTo(-X, -36); c.lineTo(X, -36); for (let x = -X; x < X; x += 7) { c.moveTo(x, -36); c.lineTo(x + 3.5, -43); c.lineTo(x + 7, -36); } c.stroke();
  for (let i = 0; i < 7; i++) kutu(c, -X * 0.86 + (i / 6) * X * 1.72 - 2.5, -37, 5, 5.500, T, 1);
  insan(c, 0, 18, 26, B, 1); for (const s of [-1, 1]) insan(c, s * 33, 18, 20, S, 0.3);
  kutu(c, -X, 22, 2 * X, 5, T); kutu(c, -X, 27, 2 * X, Y, L2); noktalar(c, X, Y, T, 1);
  kutu(c, -13, 9, 26, 13, L); kutu(c, -13, 9, 26, 1.6, T); for (const s of [-1, 1]) { kutu(c, s * 33 - 9, 12, 18, 10, L); kubbe(c, s * 33, 12, 5, B); }
  kalabalik(c, X, Y + 1, '#060c20', 25, 31);
}

export const SAHNELER = [istanbul, dj, mikrofon, lazer, gitar, disko, dugun, hoparlor, havai, sahne];

export function sahneCiz(ctx, i, w, h) {
  const u = Math.min(w, h) / 100;
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(u, u);
  SAHNELER[i](ctx, w / 2 / u, h / 2 / u);
  ctx.restore();
}
