import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const site = process.env.SITE_URL ?? 'https://arao.github.io';
const base = process.env.BASE_PATH ?? '/DwarkaDentalSite';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  integrations: [sitemap()],
  redirects: {
    '/blog/': `${base.replace(/\/$/, '')}/treatments/`,
    '/contact/': `${base.replace(/\/$/, '')}/contact-us/`,
    '/dental/': `${base.replace(/\/$/, '')}/dental-crown-bridges/`,
    '/category/dental/': `${base.replace(/\/$/, '')}/treatments/`,
  },
});
