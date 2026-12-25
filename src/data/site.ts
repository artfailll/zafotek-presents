import icerik from './icerik.json';
// Bütün içerik icerik.json dosyasında; en kolayı /yonetim/ panelinden değiştirmek.
export type Hizmet = { id: string; ad: string; medya: string; metin: string };
export type Galeri = { medya: string; aciklama: string };
export type Bolum = { baslik: string; metin: string; medya: string; dugmeYazi: string; dugmeLink: string };
export { icerik };
export const iletisim = icerik.iletisim;
export const hizmetler = icerik.hizmetler.liste as Hizmet[];
export const yol = (p = '') => (/^(https?:|tel:|mailto:|data:|blob:)/.test(p) ? p : import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + p.replace(/^\//, ''));
export const video = (p: string) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(p);
export const youtube = (p: string) => p.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)?.[1];
