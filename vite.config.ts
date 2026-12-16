/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { pluginDados } from './vite-plugin-dados.ts';

process.env.TZ ??= 'America/Sao_Paulo';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    pluginDados(),
    VitePWA({
      registerType: 'autoUpdate',
      // o Cloudflare Access exige o cookie também no pedido do manifesto
      useCredentials: true,
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Treino',
        short_name: 'Treino',
        description: 'Treino do dia, semana, fichas e histórico.',
        lang: 'pt-BR',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        background_color: '#fafafa',
        theme_color: '#047857',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icone-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', '*.test.ts'],
    env: { TZ: 'America/Sao_Paulo' },
  },
});
