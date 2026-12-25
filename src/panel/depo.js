// GitHub deposunu okuyup yazar. istek(yöntem, yol, gövde) dışarıdan verilir; panel tarayıcıdan, test gh ile çağırır.
export const DEPO = 'artfailll/zafotek-presents', DAL = 'main', ICERIK = 'src/data/icerik.json', BLOG = 'src/content/blog';

export function tarayiciIstegi(anahtar) {
  return async (yontem, yol, govde) => {
    const r = await fetch('https://api.github.com' + yol, { method: yontem, cache: 'no-store', headers: { Authorization: `Bearer ${anahtar}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(govde ? { 'Content-Type': 'application/json' } : {}) }, body: govde && JSON.stringify(govde) });
    if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({}))).message || r.statusText), { durum: r.status });
    return r.status === 204 ? null : r.json();
  };
}
export const metinden64 = (m) => { const b = new TextEncoder().encode(m); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const cozUtf8 = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

export function yaziCoz(ham) {
  const m = ham.replace(/\r/g, '').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/); const y = { baslik: '', ozet: '', konu: '', medya: '', tarih: '', sira: 0, govde: m ? m[2].trim() : ham };
  for (const s of m ? m[1].split('\n') : []) { const i = s.indexOf(':'); if (i < 0) continue; let v = s.slice(i + 1).trim(); if (v.startsWith('"')) { try { v = JSON.parse(v); } catch {} } y[s.slice(0, i).trim()] = v; }
  y.sira = Number(y.sira) || 0; y.tarih = String(y.tarih).slice(0, 10); return y;
}
export const yaziYaz = (y) => `---\n${['baslik', 'ozet', 'konu', 'medya'].map((k) => `${k}: ${JSON.stringify(String(y[k] ?? ''))}`).join('\n')}\ntarih: ${y.tarih}\nsira: ${Number(y.sira) || 0}\n---\n${String(y.govde).trim()}\n`;
export const adres = (m) => m.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export class Depo {
  constructor(istek, dal = DAL) { this.i = istek; this.dal = dal; this.k = `/repos/${DEPO}`; }
  async yetki() { const r = await this.i('GET', this.k); return !!r.permissions?.push; }
  bas() { return this.i('GET', `${this.k}/git/ref/heads/${this.dal}`).then((r) => r.object.sha); }
  async oku() {
    const bas = await this.bas(), agac = await this.i('GET', `${this.k}/git/trees/${bas}?recursive=1`), sha = Object.fromEntries(agac.tree.filter((x) => x.type === 'blob').map((x) => [x.path, x.sha]));
    if (!sha[ICERIK]) throw new Error('Bu kayıt yönetim panelinden önceye ait, geri dönülemez.');
    const al = async (p) => cozUtf8((await this.i('GET', `${this.k}/git/blobs/${sha[p]}`)).content), yazilar = Object.keys(sha).filter((p) => p.startsWith(BLOG + '/') && p.endsWith('.md'));
    const [icerik, ...y] = await Promise.all([al(ICERIK), ...yazilar.map(al)]); this.sha = sha;
    return { icerik: JSON.parse(icerik), yazilar: y.map((m, n) => ({ id: yazilar[n].slice(BLOG.length + 1, -3), ...yaziCoz(m) })) };
  }
  // paneldeki son kayıtlar ve eski bir kaydın içeriği (geri dönmek için)
  async gecmis() { return (await this.i('GET', `${this.k}/commits?sha=${this.dal}&path=src&per_page=20`)).map((c) => ({ sha: c.sha, tarih: c.commit.committer.date, mesaj: c.commit.message.split('\n')[0] })); }
  async eski(sha) { const d = new Depo(this.i, this.dal); d.bas = async () => sha; const o = await d.oku(); return { ...o, dosyalar: d.sha }; }
  // dosyalar: [{ yol, metin } | { yol, b64 } | { yol, sil: true }] → tek kayıt (commit), dolayısıyla tek yayın
  async kaydet(dosyalar, mesaj, ilerle = () => {}) {
    const bas = await this.bas(), ust = await this.i('GET', `${this.k}/git/commits/${bas}`), agac = await this.i('GET', `${this.k}/git/trees/${ust.tree.sha}?recursive=1`), simdi = Object.fromEntries(agac.tree.map((x) => [x.path, x.sha]));
    if (dosyalar.some((d) => !d.b64 && simdi[d.yol] !== this.sha?.[d.yol])) throw Object.assign(new Error('Site bu arada başka bir yerden değiştirilmiş.'), { cakisma: true });
    const tree = []; let n = 0;
    for (const d of dosyalar) { ilerle(++n, dosyalar.length); if (d.sil) { if (simdi[d.yol]) tree.push({ path: d.yol, mode: '100644', type: 'blob', sha: null }); continue; } const b = await this.i('POST', `${this.k}/git/blobs`, { content: d.b64 ?? metinden64(d.metin), encoding: 'base64' }); tree.push({ path: d.yol, mode: '100644', type: 'blob', sha: b.sha }); }
    const t = await this.i('POST', `${this.k}/git/trees`, { base_tree: ust.tree.sha, tree }), c = await this.i('POST', `${this.k}/git/commits`, { message: mesaj, tree: t.sha, parents: [bas] });
    await this.i('PATCH', `${this.k}/git/refs/heads/${this.dal}`, { sha: c.sha, force: false });
    for (const x of tree) { if (x.sha) this.sha[x.path] = x.sha; else delete this.sha[x.path]; } return c.sha;
  }
}
