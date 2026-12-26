import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// O navegador fala só com o Vite, que repassa /api para a events-api.
// Mesma origem: o cookie de login funciona e não precisa de CORS.
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
