import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
const iframeHeaders = {
  'X-Frame-Options': 'ALLOWALL',
  'Content-Security-Policy': "frame-ancestors *",
};

export default defineConfig({
  plugins: [react()],
  server: { headers: iframeHeaders },
  preview: { headers: iframeHeaders },
})
