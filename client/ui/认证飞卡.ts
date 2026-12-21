import { 记录静默异常 } from '../../shared/domain/静默异常.js';
const 收束高 = 28;
const 收束圆角 = 14;
const 收束时长 = 520;
const 飞行时长 = 620;
const 超时余量 = 220;
const 标准曲线 = 'cubic-bezier(0.4, 0, 0.2, 1)';
const 弹出曲线 = 'cubic-bezier(0.16, 1, 0.3, 1)';

export type 飞卡目标 = () => HTMLElement | null;

function 等动画(动画: Animation, 毫秒: number): Promise<void> {
  return Promise.race([
    动画.finished.then(() => undefined, () => undefined),
    new Promise<void>(决 => window.setTimeout(决, 毫秒))
  ]);
}

function 取帧(元素: HTMLElement, 属性清单: readonly string[]): Record<string, string> {
  const 样式 = getComputedStyle(元素);
  const 帧: Record<string, string> = {};
  for (const 属性 of 属性清单) {
    const 值 = 样式.getPropertyValue(属性).trim();
    if (值 && !值.includes('var(') && !值.includes('calc(')) 帧[属性] = 值;
  }
  return 帧;
}

export function 克隆定格层(源: HTMLElement): HTMLElement {
  const 矩形 = 源.getBoundingClientRect();
  const 层 = 源.cloneNode(true) as HTMLElement;
  层.removeAttribute('id');
  for (const 子 of 层.querySelectorAll('[id]')) 子.removeAttribute('id');
  层.querySelector('.rz-滚')?.remove();
  层.classList.add('rz-定格');
  层.setAttribute('aria-hidden', 'true');
  层.setAttribute('inert', '');
  const 源输入 = 源.querySelectorAll('input');
  层.querySelectorAll('input').forEach((克隆, 序) => {
    const 原 = 源输入[序] as HTMLInputElement | undefined;
    if (!原) return;
    克隆.value = 原.value;
    克隆.checked = 原.checked;
  });
  层.style.left = `${矩形.left}px`;
  层.style.top = `${矩形.top}px`;
  层.style.width = `${矩形.width}px`;
  层.style.height = `${矩形.height}px`;
  document.body.append(层);
  return 层;
}

export async function 飞行定格层(层: HTMLElement, 目标: 飞卡目标): Promise<void> {
  const 减动效 = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const 起高 = 层.getBoundingClientRect().height;
  const 内区 = 层.querySelector<HTMLElement>('.rz-身');
  内区?.animate([{ opacity: '0' }], { duration: 180, easing: 标准曲线, fill: 'forwards' });
  if (!减动效 && 起高 > 收束高) {
    const 起帧 = 取帧(层, ['padding-top', 'padding-bottom', 'border-radius']);
    const 收束 = 层.animate(
      [{ ...起帧, height: `${起高}px` }, { height: `${收束高}px`, borderRadius: `${收束圆角}px`, paddingTop: '0px', paddingBottom: '0px' }],
      { duration: 收束时长, easing: 标准曲线, fill: 'forwards' }
    );
    await 等动画(收束, 收束时长 + 超时余量);
  }
  const 起点 = 层.getBoundingClientRect();
  const 落 = 目标()?.getBoundingClientRect() ?? null;
  const 落左 = 落 ? 落.left + 落.width / 2 : window.innerWidth - 48;
  const 落上 = 落 ? 落.top + 落.height / 2 : 32;
  const 落宽 = 落 ? 落.width : 24;
  const 位移X = 落左 - (起点.left + 起点.width / 2);
  const 位移Y = 落上 - (起点.top + 起点.height / 2);
  const 缩放 = 落宽 > 0 && 起点.width > 0 ? Math.min(1, Math.max(0.06, 落宽 / 起点.width)) : 0.08;
  if (减动效) {
    层.remove();
    return;
  }
  const 飞行 = 层.animate(
    [{ transform: `translate(${位移X}px, ${位移Y}px) scale(${缩放})`, opacity: '0' }],
    { duration: 飞行时长, easing: 弹出曲线, fill: 'forwards' }
  );
  await 等动画(飞行, 飞行时长 + 超时余量);
}

export function 清理定格层(层: HTMLElement): void {
  for (const 动画 of 层.getAnimations({ subtree: true })) {
    try { 动画.cancel(); } catch (错误) { 记录静默异常('认证', '动画取消失败', 错误, { 频控: 60 }); }
  }
  层.remove();
}
