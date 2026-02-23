import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
  server: {
    port: 5173,
    host: true,
    headers: {
      // Autoriser l'accès à la caméra et au GPS
      'Permissions-Policy': 'camera=*, geolocation=*, microphone=*',
      'Feature-Policy': 'camera *; geolocation *; microphone *',
    },
  },
});
