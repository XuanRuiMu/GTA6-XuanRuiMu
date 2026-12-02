export default {
  root: '.',
  server: {
    host: '127.0.0.1',
    port: 5181,
    strictPort: true,
    hmr: false,
    watch: { ignored: ['**/临时文件/**', '**/*.sqlite', '**/*.sqlite-*'] },
    proxy: {
      '/api': 'http://127.0.0.1:8792',
      '/world': { target: 'ws://127.0.0.1:8792', ws: true }
    }
  },
  optimizeDeps: { exclude: ['three', 'three/webgpu', 'three/tsl', 'three/addons'] }
};
