import { 接口地址 } from './接口地址.js';

type 载荷 = { 文本: string; 状态: number; 状态文本: string; 头: [string, string][] };

const 合并表 = new Map<string, { 承诺: Promise<载荷>; 到期: number }>();
const 复用窗口毫秒 = 5000;

function 转响应(载荷项: 载荷): Response {
  const 无体 = 载荷项.状态 === 204 || 载荷项.状态 === 205 || 载荷项.状态 === 304;
  return new Response(无体 ? null : 载荷项.文本, { status: 载荷项.状态, statusText: 载荷项.状态文本, headers: 载荷项.头 });
}

function 取地址(输入: RequestInfo | URL): string {
  if (typeof 输入 === 'string') return 输入;
  if (输入 instanceof URL) return 输入.href;
  return (输入 as Request).url;
}

function 取头(配置: RequestInit | undefined, 输入: RequestInfo | URL): string {
  const 源 = 配置?.headers ?? (输入 instanceof Request ? 输入.headers : undefined);
  if (!源) return '';
  if (源 instanceof Headers) return 源.get('authorization') ?? '';
  if (Array.isArray(源)) return String(源.find(([键]) => 键.toLowerCase() === 'authorization')?.[1] ?? '');
  return String((源 as Record<string, string>).authorization ?? '');
}

export function 安装设置请求合并(): boolean {
  const 窗口 = globalThis as unknown as { fetch?: typeof fetch; __GTA6设置合并?: boolean };
  if (窗口.__GTA6设置合并 || typeof 窗口.fetch !== 'function') return false;
  窗口.__GTA6设置合并 = true;
  const 目标 = 接口地址('settings');
  const 原fetch = 窗口.fetch.bind(globalThis);
  窗口.fetch = ((输入: RequestInfo | URL, 配置?: RequestInit) => {
    const 方法 = String(配置?.method ?? (输入 instanceof Request ? 输入.method : 'GET')).toUpperCase();
    if (方法 !== 'GET') return 原fetch(输入, 配置);
    const 地址 = 取地址(输入);
    if (地址 !== 目标) return 原fetch(输入, 配置);
    const 键 = `${地址}|${取头(配置, 输入)}`;
    const 现在 = performance.now();
    const 现有 = 合并表.get(键);
    if (现有 && (现有.到期 === 0 || 现在 < 现有.到期)) return 现有.承诺.then(转响应);
    let 项: { 承诺: Promise<载荷>; 到期: number } | null = null;
    项 = {
      承诺: 原fetch(输入, 配置).then(async (响应) => ({ 文本: await 响应.text(), 状态: 响应.status, 状态文本: 响应.statusText, 头: [...响应.headers] }))
        .then((载荷项) => {
          if (项 && 合并表.get(键) === 项) 项.到期 = performance.now() + 复用窗口毫秒;
          return 载荷项;
        })
        .catch((错) => {
          合并表.delete(键);
          throw 错;
        }),
      到期: 0
    };
    合并表.set(键, 项);
    return 项.承诺.then(转响应);
  }) as typeof fetch;
  return true;
}
