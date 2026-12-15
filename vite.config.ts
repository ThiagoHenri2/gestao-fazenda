import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base relativo: funciona em GitHub Pages de projeto (ex. usuario.github.io/repo/)
// sem precisar saber o nome do repositório de antemão.
export default defineConfig({
  base: './',
  plugins: [react()],
})
