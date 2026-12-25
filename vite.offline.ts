import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
const logo = 'data:image/svg+xml;base64,' + readFileSync('public/mark.svg').toString('base64')
export default defineConfig({
  define: { 'import.meta.env.VITE_BROWSER_ONLY': '"1"' },
  plugins: [
    react(),
    viteSingleFile(),
    {
      name: 'embed-mark',
      enforce: 'pre',
      transform(s, id) {
        if (id.endsWith('main.tsx')) return s.replace('/mark.svg', logo)
      },
      transformIndexHtml(html) {
        return html.replaceAll('./mark.svg', logo).replaceAll('/mark.svg', logo)
      },
    },
  ],
  build: { outDir: 'offline', chunkSizeWarningLimit: 3200 },
})
