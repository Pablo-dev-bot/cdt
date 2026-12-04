import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'
import { defineConfig, globalIgnores } from 'eslint/config'

/**
 * Reglas de arquitectura (ver docs/adr/0001-arquitectura-y-stack.md).
 * Se aplican con `no-restricted-imports` para que los límites entre capas
 * fallen en `npm run lint` y no dependan solo de la disciplina del equipo.
 */
const featureBoundary = {
  group: ['@/features/*/*'],
  message: 'Importa otra feature solo desde su API pública: "@/features/<nombre>".',
}

const storageBoundary = {
  group: ['@/infrastructure/*/*', '@/infrastructure/supabase'],
  message:
    'La UI solo conoce interfaces: importa desde "@/infrastructure/storage" o "@/infrastructure/auth".',
}

const domainPurity = {
  group: [
    'react',
    'react-dom',
    'react-dom/*',
    'react-router',
    'zustand',
    'zustand/*',
    '@/app',
    '@/app/*',
    '@/features',
    '@/features/*',
    '@/infrastructure',
    '@/infrastructure/*',
    '@/shared/ui',
    '@/shared/ui/*',
  ],
  message: 'src/domain es puro: no importa React, estado, UI ni infraestructura.',
}

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'node_modules']),
  {
    linterOptions: {
      // Regla del proyecto: prohibido desactivar reglas con comentarios.
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'no-restricted-imports': ['error', { patterns: [featureBoundary, storageBoundary] }],
    },
  },
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [featureBoundary, storageBoundary, domainPurity] },
      ],
    },
  },
  {
    // Código que también ejecuta la API serverless (Vercel compila cada archivo sin
    // resolver el alias "@/"): solo rutas relativas.
    files: [
      'src/domain/**/*.ts',
      'src/shared/schemas/**/*.ts',
      'src/infrastructure/storage/sql/**/*.ts',
      'src/infrastructure/storage/errors.ts',
      'api/**/*.ts',
    ],
    ignores: ['**/*.test.ts', '**/__tests__/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            domainPurity,
            {
              group: ['@/*'],
              message:
                'Código compartido con la API: usa rutas relativas (Vercel no resuelve "@/").',
            },
          ],
        },
      ],
    },
  },
  {
    // Dentro de la capa de almacenamiento sí se conocen los proveedores concretos.
    files: ['src/infrastructure/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [featureBoundary] }],
    },
  },
  {
    files: ['vite.config.ts'],
    languageOptions: { globals: globals.node },
  },
  prettier,
])
