import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { appDirectDevProxyPlugin } from './vite-dev-proxy.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const admTarget = env.VITE_ADM_TARGET || 'http://localhost:3040'

  return {
    base: "/Dashboard/",
    plugins: [react(), tailwindcss(), appDirectDevProxyPlugin()],
    server: {
      host: true,
      port: process.env.PORT ? Number(process.env.PORT) : undefined,
      proxy: {
        '/app-direct': {
          target: admTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
