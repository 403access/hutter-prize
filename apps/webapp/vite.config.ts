import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Relative base so the built app works from any static path (GitHub Pages, Docusaurus).
  base: './',
  server: {
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Isolate the charting library into its own cacheable chunk.
          recharts: ['recharts'],
        },
      },
    },
  },
})
