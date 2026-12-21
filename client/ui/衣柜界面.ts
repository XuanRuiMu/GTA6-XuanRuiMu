import { 取文本 } from '../locales/index.js';
import { 动作键 } from '../input/绑定.js';
import { 默认键鼠绑定 } from '../../shared/domain/输入方案.js';
import { 服装部位表, 按部位列服装, 取服装物品, type 服装部位 } from '../../shared/domain/服装表.js';
import {
  默认服装存档,
  规范化服装存档,
  换装,
  保存套装,
  应用套装,
  服装签名,
  自定义套装槽数,
  服装存储键,
  type 服装存档
} from '../../shared/domain/服装领域.js';
import { 写本地 } from '../../shared/domain/静默异常.js';

export { 服装存储键 };
export function 衣柜按键列表(): readonly string[] {
  const 绑定 = 动作键('衣柜');
  return Array.isArray(绑定) && 绑定.length > 0 ? 绑定 : 默认键鼠绑定.衣柜 ?? [];
}

export const 换装事件 = 'leonida:换装';

export function 读取服装存档(): 服装存档 {
  try {
    const 原文 = localStorage.getItem(服装存储键);
    return 规范化服装存档(原文 ? JSON.parse(原文) : null);
  } catch {
    return 默认服装存档();
  }
}

export function 写入服装存档(原始: unknown): 服装存档 {
  const 规范 = 规范化服装存档(原始);
  写本地(服装存储键, JSON.stringify(规范));
  return 规范;
}

export function 读取当前服装(): string {
  return 服装签名(读取服装存档());
}

export class 衣柜界面 {
  private 面板: HTMLElement | null = null;
  private 存档 = 读取服装存档();
  private 当前部位: 服装部位 = 服装部位表[0];
  private readonly 按键 = (事件: KeyboardEvent): void => {
    if (!衣柜按键列表().includes(事件.code) || 事件.repeat || 事件.ctrlKey || 事件.metaKey || 事件.altKey) return;
    const 目标 = 事件.target as HTMLElement | null;
    if (目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.isContentEditable)) return;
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
    this.存档 = 读取服装存档();
    const 面板 = document.createElement('section');
    面板.className = 'wardrobe-panel';
    面板.dataset.wardrobe = '1';
    面板.setAttribute('role', 'dialog');
    面板.setAttribute('aria-label', 取文本('衣柜.标题'));
    this.面板 = 面板;
    document.body.appendChild(面板);
    this.渲染();
  }
  关闭(): void {
    this.面板?.remove();
    this.面板 = null;
  }
  选择部位(部位: 服装部位): void {
    this.当前部位 = 部位;
    this.渲染();
  }
  装备(部位: 服装部位, 编号: string): void {
    const 旧签名 = 服装签名(this.存档);
    const 新档 = 换装(this.存档, 部位, 编号);
    this.存档 = 写入服装存档(新档);
    this.渲染();
    if (服装签名(this.存档) !== 旧签名) {
      window.dispatchEvent(new CustomEvent(换装事件, { detail: { 预设: 服装签名(this.存档), 变化: true } }));
    }
  }
  保存槽(槽位: number): void {
    this.存档 = 写入服装存档(保存套装(this.存档, 槽位));
    this.渲染();
  }
  应用槽(槽位: number): void {
    const 旧签名 = 服装签名(this.存档);
    this.存档 = 写入服装存档(应用套装(this.存档, 槽位));
    this.渲染();
    if (服装签名(this.存档) !== 旧签名) {
      window.dispatchEvent(new CustomEvent(换装事件, { detail: { 预设: 服装签名(this.存档), 变化: true } }));
    }
  }
  private 渲染(): void {
    const 面板 = this.面板;
    if (!面板) return;
    const 标题 = document.createElement('h3');
    标题.className = 'wardrobe-title';
    标题.textContent = 取文本('衣柜.标题');
    const 页签栏 = document.createElement('div');
    页签栏.className = 'wardrobe-tabs';
    for (const 部位 of 服装部位表) {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.className = 'wardrobe-tab';
      按钮.dataset.部位 = 部位;
      按钮.setAttribute('aria-pressed', String(部位 === this.当前部位));
      if (部位 === this.当前部位) 按钮.classList.add('wardrobe-tab-active');
      按钮.textContent = 取文本(`服装.部位.${部位}`);
      按钮.addEventListener('click', () => this.选择部位(部位));
      页签栏.appendChild(按钮);
    }
    const 列表 = document.createElement('div');
    列表.className = 'wardrobe-list';
    for (const 物品 of 按部位列服装(this.当前部位)) {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.className = 'wardrobe-item';
      按钮.dataset.服装 = 物品.编号;
      const 已穿 = this.存档.当前[物品.部位] === 物品.编号;
      按钮.setAttribute('aria-pressed', String(已穿));
      if (已穿) 按钮.classList.add('wardrobe-current');
      const 名称 = document.createElement('strong');
      名称.textContent = 取文本(物品.名称键);
      const 状态 = document.createElement('span');
      状态.textContent = 已穿 ? 取文本('衣柜.当前') : '';
      按钮.append(名称, 状态);
      按钮.addEventListener('click', () => this.装备(物品.部位, 物品.编号));
      列表.appendChild(按钮);
    }
    const 套装区 = document.createElement('div');
    套装区.className = 'wardrobe-slots';
    const 套装标题 = document.createElement('div');
    套装标题.className = 'wardrobe-slots-title';
    套装标题.textContent = 取文本('衣柜.自定义套装');
    套装区.appendChild(套装标题);
    for (let 槽位 = 0; 槽位 < 自定义套装槽数; 槽位 += 1) {
      const 行 = document.createElement('div');
      行.className = 'wardrobe-slot';
      const 名称 = document.createElement('span');
      名称.className = 'wardrobe-slot-name';
      名称.textContent = 取文本('衣柜.槽位').replace('{序号}', String(槽位 + 1));
      const 摘要 = document.createElement('span');
      摘要.className = 'wardrobe-slot-summary';
      const 已存 = this.存档.套装[槽位];
      摘要.textContent = 已存
        ? 服装部位表.map(部位 => 取文本(取服装物品(已存[部位])?.名称键 ?? '')).join(' · ')
        : 取文本('衣柜.空槽');
      const 保存钮 = document.createElement('button');
      保存钮.type = 'button';
      保存钮.className = 'wardrobe-slot-save';
      保存钮.textContent = 取文本('衣柜.保存');
      保存钮.addEventListener('click', () => this.保存槽(槽位));
      const 应用钮 = document.createElement('button');
      应用钮.type = 'button';
      应用钮.className = 'wardrobe-slot-apply';
      应用钮.disabled = !已存;
      应用钮.textContent = 取文本('衣柜.应用');
      应用钮.addEventListener('click', () => this.应用槽(槽位));
      行.append(名称, 摘要, 保存钮, 应用钮);
      套装区.appendChild(行);
    }
    const 关闭钮 = document.createElement('button');
    关闭钮.type = 'button';
    关闭钮.className = 'wardrobe-close';
    关闭钮.dataset.wardrobeClose = '1';
    关闭钮.textContent = 取文本('衣柜.关闭');
    关闭钮.addEventListener('click', () => this.关闭());
    面板.replaceChildren(标题, 页签栏, 列表, 套装区, 关闭钮);
  }
}
