import { defineConfig } from 'vitest/config';
import { mergeConfig } from 'vitest/config';
import type { IncomingMessage, ServerResponse } from 'node:http';
type 开发服务器 = { middlewares: { use(path: string, handler: (req: IncomingMessage & { originalUrl?: string }, res: ServerResponse, next: () => void) => void): void } };
const 世界端口 = process.env.GTA6_WORLD_PORT || '8787';
const base = {
  root: '.',
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy: { '/api': `http://127.0.0.1:${世界端口}`, '/world': { target: `ws://127.0.0.1:${世界端口}`, ws: true } } },
  configureServer(server: 开发服务器) {
    server.middlewares.use('/api', async (req, res, next) => {
      let 认证路径 = '';
      try { 认证路径 = decodeURIComponent(new URL(req.originalUrl || req.url || '/', 'http://localhost').pathname).replace(/^\/api/, ''); } catch { return next(); }
      if (!认证路径.startsWith('/认证/')) return next();
      try {
        const upstream = await fetch(new URL(req.originalUrl || req.url || '/', 'http://127.0.0.1:3000'), { method: req.method, headers: { ...(req.headers['content-type'] ? { 'content-type': req.headers['content-type'] } : {}), ...(req.headers.authorization ? { authorization: req.headers.authorization } : {}) } });
        res.statusCode = upstream.status;
        res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
        res.end(Buffer.from(await upstream.arrayBuffer()));
      } catch { res.statusCode = 503; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ cheng_gong: false, code: 'AUTH_UPSTREAM_UNAVAILABLE', messageKey: '网络错误' })); }
    });
  },
  optimizeDeps: { exclude: ['three', 'three/webgpu', 'three/tsl', 'three/addons'] },
  build: {
    outDir: 'dist/client',
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2022',
    chunkSizeWarningLimit: 3200,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-webgpu', test: /node_modules[\\/]three[\\/](webgpu|tsl|addons)[\\/]/, priority: 20 },
            { name: 'three-core', test: /node_modules[\\/]three[\\/]build[\\/]three\.webgpu\.js$/, priority: 20 }
          ]
        }
      }
    }
  }
};
export default mergeConfig(base, defineConfig({
  test: { include: ['tests/**/*.test.ts'], exclude: ['Leonida/**', 'node_modules/**'], maxWorkers: 4 }
}));
