import { terser } from 'rollup-plugin-terser'
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'

export default defineConfig({
  plugins: [
    dts({
      outDir: 'dist',
      include: ['src/**/*'],
      insertTypesEntry: true
    })
  ],
  build: {
    copyPublicDir: false,
    lib: {
      entry: 'src/index.ts',
      name: 'TemplateLoader',
      formats: ['es', 'umd'],
      fileName: (format) => `index.${format}.js`
    },
    rollupOptions: {
      external: [],
      output: {
        globals: {},
        compact: true
      },
      treeshake: {
        preset: 'smallest',
        moduleSideEffects: false
      },
      plugins: [terser()]
    },
    sourcemap: false,
    target: 'es2020',
    chunkSizeWarningLimit: 1000,
    reportCompressedSize: false
  }
})
