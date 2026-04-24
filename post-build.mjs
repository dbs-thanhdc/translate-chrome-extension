/**
 * post-build.mjs
 * Copy manifest.json and icons/ into dist/ after vite build.
 * Run: node post-build.mjs
 */
import { copyFileSync, cpSync, mkdirSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dist = resolve(__dirname, 'dist');

// Copy manifest
copyFileSync(resolve(__dirname, 'manifest.json'), resolve(dist, 'manifest.json'));
console.log('✓ manifest.json copied');

// Copy icons (create placeholder dir if not exists)
const iconsDir = resolve(__dirname, 'icons');
if (existsSync(iconsDir)) {
  mkdirSync(resolve(dist, 'icons'), { recursive: true });
  cpSync(iconsDir, resolve(dist, 'icons'), { recursive: true });
  console.log('✓ icons/ copied');
} else {
  console.warn('⚠ icons/ directory not found — add icon16.png, icon48.png, icon128.png');
}

console.log('\n✅ Build complete → dist/');
console.log('   Load extension: chrome://extensions → Load unpacked → select dist/');
