const 页面端口 = Number(process.env.GTA6_DEV_PORT || 5306);
const 世界端口 = Number(process.env.GTA6_WORLD_PORT || 8806);

export default {
  root: '.',
  cacheDir: process.env.GTA6_QA_CACHE_DIR || `C:/.capy-管线压测缓存-${页面端口}`,
  server: {
    host: '127.0.0.1',
    port: 页面端口,
    strictPort: true,
    hmr: false,
    watch: { ignored: ['**/临时文件/**', '**/.capy-管线压测缓存*/**'] },
    proxy: {
      '/api': `http://127.0.0.1:${世界端口}`,
      '/world': { target: `ws://127.0.0.1:${世界端口}`, ws: true }
    }
  },
  optimizeDeps: { exclude: ['three', 'three/webgpu', 'three/tsl', 'three/addons'] }
};
