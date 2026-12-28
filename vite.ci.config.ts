import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// CI never reads ignored .env.local or a developer's API/proxy configuration.
export default defineConfig({
  plugins: [react()],
  envDir: false,
  define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api/v1') },
});
