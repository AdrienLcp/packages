import { defineConfig } from 'cf/config'

// Assets only: `cf deploy ./dist` uploads what Vite built, `_headers` included.
export default defineConfig({
  worker: {
    assets: { notFoundHandling: '404-page' },
    compatibilityDate: '2026-12-30',
    domains: ['packages.adrienlcp.com'],
    name: 'adrienlcp-packages'
  }
})
