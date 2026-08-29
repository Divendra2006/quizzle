import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The repo keeps a single .env at the project root (server + client share it);
  // point Vite there instead of the default client/.env.
  envDir: path.resolve(import.meta.dirname, '..'),
})
