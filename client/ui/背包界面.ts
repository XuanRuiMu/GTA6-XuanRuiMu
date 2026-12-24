import { 取文本 } from '../locales/index.js';
import { 取物品定义 } from '../../shared/domain/物品定义.js';
import { 物品栏参数 } from '../../shared/domain/物品栏.js';

export type 背包槽条目 = { 物品id: string; 数量: number };
export type 背包储物条目 = { 物品id: string; 数量: number };
export type 背包储物数据 = { 载具id: string; 标题: string; 槽: readonly 背包储物条目[]; 容量文本: string };
export type 背包储物动作 = {
  放入(载具id: string, 物品id: string, 数量: number): void;
  取出(载具id: string, 物品id: string, 数量: number): void;
};
export type 背包面板数据 = { 槽: readonly 背包槽条目[]; 格子上限: number; 单格上限: number; 总件数: number; 储物?: 背包储物数据 };
export type 背包面板动作 = {
  使用(槽位: number): void;
  丢弃(槽位: number, 数量: number): void;
  拆分(槽位: number, 数量: number): void;
  合并(源槽位: number, 目标槽位: number): void;
  关闭(): void;
  储物?: 背包储物动作;
};

export type 背包格显示 = { 名称: string; 类别: string; 数量: number; 图标: string };

const 列数 = 3;

export function 拆分件数(数量: number): number {
  const 件数 = Math.floor(Number(数量));
  return 件数 >= 2 ? Math.floor(件数 / 2) : 0;
}

export function 背包格视图(项: 背包槽条目 | null | undefined): 背包格显示 | null {
  if (!项 || typeof 项.物品id !== 'string' || !Number.isFinite(项.数量) || 项.数量 <= 0) return null;
  const 定义 = 取物品定义(项.物品id);
  const 名称 = 取文本(定义?.名称键 ?? 项.物品id);
  const 类别键 = 定义 ? `物品.类别.${定义.类别}` : '';
  const 类别文本 = 类别键 ? 取文本(类别键) : '';
  return {
    名称: 名称 || 项.物品id,
    类别: 类别文本 === 类别键 ? '' : 类别文本,
    数量: Math.floor(项.数量),
    图标: [...(名称 || 项.物品id)][0] ?? ''
  };
}

export class 背包界面 {
  private 根: HTMLElement | null = null;
  private 栅格: HTMLElement | null = null;
  private 容量: HTMLElement | null = null;
  private 储物栏: HTMLElement | null = null;
  private 数据: 背包面板数据 = { 槽: [], 格子上限: 物品栏参数.格子上限, 单格上限: 物品栏参数.单格件数上限, 总件数: 0 };
  private 动作: 背包面板动作 | null = null;
  private 选中 = -1;
  private 拖源: number | null = null;
  private 已挂 = false;

  可见(): boolean {
    return Boolean(this.根) && this.根?.classList.contains('hidden') === false;
  }

  打开(数据: 背包面板数据, 动作: 背包面板动作): void {
    this.挂载();
    if (!this.根) return;
    this.数据 = 数据;
    this.动作 = 动作;
    if (this.选中 < 0 || this.选中 >= this.格数()) this.选中 = 数据.槽.length > 0 ? 0 : -1;
    this.渲染();
    this.根.classList.remove('hidden');
    window.addEventListener('keydown', this.按键, true);
  }

  刷新(数据: 背包面板数据): void {
    this.数据 = 数据;
    if (this.选中 >= this.格数()) this.选中 = Math.max(0, Math.min(this.选中, 数据.槽.length - 1));
    if (this.可见()) this.渲染();
  }

  关闭(): void {
    this.根?.classList.add('hidden');
    this.动作 = null;
    this.拖源 = null;
    window.removeEventListener('keydown', this.按键, true);
  }

  private 格数(): number {
    const 声明 = Math.floor(Number(this.数据.格子上限));
    return Math.max(1, Math.min(物品栏参数.格子上限, Number.isFinite(声明) ? 声明 : 物品栏参数.格子上限));
  }

  private 挂载(): void {
    if (this.已挂 || typeof document === 'undefined') return;
    const 根 = document.createElement('section');
    根.id = 'inventory-panel';
    根.className = 'inventory-panel hidden';
    根.setAttribute('role', 'dialog');
    根.setAttribute('aria-modal', 'true');
    根.setAttribute('aria-label', 取文本('物品.标题'));
    const 卡 = document.createElement('div');
    卡.className = 'inventory-card';
    const 头部 = document.createElement('header');
    头部.className = 'inventory-header';
    const 标题 = document.createElement('h2');
    标题.className = 'inventory-title';
    标题.textContent = 取文本('物品.标题');
    const 容量 = document.createElement('span');
    容量.className = 'inventory-capacity';
    const 栅格 = document.createElement('div');
    栅格.className = 'inventory-grid';
    const 提示 = document.createElement('p');
    提示.className = 'inventory-hint';
    提示.textContent = 取文本('物品.操作提示');
    const 储物栏 = document.createElement('section');
    储物栏.className = 'inventory-storage hidden';
    储物栏.dataset.storage = '1';
    Object.assign(储物栏.style, { marginTop: '10px', paddingTop: '8px', borderTop: '1px solid color-mix(in srgb, var(--外观-字-44) 14%, transparent)' });
    头部.append(标题, 容量);
    卡.append(头部, 栅格, 提示, 储物栏);
    根.appendChild(卡);
    根.addEventListener('pointerdown', (事件) => { if (事件.target === 根) this.关闭(); });
    document.body.appendChild(根);
    this.根 = 根;
    this.栅格 = 栅格;
    this.容量 = 容量;
    this.储物栏 = 储物栏;
    this.已挂 = true;
  }

  private 渲染(): void {
    const 栅格 = this.栅格;
    if (!栅格) return;
    栅格.replaceChildren();
    const 格数 = this.格数();
    for (let 索引 = 0; 索引 < 格数; 索引 += 1) 栅格.appendChild(this.建格(索引));
    if (this.容量) {
      this.容量.textContent = 取文本('物品.容量')
        .replace('{格}', String(this.数据.槽.length))
        .replace('{格上限}', String(格数))
        .replace('{件}', String(this.数据.总件数))
        .replace('{上限}', String(物品栏参数.件数上限));
    }
    this.渲染储物();
  }

  private 建储物按钮(文字: string, 点击: () => void): HTMLButtonElement {
    const 按钮 = document.createElement('button');
    按钮.type = 'button';
    按钮.className = 'inventory-storage-action';
    按钮.textContent = 文字;
    Object.assign(按钮.style, { border: '1px solid color-mix(in srgb, var(--外观-字-44) 18%, transparent)', background: 'color-mix(in srgb, var(--外观-字-44) 8%, transparent)', color: 'var(--外观-字-44)', borderRadius: '6px', padding: '1px 8px', fontSize: '11px', cursor: 'pointer' });
    按钮.addEventListener('click', 点击);
    return 按钮;
  }

  private 渲染储物(): void {
    const 栏 = this.储物栏;
    if (!栏) return;
    const 数据 = this.数据.储物;
    const 动作 = this.动作?.储物;
    if (!数据 || !动作) { 栏.classList.add('hidden'); 栏.replaceChildren(); return; }
    栏.classList.remove('hidden');
    栏.replaceChildren();
    const 标题 = document.createElement('h3');
    标题.className = 'inventory-storage-title';
    标题.textContent = 数据.标题;
    Object.assign(标题.style, { margin: '0 0 6px', fontSize: '14px', fontWeight: '800', letterSpacing: '0.06em' });
    const 容量 = document.createElement('span');
    容量.className = 'inventory-storage-capacity';
    容量.textContent = 数据.容量文本;
    Object.assign(容量.style, { display: 'block', marginBottom: '6px', fontSize: '11px', color: 'color-mix(in srgb, var(--外观-字-45) 70%, transparent)' });
    栏.append(标题, 容量);
    for (const 项 of 数据.槽) {
      if (!项 || typeof 项.物品id !== 'string' || !(项.数量 > 0)) continue;
      const 行 = document.createElement('div');
      行.className = 'inventory-storage-row';
      行.dataset.storageItem = 项.物品id;
      Object.assign(行.style, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', fontSize: '12px', padding: '2px 0' });
      const 名 = document.createElement('span');
      const 显示 = 背包格视图(项);
      名.textContent = `${显示?.名称 ?? 项.物品id} ×${项.数量}`;
      行.appendChild(名);
      const 件数 = Math.floor(项.数量);
      行.append(this.建储物按钮(取文本('物品.取出一件'), () => 动作.取出(数据.载具id, 项.物品id, 1)), this.建储物按钮(取文本('物品.全部取出'), () => 动作.取出(数据.载具id, 项.物品id, 件数)));
      栏.appendChild(行);
    }
    const 选中 = this.选中 >= 0 ? this.数据.槽[this.选中] : undefined;
    if (选中) {
      const 行 = document.createElement('div');
      行.className = 'inventory-storage-row';
      行.dataset.storageSelected = 选中.物品id;
      Object.assign(行.style, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', fontSize: '12px', padding: '4px 0 0', borderTop: '1px solid color-mix(in srgb, var(--外观-字-44) 10%, transparent)' });
      const 名 = document.createElement('span');
      名.textContent = 取文本('物品.存入选中').replace('{名}', 背包格视图(选中)?.名称 ?? 选中.物品id);
      行.appendChild(名);
      行.append(this.建储物按钮(取文本('物品.存入一件'), () => 动作.放入(数据.载具id, 选中.物品id, 1)), this.建储物按钮(取文本('物品.全部存入'), () => 动作.放入(数据.载具id, 选中.物品id, 选中.数量)));
      栏.appendChild(行);
    }
  }

  private 建格(索引: number): HTMLElement {
    const 按钮 = document.createElement('button');
    按钮.type = 'button';
    按钮.className = 'inventory-slot';
    按钮.dataset.slot = String(索引);
    按钮.tabIndex = -1;
    const 项 = this.数据.槽[索引];
    const 显示 = 背包格视图(项);
    if (索引 === this.选中) 按钮.classList.add('selected');
    if (!显示 || !项) {
      按钮.classList.add('empty');
      按钮.addEventListener('dragover', (事件) => { 事件.preventDefault(); });
      return 按钮;
    }
    const 定义 = 取物品定义(项.物品id);
    const 图标 = document.createElement('span');
    图标.className = 'inventory-icon';
    图标.textContent = 显示.图标;
    if (定义) 图标.dataset.kind = 定义.类别;
    const 名称 = document.createElement('span');
    名称.className = 'inventory-name';
    名称.textContent = 显示.名称;
    const 类别 = document.createElement('span');
    类别.className = 'inventory-category';
    类别.textContent = 显示.类别;
    const 数量 = document.createElement('span');
    数量.className = 'inventory-quantity';
    数量.textContent = `×${显示.数量}`;
    按钮.append(图标, 名称, 类别, 数量);
    按钮.setAttribute('aria-label', `${显示.名称} ×${显示.数量}`);
    按钮.draggable = true;
    按钮.addEventListener('dragstart', (事件) => {
      this.拖源 = 索引;
      事件.dataTransfer?.setData('text/plain', String(索引));
    });
    按钮.addEventListener('dragend', () => { this.拖源 = null; 按钮.classList.remove('dragover'); });
    按钮.addEventListener('click', () => { this.选中 = 索引; this.刷新选中(); });
    按钮.addEventListener('dblclick', () => { this.动作?.使用(索引); });
    按钮.addEventListener('dragover', (事件) => { 事件.preventDefault(); 按钮.classList.add('dragover'); });
    按钮.addEventListener('dragleave', () => 按钮.classList.remove('dragover'));
    按钮.addEventListener('drop', (事件) => {
      事件.preventDefault();
      按钮.classList.remove('dragover');
      const 源 = this.拖源 ?? Number(事件.dataTransfer?.getData('text/plain'));
      this.拖源 = null;
      if (!Number.isSafeInteger(源) || 源 < 0 || 源 === 索引) return;
      const 源项 = this.数据.槽[源];
      const 目标项 = this.数据.槽[索引];
      if (!源项 || !目标项 || 源项.物品id !== 目标项.物品id) return;
      this.动作?.合并(源, 索引);
    });
    return 按钮;
  }

  private 刷新选中(): void {
    const 子们 = this.栅格?.querySelectorAll<HTMLElement>('.inventory-slot') ?? [];
    子们.forEach((节点) => 节点.classList.toggle('selected', Number(节点.dataset.slot) === this.选中));
  }

  private readonly 按键 = (事件: KeyboardEvent): void => {
    if (!this.可见() || 事件.repeat || 事件.ctrlKey || 事件.metaKey || 事件.altKey) return;
    const 码 = 事件.code;
    if (码 === 'Escape') {
      事件.preventDefault();
      事件.stopImmediatePropagation();
      this.动作?.关闭();
      return;
    }
    if (码 === 'Enter' || 码 === 'Delete' || 码 === 'Backspace') {
      事件.preventDefault();
      事件.stopImmediatePropagation();
      const 项 = this.选中 >= 0 ? this.数据.槽[this.选中] : undefined;
      if (!项) return;
      if (码 === 'Enter' && 事件.shiftKey) {
        const 拆出 = 拆分件数(项.数量);
        if (拆出 > 0) this.动作?.拆分(this.选中, 拆出);
        return;
      }
      if (码 === 'Enter') { this.动作?.使用(this.选中); return; }
      this.动作?.丢弃(this.选中, 事件.shiftKey ? 项.数量 : 1);
      return;
    }
    const 步长 = 码 === 'ArrowLeft' || 码 === 'KeyA' ? -1
      : 码 === 'ArrowRight' || 码 === 'KeyD' ? 1
        : 码 === 'ArrowUp' || 码 === 'KeyW' ? -列数
          : 码 === 'ArrowDown' || 码 === 'KeyS' ? 列数
            : 0;
    if (步长 === 0) return;
    事件.preventDefault();
    事件.stopImmediatePropagation();
    const 格数 = this.格数();
    const 起点 = this.选中 < 0 ? 0 : this.选中;
    this.选中 = Math.max(0, Math.min(格数 - 1, 起点 + 步长));
    this.刷新选中();
  };
}
