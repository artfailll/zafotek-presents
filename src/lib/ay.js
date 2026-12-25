// Ay takvimi. Sitede tarih seçtirir, panelde dolu günleri işaretletir.
import { el } from './el.js';

const iki = (n) => String(n).padStart(2, '0');
export const gunYaz = (d) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
export const bugun = () => gunYaz(new Date());
export const gunOku = (s) => { const [y, a, g] = s.split('-').map(Number); return new Date(y, a - 1, g); };
export const uzunTarih = (s) => new Intl.DateTimeFormat('tr', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }).format(gunOku(s));

/**
 * @param {HTMLElement} kap Takvimin çizileceği kutu
 * @param {{ dolu?: string[], secili?: string, ay?: number, doluSecilir?: boolean, sec: (gun: string) => void }} ayar
 *   ay: kaç ay ileri gidilebilir. doluSecilir: panelde dolu güne basılabilir.
 */
export function ayTakvimi(kap, ayar) {
  const simdi = bugun(), ilkAy = gunOku(simdi.slice(0, 8) + '01'), sonAy = new Date(ilkAy.getFullYear(), ilkAy.getMonth() + (ayar.ay ?? 24), 1);
  let dolu = new Set(ayar.dolu ?? []), secili = ayar.secili ?? '';
  let ay = secili && secili >= simdi ? gunOku(secili.slice(0, 8) + '01') : ilkAy;
  // ayın son haftasında takvim bir sonraki aydan açılır, yoksa neredeyse bütün günler geçmiş görünür
  if (!secili && new Date(ay.getFullYear(), ay.getMonth() + 1, 0).getDate() - new Date().getDate() < 7) ay = new Date(ay.getFullYear(), ay.getMonth() + 1, 1);
  if (ay > sonAy) ay = sonAy;

  const baslik = el('strong', { 'aria-live': 'polite' }), govde = el('div', { className: 'ay-gunler' });
  const geri = el('button', { type: 'button', className: 'ay-git', 'aria-label': 'Önceki ay', onclick: () => git(-1) }, '‹');
  const ileri = el('button', { type: 'button', className: 'ay-git', 'aria-label': 'Sonraki ay', onclick: () => git(1) }, '›');
  const git = (n) => { ay = new Date(ay.getFullYear(), ay.getMonth() + n, 1); ciz(); };

  function ciz(odak) {
    baslik.textContent = new Intl.DateTimeFormat('tr', { month: 'long', year: 'numeric' }).format(ay);
    geri.disabled = ay <= ilkAy; ileri.disabled = ay >= sonAy;
    const bosluk = (ay.getDay() + 6) % 7, son = new Date(ay.getFullYear(), ay.getMonth() + 1, 0).getDate(); // hafta pazartesi başlar
    govde.replaceChildren(
      ...['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((g) => el('span', { className: 'ay-ad', 'aria-hidden': 'true' }, g)),
      ...Array.from({ length: bosluk }, () => el('span')),
      ...Array.from({ length: son }, (_, i) => {
        const g = gunYaz(new Date(ay.getFullYear(), ay.getMonth(), i + 1)), d = dolu.has(g), gecti = g < simdi, sonu = (bosluk + i) % 7 > 4;
        return el('button', {
          type: 'button', className: ['ay-gun', d && 'dolu', sonu && 'hafta-sonu', g === simdi && 'bugun'].filter(Boolean).join(' '), 'data-gun': g,
          disabled: gecti || (d && !ayar.doluSecilir), 'aria-pressed': String(ayar.doluSecilir ? d : g === secili),
          'aria-label': uzunTarih(g) + (d ? ', dolu' : ''), onclick: () => { ayar.sec(g); },
        }, String(i + 1));
      }),
    );
    if (odak) govde.querySelector(`[data-gun="${odak}"]`)?.focus();
  }
  // ok tuşlarıyla gün gün, hafta hafta gezinme
  govde.addEventListener('keydown', (e) => {
    const adim = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], g = e.target.dataset?.gun;
    if (!adim || !g) return;
    e.preventDefault();
    const y = gunOku(g); y.setDate(y.getDate() + adim);
    if (gunYaz(y) < simdi || y >= new Date(sonAy.getFullYear(), sonAy.getMonth() + 1, 1)) return;
    if (y.getMonth() !== ay.getMonth()) ay = new Date(y.getFullYear(), y.getMonth(), 1);
    ciz(gunYaz(y));
  });
  kap.classList.add('ay');
  kap.replaceChildren(el('div', { className: 'ay-bas' }, geri, baslik, ileri), govde);
  ciz();
  return {
    /** Dolu günleri ya da seçili günü değiştirir; başka aydaki bir gün seçilirse o aya gider. */
    yenile(y) {
      if (y.dolu) dolu = new Set(y.dolu);
      if ('secili' in y) { secili = y.secili; if (secili) { const a = gunOku(secili.slice(0, 8) + '01'); if (a >= ilkAy && a <= sonAy) ay = a; } }
      ciz();
    },
  };
}
