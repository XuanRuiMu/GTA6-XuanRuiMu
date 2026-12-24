import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';
import { mergeConfig } from 'vitest/config';
import type { IncomingMessage, ServerResponse } from 'node:http';
type 开发服务器 = { middlewares: { use(handler: (req: IncomingMessage & { originalUrl?: string }, res: ServerResponse, next: () => void) => void): void } };
const 世界端口 = process.env.GTA6_WORLD_PORT || '8787';
const 前缀 = process.env.GTA6_PREFIX ?? '/GTA6';
const 上游 = `http://127.0.0.1:${世界端口}`;
const 共享认证地址 = process.env.GTA6_AUTH_ORIGIN || 'http://127.0.0.1:3200';
const 去前缀 = (路径: string): string => {
  const 剩余 = 路径.replace(new RegExp(`^${前缀}(?=/|\\?|$)`), '');
  return 剩余.length > 0 ? 剩余 : '/';
};
const 认证代理插件 = {
  name: 'gta6认证代理',
  configureServer(server: 开发服务器) {
    server.middlewares.use(async (req, res, next) => {
      const 原始路径 = req.originalUrl || req.url || '/';
      let 认证路径: string;
      try { 认证路径 = decodeURIComponent(new URL(原始路径, 'http://localhost').pathname); } catch { return next(); }
      if (认证路径 !== 前缀 && !认证路径.startsWith(`${前缀}/`)) return next();
      认证路径 = 认证路径.slice(前缀.length);
      if (!认证路径.startsWith('/api/认证/')) return next();
      const 头部: Record<string, string> = {};
      if (typeof req.headers['content-type'] === 'string') 头部['content-type'] = req.headers['content-type'];
      if (typeof req.headers.authorization === 'string') 头部.authorization = req.headers.authorization;
      const 代理链 = typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'] : req.socket?.remoteAddress ?? '';
      if (代理链) 头部['x-forwarded-for'] = 代理链;
      const 真实地址 = typeof req.headers['x-real-ip'] === 'string' ? req.headers['x-real-ip'] : req.socket?.remoteAddress ?? '';
      if (真实地址) 头部['x-real-ip'] = 真实地址;
      try {
        const 带体 = req.method !== 'GET' && req.method !== 'HEAD';
        const upstream = await fetch(new URL(去前缀(原始路径).replace(/^\/api(?=\/)/, ''), 共享认证地址), 带体
          ? { method: req.method, headers: 头部, body: req as unknown as BodyInit, duplex: 'half' } as RequestInit
          : { method: req.method, headers: 头部 });
        res.statusCode = upstream.status;
        res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
        res.end(Buffer.from(await upstream.arrayBuffer()));
      } catch { res.statusCode = 503; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ cheng_gong: false, code: 'AUTH_UPSTREAM_UNAVAILABLE', messageKey: '网络错误' })); }
    });
  }
};
const 基 = {
  root: '.',
  base: `${前缀}/`,
  plugins: [vue(), 认证代理插件],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      [`${前缀}/api`]: { target: 上游, rewrite: 去前缀 },
      [`${前缀}/world`]: { target: `ws://127.0.0.1:${世界端口}`, ws: true, rewrite: 去前缀 }
    }
  },
  optimizeDeps: { exclude: ['three', 'three/webgpu', 'three/tsl', 'three/addons'] },
  worker: {
    format: 'es'
  },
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
            { name: 'three-core', test: /node_modules[\\/]three[\\/]build[\\/]three\.webgpu\.js$/, priority: 20 },
            { name: '物理引擎', test: /node_modules[\\/]@dimforge[\\/]/, priority: 18 },
            { name: '界面-Vue', test: /node_modules[\\/](@vue|vue)[\\/]/, priority: 22 },
            { name: '界面-动效', test: /node_modules[\\/](motion-v|motion-dom|motion-utils|framer-motion|hey-listen)[\\/]/, priority: 19 }
          ]
        }
      }
    }
  }
};
export default mergeConfig(基, defineConfig({
  test: { include: ['tests/**/*.test.ts'], exclude: ['Leonida/**', 'node_modules/**'], maxWorkers: 4 }
}));
