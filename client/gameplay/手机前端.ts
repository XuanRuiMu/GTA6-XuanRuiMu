export const 触控下限 = 44;

export function 建节点<K extends keyof HTMLElementTagNameMap>(标签: K, 类名 = '', 文本 = ''): HTMLElementTagNameMap[K] {
  const 节点 = document.createElement(标签);
  if (类名) 节点.className = 类名;
  if (文本) 节点.textContent = 文本;
  return 节点;
}

export function 建按钮(文本: string, 动作: () => void, 类名 = ''): HTMLButtonElement {
  const 按钮 = document.createElement('button');
  按钮.type = 'button';
  按钮.className = 类名;
  按钮.textContent = 文本;
  按钮.tabIndex = -1;
  按钮.addEventListener('click', 动作);
  return 按钮;
}

export function 建文本(标签: 'p' | 'span' | 'strong' | 'small' | 'h3' | 'h4' | 'li' | 'figcaption' | 'div' | 'article' | 'section' | 'label', 类名: string, 文本: string): HTMLElement {
  return 建节点(标签, 类名, 文本);
}

export function 建条形(百分比: number, 类名 = 'phone-bar'): HTMLElement {
  const 轨道 = 建节点('span', `${类名}-track`);
  轨道.setAttribute('role', 'progressbar');
  const 百分比值 = Math.max(0, Math.min(100, Math.round(百分比)));
  轨道.setAttribute('aria-valuenow', String(百分比值));
  const 填充 = 建节点('span', `${类名}-fill`);
  填充.style.width = `${百分比值}%`;
  轨道.appendChild(填充);
  return 轨道;
}

export function 建搜索框(占位: string, 值: string, 动作: (值: string) => void): HTMLInputElement {
  const 输入 = document.createElement('input');
  输入.type = 'search';
  输入.className = 'phone-search';
  输入.value = 值;
  输入.placeholder = 占位;
  输入.setAttribute('aria-label', 占位);
  输入.addEventListener('input', () => 动作(输入.value));
  return 输入;
}

export function 建分段(选项列表: readonly string[], 当前: string, 选择: (值: string) => void, 类名 = 'phone-segment'): HTMLElement {
  const 组 = 建节点('div', 类名);
  组.setAttribute('role', 'tablist');
  for (const 项 of 选项列表) {
    const 按钮 = 建按钮(项, () => 选择(项), 'phone-segment-item');
    按钮.setAttribute('role', 'tab');
    按钮.setAttribute('aria-selected', String(项 === 当前));
    组.appendChild(按钮);
  }
  return 组;
}

export function 建卡片(类名: string): HTMLElement {
  return 建节点('article', 类名);
}

export function 设置文本(节点: HTMLElement | null, 文本: string): boolean {
  if (!节点 || 节点.textContent === 文本) return false;
  节点.textContent = 文本;
  return true;
}

export function 追加(父: HTMLElement, ...子: Array<HTMLElement | string>): HTMLElement {
  for (const 项 of 子) {
    if (typeof 项 === 'string') 父.append(项);
    else 父.appendChild(项);
  }
  return 父;
}

export function 跟随主题(节点: HTMLElement): void {
  const 根 = document.documentElement;
  if (!根) return;
  const 主题 = 根.dataset?.theme || 根.getAttribute?.('data-theme');
  if (主题) 节点.dataset.phoneTheme = 主题;
}
