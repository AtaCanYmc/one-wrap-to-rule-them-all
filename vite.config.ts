import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'OneWrap — Kinetik Hikaye Motoru',
        short_name: 'OneWrap',
        description: 'Herhangi bir veri setini paylaşılabilir kinetik hikayelere dönüştürün.',
        theme_color: '#0a0a0f',
        background_color: '#08080c',
        display: 'standalone',
        icons: [
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
});
