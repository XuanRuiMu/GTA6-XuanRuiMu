import * as 意图 from '../input/意图.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

const 面板编号们 = ['pause-panel', 'settings-panel', 'tutorial-panel', 'phone-system', 'fullmap-modal', 'social-panel'];
const 认证层编号们 = ['entry-screen', 'auth-screen'];
const 关闭钮表 = [['settings-panel', 'settings-close'], ['tutorial-panel', 'tutorial-close'], ['phone-system', 'phone-close'], ['fullmap-modal', 'close-fullmap-btn'], ['social-panel', 'social-close']] as const;
const 层顺序 = ['death-screen', 'settings-panel', 'tutorial-panel', 'phone-system', 'fullmap-modal', 'social-panel', 'pause-panel'] as const;
const 可恢复层 = new Set(['settings-panel', 'tutorial-panel', 'pause-panel', 'phone-system', 'fullmap-modal']);
const 撤销上限 = 24;
const 撤销栈: Array<() => void> = [];
const 撤销订阅: Array<(可用: boolean) => void> = [];

const 元 = (编号: string): HTMLElement | null => document.getElementById(编号);

export function 元素可见(编号: string): boolean {
  const 节点 = 元(编号);
  return Boolean(节点) && !节点!.hidden && !节点!.classList.contains('hidden');
}

export function 有面板开(): boolean {
  return 面板编号们.some(元素可见);
}

export function 暂停已开(): boolean {
  return 元素可见('pause-panel');
}

export function 设置已开(): boolean {
  return 元素可见('settings-panel');
}

export function 入口可见(): boolean {
  return 元素可见('entry-screen');
}

export function 认证层敞开(): boolean {
  return 认证层编号们.some(元素可见);
}

export function 打开暂停面板(): void {
  window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: true }));
}

export function 打开设置面板(): void {
  window.dispatchEvent(new CustomEvent('leonida:settings', { detail: 'settings' }));
}

export function 强制打开设置面板(): void {
  window.dispatchEvent(new CustomEvent('leonida:settings', { detail: 'open-settings' }));
}

export function 打开引导面板(): void {
  window.dispatchEvent(new CustomEvent('leonida:settings', { detail: 'guide' }));
}

export function 关闭层(编号: string): boolean {
  if (编号 === 'death-screen' || !元素可见(编号)) return false;
  if (编号 === 'pause-panel') {
    window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
    元('pause-panel')?.classList.add('hidden');
    document.body.classList.remove('game-paused');
    window.dispatchEvent(new Event('leonida:map-close'));
    记录撤销(编号);
    return true;
  }
  const 关闭钮 = 关闭钮表.find(项 => 项[0] === 编号)?.[1];
  if (!关闭钮) return false;
  元(关闭钮)?.click();
  if (编号 !== 'settings-panel' && 编号 !== 'tutorial-panel') 记录撤销(编号);
  return true;
}

export function 恢复层(编号: string): boolean {
  if (编号 === 'settings-panel') { 强制打开设置面板(); return true; }
  if (编号 === 'tutorial-panel') { 打开引导面板(); return true; }
  if (编号 === 'pause-panel') { 打开暂停面板(); return true; }
  if (编号 === 'phone-system') { window.dispatchEvent(new Event('leonida:phone')); return true; }
  if (编号 === 'fullmap-modal') {
    const 地图 = (globalThis as { __game?: { mapSystem?: { toggleFullMap?: (开启: boolean) => void } } }).__game?.mapSystem;
    if (!地图?.toggleFullMap) return false;
    地图.toggleFullMap(true);
    return true;
  }
  return false;
}

function 通知撤销(): void {
  const 可用 = 撤销栈.length > 0;
  for (const 回调 of 撤销订阅) 回调(可用);
}

export function 记录撤销(编号: string): void {
  if (!可恢复层.has(编号)) return;
  撤销栈.push(() => { 恢复层(编号); });
  if (撤销栈.length > 撤销上限) 撤销栈.shift();
  通知撤销();
}

export function 可撤销(): boolean {
  return 撤销栈.length > 0;
}

export function 撤销上一步(): void {
  const 恢复 = 撤销栈.pop();
  if (!恢复) return;
  通知撤销();
  恢复();
}

export function 订阅撤销状态(回调: (可用: boolean) => void): () => void {
  撤销订阅.push(回调);
  回调(可撤销());
  return () => { const 序号 = 撤销订阅.indexOf(回调); if (序号 >= 0) 撤销订阅.splice(序号, 1); };
}

export function 关闭暂停(): void {
  for (const 编号 of 层顺序) if (编号 !== 'death-screen') 关闭层(编号);
}

export function 关闭全部面板(): void {
  for (const 编号 of 层顺序) if (编号 !== 'death-screen') 关闭层(编号);
}

export function 返回上一层(): void {
  const 顶层 = 层顺序.find(编号 => 编号 !== 'death-screen' && 元素可见(编号));
  if (!顶层) { 回到主页(); return; }
  关闭层(顶层);
}

export function 回到主页(): void {
  const 需关闭 = 层顺序.some(编号 => 编号 !== 'death-screen' && 元素可见(编号));
  if (需关闭) { 关闭全部面板(); return; }
  if (入口可见()) location.reload();
}

export function 安装置顶按钮(): void {
  元('设置齿轮')?.addEventListener('click', 打开暂停面板);
}

let 守卫生效 = false;

function 压守卫(): void {
  if (守卫生效) return;
  try { history.pushState({ 里奥尼达守卫: 1 }, '', location.href); 守卫生效 = true; } catch (错误) { 记录静默异常('界面', '历史守卫压栈失败', 错误, { 频控: 1 }); }
}

function 同步齿轮(): void {
  const 齿轮 = 元('设置齿轮');
  if (!齿轮) return;
  const 拍照 = document.body.classList.contains('拍照模式');
  const 加载 = document.body.classList.contains('loading-game');
  const 闸门 = document.body.classList.contains('touch-portrait-gate');
  齿轮.classList.toggle('hidden', 拍照 || 加载 || 闸门);
}

function 安装齿轮守卫(): void {
  同步齿轮();
  if (typeof MutationObserver !== 'function') return;
  new MutationObserver(同步齿轮).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}

export function 安装设置入口(): void {
  安装置顶按钮();
  安装齿轮守卫();
  压守卫();
  window.addEventListener('leonida:world-ready', 压守卫);
  let 曾锁定 = false;
  let 最近失焦 = 0;
  window.addEventListener('blur', () => { 最近失焦 = Date.now(); });
  document.addEventListener?.('visibilitychange', () => { if (document.visibilityState !== 'visible') 最近失焦 = Date.now(); });
  document.addEventListener?.('pointerlockchange', () => {
    const 锁定 = document.pointerLockElement !== null;
    const 刚解锁 = 曾锁定 && !锁定;
    曾锁定 = 锁定;
    if (!刚解锁) return;
    if (!document.hasFocus() || document.visibilityState !== 'visible') return;
    if (Date.now() - 最近失焦 < 400) return;
    if (有面板开() || 认证层敞开()) return;
    打开暂停面板();
  });
  window.addEventListener('keydown', 事件 => {
    if (!意图.是按下(事件, '暂停') || 事件.ctrlKey || 事件.metaKey || 事件.altKey) return;
    const 目标 = 事件.target as HTMLElement | null;
    if (目标 && /INPUT|TEXTAREA|SELECT/.test(目标.tagName)) return;
    if (有面板开() || 认证层敞开()) return;
    事件.preventDefault();
    打开暂停面板();
  });
  window.addEventListener('popstate', () => {
    if (!守卫生效) { 压守卫(); return; }
    守卫生效 = false;
    if (有面板开()) 返回上一层();
    else 打开暂停面板();
    压守卫();
  });
}
