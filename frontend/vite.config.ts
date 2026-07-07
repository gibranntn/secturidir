import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function xlsxHeadersPlugin(): Plugin {
  return {
    name: 'xlsx-headers',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.endsWith('.xlsx')) {
          res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
          res.setHeader('Content-Disposition', 'attachment; filename="Plantilla_Importacion_Contactos.xlsx"')
        }
        next()
      })
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), xlsxHeadersPlugin()],
  base: '/secturidir/',
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
})
