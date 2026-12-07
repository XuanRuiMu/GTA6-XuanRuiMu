export const 会话失效事件 = 'leonida:session-invalid';

export function 报告会话失效(): void {
  window.dispatchEvent(new Event(会话失效事件));
}

export function 响应认证失效(状态码: unknown): boolean {
  return 状态码 === 401;
}

export function 订阅会话失效(处理: () => void): () => void {
  window.addEventListener(会话失效事件, 处理);
  return () => window.removeEventListener(会话失效事件, 处理);
}
