import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    headers: {
      // Esta cabecera permite la comunicación con el Popup de Google
      "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    },
  },
})
