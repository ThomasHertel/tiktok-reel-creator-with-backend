import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vuetify from 'vite-plugin-vuetify'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [
    vue(),
    vuetify({
      autoImport: true,
      theme: {
        defaultTheme: 'dark'
      }
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 3000,
    host: true,
    // CORS-Headers für FFmpeg.wasm
    headers: {
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Opener-Policy': 'same-origin',
    },
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      '/output': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    }
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['vue', 'vuetify'],
          router: ['vue-router', 'pinia']
        }
      }
    }
  },
  optimizeDeps: {
    include: ['vue', 'vuetify'],
    // Exclude FFmpeg modules from optimization to prevent worker issues
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util']
  },
  // Worker-Konfiguration für bessere FFmpeg-Unterstützung
  worker: {
    format: 'es'
  }
})
