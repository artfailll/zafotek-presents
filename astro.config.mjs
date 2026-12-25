import { defineConfig } from 'astro/config';
// GitHub Pages gibi alt klasörde yayınlarken: SITE=https://ad.github.io BASE=/zafotek-presents npm run build
export default defineConfig({ site: process.env.SITE, base: process.env.BASE ?? '/', trailingSlash: 'always' });
