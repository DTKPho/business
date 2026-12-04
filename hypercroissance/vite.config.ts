import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relative : le build fonctionne aussi en file:// (application Electron)
export default defineConfig({
  base: './',
  plugins: [react()],
})
