export type 认证滚动条选项 = {
  滚动区: HTMLElement;
  装饰: HTMLElement;
  轨道: HTMLElement;
  滑块: HTMLElement;
  上箭: HTMLElement;
  下箭: HTMLElement;
};

export type 认证滚动条控制器 = { 刷新(): void; 销毁(): void };

const 最小柄高 = 24;
const 紧凑最小柄高 = 12;
const 轨留白 = 14;
const 紧凑留白 = 2;
const 紧凑阈值 = 96;
const 轨最小高 = 4;
const 箭头步比 = 0.25;

export function 挂载认证滚动条(选项: 认证滚动条选项): 认证滚动条控制器 {
  if (!选项 || typeof 选项 !== 'object') throw new TypeError('认证滚动条缺少属性');
  for (const 名 of ['滚动区', '装饰', '轨道', '滑块', '上箭', '下箭'] as const) {
    const 值 = (选项 as Record<string, unknown>)[名];
    if (!值 || typeof 值 !== 'object' || typeof (值 as HTMLElement).addEventListener !== 'function') {
      throw new TypeError(`认证滚动条 ${名} 不是元素`);
    }
  }
  const { 滚动区, 装饰, 轨道, 滑块, 上箭, 下箭 } = 选项;
  let 滑块高 = 0;
  let 轨高 = 0;
  let 拖拽起点: { 纵: number; 顶: number } | null = null;
  let 挂起 = 0;
  let 已销毁 = false;

  function 溢出高(): number {
    return Math.max(0, 滚动区.scrollHeight - 滚动区.clientHeight);
  }

  function 隐藏(): void {
    装饰.hidden = true;
    滑块.style.removeProperty('height');
    滑块.style.removeProperty('transform');
    滑块高 = 0;
    轨高 = 0;
  }

  function 刷新(): void {
    if (已销毁) return;
    if (溢出高() <= 0) { 隐藏(); return; }
    装饰.hidden = false;
    const 滚动高 = 滚动区.clientHeight;
    if (滚动高 <= 0 || 装饰.clientHeight <= 0) { 隐藏(); return; }
    const 紧 = 装饰.clientHeight < 紧凑阈值;
    装饰.classList.toggle('紧', 紧);
    const 留白 = 紧 ? 紧凑留白 : 轨留白;
    const 可用高 = 装饰.clientHeight - 留白 * 2;
    const 柄最小 = 紧 ? 紧凑最小柄高 : 最小柄高;
    if (可用高 < 柄最小 + 轨最小高) { 隐藏(); return; }
    const 新柄高 = Math.min(可用高 - 轨最小高, Math.max(柄最小, Math.round(可用高 * (滚动高 / 滚动区.scrollHeight))));
    滑块高 = 新柄高;
    轨高 = Math.max(0, 可用高 - 新柄高);
    滑块.style.height = `${新柄高}px`;
    滑块.style.transform = `translateY(${Math.round((滚动区.scrollTop / 溢出高()) * 轨高)}px)`;
  }

  function 排刷新(): void {
    if (挂起) return;
    挂起 = window.requestAnimationFrame(() => { 挂起 = 0; 刷新(); });
  }

  function 滚到(顶: number): void {
    滚动区.scrollTop = Math.max(0, Math.min(溢出高(), 顶));
  }

  function 滑块按下(事件: PointerEvent): void {
    if (事件.button !== 0) return;
    事件.preventDefault();
    滑块.setPointerCapture?.(事件.pointerId);
    拖拽起点 = { 纵: 事件.clientY, 顶: 滚动区.scrollTop };
  }

  function 滑块移动(事件: PointerEvent): void {
    if (!拖拽起点 || 轨高 <= 0) return;
    滚到(拖拽起点.顶 + ((事件.clientY - 拖拽起点.纵) / 轨高) * 溢出高());
  }

  function 滑块松开(事件: PointerEvent): void {
    拖拽起点 = null;
    if (滑块.hasPointerCapture?.(事件.pointerId)) 滑块.releasePointerCapture(事件.pointerId);
  }

  function 轨道按下(事件: PointerEvent): void {
    if (事件.target === 滑块 || 事件.button !== 0 || 轨高 <= 0) return;
    事件.preventDefault();
    const 矩形 = 轨道.getBoundingClientRect();
    滚到(((事件.clientY - 矩形.top - 滑块高 / 2) / 轨高) * 溢出高());
  }

  function 箭头按下(方向: 1 | -1): void {
    滚到(滚动区.scrollTop + 方向 * 滚动区.clientHeight * 箭头步比);
  }

  function 装饰滚轮(事件: WheelEvent): void {
    事件.preventDefault();
    滚到(滚动区.scrollTop + 事件.deltaY);
  }

  const 缩放观察 = new ResizeObserver(排刷新);
  const 变化观察 = new MutationObserver(排刷新);
  缩放观察.observe(滚动区);
  for (const 子 of 滚动区.children) 缩放观察.observe(子);
  变化观察.observe(滚动区, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  滚动区.addEventListener('scroll', 排刷新, { passive: true });
  装饰.addEventListener('wheel', 装饰滚轮, { passive: false });
  const 上箭按下 = (事件: PointerEvent): void => { 事件.preventDefault(); 箭头按下(-1); };
  const 下箭按下 = (事件: PointerEvent): void => { 事件.preventDefault(); 箭头按下(1); };
  滑块.addEventListener('pointerdown', 滑块按下);
  滑块.addEventListener('pointermove', 滑块移动);
  滑块.addEventListener('pointerup', 滑块松开);
  滑块.addEventListener('pointercancel', 滑块松开);
  轨道.addEventListener('pointerdown', 轨道按下);
  上箭.addEventListener('pointerdown', 上箭按下);
  下箭.addEventListener('pointerdown', 下箭按下);
  排刷新();

  return {
    刷新,
    销毁(): void {
      已销毁 = true;
      if (挂起) window.cancelAnimationFrame(挂起);
      缩放观察.disconnect();
      变化观察.disconnect();
      滚动区.removeEventListener('scroll', 排刷新);
      装饰.removeEventListener('wheel', 装饰滚轮);
      滑块.removeEventListener('pointerdown', 滑块按下);
      滑块.removeEventListener('pointermove', 滑块移动);
      滑块.removeEventListener('pointerup', 滑块松开);
      滑块.removeEventListener('pointercancel', 滑块松开);
      轨道.removeEventListener('pointerdown', 轨道按下);
      上箭.removeEventListener('pointerdown', 上箭按下);
      下箭.removeEventListener('pointerdown', 下箭按下);
      隐藏();
    }
  };
}
