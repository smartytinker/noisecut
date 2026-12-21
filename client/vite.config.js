import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Stops pages from other projects on this computer using the API.
    cors: false,
    // Sends every /api request on to the Express server. If you change PORT in
    // server/.env, change it here too.
    proxy: {
      '/api': 'http://127.0.0.1:5000',
    },
  },
});
