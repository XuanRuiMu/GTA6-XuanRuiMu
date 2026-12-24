import {
  成就分类表,
  成就涂装表,
  称号表,
  空成就状态,
  计算成就汇总,
  构建成就面板数据,
  取成就定义,
  隐藏成就标题键,
  type 成就分类,
  type 成就奖励,
  type 成就状态,
  type 成就解锁通知,
  type 成就领域
} from '../../shared/domain/成就领域.js';
import type { 领域事件 } from '../../shared/domain/玩家状态.js';
import { 取文本 } from '../locales/index.js';
import { 建元素 } from './玩法样式.js';
import { 读取通知偏好 } from './设置数据.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

export const 成就事件名 = 'leonida:achievement';
export const 角标显示毫秒 = 3000;
export const 角标队列上限 = 4;
export const 成就面板编号 = 'achievement-panel';
export const 成就角标编号 = 'achievement-toast';
export const 成就结算等待毫秒 = 8000;

export type 领取按钮呈现 = { 文案键: string; 禁用: boolean; 显示已领取: boolean };

export function 领取按钮状态(已领取: boolean, 待结算: boolean): 领取按钮呈现 {
  if (已领取) return { 文案键: '成就.已领取', 禁用: true, 显示已领取: true };
  if (待结算) return { 文案键: '成就.结算中', 禁用: false, 显示已领取: false };
  return { 文案键: '成就.领取', 禁用: false, 显示已领取: false };
}

export interface 成就面板选项 {
  领取处理?: (id: string, 奖励: 成就奖励) => boolean | void;
}

export function 奖励文案(奖励: 成就奖励): string {
  const 部分: string[] = [];
  if (奖励.现金 > 0) 部分.push(取文本('成就.奖励.现金').replace('{金额}', 奖励.现金.toLocaleString('en-US')));
  if (奖励.称号) {
    const 键 = 称号表[奖励.称号] ?? '';
    部分.push(取文本('成就.奖励.称号').replace('{名称}', 键 ? 取文本(键) : 奖励.称号));
  }
  if (奖励.涂装) {
    const 项 = 成就涂装表[奖励.涂装];
    if (项) 部分.push(取文本('成就.奖励.涂装').replace('{名称}', 取文本(项.名称键)));
  }
  if (奖励.载具) 部分.push(取文本('成就.奖励.载具').replace('{名称}', 取文本(`载具.车种.${奖励.载具}`)));
  return 部分.join(取文本('成就.奖励.分隔'));
}

export function 派发成就解锁(通知: 成就解锁通知): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(成就事件名, {
    detail: { id: 通知.id, 标题键: 通知.标题键, 分类: 通知.分类, 奖励: 通知.奖励 }
  }));
}

export function 推进并通知(领域: 成就领域, 事件: 领域事件): 成就解锁通知[] {
  const 新解锁 = 领域.推进(事件);
  for (const 通知 of 新解锁) 派发成就解锁(通知);
  return 新解锁;
}

function 建按钮(类名: string, 文本: string): HTMLButtonElement {
  const 按钮 = document.createElement('button');
  按钮.className = 类名;
  按钮.textContent = 文本;
  按钮.type = 'button';
  return 按钮;
}

export function 分类标签(分类: 成就分类 | '全部'): string {
  return 取文本(分类 === '全部' ? '成就.分类.全部' : `成就.分类.${分类}`);
}

export class 成就面板 {
  private 根: HTMLElement | null = null;
  private 状态: 成就状态 | null = null;
  private 分类: 成就分类 | '全部' = '全部';
  private readonly 待结算 = new Set<string>();
  private readonly 待结算计时 = new Map<string, number>();
  private readonly 选项: 成就面板选项;

  constructor(选项: 成就面板选项 = {}) {
    this.选项 = 选项;
  }

  挂载(容器: HTMLElement): void {
    this.根?.remove();
    const 根 = 建元素('div', 'achievement-panel hidden');
    根.id = 成就面板编号;
    容器.appendChild(根);
    this.根 = 根;
    this.渲染();
  }

  设置(状态: 成就状态 | null): void {
    this.状态 = 状态;
    for (const id of [...this.待结算]) {
      if (状态?.已领取?.includes(id)) this.清除待结算(id);
    }
    if (this.可见()) this.渲染();
  }

  可见(): boolean {
    return Boolean(this.根) && this.根?.classList.contains('hidden') === false;
  }

  打开(): void {
    if (!this.根) return;
    this.渲染();
    this.根.classList.remove('hidden');
  }

  关闭(): void {
    this.根?.classList.add('hidden');
  }

  切换(): void {
    if (this.可见()) this.关闭();
    else this.打开();
  }

  领取(id: string): boolean {
    if (!this.状态) return false;
    if (this.状态.已领取.includes(id)) return false;
    if (this.待结算.has(id)) return false;
    if (!this.状态.已解锁.includes(id)) return false;
    const 定义 = 取成就定义(id);
    const 处理 = this.选项.领取处理;
    if (!定义 || !处理) return false;
    if (处理(id, 定义.奖励) === false) return false;
    this.待结算.add(id);
    this.待结算计时.set(id, setTimeout(() => {
      this.待结算.delete(id);
      this.待结算计时.delete(id);
      if (this.可见()) this.渲染();
    }, 成就结算等待毫秒) as unknown as number);
    if (this.可见()) this.渲染();
    return true;
  }

  结算结果(id: string, 成功: boolean): void {
    this.清除待结算(id);
    if (!成功 && this.可见()) this.渲染();
  }

  结算失败(): void {
    for (const id of [...this.待结算]) this.清除待结算(id);
    if (this.可见()) this.渲染();
  }

  private 清除待结算(id: string): void {
    this.待结算.delete(id);
    const 计时 = this.待结算计时.get(id);
    if (计时 === undefined) return;
    clearTimeout(计时);
    this.待结算计时.delete(id);
  }

  private 渲染(): void {
    const 根 = this.根;
    if (!根) return;
    const 状态 = this.状态 ?? 空成就状态();
    const 汇总 = 计算成就汇总(状态);
    const 头 = 建元素('header', 'achievement-panel__head');
    const 标题块 = 建元素('div', 'achievement-panel__title');
    标题块.append(
      建元素('strong', '', 取文本('成就.标题')),
      建元素('span', '', 取文本('成就.副标题').replace('{隐藏}', String(汇总.隐藏已完成)).replace('{隐藏总数}', String(汇总.隐藏总数)))
    );
    const 摘要 = 建元素('div', 'achievement-panel__summary');
    const 总条 = 建元素('div', 'achievement-panel__meter');
    const 总填 = 建元素('span', '');
    总填.style.width = `${Math.round(汇总.比例 * 100)}%`;
    总条.appendChild(总填);
    摘要.append(
      建元素('span', '', 取文本('成就.总结').replace('{完成}', String(汇总.已完成)).replace('{总数}', String(汇总.总数))),
      总条
    );
    头.append(标题块, 摘要);
    const 页签栏 = 建元素('div', 'achievement-tabs');
    for (const 分类 of ['全部', ...成就分类表] as const) {
      const 按钮 = 建按钮(`achievement-tab${分类 === this.分类 ? ' is-active' : ''}`, 分类标签(分类));
      按钮.dataset.category = 分类;
      按钮.addEventListener('click', () => {
        this.分类 = 分类;
        this.渲染();
      });
      页签栏.appendChild(按钮);
    }
    const 主体 = 建元素('div', 'achievement-panel__body');
    const 行们 = 构建成就面板数据(状态, this.分类);
    if (行们.length === 0) 主体.appendChild(建元素('div', 'achievement-row', 取文本('成就.空')));
    for (const 行 of 行们) {
      const 节点 = 建元素('div', `achievement-row${行.已完成 ? ' is-done' : ''}${行.隐藏 && !行.已完成 ? ' is-hidden' : ''}`);
      节点.dataset.achievementId = 行.id;
      const 名称 = 行.隐藏 && !行.已完成 ? 取文本(隐藏成就标题键) : 取文本(行.标题键);
      节点.append(
        建元素('div', 'achievement-row__name', 名称),
        建元素('div', 'achievement-row__state', 取文本(行.已完成 ? '成就.已完成' : '成就.未完成')),
        建元素('div', 'achievement-row__desc', 取文本(行.描述键))
      );
      const 条 = 建元素('div', 'achievement-row__bar');
      const 填 = 建元素('span', '');
      填.style.width = `${Math.round(行.比例 * 100)}%`;
      条.appendChild(填);
      节点.appendChild(条);
      const 进度文本 = 行.当前计数 !== null && 行.目标计数 !== null
        ? 取文本('成就.计数进度').replace('{当前}', String(行.当前计数)).replace('{目标}', String(行.目标计数))
        : 取文本('成就.百分比进度').replace('{百分比}', String(行.进度));
      节点.appendChild(建元素('div', 'achievement-row__state', 进度文本));
      节点.appendChild(建元素('div', 'achievement-row__reward', 奖励文案(行.奖励)));
      if (行.可领取 || 行.已领取) {
        const 呈现 = 领取按钮状态(行.已领取, this.待结算.has(行.id));
        const 按钮 = 建按钮('achievement-row__claim', 取文本(呈现.文案键));
        按钮.disabled = 呈现.禁用;
        按钮.addEventListener('click', () => {
          this.领取(行.id);
        });
        节点.appendChild(按钮);
      }
      主体.appendChild(节点);
    }
    根.replaceChildren(头, 页签栏, 主体);
  }
}

export class 成就角标 {
  private 根: HTMLElement | null = null;
  private 队列: 成就解锁通知[] = [];
  private 计时 = 0;
  private 显示中 = false;
  private readonly 监听 = (事件: Event): void => {
    const 详情 = (事件 as CustomEvent).detail as 成就解锁通知 | null;
    if (!详情 || typeof 详情.id !== 'string' || typeof 详情.标题键 !== 'string') return;
    this.推送(详情);
  };

  挂载(容器: HTMLElement): void {
    this.根?.remove();
    const 根 = 建元素('div', 'achievement-toast');
    根.id = 成就角标编号;
    const 标记 = 建元素('span', 'achievement-toast__mark', '★');
    const 标签 = 建元素('div', 'achievement-toast__label');
    const 名称 = 建元素('div', 'achievement-toast__name');
    const 奖励 = 建元素('div', 'achievement-toast__reward');
    根.append(标记, 标签, 名称, 奖励);
    容器.appendChild(根);
    this.根 = 根;
    window.addEventListener(成就事件名, this.监听);
  }

  推送(通知: 成就解锁通知): void {
    if (!读取通知偏好().弹出提示) return;
    if (this.队列.length >= 角标队列上限) this.队列.shift();
    this.队列.push(通知);
    if (!this.显示中) this.显示下一条();
  }

  销毁(): void {
    window.removeEventListener(成就事件名, this.监听);
    window.clearTimeout(this.计时);
    this.队列 = [];
    this.显示中 = false;
    this.根?.remove();
    this.根 = null;
  }

  private 显示下一条(): void {
    const 根 = this.根;
    const 通知 = this.队列.shift();
    if (!根 || !通知) {
      this.显示中 = false;
      return;
    }
    this.显示中 = true;
    const 标签 = 根.querySelector('.achievement-toast__label');
    const 名称 = 根.querySelector('.achievement-toast__name');
    const 奖励 = 根.querySelector('.achievement-toast__reward');
    if (标签) 标签.textContent = `${取文本('成就.解锁')} · ${分类标签(通知.分类)}`;
    if (名称) 名称.textContent = 取文本(通知.标题键);
    if (奖励) 奖励.textContent = 奖励文案(通知.奖励);
    const 音频 = (window as unknown as { __game?: { audioSystem?: { 单次?(kind: string, 位置: null, 选项?: Record<string, unknown>): unknown } } }).__game?.audioSystem;
    try { 音频?.单次?.('achievement', null, { intensity: 0.9 }); } catch (错误) { 记录静默异常('界面', '成就音效失败', 错误, { 频控: 60 }); }
    根.classList.add('is-in');
    window.clearTimeout(this.计时);
    this.计时 = window.setTimeout(() => {
      根.classList.remove('is-in');
      this.计时 = window.setTimeout(() => this.显示下一条(), 360);
    }, 角标显示毫秒);
  }
}
