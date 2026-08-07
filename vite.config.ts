import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/five-webs/',
  plugins: [react(), tailwindcss()],
  build: {
    // three is shared by four of the five routes, so it belongs in one chunk
    // the browser caches once rather than in every route bundle
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei'],
          gsap: ['gsap'],
        },
      },
    },
    chunkSizeWarningLimit: 900,
  },
})
