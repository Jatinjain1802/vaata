import { defineConfig } from 'vite'
// Force restart
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:7000/',
        changeOrigin: true
      },
      '/uploads': {
        target: 'http://localhost:7000/',
        changeOrigin: true
      }
    }
  },
  define: {
    SERVER_URL: JSON.stringify("http://localhost:7000/")
  }
})
