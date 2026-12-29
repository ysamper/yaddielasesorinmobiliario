import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://yaddielasesorinmobiliario.com',
  integrations: [sitemap({ filter: (page) => !page.includes('/webs-para-asesores/gracias') && !page.includes('/thank-you') })],
  build: { assets: 'assets' }
});
