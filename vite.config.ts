/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // En desarrollo, /api va al servidor local de la API (npm run dev:api).
    proxy: { '/api': 'http://localhost:8787' },
  },
  build: {
    rolldownOptions: {
      output: {
        // React y el router cambian poco: en su propio archivo se cachean entre
        // despliegues. Recharts ya va aparte porque solo lo importan widgets diferidos.
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Las pruebas no dependen de .env.local ni tocan proyectos reales:
    // siempre modo local y sin claves (la integración real va aparte: test:supabase).
    env: {
      VITE_DB_PROVIDER: 'local',
      VITE_FF_AUTH: 'false',
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_ANON_KEY: '',
    },
    include: ['src/**/*.test.{ts,tsx}', 'supabase/tests/**/*.test.ts', 'api/**/*.test.ts'],
    // Solo contrast.test.ts lee index.css (?raw); los componentes no importan CSS.
    css: true,
    coverage: {
      provider: 'v8',
      include: ['src/domain/**'],
    },
  },
})
