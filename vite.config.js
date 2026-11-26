import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'agroasesor-offline-assets',
      apply: 'build',
      generateBundle(_options, bundle) {
        const assets = Object.keys(bundle).filter(name => name.startsWith('assets/')).sort();
        const plantilla = readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8');
        const version = createHash('sha256').update(plantilla).update(JSON.stringify(assets)).digest('hex').slice(0, 16);
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: plantilla
            .replace('__VERSION_COMPILACION__', version)
            .replace("'__RECURSOS_COMPILACION__'", JSON.stringify(assets))
        });
      }
    },
  ],
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
})
