import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build` makes a normal static site in dist/.
// `npm run build:single` makes one self-contained HTML file in dist-single/ with hash routing.
// The single file has no icons or manifest beside it, so those tags are removed.
const noPwa: Plugin = { name: 'no-pwa', transformIndexHtml: (html) => html.replace(/<!-- pwa -->[\s\S]*?<!-- \/pwa -->/, '') }

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'artifact' ? [viteSingleFile(), noPwa] : [])],
  publicDir: mode === 'artifact' ? false : 'public',
  build: { outDir: mode === 'artifact' ? 'dist-single' : 'dist' },
}))
