import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
        secure: false,
      }
    },
    watch: {
      // Exclude large data files from Vite's file watcher to prevent EBUSY errors
      ignored: ['**/backend/data/**', '**/backend/uploads/**', '**/*.csv']
    }
  }
})
