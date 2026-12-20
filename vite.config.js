import { copyFileSync, mkdirSync } from 'fs'
import { resolve } from 'path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue2'
import basicSsl from '@vitejs/plugin-basic-ssl'

function copyTypeDeclarations() {
  return {
    name: 'copy-mobicam-dts',
    closeBundle() {
      const outDir = resolve(__dirname, 'dist-lib')
      mkdirSync(outDir, { recursive: true })
      for (const file of ['mobicam.d.ts', 'mobicam-react.d.ts', 'mobicam-core.d.ts']) {
        copyFileSync(resolve(__dirname, 'src/types', file), resolve(outDir, file))
      }
    }
  }
}

export default defineConfig(({ mode }) => {
  if (mode === 'lib') {
    return {
      plugins: [vue(), copyTypeDeclarations()],
      build: {
        outDir: 'dist-lib',
        emptyOutDir: true,
        target: 'es2018',
        cssCodeSplit: false,
        lib: {
          entry: {
            mobicam: resolve(__dirname, 'src/index.js'),
            'mobicam-react': resolve(__dirname, 'src/react.js'),
            'mobicam-core': resolve(__dirname, 'src/core.js')
          },
          formats: ['es', 'cjs'],
          fileName: (format, entryName) => `${entryName}.${format === 'es' ? 'mjs' : 'cjs'}`
        },
        rollupOptions: {
          external: ['vue', 'react', 'zxing-wasm', 'zxing-wasm/reader'],
          output: {
            exports: 'named',
            assetFileNames: (assetInfo) => (
              assetInfo.name && assetInfo.name.endsWith('.css') ? 'mobicam.css' : assetInfo.name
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
