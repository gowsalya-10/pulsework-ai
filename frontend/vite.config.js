import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const apiProxyTarget = process.env.API_PROXY_TARGET
  || `http://${process.env.API_HOST || '127.0.0.1'}:${process.env.API_PORT || '3000'}`

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(),tailwindcss(),],
  server: {
    proxy: {
      "/api": apiProxyTarget,
      "/socket.io": {
        target: apiProxyTarget,
        ws: true,
      },
    },
  },
})
