// Galeride beğenilen kareler. Yalnızca ziyaretçinin tarayıcısında durur, teklif mesajına bağlantı olarak eklenir.
const ANAHTAR = 'zafotek-begeni';
export const begeniler = () => { try { return JSON.parse(localStorage.getItem(ANAHTAR) ?? '[]').filter((x) => typeof x === 'string'); } catch { return []; } };
export function begeniYaz(l) {
  try { localStorage.setItem(ANAHTAR, JSON.stringify(l)); } catch {}
  document.dispatchEvent(new CustomEvent('begeni', { detail: l }));
}
export function begen(id) { const l = begeniler(); begeniYaz(l.includes(id) ? l.filter((x) => x !== id) : [...l, id]); }
