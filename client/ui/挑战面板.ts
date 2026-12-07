import {
  挑战注册表, 金牌规则表, 挑战完成数, 金牌完成数, 挑战总数 as 注册表挑战总数, 金牌总数 as 注册表金牌总数,
  type 挑战定义, type 挑战状态, type 金牌规则
} from '../../shared/domain/挑战领域.js';
import type { 篮筐进度 } from '../../shared/domain/篮筐点位.js';
import type { 完成度快照, 分项完成度 } from '../../shared/domain/完成度领域.js';
import { 取文本 } from '../locales/index.js';
import { 建元素, 夹取, 确保玩法样式 } from './玩法样式.js';


export type 挑战行 = {
  id: string;
  名称: string;
  描述: string;
  玩法id: string;
  已完成: boolean;
  进度: number;
  分母: number | null;
  比例: number;
  奖励: string;
};

export type 金牌行 = { 玩法id: string; 已获得: boolean; 门槛: string; 来源: string };

export type 挑战汇总 = { 挑战完成: number; 挑战总数: number; 金牌完成: number; 金牌总数: number; 挑战比例: number; 金牌比例: number };

export type 篮筐行 = { 文本: string; 已进: number; 总数: number; 达标数: number; 比例: number; 是否达标: boolean; 备注: string };

export type 完成度行 = { 分项: string; 标题键: string; 已: number; 总: number; 比例: number };

export function 构建完成度行(快照: 完成度快照 | null): 完成度行[] {
  if (!快照) return [];
  return 快照.分项.map((项: 分项完成度) => ({ 分项: 项.分项, 标题键: 项.标题键, 已: 项.已, 总: 项.总, 比例: 项.比例 }));
}

export function 奖励文本(奖励: { 现金: number; 专注: number }): string {
  const 部分: string[] = [];
  if (奖励.现金 > 0) 部分.push(`$${奖励.现金.toLocaleString('en-US')}`);
  if (奖励.专注 > 0) 部分.push(取文本('挑战.奖励.专注').replace('{专注}', String(奖励.专注)));
  return 部分.length ? 取文本('挑战.奖励').replace('{内容}', 部分.join(' + ')) : 取文本('挑战.奖励.无');
}

export function 挑战比例(进度: number, 分母: number | null): number {
  if (分母 === null || !Number.isFinite(分母) || 分母 <= 0) return 0;
  return 夹取(进度 / 分母, 0, 1);
}

export function 构建挑战清单(状态: 挑战状态 | null, 注册表: readonly 挑战定义[] = 挑战注册表): 挑战行[] {
  return 注册表.map(定义 => {
    const 已完成 = 状态 ? 状态.挑战完成.includes(定义.id) : false;
    const 分母 = 定义.进度分母;
    return {
      id: 定义.id,
      名称: 定义.名称,
      描述: 定义.描述,
      玩法id: 定义.玩法id,
      已完成,
      进度: 已完成 ? (分母 ?? 1) : 0,
      分母,
      比例: 已完成 ? 1 : 0,
      奖励: 奖励文本(定义.奖励)
    };
  });
}

export function 构建金牌清单(状态: 挑战状态 | null, 规则表: readonly 金牌规则[] = 金牌规则表): 金牌行[] {
  return 规则表.map(规则 => ({
    玩法id: 规则.玩法id,
    已获得: 状态 ? 状态.金牌.includes(规则.玩法id) : false,
    门槛: 门槛文本(规则),
    来源: 规则.来源
  }));
}

export function 门槛文本(规则: 金牌规则): string {
  if (规则.单位 === '毫秒') return `${(规则.门槛 / 1000).toFixed(3)}s ${规则.比较 === '小于等于' ? '≤' : '≥'}`;
  if (规则.单位 === '杆差') return `${规则.门槛 > 0 ? '+' : ''}${规则.门槛} ${规则.比较 === '小于等于' ? '≤' : '≥'}`;
  return `${规则.门槛} ${单位文本(规则.单位)} ${规则.比较 === '小于等于' ? '≤' : '≥'}`;
}

export function 单位文本(单位: 金牌规则['单位']): string {
  if (单位 === '对手数') return 取文本('金牌.单位.对手数');
  if (单位 === '杆差') return 取文本('金牌.单位.杆差');
  if (单位 === '毫秒') return 取文本('金牌.单位.毫秒');
  if (单位 === '鱼种数') return 取文本('金牌.单位.鱼种数');
  return 取文本('金牌.单位.得分');
}

export function 汇总(状态: 挑战状态 | null, 注册表: readonly 挑战定义[] = 挑战注册表, 规则表: readonly 金牌规则[] = 金牌规则表): 挑战汇总 {
  const 有效: 挑战状态 = 状态 ?? { 挑战完成: [], 金牌: [], 奖励已发: [] };
  const 挑战总 = 注册表挑战总数(注册表);
  const 金牌总 = 注册表金牌总数(规则表);
  const 挑战已 = Math.min(挑战总, 挑战完成数(有效));
  const 金牌已 = Math.min(金牌总, 金牌完成数(有效));
  return {
    挑战完成: 挑战已,
    挑战总数: 挑战总,
    金牌完成: 金牌已,
    金牌总数: 金牌总,
    挑战比例: 挑战总 ? 挑战已 / 挑战总 : 0,
    金牌比例: 金牌总 ? 金牌已 / 金牌总 : 0
  };
}

export function 构建篮筐行(进度: 篮筐进度): 篮筐行 {
  return {
    文本: 取文本('篮筐.进度').replace('{已进}', String(进度.已进数)).replace('{总数}', String(进度.总数)),
    已进: 进度.已进数,
    总数: 进度.总数,
    达标数: 进度.达标数,
    比例: 进度.总数 ? 夹取(进度.已进数 / 进度.总数, 0, 1) : 0,
    是否达标: 进度.是否达标,
    备注: 取文本('篮筐.派生说明')
  };
}

export function 达标文本(行: 篮筐行): string {
  return 取文本(行.是否达标 ? '篮筐.已达标' : '篮筐.未达标').replace('{达标}', String(行.达标数));
}

export class 挑战面板 {
  private 根: HTMLElement | null = null;
  private 状态: 挑战状态 | null = null;
  private 篮筐: 篮筐进度 | null = null;
  private 完成度: 完成度快照 | null = null;

  挂载(容器: HTMLElement): void {
    确保玩法样式();
    this.根?.remove();
    const 根 = 建元素('div', 'challenge-panel hidden');
    根.id = 'challenge-panel';
    容器.appendChild(根);
    this.根 = 根;
    this.渲染();
  }

  设置(状态: 挑战状态 | null, 篮筐进度: 篮筐进度 | null, 完成度快照: 完成度快照 | null = null): void {
    this.状态 = 状态;
    this.篮筐 = 篮筐进度;
    this.完成度 = 完成度快照;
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

  private 渲染(): void {
    const 根 = this.根;
    if (!根) return;
    const 汇总数据 = 汇总(this.状态);
    const 清单 = 构建挑战清单(this.状态);
    const 金牌 = 构建金牌清单(this.状态);
    const 篮筐 = this.篮筐 ? 构建篮筐行(this.篮筐) : null;
    const 头 = 建元素('header', 'challenge-panel__head');
    const 标题 = 建元素('div', 'challenge-panel__title');
    标题.append(建元素('strong', '', 取文本('挑战.标题')), 建元素('span', '', 取文本('挑战.关闭提示')));
    const 摘要 = 建元素('div', 'challenge-panel__summary');
    摘要.append(
      建元素('span', '', 取文本('挑战.总结.挑战').replace('{完成}', String(汇总数据.挑战完成)).replace('{总数}', String(汇总数据.挑战总数))),
      建元素('span', '', 取文本('挑战.总结.金牌').replace('{完成}', String(汇总数据.金牌完成)).replace('{总数}', String(汇总数据.金牌总数)))
    );
    const 总条 = 建元素('div', 'play-stage__meter');
    const 总填 = 建元素('span', 'play-stage__meter-fill');
    总填.style.width = `${Math.round(汇总数据.挑战比例 * 100)}%`;
    总条.appendChild(总填);
    摘要.appendChild(总条);
    头.append(标题, 摘要);
    const 主体 = 建元素('div', 'challenge-panel__body');
    if (this.完成度) 主体.appendChild(this.建完成度块(this.完成度));
    const 分组 = 建元素('div', 'challenge-group');
    分组.appendChild(建元素('div', 'challenge-group__label', 取文本('挑战.分组.挑战')));
    for (const 行 of 清单) 分组.appendChild(this.建挑战行(行));
    主体.appendChild(分组);
    const 金牌组 = 建元素('div', 'challenge-group');
    金牌组.appendChild(建元素('div', 'challenge-group__label', 取文本('挑战.分组.金牌')));
    for (const 行 of 金牌) 金牌组.appendChild(this.建金牌行(行));
    主体.appendChild(金牌组);
    if (篮筐) {
      const 篮筐块 = 建元素('div', 'challenge-basket');
      const 篮筐头 = 建元素('div', 'challenge-row__name');
      篮筐头.textContent = 篮筐.文本;
      const 篮筐条 = 建元素('div', 'challenge-row__bar');
      const 篮筐填 = document.createElement('span');
      篮筐填.style.width = `${Math.round(篮筐.比例 * 100)}%`;
      篮筐填.style.background = 篮筐.是否达标 ? 'var(--ok, #5ee08f)' : 'var(--vice-cyan, #62e6e2)';
      篮筐条.appendChild(篮筐填);
      篮筐块.append(篮筐头, 篮筐条, 建元素('div', 'challenge-row__state', 达标文本(篮筐)), 建元素('div', 'challenge-basket__note', 篮筐.备注));
      主体.appendChild(篮筐块);
    }
    根.replaceChildren(头, 主体);
  }

  private 建完成度块(快照: 完成度快照): HTMLElement {
    const 块 = 建元素('div', 'completion-list');
    const 总行 = 建元素('div', 'completion-list__total');
    总行.append(
      建元素('span', '', 取文本('完成度.标题')),
      建元素('strong', '', 取文本('完成度.总').replace('{百分比}', 快照.百分比.toFixed(1)))
    );
    块.appendChild(总行);
    for (const 行 of 构建完成度行(快照)) {
      const 节点 = 建元素('div', 'completion-row');
      节点.dataset.completionKey = 行.标题键;
      节点.append(
        建元素('span', '', 取文本(行.标题键)),
        建元素('span', '', 取文本('完成度.行').replace('{已}', String(行.已)).replace('{总}', String(行.总)))
      );
      const 条 = 建元素('div', 'completion-row__bar');
      const 填 = 建元素('span', '');
      填.style.width = `${Math.round(行.比例 * 100)}%`;
      条.appendChild(填);
      节点.appendChild(条);
      块.appendChild(节点);
    }
    return 块;
  }

  private 建挑战行(行: 挑战行): HTMLElement {
    const 节点 = 建元素('div', `challenge-row${行.已完成 ? ' is-done' : ''}`);
    节点.dataset.challengeId = 行.id;
    节点.append(
      建元素('div', 'challenge-row__name', 行.名称),
      建元素('div', 'challenge-row__state', 取文本(行.已完成 ? '挑战.已完成' : '挑战.未完成')),
      建元素('div', 'challenge-row__desc', 行.描述)
    );
    if (行.分母 !== null) {
      const 条 = 建元素('div', 'challenge-row__bar');
      const 填 = document.createElement('span');
      填.style.width = `${Math.round(行.比例 * 100)}%`;
      条.appendChild(填);
      节点.appendChild(条);
      节点.appendChild(建元素('div', 'challenge-row__state', `${行.进度} / ${行.分母}`));
    }
    节点.appendChild(建元素('div', 'challenge-row__reward', 行.奖励));
    return 节点;
  }

  private 建金牌行(行: 金牌行): HTMLElement {
    const 节点 = 建元素('div', `challenge-row${行.已获得 ? ' is-done' : ''}`);
    节点.dataset.goldId = 行.玩法id;
    节点.append(
      建元素('div', 'challenge-row__name', 取文本(`玩法.${行.玩法id}`)),
      建元素('div', 'challenge-row__state', 取文本(行.已获得 ? '金牌.已获得' : '金牌.未获得')),
      建元素('div', 'challenge-row__desc', `${取文本('金牌.门槛')}：${行.门槛}`),
      建元素('div', 'challenge-row__reward', 行.来源)
    );
    return 节点;
  }
}
