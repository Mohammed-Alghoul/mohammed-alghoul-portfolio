import { defineConfig } from 'astro/config';

export default defineConfig({
  site: `https://${process.env.CF_PAGES_PROJECT || 'mohammed-al-ghoul-portfolio'}.pages.dev`,
  output: 'static',
  trailingSlash: 'always',
});
