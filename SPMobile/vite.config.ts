import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: '.', // Set the root to the current directory (SPMobile)
  build: {
    outDir: 'dist', // Output to a 'dist' folder inside SPMobile
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      // Add any necessary aliases for React Native web compatibility
      // For example, if you have absolute imports like '@/'
      '@': path.resolve(__dirname, './src'),
      'react-native': 'react-native-web',
      'next-themes@0.4.6': 'next-themes',
      'sonner@2.0.3': 'sonner',
      '@radix-ui/react-separator@1.1.2': '@radix-ui/react-separator',
      '@radix-ui/react-switch@1.1.3': '@radix-ui/react-switch',
      '@radix-ui/react-scroll-area@1.2.3': '@radix-ui/react-scroll-area',
      '@radix-ui/react-tabs@1.1.3': '@radix-ui/react-tabs',
      '@radix-ui/react-dialog@1.1.6': '@radix-ui/react-dialog',
      'lucide-react@0.487.0': 'lucide-react',
    },
    extensions: ['.web.js', '.web.jsx', '.web.ts', '.web.tsx', '.js', '.jsx', '.ts', '.tsx', '.json'],
  },
  server: {
    port: 3000,
    open: true,
  },
});
