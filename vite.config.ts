import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { resolveApiBaseUrl } from './src/config/apiEnvironment.ts';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  resolveApiBaseUrl(env.VITE_API_BASE_URL, mode);
  const target = env.API_PROXY_TARGET || env.VITE_API_PROXY_TARGET || 'http://localhost:8080';
  // This proxy is development tooling, never an implicit production reverse proxy.
  return {
    plugins: [react()],
    server: { proxy: { '/api/v1': { target, changeOrigin: true } } },
  };
});
