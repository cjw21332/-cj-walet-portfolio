import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  server: { port: 5173 },
  build: { target: 'es2022', manifest: !isSsrBuild, copyPublicDir: !isSsrBuild, chunkSizeWarningLimit: 700 },
}))
