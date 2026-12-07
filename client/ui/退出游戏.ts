import { 取文本, 订阅语言变更 } from '../locales/index.js';

const 确认毫秒 = 4000;

type 桌面壳 = { 关闭?: () => Promise<unknown> | void };

export function 退出游戏(): void {
  const 壳 = (globalThis as { __GTA6窗口?: 桌面壳 }).__GTA6窗口;
  const 关闭 = 壳 && typeof 壳.关闭 === 'function' ? 壳.关闭.bind(壳) : null;
  document.getElementById('pause-logout')?.click();
  if (!关闭) return;
  setTimeout(() => { void 关闭(); }, 120);
}

export function 挂载退出确认(按钮: HTMLButtonElement): () => void {
  const 文本节点 = 按钮.querySelector<HTMLElement>('[data-退出文案]');
  let 待确认 = false;
  let 计时: ReturnType<typeof setTimeout> | null = null;
  const 刷新 = (): void => {
    const 键 = 待确认 ? '退出.确认' : '退出.退出游戏';
    按钮.dataset.退出文案键 = 键;
    按钮.classList.toggle('is-待确认', 待确认);
    按钮.setAttribute('aria-label', 取文本(键));
    if (文本节点) 文本节点.textContent = 取文本(键);
  };
  const 复位 = (): void => {
    if (计时 !== null) { clearTimeout(计时); 计时 = null; }
    待确认 = false;
    刷新();
  };
  const 点击 = (): void => {
    if (!待确认) {
      待确认 = true;
      刷新();
      计时 = setTimeout(复位, 确认毫秒);
      return;
    }
    复位();
    退出游戏();
  };
  按钮.addEventListener('click', 点击);
  const 取消语言订阅 = 订阅语言变更(刷新);
  刷新();
  return () => {
    按钮.removeEventListener('click', 点击);
    取消语言订阅();
    复位();
  };
}
