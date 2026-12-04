function 取基址(): string {
  const vite = (import.meta as unknown as { env?: { BASE_URL?: unknown } }).env?.BASE_URL;
  if (typeof vite === 'string' && vite.length > 0) return vite;
  const 进程 = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process;
  const 环境 = 进程?.env?.GTA6_BASE_URL;
  return typeof 环境 === 'string' && 环境.length > 0 ? 环境 : '/';
}

export function 资源地址(相对: unknown): string {
  const 原始 = typeof 相对 === 'string' ? 相对 : '';
  if (/^[a-z]+:\/\//i.test(原始)) return 原始;
  const 基 = 取基址();
  const 根 = 基.endsWith('/') ? 基 : `${基}/`;
  return `${根}${原始.replace(/^\/+/, '')}`.replace(/\/{2,}/g, '/');
}
