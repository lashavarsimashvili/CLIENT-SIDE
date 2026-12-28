import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { staticPages } from './seo-build.js'

// https://vite.dev/config/
export default defineConfig({
  appType: 'mpa',
  plugins: [react(), staticPages()],
})
