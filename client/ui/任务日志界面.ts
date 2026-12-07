import { 取文本 } from '../locales/index.js';
import { 可接取任务, 章节名称, 状态名称, 状态样式, 任务奖励文本, 任务进度文本, 任务对白文本, type 任务界面项 } from './任务界面.js';

export type 任务简报信息 = { 发布者: string; 接取地点: string };
export type 任务日志动作 = { 选择: (任务id: string) => void; 查看简报: (任务id: string) => void; 开始: (任务id: string) => void };

const 发布者模式 = /发布者[：:]\s*([^·]+)/;
const 接取地点模式 = /接取地点[：:]\s*(.+)$/;

export function 拆分任务描述(描述: unknown): 任务简报信息 {
  const 原文 = typeof 描述 === 'string' ? 描述.trim() : '';
  if (!原文) return { 发布者: '', 接取地点: '' };
  const 发布者 = 原文.match(发布者模式)?.[1]?.trim() ?? '';
  const 接取地点 = 原文.match(接取地点模式)?.[1]?.trim() ?? '';
  return { 发布者, 接取地点 };
}

export function 头像字(发布者: unknown): string {
  const 原文 = typeof 发布者 === 'string' ? 发布者.trim() : '';
  if (!原文) return '·';
  const 去掉括号 = 原文.replace(/[（(].*?[）)]/g, '').replace(/\s+/g, '');
  if (!去掉括号 || 去掉括号 === '无') return '·';
  return 去掉括号.slice(0, 1);
}

export function 步骤文本列表(任务: 任务界面项): string[] {
  return 任务.steps.map((步骤) => {
    if (typeof 步骤 !== 'string' || !步骤) return '';
    return 步骤.includes('.') ? 取文本(步骤) : 取文本(`任务.步骤.${步骤}`);
  });
}

function 建元素(标签: string, 类名 = '', 文字 = ''): HTMLElement {
  const 节点 = document.createElement(标签);
  if (类名) 节点.className = 类名;
  if (文字) 节点.textContent = 文字;
  return 节点;
}

function 建按钮(类名: string, 文字: string, 点击: () => void): HTMLButtonElement {
  const 按钮 = document.createElement('button');
  按钮.type = 'button';
  按钮.className = 类名;
  按钮.textContent = 文字;
  按钮.addEventListener('click', 点击);
  return 按钮;
}

function 绘制缩略图(画布: HTMLCanvasElement, 标注: string): void {
  const 宽 = 220;
  const 高 = 160;
  const 比例 = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
  画布.width = 宽 * 比例;
  画布.height = 高 * 比例;
  画布.style.width = `${宽}px`;
  画布.style.height = `${高}px`;
  const 笔 = 画布.getContext('2d');
  if (!笔) return;
  笔.setTransform(比例, 0, 0, 比例, 0, 0);
  笔.fillStyle = '#141a24';
  笔.fillRect(0, 0, 宽, 高);
  笔.strokeStyle = 'rgba(120, 150, 175, .18)';
  笔.lineWidth = 1;
  for (let x = 20; x < 宽; x += 20) {
    笔.beginPath();
    笔.moveTo(x + 0.5, 0);
    笔.lineTo(x + 0.5, 高);
    笔.stroke();
  }
  for (let y = 20; y < 高; y += 20) {
    笔.beginPath();
    笔.moveTo(0, y + 0.5);
    笔.lineTo(宽, y + 0.5);
    笔.stroke();
  }
  笔.strokeStyle = 'rgba(233, 96, 122, .55)';
  笔.lineWidth = 2;
  笔.beginPath();
  笔.arc(宽 / 2, 高 / 2 - 10, 26, 0, Math.PI * 2);
  笔.stroke();
  笔.fillStyle = '#e9607a';
  笔.beginPath();
  笔.arc(宽 / 2, 高 / 2 - 10, 6, 0, Math.PI * 2);
  笔.fill();
  if (标注) {
    笔.fillStyle = 'rgba(246, 245, 242, .82)';
    笔.font = '600 12px "Barlow Condensed", Impact, sans-serif';
    笔.textAlign = 'center';
    笔.fillText(标注.slice(0, 22), 宽 / 2, 高 - 14);
  }
}

function 建缩略图(任务: 任务界面项): HTMLElement {
  const 信息 = 拆分任务描述(取文本(任务.descriptionKey));
  const 容器 = 建元素('div', 'mission-log-map');
  const 标注 = 信息.接取地点 || 取文本('任务.日志.地图待补充');
  const 画布 = document.createElement('canvas');
  画布.className = 'mission-log-map-canvas';
  画布.setAttribute('role', 'img');
  画布.setAttribute('aria-label', 标注);
  容器.appendChild(画布);
  绘制缩略图(画布, 标注);
  return 容器;
}

function 建目标清单(任务: 任务界面项): HTMLElement {
  const 列表 = 建元素('ol', 'mission-log-steps');
  const 文本 = 步骤文本列表(任务);
  const 已完成 = Math.max(0, Math.floor(任务.已完成步骤));
  文本.forEach((步骤, 序号) => {
    const 项 = 建元素('li', 'mission-log-step', 步骤);
    if (序号 < 已完成) 项.classList.add('done');
    else if (任务.状态 === '进行中' && 序号 === 已完成) 项.classList.add('current');
    列表.appendChild(项);
  });
  return 列表;
}

function 建信息行(键: string, 值: string): HTMLElement | null {
  if (!值) return null;
  const 行 = 建元素('div', 'mission-log-meta-row');
  行.append(建元素('span', 'mission-log-meta-key', 取文本(键)), 建元素('strong', '', 值));
  return 行;
}

function 建操作区(任务: 任务界面项, 动作: 任务日志动作, 含简报: boolean): HTMLElement {
  const 区 = 建元素('div', 'mission-log-actions');
  if (任务.状态 === '已完成') 区.appendChild(建元素('p', 'mission-log-note', `${取文本('任务.日志.已完成')} · ${任务奖励文本(任务)}`));
  else if (含简报) 区.appendChild(建按钮('mission-log-action', 取文本('任务.日志.查看简报'), () => 动作.查看简报(任务.id)));
  if (可接取任务(任务)) 区.appendChild(建按钮('mission-log-start', 取文本('任务.日志.开始'), () => 动作.开始(任务.id)));
  else if (任务.状态 !== '已完成') 区.appendChild(建元素('p', 'mission-log-note', 取文本('任务.简报.不可接')));
  return 区;
}

export function 渲染任务列表(容器: HTMLElement, 列表: readonly 任务界面项[], 选中id: string, 动作: 任务日志动作): void {
  容器.replaceChildren();
  if (列表.length === 0) {
    容器.appendChild(建元素('div', 'mission-log-empty', 取文本('任务.日志.空')));
    return;
  }
  const 顺序: Record<string, number> = { active: 0, available: 1, completed: 2, failed: 3, missed: 4, locked: 5 };
  const 排序 = [...列表].sort((左, 右) => (顺序[左.status] ?? 9) - (顺序[右.status] ?? 9) || 左.章节 - 右.章节 || 左.章内顺序 - 右.章内顺序);
  for (const 任务 of 排序) {
    const 信息 = 拆分任务描述(取文本(任务.descriptionKey));
    const 行 = document.createElement('button');
    行.type = 'button';
    行.className = `mission-log-row ${状态样式(任务)}${任务.id === 选中id ? ' selected' : ''}`;
    行.dataset.missionId = 任务.id;
    行.setAttribute('role', 'option');
    行.setAttribute('aria-selected', String(任务.id === 选中id));
    const 头像 = 建元素('span', 'mission-log-avatar', 头像字(信息.发布者));
    头像.setAttribute('aria-hidden', 'true');
    const 文字 = 建元素('span', 'mission-log-text');
    文字.append(建元素('strong', 'mission-log-name', 任务.名称), 建元素('span', 'mission-log-objective', 任务.状态 === '进行中' ? 任务进度文本(任务) : 状态名称(任务)));
    行.append(头像, 文字);
    行.addEventListener('click', () => 动作.选择(任务.id));
    容器.appendChild(行);
  }
}

export function 渲染任务详情(容器: HTMLElement, 任务: 任务界面项 | null, 动作: 任务日志动作): void {
  容器.replaceChildren();
  if (!任务) {
    容器.appendChild(建元素('p', 'mission-log-note', 取文本('任务.日志.选择')));
    return;
  }
  const 信息 = 拆分任务描述(取文本(任务.descriptionKey));
  const 头 = 建元素('header', 'mission-log-detail-head');
  头.append(建元素('h4', 'mission-log-detail-name', 任务.名称), 建元素('span', `mission-badge ${状态样式(任务)}`, 状态名称(任务)));
  const 副 = 建元素('p', 'mission-log-detail-sub', 任务.章节 > 0 ? 章节名称(任务.章节) : '');
  const 行区 = 建元素('div', 'mission-log-meta');
  for (const 行 of [建信息行('任务.日志.发布者', 信息.发布者), 建信息行('任务.日志.接取地点', 信息.接取地点), 建信息行('任务.日志.进度', 任务进度文本(任务))]) {
    if (行) 行区.appendChild(行);
  }
  const 简报 = 任务对白文本(任务.id, '简报');
  if (简报) 容器.appendChild(建元素('p', 'mission-log-brief', 简报));
  const 结果 = 任务.状态 === '已完成' ? 任务对白文本(任务.id, '成功') : 任务.状态 === '失败' ? 任务对白文本(任务.id, '失败') : '';
  if (结果) 容器.appendChild(建元素('p', 'mission-log-result', 结果));
  const 目标标题 = 建元素('h5', 'mission-log-section', 取文本('任务.日志.目标'));
  容器.append(头, 副, 行区, 目标标题, 建目标清单(任务), 建缩略图(任务), 建操作区(任务, 动作, true));
}

export function 渲染任务简报(容器: HTMLElement, 任务: 任务界面项 | null, 动作: 任务日志动作): void {
  容器.replaceChildren();
  if (!任务) {
    容器.appendChild(建元素('p', 'mission-log-note', 取文本('任务.日志.选择')));
    return;
  }
  const 信息 = 拆分任务描述(取文本(任务.descriptionKey));
  const 页面 = 建元素('article', 'mission-brief-sheet');
  const 头 = 建元素('header', 'mission-brief-head');
  if (任务.章节 > 0) 头.appendChild(建元素('p', 'mission-brief-chapter', 章节名称(任务.章节)));
  头.append(建元素('h4', 'mission-brief-name', 任务.名称), 建元素('span', `mission-badge ${状态样式(任务)}`, 状态名称(任务)));
  const 侧栏 = 建元素('div', 'mission-brief-side');
  侧栏.append(建缩略图(任务), 建元素('p', 'mission-brief-reward', 任务奖励文本(任务)));
  const 主体 = 建元素('div', 'mission-brief-body');
  const 行区 = 建元素('div', 'mission-log-meta');
  for (const 行 of [建信息行('任务.日志.发布者', 信息.发布者), 建信息行('任务.日志.接取地点', 信息.接取地点), 建信息行('任务.日志.进度', 任务进度文本(任务))]) {
    if (行) 行区.appendChild(行);
  }
  主体.append(行区, 建元素('h5', 'mission-log-section', 取文本('任务.日志.目标')), 建目标清单(任务), 建操作区(任务, 动作, false));
  const 网格 = 建元素('div', 'mission-brief-grid');
  网格.append(主体, 侧栏);
  页面.append(头, 网格);
  容器.appendChild(页面);
}
