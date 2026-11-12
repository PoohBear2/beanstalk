import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { config } from './src/config';

// Pure static output for Cloudflare Pages: `npm run build -w @beanstalk/web`, directory `apps/web/dist`.
export default defineConfig({
  site: config.siteUrl,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  // Astro 7 defaults to 'jsx' whitespace rules; keep HTML whitespace between inline elements.
  compressHTML: true,
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
});
