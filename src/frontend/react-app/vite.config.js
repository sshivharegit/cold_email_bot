import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// We output to ../dist so FastAPI can serve it from /static
export default defineConfig({
  plugins: [react()],
  root: '.',
  base: '/static/',
  build: {
    outDir: resolve(__dirname, '../dist'),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/generate_email': 'http://127.0.0.1:8000',
      '/bulk_automation': 'http://127.0.0.1:8000',
      "/send_batch_emails": 'http://127.0.0.1:8000',
      '/health': 'http://127.0.0.1:8000'
    }
  }
})
