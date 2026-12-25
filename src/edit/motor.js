// Edit motoru: fotoğraf ve videolardan müziğe göre kesilmiş MP4 yapar. Her şey tarayıcıda olur, dosyalar hiçbir yere gönderilmez.
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Input, BlobSource, ALL_FORMATS, CanvasSink, canEncodeAudio, getFirstEncodableVideoCodec, getFirstEncodableAudioCodec } from 'mediabunny';
import { BOYUT, KARE, bol, enCok, planla, sec, yaziPlani } from './plan.js';
import { RENKLER, stilBul } from './stiller.js';
import { Ressam, SANS, EL_YAZISI, gecisSuresi, kis, tuval } from './cizim.js';
import { fotoAc, fotoIncele, olc } from './foto.js';
import { muzikHazirla } from './muzik.js';

const kanal = new MessageChannel(), nefes = () => new Promise((r) => { kanal.port1.onmessage = () => r(); kanal.port2.postMessage(0); }); // setTimeout arka plandaki sekmede yavaşlar
const beklenen = (m) => Object.assign(new Error(m), { beklenen: true });
const videoMu = (f) => /^video\//.test(f.type) || /\.(mp4|mov|webm|m4v)$/i.test(f.name ?? '');

// --- dosyalar ---
const videolar = new Map(), fotolar = new Map(); // dosya → açılmış hali
async function videoAc(f) {
  if (videolar.has(f)) return videolar.get(f); const hata = () => beklenen(`${f.name} açılamadı. Videoyu MP4 (H.264) olarak kaydedip yeniden deneyin.`); let i, z;
  try { i = new Input({ source: new BlobSource(f), formats: ALL_FORMATS }); z = await i.getPrimaryVideoTrack(); if (!z || !(await z.canDecode())) throw 0; } catch { i?.dispose(); throw hata(); }
  const w = await z.getDisplayWidth(), h = await z.getDisplayHeight(), bas = Math.max(0, await z.getFirstTimestamp()), son = await z.computeDuration(); if (!(son > bas)) { i.dispose(); throw hata(); } const v = { giris: i, z, w, h, bas, son, an: new Map() }; videolar.set(f, v); return v;
}
/** Eklenen dosyayı inceler: { f, video, kucuk (canvas), w, h, netlik, isik, iz, odak } */
export async function incele(f) {
  if (!videoMu(f)) return { f, video: false, ...(await fotoIncele(f)) };
  const v = await videoAc(f), o = 480 / Math.max(v.w, v.h), s = new CanvasSink(v.z, { width: Math.max(2, Math.round(v.w * o)), height: Math.max(2, Math.round(v.h * o)), fit: 'fill' }), k = await s.getCanvas(v.bas + (v.son - v.bas) * 0.3), kucuk = tuval(v.w * o, v.h * o); if (k) kucuk.getContext('2d').drawImage(k.canvas, 0, 0, kucuk.width, kucuk.height); return { f, video: true, kucuk, w: v.w, h: v.h, uzunluk: v.son - v.bas, ...olc(kucuk) };
}
export function unut(f) { videolar.get(f)?.giris.dispose(); videolar.delete(f); fotolar.get(f)?.kaynak.close(); fotolar.delete(f); }
export function bosalt() { for (const f of [...videolar.keys(), ...fotolar.keys()]) unut(f); }

/** Videonun en hareketli ve aydınlık anlarını bulur. */
async function anlar(v, sureler) {
  const ad0 = sureler.map((s) => s.toFixed(2)).join(); if (v.an.has(ad0)) return v.an.get(ad0);
  const top = v.son - v.bas, n = kis(Math.ceil(top * 2), 4, 40), ad = top / n;
  if (!v.puan) { const s = new CanvasSink(v.z, { width: 32, height: 18, fit: 'fill' }), puan = []; let once = null, i = 0; for await (const k of s.canvasesAtTimestamps(Array.from({ length: n }, (_, j) => v.bas + (j + 0.5) * ad))) { let p = 0; if (k) { const d = k.canvas.getContext('2d').getImageData(0, 0, 32, 18).data, g = new Float32Array(576); let t = 0; for (let j = 0; j < 576; j++) { g[j] = (d[j * 4] + d[j * 4 + 1] + d[j * 4 + 2]) / 3; t += g[j]; } let f = 0; if (once) for (let j = 0; j < 576; j++) f += Math.abs(g[j] - once[j]); once = g; const isik = t / 576; p = Math.min(f / 576, 40) + (isik < 18 ? -60 : Math.min(isik, 110) / 8); } puan[i++] = p; } v.puan = puan; }
  const dolu = [], bul = sureler.map((sure) => { const enSon = Math.max(v.bas, v.son - sure); let iyi = v.bas, en = -Infinity; for (let j = 0; j < n; j++) { const b = Math.min(v.bas + j * ad, enSon), m = Math.max(1, Math.ceil(sure / ad)); let p = 0; for (let q = 0; q < m; q++) p += v.puan[Math.min(n - 1, j + q)] ?? 0; p /= m; for (const [x, y] of dolu) p -= 90 * Math.max(0, Math.min(y, b + sure) - Math.max(x, b)) / sure; if (p > en) { en = p; iyi = b; } } dolu.push([iyi, iyi + sure]); return iyi; }).sort((a, b) => a - b);
  v.an.set(ad0, bul); return bul;
}

export const fontlar = () => Promise.all([[650, SANS], [750, SANS], [850, SANS], [900, SANS], [400, EL_YAZISI]].map(([k, f]) => document.fonts.load(`${k} 40px ${f}`, 'İışğüçö Aa 0532').catch(() => {})));
export const renkSec = (a) => RENKLER[a.renk] ?? RENKLER[stilBul(a.stil).renk];

/**
 * Sahneyi kurar. ayar: { ogeler (incele sonuçları), oran, sure, stil, renk?, hiz?, yaziVar, baslik, alt, yazilar, kapanis, isim, kapanisAlt, slogan, telefon, tarih, kose, muzik, duzelt, akilli }
 * @returns {Promise<Sahne>}
 */
export async function kur(ayar, { kok, hedef, olcek = 1, ilerle = () => {}, iptal = () => false }) {
  const stil = stilBul(ayar.stil), hiz = ayar.hiz || stil.hiz, cift = (v) => Math.round(v * olcek / 2) * 2, [W, H] = BOYUT[ayar.oran].map(cift), kes = () => { if (iptal()) throw Object.assign(new Error('Durduruldu.'), { iptal: true }); };
  const [muzik] = await Promise.all([muzikHazirla(kok, ayar.muzik, ayar.sure), fontlar()]); kes();
  const { govde, birim } = muzik, duzenler = stil.duzen, kac = enCok({ hiz, govde, duzenler }), { kalan, elenen } = ayar.akilli ? sec(ayar.ogeler, kac) : { kalan: ayar.ogeler.map((_, i) => i).slice(0, kac), elenen: new Map() }, l = kalan.map((i) => ayar.ogeler[i]);
  const plan = planla({ adet: l.length, govde, hiz, duzenler, videolar: new Set(l.flatMap((o, i) => (o.video ? [i] : []))), ters: l.filter((o) => (W < H * 0.9 && o.w > o.h * 1.15) || (W > H * 1.1 && o.h > o.w)).length / l.length }).map((p) => ({ ...p, bas: p.t * birim, sn: p.sure * birim })), kul = [...new Set(plan.flatMap((p) => p.sira))];
  // bellek: bütün fotoğraflar birlikte belli bir sınırı aşmasın
  const butce = (navigator.deviceMemory && navigator.deviceMemory <= 4 ? 150e6 : 260e6) / 4 / Math.max(1, kul.length), medya = [];
  for (const [j, i] of kul.entries()) {
    kes(); ilerle(j / kul.length); const o = l[i]; if (o.video) { const v = await videoAc(o.f), k = Math.min(1, Math.max(W, H) * 1.05 / Math.max(v.w, v.h)); medya[i] = { video: true, odak: o.odak, kaynak: null, v, sink: new CanvasSink(v.z, { width: Math.max(2, Math.round(v.w * k)), height: Math.max(2, Math.round(v.h * k)), fit: 'fill', poolSize: 2 }) }; const y = plan.filter((p) => p.sira[0] === i), a = await anlar(v, y.map((p) => p.sn)); y.forEach((p, q) => (p.an = a[q])); continue; }
    const enUzun = Math.round(Math.min(2200, Math.sqrt(butce * Math.max(o.w / o.h, o.h / o.w)))), ad = `${enUzun}${ayar.duzelt}`; let k = fotolar.get(o.f); if (k?.ad !== ad) { k?.kaynak.close(); k = { ad, kaynak: await fotoAc(o.f, enUzun, ayar.duzelt) }; fotolar.set(o.f, k); } medya[i] = { kaynak: k.kaynak, odak: o.odak };
  }
  const yaz = ayar.yaziVar ? [[ayar.baslik, ayar.alt], ...ayar.yazilar.filter((y) => y.trim()).map((y) => (['levha', 'buyuk', 'neon'].includes(stil.yazi) ? bol(y) : [y.trim(), '']))].filter(([a, b], i) => !i || a || b) : [], yazi = yaziPlani(plan, yaz, govde, hiz === 'sakin').map((y) => ({ ...y, bas: y.t * birim, bit: y.son * birim }));
  ilerle(1); return new Sahne({ ayar, W, H, stil, renk: renkSec(ayar), plan, yazi, medya, muzik, hedef: hedef ?? tuval(W, H), elenen });
}

export class Sahne {
  constructor({ W, H, stil, renk, hedef, ...diger }) {
    Object.assign(this, diger, { W, H, stil, hedef, sure: diger.muzik.sure, bitis: diger.muzik.govde * diger.muzik.birim, slot: -1, akis: null, varOnce: false }); hedef.width = W; hedef.height = H; this.N = Math.round(this.sure * KARE);
    this.x = hedef.getContext('2d', { alpha: false }); this.x.imageSmoothingQuality = 'high'; this.once = tuval(W, H); this.sx = this.once.getContext('2d', { alpha: false }); this.r = new Ressam(W, H, stil, renk); let uzun = 0, kisa = 0; this.gecisler = [...this.plan, { sn: 3, duzen: 'tek' }].map((p, i) => { if (!i || (p.duzen !== 'tek' && p.duzen !== 'kart')) return null; const u = p.sn >= 1.4, l = u ? stil.gecis : stil.kisa, k = u ? uzun++ : kisa++; return { ad: l[k % l.length], k }; });
  }
  darbe(t, g) { const v = this.muzik.birim / 2; return (g < 0.5 ? 0.04 * Math.exp(-g * 9) : 0) + this.stil.nabiz * Math.exp(-(t % v) / v * 5); }
  slotCiz(x, si, g, t) { const p = this.plan[si]; this.r.icerik(x, p, p.sira.map((i) => this.medya[i]), g, si, this.darbe(t, g), this.varOnce ? this.once : null); }
  /** n. kareyi çizer. Kareler sırayla istenmelidir, arada atlanabilir. */
  async ciz(n) {
    const t = Math.min(n, this.N - 1) / KARE, { plan, r, x, ayar } = this, son = plan.length, si = t >= this.bitis - 1e-6 ? son : plan.findLastIndex((p) => p.bas <= t + 1e-6);
    if (si !== this.slot) {
      const ard = this.slot >= 0 && si === this.slot + 1; if (ard) { const v = this.varOnce; this.varOnce = false; this.slotCiz(this.sx, this.slot, plan[this.slot].sn, t - 1 / KARE); this.varOnce = v; if (si === son) r.filtre(this.sx, t, n, ayar.tarih); } this.varOnce = ard;
      this.slot = si; await this.akis?.return?.(); this.akis = null; const p = plan[si], m = p && this.medya[p.sira[0]]; if (m?.video) { m.kaynak = null; this.akis = m.sink.canvasesAtTimestamps(Array.from({ length: Math.ceil(p.sn * KARE) + 1 }, (_, i) => Math.min(p.an + i / KARE, m.v.son - 0.001))); this.akisNo = 0; this.akisM = m; }
    }
    const kapanis = si === son, g = t - (kapanis ? this.bitis : plan[si].bas);
    if (this.akis) { const hedef = Math.round(g * KARE); while (this.akisNo <= hedef) { const k = await this.akis.next(); this.akisNo++; if (k.done) break; if (k.value) this.akisM.kaynak = k.value.canvas; } }
    const ge = this.gecisler[si], sonM = this.medya[plan[son - 1].sira.at(-1)], ciz = () => { if (kapanis) r.kapanis(x, g, ayar, sonM, n); else this.slotCiz(x, si, g, t); }; if (ge && this.varOnce) r.gecis(x, ge.ad, this.once, ciz, g, ge.k); else ciz();
    if (!kapanis) { r.filtre(x, t, n, ayar.tarih); const y = this.yazi.find((a) => t >= a.bas - 1e-6 && t < a.bit - 1e-6); if (y) r.yazi(x, y.yazi[0], y.yazi[1], t - y.bas, y.bit - t); if (ayar.kose) r.kose(x); }
  }
  async kapat() { await this.akis?.return?.(); this.akis = null; }
}

/** Sahneyi gerçek zamanlı oynatır. @returns {{ dur: () => void }} */
export function oynat(sahne, { bitti = () => {}, zaman = () => {} } = {}) {
  let bitik = false, ses = null, q = null; const t0 = performance.now() + 60, son = () => { if (bitik) return; bitik = true; try { q?.stop(); } catch {} ses?.close(); sahne.kapat(); document.removeEventListener('visibilitychange', gizli); bitti(); }, gizli = () => { if (document.hidden) son(); }; let sn = () => (performance.now() - t0) / 1000;
  if (sahne.muzik.ses) { ses = new AudioContext(); q = ses.createBufferSource(); q.buffer = sahne.muzik.ses; q.connect(ses.destination); const b = ses.currentTime + 0.06; q.start(b); ses.resume(); sn = () => ses.currentTime - b - (ses.outputLatency || 0); }
  document.addEventListener('visibilitychange', gizli);
  (async () => { while (!bitik) { const t = Math.max(0, sn()); if (t >= sahne.sure) break; await sahne.ciz(Math.floor(t * KARE)); zaman(t); await new Promise((r) => requestAnimationFrame(r)); } })().catch((e) => { if (!bitik) console.error(e); }).finally(son); return { dur: son };
}

/** AAC yazamayan tarayıcılarda (Firefox ve Safari'nin eski sürümleri) yedek kodlayıcıyı indirir. */
async function sesKodlayici() {
  const a = { numberOfChannels: 2, sampleRate: 48000 }; if (await canEncodeAudio('aac', a)) return 'aac';
  try { (await import('@mediabunny/aac-encoder')).registerAacEncoder(); if (await canEncodeAudio('aac', a)) return 'aac'; } catch (e) { console.warn(e); }
  return getFirstEncodableAudioCodec(['opus'], a);
}

/** Sahneyi MP4 olarak kaydeder. @returns {Promise<{ blob: Blob, sesli: boolean }>} */
export async function kaydet(sahne, { ilerle = () => {}, iptal = () => false } = {}) {
  const { W, H, N, sure, muzik } = sahne, yok = 'Bu tarayıcı video hazırlayamıyor. Güncel bir Chrome, Edge ya da Safari ile deneyin.'; if (typeof VideoEncoder === 'undefined') throw beklenen(yok); const bitrate = Math.round(Math.min(W * H * KARE * 0.105, 3.3e8 / sure)), codec = await getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width: W, height: H, bitrate }), sk = muzik.ses && (await sesKodlayici()); if (!codec) throw beklenen(yok);
  const kilit = await navigator.wakeLock?.request('screen').catch(() => null), cikti = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }), vs = new CanvasSource(sahne.hedef, { codec, bitrate, keyFrameInterval: 1 }); cikti.addVideoTrack(vs, { frameRate: KARE }); let as; if (sk) { as = new AudioBufferSource({ codec: sk, bitrate: 192e3 }); cikti.addAudioTrack(as); }
  try {
    await cikti.start(); if (as) { await as.add(muzik.ses); as.close(); } const t0 = performance.now();
    for (let n = 0; n < N; n++) { if (n % 5 === 0) { if (iptal()) throw Object.assign(new Error('Durduruldu.'), { iptal: true }); await nefes(); const o = n / N; ilerle(o, o > 0.06 ? Math.ceil((performance.now() - t0) / 1000 * (1 - o) / o) : null); } await sahne.ciz(n); await vs.add(n / KARE, 1 / KARE); }
    ilerle(1, 0); vs.close(); await cikti.finalize(); return { blob: new Blob([cikti.target.buffer], { type: 'video/mp4' }), sesli: !!as };
  } catch (e) { if (cikti.state === 'started') await cikti.cancel().catch(() => {}); throw e; } finally { kilit?.release().catch(() => {}); await sahne.kapat(); }
}

/** Stil seçim kartı: ziyaretçinin kendi fotoğrafı üstünde filtre ve yazı biçimi. */
export function stilKaresi(c, stil, renk, oge, ust, alt) { const x = c.getContext('2d', { alpha: false }), r = new Ressam(c.width, c.height, stil, renk); x.imageSmoothingQuality = 'high'; r.yerlestir(x, { kaynak: oge.kucuk, odak: oge.odak }, [0, 0, c.width, c.height], { p: 0.4, tam: true }); r.filtre(x, 1.3, 6, ''); r.yazi(x, ust, alt, 1.6, 1); }
