import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite's dev server never attaches an 'error' listener to its own chokidar watcher,
// so a watcher error (e.g. Windows EBUSY from a file being written while watched)
// crashes the process. Swallow it instead.
function tolerateWatcherErrors() {
  return {
    name: 'tolerate-watcher-errors',
    configureServer(server: import('vite').ViteDevServer) {
      server.watcher.on('error', (err: unknown) => {
        console.warn('[vite] file watcher error (ignored):', err)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tolerateWatcherErrors()],
  server: {
    // Reachable from your phone on the same Wi-Fi: open the "Network" URL Vite prints.
    host: true,
  },
})
