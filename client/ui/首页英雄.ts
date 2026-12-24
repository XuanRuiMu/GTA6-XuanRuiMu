import { 取文本, 填充界面, 订阅语言变更 } from '../locales/index.js';
import { 动效允许 } from './动效偏好.js';
import { 写本地 } from '../../shared/domain/静默异常.js';

export type 英雄动效值 = '默认' | '扫光' | '逐字' | '霓虹' | '打字机' | '故障' | '视差' | '关闭';

export const 英雄动效表: ReadonlyArray<{ 值: 英雄动效值; 键: string; 类名: readonly string[] }> = [
  { 值: '默认', 键: '设置.首页动效.默认', 类名: ['字效-扫光', '字效-逐字'] },
  { 值: '扫光', 键: '设置.首页动效.扫光', 类名: ['字效-扫光'] },
  { 值: '逐字', 键: '设置.首页动效.逐字', 类名: ['字效-逐字'] },
  { 值: '霓虹', 键: '设置.首页动效.霓虹', 类名: ['字效-霓虹'] },
  { 值: '打字机', 键: '设置.首页动效.打字机', 类名: ['字效-打字机'] },
  { 值: '故障', 键: '设置.首页动效.故障', 类名: ['字效-故障'] },
  { 值: '视差', 键: '设置.首页动效.视差', 类名: ['字效-视差'] },
  { 值: '关闭', 键: '设置.首页动效.关闭', 类名: [] }
];

const 存储键 = 'leonida.heroEffect';
const 标题编号 = '首页标题';

export function 归一英雄动效(值: unknown): 英雄动效值 {
  return 英雄动效表.some(项 => 项.值 === 值) ? (值 as 英雄动效值) : '默认';
}

export function 读取英雄动效(): 英雄动效值 {
  try { return 归一英雄动效(localStorage.getItem(存储键)); } catch { return '默认'; }
}

function 标题元素(): HTMLElement | null {
  return document.getElementById(标题编号);
}

function 生成字(标题: HTMLElement): void {
  const 文字 = 取文本('首页.标题');
  const 现有 = 标题.querySelectorAll('.首页字');
  if (现有.length === Array.from(文字).length) return;
  标题.replaceChildren();
  Array.from(文字).forEach((字) => {
    const 节点 = document.createElement('span');
    节点.className = '首页字';
    节点.textContent = 字;
    标题.appendChild(节点);
  });
  标题.setAttribute('aria-label', 文字);
  重绘视差(标题);
}

export function 应用英雄动效(值: 英雄动效值 = 读取英雄动效()): void {
  const 标题 = 标题元素();
  if (!标题) return;
  const 项 = 英雄动效表.find(条目 => 条目.值 === 归一英雄动效(值)) ?? 英雄动效表[0];
  for (const 定义 of 英雄动效表) for (const 类名 of 定义.类名) 标题.classList.remove(类名);
  标题.classList.add(...项.类名);
  标题.dataset.动效 = 项.值;
  生成字(标题);
  if (项.值 !== '视差') 重绘视差(标题, 0, 0);
}

export function 保存英雄动效(值: string): void {
  const 归一 = 归一英雄动效(值);
  写本地(存储键, 归一);
  应用英雄动效(归一);
}

function 重绘视差(标题: HTMLElement, 横 = 0, 纵 = 0): void {
  const 字表 = 标题.querySelectorAll<HTMLElement>('.首页字');
  const 中心 = (字表.length - 1) / 2;
  字表.forEach((字, 序) => {
    if (横 === 0 && 纵 === 0) { 字.style.transform = ''; return; }
    const 深 = 0.55 + Math.abs(序 - 中心) * 0.22;
    字.style.transform = `translate3d(${(横 * 深).toFixed(2)}px, ${(纵 * 深).toFixed(2)}px, 0)`;
  });
}

function 安装视差(): void {
  window.addEventListener('pointermove', 事件 => {
    const 标题 = 标题元素();
    if (!标题 || !标题.classList.contains('字效-视差') || !动效允许()) return;
    if (document.getElementById('entry-screen')?.classList.contains('hidden') !== false) return;
    const 横 = Math.max(-1, Math.min(1, (事件.clientX / window.innerWidth) * 2 - 1));
    const 纵 = Math.max(-1, Math.min(1, (事件.clientY / window.innerHeight) * 2 - 1));
    重绘视差(标题, 横 * 9, 纵 * 6);
  }, { passive: true });
  window.addEventListener('leonida:accessibility-change', () => {
    const 标题 = 标题元素();
    if (标题 && !动效允许()) 重绘视差(标题, 0, 0);
  });
}

export function 安装首页英雄(): void {
  const 标题 = 标题元素();
  if (!标题) return;
  应用英雄动效();
  填充界面(document.querySelector('.首页英雄') ?? document);
  订阅语言变更(() => {
    标题.querySelectorAll('.首页字').forEach(节点 => 节点.remove());
    生成字(标题);
    填充界面(document.querySelector('.首页英雄') ?? document);
  });
  安装视差();
}
