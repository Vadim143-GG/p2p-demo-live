import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/p2p-demo-live/',
  plugins: [react()],
});
