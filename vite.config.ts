import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Caminhos relativos: o build funciona em qualquer pasta (GitHub Pages, artifact etc.).
  base: './',
  plugins: [react()],
})
