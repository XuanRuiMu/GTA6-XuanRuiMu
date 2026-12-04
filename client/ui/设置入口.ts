import * as 意图 from '../input/意图.js';
const 面板编号们 = ['pause-panel', 'settings-panel', 'tutorial-panel', 'phone-system', 'fullmap-modal', 'social-panel'];

const 暂停面板 = (): HTMLElement | null => document.getElementById('pause-panel');

export function 有面板开(): boolean {
  return 面板编号们.some(编号 => { const 元 = document.getElementById(编号); return Boolean(元) && !元!.classList.contains('hidden'); });
}

export function 暂停已开(): boolean {
  const 面板 = 暂停面板();
  return Boolean(面板) && !面板!.classList.contains('hidden');
}

export function 打开暂停到设置(): void {
  if (!暂停已开()) window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: true }));
  const 设置签 = document.getElementById('pause-settings');
  if (设置签) requestAnimationFrame(() => 设置签.click());
}

const 关闭钮表 = [['settings-panel', 'settings-close'], ['tutorial-panel', 'tutorial-close'], ['phone-system', 'phone-close'], ['fullmap-modal', 'close-fullmap-btn'], ['social-panel', 'social-close']] as const;

export function 关闭暂停(): void {
  for (const [面板编号, 按钮编号] of 关闭钮表) {
    const 面板 = document.getElementById(面板编号);
    if (面板 && !面板.classList.contains('hidden')) { document.getElementById(按钮编号)?.click(); break; }
  }
  if (暂停已开()) window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
  document.getElementById('pause-panel')?.classList.add('hidden');
  document.body.classList.remove('game-paused');
}

let 守卫生效 = false;

function 压守卫(): void {
  if (守卫生效) return;
  try { history.pushState({ 里奥尼达守卫: 1 }, '', location.href); 守卫生效 = true; } catch {}
}

export function 安装设置入口(): void {
  document.getElementById('设置齿轮')?.addEventListener('click', () => 打开暂停到设置());
  window.addEventListener('leonida:world-ready', 压守卫);
  window.addEventListener('keydown', 事件 => {
    if (!意图.是按下(事件, '暂停') || 事件.ctrlKey || 事件.metaKey || 事件.altKey) return;
    const 目标 = 事件.target as HTMLElement | null;
    if (目标 && /INPUT|TEXTAREA|SELECT/.test(目标.tagName)) return;
    if (有面板开()) return;
    事件.preventDefault();
    打开暂停到设置();
  });
  window.addEventListener('popstate', () => {
    if (!守卫生效) return;
    守卫生效 = false;
    if (有面板开()) 关闭暂停();
    else 打开暂停到设置();
    压守卫();
  });
}
