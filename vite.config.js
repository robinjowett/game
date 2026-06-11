import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build inlines everything into one self-contained dist/index.html, so it
// runs from file:// — double-clickable on Windows, and loadable by Electron.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
});
