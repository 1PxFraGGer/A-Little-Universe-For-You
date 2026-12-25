import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
/** `vite build` makes the website; `vite build --mode single` makes the one-file copy */
export default defineConfig(({ mode }) => ({
  base: './', plugins: [react(), ...(mode === 'single' ? [viteSingleFile({ useRecommendedBuildConfig: true })] : [])],
  build: { target: 'es2021', outDir: mode === 'single' ? 'dist-single' : 'dist', copyPublicDir: mode !== 'single', assetsInlineLimit: mode === 'single' ? 1e8 : 0, chunkSizeWarningLimit: 1500 },
}))
