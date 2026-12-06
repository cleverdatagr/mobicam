import { resolve } from 'path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue2'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig(({ mode }) => {
  if (mode === 'lib') {
    return {
      plugins: [vue()],
      build: {
        outDir: 'dist-lib',
        emptyOutDir: true,
        target: 'es2018',
        lib: {
          entry: resolve(__dirname, 'src/index.js'),
          name: 'Mobicam',
          formats: ['es', 'cjs'],
          fileName: (format) => (format === 'es' ? 'mobicam.mjs' : 'mobicam.cjs')
        },
        rollupOptions: {
          external: ['vue', 'zxing-wasm', 'zxing-wasm/reader'],
          output: {
            exports: 'named',
            assetFileNames: (assetInfo) => (
              assetInfo.name === 'style.css' ? 'mobicam.css' : assetInfo.name
            )
          }
        }
      }
    }
  }

  return {
    plugins: [
      vue(),
      basicSsl()
    ],
    server: {
      host: '0.0.0.0',
      port: 5173,
      https: true
    }
  }
})
