import express from 'express';
import http from 'node:http';
import type { Request, Response } from 'express';

export interface 账号资料 {
  id: string;
  name: string;
  yong_hu_ming?: string | null;
  signature?: string | null;
  isSelf?: boolean;
  isFriend?: boolean;
  online?: boolean;
}

export interface 账号接口依赖 {
  验证令牌(token: string): Promise<{ id: string; name: string } | null>;
  查资料(id: string, viewer: string): Promise<账号资料 | null>;
  查好友(id: string): Promise<账号资料[]>;
  保存签名(id: string, signature: string): Promise<void>;
  读存档(id: string): Promise<unknown>;
  在线查询?(id: string): boolean;
}

function 成功(res: Response, data: unknown): void {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ cheng_gong: true, shu_ju: data });
}

function 失败(res: Response, status: number, code: string, messageKey: string): void {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json({ cheng_gong: false, shu_ju: null, code, message: messageKey, messageKey });
}

function 文本(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function 玩家文本(value: unknown, 最大长度: number): string | null {
  const 原文 = 文本(value).replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim();
  return Array.from(原文).length <= 最大长度 ? 原文 : null;
}

function 令牌(req: Request): string {
  const header = req.headers.authorization;
  return typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : '';
}

function 标注在线(资料: 账号资料 | null, 依赖: 账号接口依赖): 账号资料 | null {
  if (!资料 || !依赖.在线查询) return 资料;
  return { ...资料, online: 依赖.在线查询(资料.id) };
}

async function 处理(req: Request, res: Response, 依赖: 账号接口依赖): Promise<void> {
  let pathname: string;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { return 失败(res, 400, 'REQUEST_PARAMETER_INVALID', '认证失败'); }
  const user = res.locals.用户 as { id: string; name: string };
  if (req.method === 'GET' && pathname === '/账号/资料') {
    try { return 成功(res, 标注在线(await 依赖.查资料(user.id, user.id), 依赖)); } catch { return 失败(res, 503, 'DEPENDENCY_UNAVAILABLE', '网络错误'); }
  }
  if (req.method === 'GET' && pathname.startsWith('/资料/名片/')) {
    const id = pathname.slice('/资料/名片/'.length);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return 失败(res, 400, 'REQUEST_PARAMETER_INVALID', '认证失败');
    try { const profile = 标注在线(await 依赖.查资料(id, user.id), 依赖); if (!profile) return 失败(res, 404, 'RESOURCE_NOT_FOUND', '认证失败'); return 成功(res, profile); } catch { return 失败(res, 503, 'DEPENDENCY_UNAVAILABLE', '网络错误'); }
  }
  if (req.method === 'GET' && (pathname === '/好友/列表' || pathname === '/好友')) {
    try { return 成功(res, { lie_biao: (await 依赖.查好友(user.id)).map(资料 => 标注在线(资料, 依赖)) }); } catch { return 失败(res, 503, 'DEPENDENCY_UNAVAILABLE', '网络错误'); }
  }
  if (req.method === 'PUT' && pathname === '/账号/签名') {
    const body = req.body && typeof req.body === 'object' ? req.body as Record<string, unknown> : {};
    const signature = 玩家文本(body.signature ?? body.qianMing ?? body.qian_ming, 500);
    if (signature === null) return 失败(res, 400, 'REQUEST_PARAMETER_INVALID', '认证失败');
    try { await 依赖.保存签名(user.id, signature); return 成功(res, { cheng_gong: true }); } catch { return 失败(res, 503, 'DEPENDENCY_UNAVAILABLE', '网络错误'); }
  }
  if (req.method === 'GET' && pathname === '/账号/存档') {
    try { return 成功(res, await 依赖.读存档(user.id)); } catch { return 失败(res, 503, 'DEPENDENCY_UNAVAILABLE', '存档失败'); }
  }
  失败(res, 404, 'RESOURCE_NOT_FOUND', '认证失败');
}

export function 创建账号应用(依赖: 账号接口依赖) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.use('/api', async (req, res) => {
    try {
      const user = await 依赖.验证令牌(令牌(req));
      if (!user) return 失败(res, 401, 'AUTHENTICATION_REQUIRED', '认证失败');
      res.locals.用户 = user;
      await 处理(req, res, 依赖);
    } catch {
      失败(res, 503, 'DEPENDENCY_UNAVAILABLE', '网络错误');
    }
  });
  return { app, server: http.createServer(app) };
}
