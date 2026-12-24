import { 取应用品牌, type 应用品牌 } from '../gameplay/手机数据.js';

export function 建图元(标签: string): HTMLElement {
  if (typeof document.createElementNS === 'function') return document.createElementNS('http://www.w3.org/2000/svg', 标签) as unknown as HTMLElement;
  return document.createElement(标签);
}

function 填充图标(图标: HTMLElement, 品牌: 应用品牌): void {
  const 剪影 = 品牌.图标.形态 === '剪影';
  for (const 路径 of 品牌.图标.路径) {
    const 节点 = 建图元('path');
    节点.setAttribute('d', 路径);
    节点.setAttribute('fill', 剪影 ? 'currentColor' : 'none');
    节点.setAttribute('stroke', 剪影 ? 'none' : 'currentColor');
    节点.setAttribute('stroke-width', 剪影 ? '0' : '1.7');
    节点.setAttribute('stroke-linecap', 'round');
    节点.setAttribute('stroke-linejoin', 'round');
    图标.appendChild(节点);
  }
  for (const 圆 of 品牌.图标.圆) {
    const 节点 = 建图元('circle');
    节点.setAttribute('cx', String(圆.x));
    节点.setAttribute('cy', String(圆.y));
    节点.setAttribute('r', String(圆.r));
    节点.setAttribute('fill', 剪影 ? 'currentColor' : 'none');
    节点.setAttribute('stroke', 剪影 ? 'none' : 'currentColor');
    节点.setAttribute('stroke-width', 剪影 ? '0' : '1.7');
    图标.appendChild(节点);
  }
}

function 建图形(品牌: 应用品牌, 类名: string): HTMLElement {
  const 图标 = 建图元('svg');
  图标.setAttribute('viewBox', '0 0 24 24');
  图标.setAttribute('class', 类名);
  图标.setAttribute('aria-hidden', 'true');
  填充图标(图标, 品牌);
  return 图标;
}

export function 建应用图标(品牌: 应用品牌): HTMLElement {
  const 图标 = 建图形(品牌, 'phone-app-icon');
  图标.dataset.phoneShape = 品牌.图标.形态;
  return 图标;
}

export function 建壳图标(编号: string, 色相: number, 类名 = ''): HTMLElement {
  const 容器 = document.createElement('span');
  容器.className = `phone-icon${类名 ? ` ${类名}` : ''}`;
  容器.dataset.phoneIcon = 编号;
  容器.style.setProperty('--phone-icon-hue', String(色相));
  const 品牌 = 取应用品牌(编号);
  if (品牌) {
    容器.dataset.phoneShape = 品牌.图标.形态;
    容器.appendChild(建图形(品牌, 'phone-icon-glyph'));
  }
  return 容器;
}

export function 建壳图标节点(编号: string, 色相: number, 类名 = ''): HTMLElement {
  return 建壳图标(编号, 色相, 类名);
}
