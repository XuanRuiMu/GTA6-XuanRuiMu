import { 取文本 } from '../locales/index.js';

export type 服装预设 = { 编号: string; 名称键: string; 描述键: string };

export const 服装预设表: readonly 服装预设[] = Object.freeze([
  Object.freeze({ 编号: '街头', 名称键: '衣柜.预设.街头', 描述键: '衣柜.描述.街头' }),
  Object.freeze({ 编号: '海滩', 名称键: '衣柜.预设.海滩', 描述键: '衣柜.描述.海滩' }),
  Object.freeze({ 编号: '正装', 名称键: '衣柜.预设.正装', 描述键: '衣柜.描述.正装' }),
  Object.freeze({ 编号: '伪装', 名称键: '衣柜.预设.伪装', 描述键: '衣柜.描述.伪装' })
]);

export const 服装存储键 = 'leonida.outfit';
export const 衣柜按键 = 'KeyL';
export const 换装事件 = 'leonida:换装';

export function 归一服装(值: unknown): string {
  const 原文 = typeof 值 === 'string' ? 值.trim() : '';
  return 服装预设表.some(项 => 项.编号 === 原文) ? 原文 : 服装预设表[0]!.编号;
}

export function 读取当前服装(): string {
  try { return 归一服装(localStorage.getItem(服装存储键)); } catch { return 服装预设表[0]!.编号; }
}

export function 保存当前服装(编号: unknown): string {
  const 值 = 归一服装(编号);
  try { localStorage.setItem(服装存储键, 值); } catch {}
  return 值;
}

export function 换装有效(当前: unknown, 目标: unknown): boolean {
  return 归一服装(当前) !== 归一服装(目标);
}

export class 衣柜界面 {
  private 面板: HTMLElement | null = null;
  private 当前 = 读取当前服装();
  private readonly 按键 = (事件: KeyboardEvent): void => {
    if (事件.code !== 衣柜按键 || 事件.repeat || 事件.ctrlKey || 事件.metaKey || 事件.altKey) return;
    const 目标 = 事件.target as HTMLElement | null;
    if (目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.isContentEditable)) return;
    if (document.body.dataset.hud隐藏 === '1') return;
    事件.preventDefault();
    this.切换();
  };
  挂载(): void {
    window.addEventListener('keydown', this.按键, true);
  }
  卸载(): void {
    window.removeEventListener('keydown', this.按键, true);
    this.面板?.remove();
    this.面板 = null;
  }
  可见(): boolean {
    return Boolean(this.面板 && this.面板.isConnected);
  }
  切换(): void {
    if (this.可见()) this.关闭();
    else this.打开();
  }
  打开(): void {
    if (this.可见()) return;
    this.当前 = 读取当前服装();
    const 面板 = document.createElement('section');
    面板.className = 'wardrobe-panel';
    面板.dataset.wardrobe = '1';
    面板.setAttribute('role', 'dialog');
    面板.setAttribute('aria-label', 取文本('衣柜.标题'));
    const 标题 = document.createElement('h3');
    标题.className = 'wardrobe-title';
    标题.textContent = 取文本('衣柜.标题');
    const 列表 = document.createElement('div');
    列表.className = 'wardrobe-list';
    for (const 预设 of 服装预设表) {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.className = 'wardrobe-item';
      按钮.dataset.outfit = 预设.编号;
      按钮.setAttribute('aria-pressed', String(预设.编号 === this.当前));
      if (预设.编号 === this.当前) 按钮.classList.add('wardrobe-current');
      const 名称 = document.createElement('strong');
      名称.textContent = 取文本(预设.名称键);
      const 描述 = document.createElement('span');
      描述.textContent = 取文本(预设.描述键);
      按钮.append(名称, 描述);
      按钮.addEventListener('click', () => this.选择(预设.编号));
      列表.appendChild(按钮);
    }
    const 关闭 = document.createElement('button');
    关闭.type = 'button';
    关闭.className = 'wardrobe-close';
    关闭.dataset.wardrobeClose = '1';
    关闭.textContent = 取文本('衣柜.关闭');
    关闭.addEventListener('click', () => this.关闭());
    面板.append(标题, 列表, 关闭);
    document.body.appendChild(面板);
    this.面板 = 面板;
  }
  关闭(): void {
    this.面板?.remove();
    this.面板 = null;
  }
  选择(编号: unknown): void {
    const 目标 = 归一服装(编号);
    const 变化 = 换装有效(this.当前, 目标);
    this.当前 = 保存当前服装(目标);
    this.关闭();
    window.dispatchEvent(new CustomEvent(换装事件, { detail: { 预设: this.当前, 变化 } }));
  }
}
