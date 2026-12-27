import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

/**
 * [WP_EXPORT:SITE_DOMAIN]
 * Verifica antes de publicar en producción si el dominio canónico definitivo es:
 * - https://bclassesessoria.com (indicado en el encargo)
 * - https://bclassessoria.com (dominio registrado históricamente)
 */
const SITE_URL = globalThis.process?.env?.SITE_URL || 'https://bclassesessoria.com';

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
