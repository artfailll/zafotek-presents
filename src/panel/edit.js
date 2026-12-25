// Otomatik edit: fotoğraf ve videolardan müziğe göre kesilmiş, yazılı, logolu MP4 yapar. Her şey tarayıcıda olur, dosyalar hiçbir yere gönderilmez.
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Input, BlobSource, ALL_FORMATS, CanvasSink, getFirstEncodableVideoCodec, getFirstEncodableAudioCodec } from 'mediabunny';
import { YELE, GOVDE, HARFLER, YAZI_KUTU, AMBLEM_KUTU } from '../lib/logo.js';
export const BOYUT = { dikey: [1080, 1920], yatay: [1920, 1080], kare: [1080, 1080] }, SURELER = [15, 21, 29], KARE = 30, KAPANIS = 3;
const DESEN = [2, 1, 1, 2, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1, 2, 1, 1, 2], F = '"Montserrat Variable"', EGIM = 0.7735, T = '#ff6d15', L = '#0e1b3d';
const kis = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), cik = (v) => 1 - (1 - kis(v)) ** 4, nefes = () => new Promise((r) => setTimeout(r)), tuval = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

/** Kesim planı: [{ t, sure, sira }]; medya çoksa vuruşlar sıklaşır. */
export function planla(adet, sure) {
  const govde = sure - KAPANIS; let l = [], t = 0; for (const s of DESEN) { if (t >= govde) break; l.push({ t, sure: s }); t += s; }
  if (adet > l.length) l = Array.from({ length: govde }, (_, i) => ({ t: i, sure: 1 })); return l.map((x, i) => ({ ...x, sira: i % adet }));
}
/** Yazıyı büyük ve küçük iki satıra böler. */
export function bol(m) {
  const k = String(m).trim().split(/\s+/).filter(Boolean); if (k.length < 2) return [k[0] ?? '', '']; const n = k.join(' ').length; let en = 1, fark = Infinity;
  for (let i = 1; i < k.length; i++) { const f = Math.abs(k.slice(0, i).join(' ').length - n * 0.42) + (k[i - 1].length < 3 ? 3 : 0); if (f < fark) { fark = f; en = i; } } return [k.slice(0, en).join(' '), k.slice(en).join(' ')];
}
/** Işığı ve rengi dengeler; zaten iyi olan fotoğrafa neredeyse dokunmaz. */
export function iyilestir(c) {
  const x = c.getContext('2d', { willReadFrequently: true }), k = tuval(96, 96 * c.height / c.width), kx = k.getContext('2d', { willReadFrequently: true }); kx.drawImage(c, 0, 0, k.width, k.height);
  const o = kx.getImageData(0, 0, k.width, k.height).data, h = []; for (let i = 0; i < o.length; i += 4) if (o[i + 3] > 200) h.push(0.299 * o[i] + 0.587 * o[i + 1] + 0.114 * o[i + 2]); if (h.length < 50) return c; h.sort((a, b) => a - b);
  const q = (p) => h[Math.floor((h.length - 1) * p)], a = Math.min(q(0.01), 45), b = Math.max(q(0.99), 170); if (q(0.99) - q(0.01) < 12) return c; const orta = kis((q(0.5) - a) / (b - a), 0.05, 0.95), g = kis(Math.log(0.42) / Math.log(orta), 0.72, 1.08);
  const lut = new Uint8ClampedArray(256).map((_, i) => 255 * kis((i - a) / (b - a)) ** g), d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const r = lut[p[i]], y = lut[p[i + 1]], m = lut[p[i + 2]], s = 0.299 * r + 0.587 * y + 0.114 * m; p[i] = s + (r - s) * 1.1; p[i + 1] = s + (y - s) * 1.1; p[i + 2] = s + (m - s) * 1.1; } x.putImageData(d, 0, 0); return c;
}

async function fotoAc(f, duzelt) {
  let b; try { b = await createImageBitmap(f); } catch { throw new Error(`${f.name} açılamadı. JPG ya da PNG olarak kaydedip yeniden deneyin.`); }
  const o = Math.min(1, 2400 / Math.max(b.width, b.height)), c = tuval(b.width * o, b.height * o); c.getContext('2d', { willReadFrequently: true }).drawImage(b, 0, 0, c.width, c.height); b.close(); if (duzelt) iyilestir(c); return { foto: await createImageBitmap(c), w: c.width, h: c.height };
}
async function videoAc(f) {
  const hata = () => new Error(`${f.name} açılamadı. Videoyu MP4 (H.264) olarak kaydedip yeniden deneyin.`); let i, z; try { i = new Input({ source: new BlobSource(f), formats: ALL_FORMATS }); z = await i.getPrimaryVideoTrack(); if (!z || !(await z.canDecode())) throw 0; } catch { i?.dispose(); throw hata(); }
  const w = await z.getDisplayWidth(), h = await z.getDisplayHeight(), bas = Math.max(0, await z.getFirstTimestamp()), son = await z.computeDuration(), o = Math.min(1, 1920 / Math.max(w, h)); if (!(son > bas)) { i.dispose(); throw hata(); }
  return { giris: i, z, w, h, bas, son, oz: new CanvasSink(z, { width: Math.max(2, Math.round(w * o)), height: Math.max(2, Math.round(h * o)), fit: 'fill', poolSize: 2 }) };
}
/** Videonun en hareketli ve aydınlık anlarını bulur. */
async function anlar(v, sureler) {
  const top = v.son - v.bas, n = kis(Math.ceil(top * 2), 4, 40), ad = top / n, s = new CanvasSink(v.z, { width: 32, height: 18, fit: 'fill' }), puan = []; let once = null, i = 0;
  for await (const k of s.canvasesAtTimestamps(Array.from({ length: n }, (_, i) => v.bas + (i + 0.5) * ad))) {
    let p = 0; if (k) { const d = k.canvas.getContext('2d').getImageData(0, 0, 32, 18).data, g = new Float32Array(576); let t = 0; for (let j = 0; j < 576; j++) { g[j] = (d[j * 4] + d[j * 4 + 1] + d[j * 4 + 2]) / 3; t += g[j]; } let f = 0; if (once) for (let j = 0; j < 576; j++) f += Math.abs(g[j] - once[j]); once = g; const isik = t / 576; p = Math.min(f / 576, 40) + (isik < 18 ? -60 : Math.min(isik, 110) / 8); } puan[i++] = p;
  }
  const dolu = [], sec = sureler.map((sure) => { const enSon = Math.max(v.bas, v.son - sure); let iyi = v.bas, en = -Infinity; for (let j = 0; j < n; j++) { const b = Math.min(v.bas + j * ad, enSon), m = Math.max(1, Math.ceil(sure / ad)); let p = 0; for (let q = 0; q < m; q++) p += puan[Math.min(n - 1, j + q)] ?? 0; p /= m; for (const [x, y] of dolu) p -= 90 * Math.max(0, Math.min(y, b + sure) - Math.max(x, b)) / sure; if (p > en) { en = p; iyi = b; } } dolu.push([iyi, iyi + sure]); return iyi; });
  return sec.sort((a, b) => a - b);
}

async function muzikYap(ham, sure) { // reklam.mp3: 11-21 arası ritim, 21-24 kapanış; hepsi 120 BPM ölçü başından kesilir
  const o = new OfflineAudioContext(2, Math.round(sure * 48000), 48000), m = await o.decodeAudioData(ham.slice(0)), e = 0.006, govde = sure - KAPANIS, p = []; let t = 0, k = govde % 10; if (k) { p.push([11, k]); t = k; } while (t < govde) { p.push([11, 10]); t += 10; } p.push([21, KAPANIS]); t = 0;
  for (const [b, s] of p) { const g = o.createGain(), q = o.createBufferSource(), ilk = t === 0, son = t + s >= sure; q.buffer = m; q.connect(g).connect(o.destination); const x = ilk ? 0 : t - e; g.gain.setValueAtTime(ilk ? 1 : 0, x); if (!ilk) g.gain.linearRampToValueAtTime(1, t); if (son) { g.gain.setValueAtTime(1, sure - 0.35); g.gain.linearRampToValueAtTime(0, sure); } else { g.gain.setValueAtTime(1, t + s - e); g.gain.linearRampToValueAtTime(0, t + s); } q.start(x, b - (ilk ? 0 : e), s + e); t += s; } return o.startRendering();
}

/** ayar: { dosyalar, oran, sure, baslik, alt, yazilar, slogan, telefon, muzik (ArrayBuffer), duzelt, goster (canvas), ilerle(0-1, metin), iptal() } → { blob, eksik } */
export async function editYap(ayar) {
  const { dosyalar, oran, sure, goster, ilerle = () => {}, iptal = () => false } = ayar, [W, H] = BOYUT[oran], u = Math.min(W, H) / 100, kes = () => { if (iptal()) throw Object.assign(new Error('Edit durduruldu.'), { iptal: true }); };
  if (typeof VideoEncoder === 'undefined') throw new Error('Bu tarayıcı video hazırlayamıyor. Bilgisayarda Chrome ya da Edge ile deneyin.');
  const vk = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width: W, height: H, bitrate: 6e6 }), ak = await getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: 48000 }); if (!vk) throw new Error('Bu tarayıcı video hazırlayamıyor. Bilgisayarda Chrome ya da Edge ile deneyin.');
  await Promise.all([650, 800, 850].map((k) => document.fonts.load(`${k} 40px ${F}`, 'İışğüçö 0532'))); const acik = [], c = goster ?? tuval(W, H); c.width = W; c.height = H; const x = c.getContext('2d', { alpha: false }); x.imageSmoothingQuality = 'high'; let cikti;
  try {
    const plan = planla(dosyalar.length, sure), kul = dosyalar.slice(0, plan.length), eksik = dosyalar.length - kul.length;
    for (const [i, f] of kul.entries()) { kes(); ilerle(0.15 * i / kul.length, `Dosyalar inceleniyor: ${i + 1} / ${kul.length}`); const m = /^video\//.test(f.type) || /\.(mp4|mov|webm|m4v)$/i.test(f.name) ? await videoAc(f) : await fotoAc(f, ayar.duzelt); acik.push(m); const y = plan.filter((p) => p.sira === i); if (m.z) { const a = await anlar(m, y.map((p) => p.sure)); y.forEach((p, j) => (p.an = a[j])); } y.forEach((p, j) => (p.tur = j)); }
    const muzik = ak && ayar.muzik ? await muzikYap(ayar.muzik, sure) : null; cikti = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
    const vs = new CanvasSource(c, { codec: vk, bitrate: 6e6, keyFrameInterval: 1 }); cikti.addVideoTrack(vs, { frameRate: KARE }); let as; if (muzik) { as = new AudioBufferSource({ codec: ak, bitrate: 160e3 }); cikti.addAudioTrack(as); } await cikti.start(); if (as) { await as.add(muzik); as.close(); }

    // --- çizim ---
    const bulanik = [24, 12, 6, 3].map((k) => tuval(W / k, H / k)), bx = bulanik.map((b) => b.getContext('2d'));
    const medya = (s, sw, sh, p, i, darbe) => { // p: 0-1 ilerleme; hafif yakınlaşma ve vuruşta zıplama
      const kapla = Math.max(W / sw, H / sh), sig = Math.min(W / sw, H / sh), dolu = sig / kapla > 0.56, z = (i % 2 ? 1.14 - 0.08 * p : 1.06 + 0.08 * p) + 0.05 * darbe, yon = [[-1, 0.4], [1, -0.4], [0.3, 1], [-0.3, -1]][i % 4];
      if (!dolu) { const b = kapla / 24 * 1.1; const [k] = bulanik; bx[0].drawImage(s, k.width / 2 - sw * b / 2, k.height / 2 - sh * b / 2, sw * b, sh * b); for (let j = 1; j < 4; j++) { const q = bulanik[j]; bx[j].globalAlpha = 1; bx[j].drawImage(bulanik[j - 1], 0, 0, q.width, q.height); bx[j].globalAlpha = 0.5; const r = q.width / bulanik[j - 1].width / 2; bx[j].drawImage(bulanik[j - 1], r, r, q.width, q.height); bx[j].drawImage(bulanik[j - 1], -r, -r, q.width, q.height); } x.drawImage(bulanik[3], 0, 0, W, H); x.fillStyle = 'rgba(8,16,41,.5)'; x.fillRect(0, 0, W, H); }
      const o = (dolu ? kapla : Math.min(kapla, sig * 1.35)) * z, w = sw * o, h = sh * o, ax = Math.max(0, w - W) / 2, ay = Math.max(0, h - H) / 2, kay = (p - 0.5) * 0.7; x.drawImage(s, (W - w) / 2 + yon[0] * ax * kay, (H - h) / 2 + yon[1] * ay * kay, w, h);
    };
    const levha = (ust, alt, g, kalan) => {
      const s = x.createLinearGradient(0, H * 0.45, 0, H); s.addColorStop(0, 'rgba(5,10,26,0)'); s.addColorStop(1, 'rgba(5,10,26,.8)'); x.fillStyle = s; x.fillRect(0, 0, W, H); x.textAlign = 'left'; x.font = `850 100px ${F}`; const en = (m) => x.measureText(m).width + 157, boy = Math.min(16 * u, W * 0.84 * 100 / Math.max(en(ust), alt ? en(alt) * 0.62 : 0)), y0 = H * (oran === 'dikey' ? 0.7 : alt ? 0.76 : 0.86);
      [[ust, boy, T, L, 0.06, y0], [alt, boy * 0.62, '#fff', L, 0.18, y0 + boy * 1.17]].forEach(([m, b, renk, yazi, d, y]) => { const p = cik((g - d) / 0.38), q = kis((0.16 - kalan) / 0.16) ** 2; if (!m || !p) return; x.font = `850 ${b}px ${F}`; const w = x.measureText(m).width + b * 1.05, h = b * 1.22, e = h * 0.42, l = W * 0.08 - (1 - p) * W + q * W * 1.1; x.fillStyle = renk; x.beginPath(); x.moveTo(l + e, y - h * 0.79); x.lineTo(l + w + e, y - h * 0.79); x.lineTo(l + w, y + h * 0.21); x.lineTo(l, y + h * 0.21); x.fill(); x.fillStyle = yazi; x.fillText(m, l + b * 0.62, y); });
    };
    const kose = () => { const o = 11 * u / AMBLEM_KUTU.w; x.save(); x.translate(W - 17 * u, 6 * u + (oran === 'dikey' ? 8 * u : 0)); x.scale(o, o); x.translate(-AMBLEM_KUTU.x, -AMBLEM_KUTU.y); x.shadowColor = 'rgba(5,10,26,.6)'; x.shadowBlur = 14; x.fillStyle = T; x.fill(new Path2D(YELE)); x.fillStyle = '#fff'; x.fill(new Path2D(GOVDE)); x.restore(); };
    const kapanis = (g) => {
      const s = x.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#060c20'); s.addColorStop(1, '#16306f'); x.fillStyle = s; x.fillRect(0, 0, W, H); x.save(); x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.26 + Math.sin(g * 1.3 + i * 1.7) * 0.12, bas = W * (i + 0.5) / 6, r = Math.hypot(W, H) * 0.8, q = x.createLinearGradient(bas, 0, bas + Math.sin(a) * r, r); q.addColorStop(0, i % 2 ? 'rgba(255,109,21,.5)' : 'rgba(110,150,255,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.beginPath(); x.moveTo(bas - u, 0); x.lineTo(bas + u, 0); x.lineTo(bas + Math.sin(a + 0.08) * r, r); x.lineTo(bas + Math.sin(a - 0.08) * r, r); x.fill(); } x.restore();
      const yan = oran === 'yatay', k = (yan ? 34 : oran === 'kare' ? 36 : 46) * u, m = W / 2, ust = H * (oran === 'dikey' ? 0.29 : yan ? 0.1 : 0.12), z = 1 + 0.5 * (1 - cik(g / 0.3)), ab = k / AMBLEM_KUTU.w, yb = k * 1.22 / YAZI_KUTU.w, ah = AMBLEM_KUTU.h * ab, yh = YAZI_KUTU.h * yb;
      x.save(); x.translate(m, ust + ah / 2); x.scale(z, z); x.translate(-k / 2, -ah / 2); x.scale(ab, ab); x.translate(-AMBLEM_KUTU.x, -AMBLEM_KUTU.y); x.fillStyle = '#fff'; x.fill(new Path2D(GOVDE)); x.globalAlpha = cik((g - 0.15) / 0.3); x.fillStyle = T; x.fill(new Path2D(YELE)); x.restore();
      const y1 = ust + ah + 5 * u; HARFLER.forEach((h, i) => { const p = cik((g - 0.2 - i * 0.04) / 0.35); x.save(); x.globalAlpha = p; x.translate(m - k * 0.61, y1 + (1 - p) * 5 * u); x.scale(yb, yb); x.translate(-YAZI_KUTU.x, -YAZI_KUTU.y); x.fillStyle = '#fff'; x.fill(new Path2D(h)); x.restore(); });
      x.textAlign = 'center'; const yaz = (t, b, kal, renk, y, d) => { if (!t) return; const p = cik((g - d) / 0.4); x.font = `${kal} ${b}px ${F}`; const w = x.measureText(t).width; if (w > W * 0.88) x.font = `${kal} ${b * W * 0.88 / w}px ${F}`; x.globalAlpha = p; x.fillStyle = renk; x.fillText(t, m, y + (1 - p) * 3 * u); x.globalAlpha = 1; };
      const y2 = y1 + yh; try { x.letterSpacing = `${2.2 * u}px`; } catch {} yaz('PRESENTS', 3.1 * u, 700, '#fff', y2 + 6.4 * u, 0.5); try { x.letterSpacing = '0px'; } catch {} yaz(ayar.slogan, 4.2 * u, 650, '#fff', y2 + (yan ? 15 : 20) * u, 0.7); yaz(ayar.telefon, 8.4 * u, 800, T, y2 + (yan ? 25 : 31) * u, 0.85);
    };
    const olcu = (sure - KAPANIS) / 2, yaz = [[ayar.baslik, ayar.alt], ...(ayar.yazilar ?? []).filter((y) => y.trim()).slice(0, olcu - 1).map(bol)], yer = new Map([[0, yaz[0]]]); yaz.slice(1).forEach((y, i, a) => yer.set(1 + Math.floor(i * (olcu - 1) / a.length), y));
    const sonK = tuval(W, H), sx = sonK.getContext('2d', { alpha: false }), N = sure * KARE, govde = sure - KAPANIS; let slot = -1, akis = null, sonV = null;
    for (let n = 0; n < N; n++) {
      if (n % 6 === 0) { kes(); await nefes(); ilerle(0.15 + 0.82 * n / N, `Edit hazırlanıyor: %${Math.round(100 * n / N)}`); } const t = n / KARE, si = t >= govde ? plan.length : plan.findLastIndex((p) => p.t <= t + 1e-6), bas = si === plan.length ? govde : plan[si].t, g = t - bas;
      if (si !== slot) { if (slot >= 0) sx.drawImage(c, 0, 0); slot = si; await akis?.return?.(); akis = null; sonV = null; const p = plan[si], m = p && acik[p.sira]; if (m?.z) akis = m.oz.canvasesAtTimestamps(Array.from({ length: Math.round(p.sure * KARE) }, (_, i) => Math.min(p.an + i / KARE, m.son - 0.001))); }
      const ciz = () => { if (si === plan.length) return kapanis(g); const p = plan[si], m = acik[p.sira], s = m.z ? sonV : m.foto; if (s) medya(s, s.width, s.height, g / p.sure, si + p.tur, Math.exp(-g * 9)); else { x.fillStyle = L; x.fillRect(0, 0, W, H); } };
      if (akis) { const k = await akis.next(); if (k.value) sonV = k.value.canvas; } const uzun = si === plan.length || plan[si].sure === 2, p = cik((g + 1 / KARE) / 0.3);
      if (si && uzun && p < 0.995) { const e = H * EGIM, s = -e + (1 - p) * (W + e), yol = (d) => { x.beginPath(); x.moveTo(s - d + e, 0); x.lineTo(W + e, 0); x.lineTo(W + e, H); x.lineTo(s - d, H); x.closePath(); }; x.drawImage(sonK, 0, 0); x.fillStyle = T; yol(3 * u); x.fill(); x.save(); yol(0); x.clip(); ciz(); x.restore(); }
      else { ciz(); if (si && !uzun && g < 0.12) { x.fillStyle = `rgba(255,255,255,${0.55 * (1 - g / 0.12)})`; x.fillRect(0, 0, W, H); } }
      if (t < govde) { const o = Math.floor(t / 2), y = yer.get(o); if (y?.[0]) levha(y[0], y[1], t - o * 2, o * 2 + 2 - t); kose(); }
      await vs.add(t, 1 / KARE);
    }
    ilerle(0.98, 'Video kaydediliyor'); vs.close(); await cikti.finalize(); ilerle(1, 'Hazır'); return { blob: new Blob([cikti.target.buffer], { type: 'video/mp4' }), eksik, sesli: !!muzik };
  } catch (e) { if (cikti && cikti.state === 'started') await cikti.cancel().catch(() => {}); throw e; } finally { for (const m of acik) { m.giris?.dispose(); m.foto?.close(); } }
}
