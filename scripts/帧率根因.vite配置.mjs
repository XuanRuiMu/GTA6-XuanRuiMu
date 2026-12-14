import { defineConfig, mergeConfig } from 'vite';
import 基础配置 from '../vite.config.ts';

export default mergeConfig(基础配置, defineConfig({
  preview: {
    host: '127.0.0.1',
    port: 5179,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8790',
      '/world': { target: 'ws://127.0.0.1:8790', ws: true }
    }
  }
}));
