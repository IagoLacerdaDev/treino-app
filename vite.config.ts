/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { pluginDados } from './vite-plugin-dados';

process.env.TZ ??= 'America/Sao_Paulo';

export default defineConfig({
  plugins: [react(), tailwindcss(), pluginDados()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', '*.test.ts'],
    env: { TZ: 'America/Sao_Paulo' },
  },
});
