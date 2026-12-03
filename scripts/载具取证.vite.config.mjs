const 页面端口 = Number(process.env.GTA6_DEV_PORT || 5177);
const 世界端口 = Number(process.env.GTA6_WORLD_PORT || 8789);

export default {
  root: '.',
  server: {
    host: '127.0.0.1',
    port: 页面端口,
    strictPort: true,
    proxy: {
      '/api': `http://127.0.0.1:${世界端口}`,
      '/world': { target: `ws://127.0.0.1:${世界端口}`, ws: true }
    }
  },
  optimizeDeps: { exclude: ['three', 'three/webgpu', 'three/tsl', 'three/addons'] }
};
