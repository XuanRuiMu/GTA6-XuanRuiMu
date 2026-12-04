export type 外观模式 = '深色' | '浅色' | '跟随系统';
export type 实际主题 = 'dark' | 'light';

export const 外观键 = 'leonida.theme';
export const 外观模式列表: readonly 外观模式[] = ['深色', '浅色', '跟随系统'];
const 深色查询 = '(prefers-color-scheme: dark)';

export function 规范外观模式(值: unknown): 外观模式 {
  return 值 === '浅色' || 值 === '跟随系统' ? 值 : '深色';
}

export function 读取外观模式(): 外观模式 {
  try { return 规范外观模式(localStorage.getItem(外观键)); } catch { return '深色'; }
}

function 系统偏好深色(): boolean {
  try { return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(深色查询).matches; } catch { return true; }
}

export function 解析主题(模式: 外观模式): 实际主题 {
  if (模式 === '浅色') return 'light';
  if (模式 === '深色') return 'dark';
  return 系统偏好深色() ? 'dark' : 'light';
}

export function 应用外观(模式: unknown): 实际主题 {
  const 主题 = 解析主题(规范外观模式(模式));
  try {
    document.documentElement.setAttribute('data-theme', 主题);
    document.documentElement.style.colorScheme = 主题;
  } catch {}
  return 主题;
}

export function 保存外观模式(模式: unknown): 外观模式 {
  const 规范 = 规范外观模式(模式);
  try { localStorage.setItem(外观键, 规范); } catch {}
  const 主题 = 应用外观(规范);
  通知外观变更(规范);
  try { window.dispatchEvent(new CustomEvent('leonida:theme', { detail: { 模式: 规范, 主题 } })); } catch {}
  return 规范;
}

const 订阅者 = new Set<(模式: 外观模式) => void>();

export function 订阅外观变更(回调: (模式: 外观模式) => void): () => void {
  订阅者.add(回调);
  return () => { 订阅者.delete(回调); };
}

function 通知外观变更(模式: 外观模式): void {
  for (const 回调 of [...订阅者]) 回调(模式);
}

let 已安装 = false;

export function 初始化外观(): 外观模式 {
  const 模式 = 读取外观模式();
  应用外观(模式);
  if (!已安装) {
    已安装 = true;
    try {
      const 查询 = window.matchMedia(深色查询);
      const 响应系统 = () => { if (读取外观模式() === '跟随系统') { 应用外观('跟随系统'); 通知外观变更('跟随系统'); } };
      if (typeof 查询.addEventListener === 'function') 查询.addEventListener('change', 响应系统);
      else if (typeof 查询.addListener === 'function') 查询.addListener(响应系统);
      window.addEventListener('storage', 事件 => {
        if (事件.key !== 外观键) return;
        const 新 = 规范外观模式(事件.newValue);
        应用外观(新);
        通知外观变更(新);
      });
    } catch {}
  }
  通知外观变更(模式);
  return 模式;
}
