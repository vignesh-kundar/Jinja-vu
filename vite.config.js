import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'fs';

// Custom plugin to copy manifest and static assets to dist
function copyExtensionFiles() {
  return {
    name: 'copy-extension-files',
    closeBundle() {
      const distDir = resolve(__dirname, 'dist');

      // Read manifest and update paths for production
      const manifest = JSON.parse(readFileSync(resolve(__dirname, 'manifest.json'), 'utf-8'));

      // Update manifest for built output
      manifest.background = {
        service_worker: 'background.js',
        type: 'module',
      };
      manifest.content_scripts = [
        {
          matches: ['<all_urls>'],
          js: ['content.js'],
          css: ['content.css'],
          run_at: 'document_idle',
        },
      ];

      writeFileSync(resolve(distDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

      // Copy icons
      const iconsDir = resolve(distDir, 'icons');
      if (!existsSync(iconsDir)) mkdirSync(iconsDir, { recursive: true });

      const srcIconsDir = resolve(__dirname, 'icons');
      if (existsSync(srcIconsDir)) {
        ['icon16.png', 'icon48.png', 'icon128.png'].forEach((icon) => {
          const src = resolve(srcIconsDir, icon);
          if (existsSync(src)) {
            copyFileSync(src, resolve(iconsDir, icon));
          }
        });
      }

      // Copy content.css
      const contentCss = resolve(__dirname, 'src', 'content', 'content.css');
      if (existsSync(contentCss)) {
        copyFileSync(contentCss, resolve(distDir, 'content.css'));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), copyExtensionFiles()],
  build: {
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'popup.html'),
        settings: resolve(__dirname, 'settings.html'),
        background: resolve(__dirname, 'src/background/background.js'),
        content: resolve(__dirname, 'src/content/content.js'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
    outDir: 'dist',
    emptyOutDir: true,
    // Content scripts need to be self-contained
    target: 'chrome120',
    minify: false,
    sourcemap: false,
  },
});
