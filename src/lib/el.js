/** Kısa DOM kurucu: el('button', { onclick, className }, çocuklar…) */
export const el = (ad, oz = {}, ...c) => {
  const e = document.createElement(ad);
  for (const [k, v] of Object.entries(oz)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...c.flat().filter((x) => x != null && x !== false));
  return e;
};
