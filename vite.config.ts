import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [
    react(),
  ],
  server: {
    host: true, // Permet l'accès depuis d'autres appareils sur le réseau local
    port: 5173 // Spécifiez un port si nécessaire
  }
});
