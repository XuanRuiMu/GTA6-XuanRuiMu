export default {
  root: '.',
  server: {
    host: '127.0.0.1',
    port: 5177,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8789',
      '/world': { target: 'ws://127.0.0.1:8789', ws: true }
    }
  },
  optimizeDeps: { exclude: ['three', 'three/webgpu', 'three/tsl', 'three/addons'] }
};
