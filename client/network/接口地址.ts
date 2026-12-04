const 环境基址 = (import.meta as unknown as { env?: { BASE_URL?: unknown } }).env?.BASE_URL;

export const 默认基址: string = typeof 环境基址 === 'string' && 环境基址.length > 0 ? 环境基址 : '/';

export function 应用基址(基址: string = 默认基址): string {
  return 基址.replace(/\/+$/, '');
}

export function 接口地址(路径: string, 基址?: string): string {
  return `${应用基址(基址)}/api/${路径.replace(/^\/+/, '')}`;
}

export function 世界套接字地址(位置: { protocol: string; host: string }, 基址?: string): string {
  return `${位置.protocol === 'https:' ? 'wss' : 'ws'}://${位置.host}${应用基址(基址)}/world`;
}
