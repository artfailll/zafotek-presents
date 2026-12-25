// Sayfa geçişi sesi. Ziyaretçi introyu başlatana ya da sesi açana kadar site sessizdir.
let ctx: AudioContext | null = null;
export const sesAcik = () => { try { return localStorage.getItem('ses') === '1'; } catch { return false; } };
export function sesAyarla(acik: boolean) {
  try { localStorage.setItem('ses', acik ? '1' : '0'); } catch {}
  document.querySelectorAll<HTMLButtonElement>('[data-ses-dugme]').forEach((b) => { b.setAttribute('aria-pressed', String(acik)); b.textContent = acik ? 'Ses açık' : 'Ses kapalı'; });
}
export function gecisSesi() {
  if (!sesAcik()) return;
  try {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime, n = ctx.sampleRate * 0.6, b = ctx.createBuffer(1, n, ctx.sampleRate), v = b.getChannelData(0);
    for (let i = 0; i < n; i++) v[i] = Math.random() * 2 - 1;
    const g = ctx.createBufferSource(), f = ctx.createBiquadFilter(), k = ctx.createGain(); g.buffer = b; f.type = 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(5200, t + 0.4);
    k.gain.setValueAtTime(0.001, t); k.gain.exponentialRampToValueAtTime(0.35, t + 0.26); k.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    g.connect(f).connect(k).connect(ctx.destination); g.start(t);
    const o = ctx.createOscillator(), m = ctx.createGain(); o.frequency.setValueAtTime(130, t + 0.34); o.frequency.exponentialRampToValueAtTime(42, t + 0.55);
    m.gain.setValueAtTime(0.0001, t + 0.33); m.gain.exponentialRampToValueAtTime(0.5, t + 0.35); m.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    o.connect(m).connect(ctx.destination); o.start(t + 0.33); o.stop(t + 0.95);
  } catch {}
}
