import type { CollectionEntry } from 'astro:content';
export const sirala = (l: CollectionEntry<'blog'>[]) => l.sort((a, b) => +b.data.tarih - +a.data.tarih || a.data.sira - b.data.sira);
