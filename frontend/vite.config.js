import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // ../shared holds code used by both the frontend and the backend Worker.
  server: { fs: { allow: ['..'] } },
})
