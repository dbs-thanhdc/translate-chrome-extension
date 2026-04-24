import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        // Each entry point is bundled separately
        background: resolve(__dirname, 'src/background/index.ts'),
        content: resolve(__dirname, 'src/content/index.ts'),
        injected: resolve(__dirname, 'src/injected/index.ts'),
        // Popup HTML entry
        popup: resolve(__dirname, 'src/popup/index.html'),
      },
      output: {
        // Flat output: background.js, content.js, injected.js
        entryFileNames: (chunkInfo) => {
          if (['background', 'content', 'injected'].includes(chunkInfo.name)) {
            return '[name].js';
          }
          return 'popup/[name].js';
        },
        chunkFileNames: 'popup/chunks/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) return 'popup/[name][extname]';
          return '[name][extname]';
        },
      },
    },
    // Don't minify for easier debugging during development
    minify: false,
    sourcemap: true,
    // Prevent code splitting on content/background scripts
    modulePreload: false,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
