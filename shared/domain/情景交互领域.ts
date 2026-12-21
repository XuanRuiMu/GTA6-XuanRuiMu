import type { 反馈类别 } from './反馈编排.js';

export type 情景类别 = '路人' | '警察' | '店员' | '动物' | '载具' | '同伴';

export type 选项槽 = '平静' | '敌对' | '额外';

export type 交互动作 = '威胁' | '抢劫' | '安抚' | '挑衅' | '抚摸' | '同伴招募' | '同伴遣散';

export type 平面位置 = { x: number; z: number };

export type 情景目标 = {
  id: string;
  类别: 情景类别;
  名称键: string;
  显示名?: string;
  服务id?: string;
  位置: 平面位置;
  店面id?: string;
  可抚摸?: boolean;
  恐慌中?: boolean;
};

export type 参照物 = 平面位置 & { 朝向?: number };

export type 锁定目标 = 情景目标 & { 距离: number; 权重: number };

export type 锁定参数 = {
  最大距离: number;
  视野半角: number;
  距离系数: number;
  朝向系数: number;
  类别优先: Readonly<Record<情景类别, number>>;
  恐慌加权: number;
};

export type 情景选项 = {
  槽: 选项槽;
  动作: 交互动作 | null;
  名称键: string;
  可用: boolean;
  原因键: string | null;
};

export type 玩家条件 = { 持械: boolean; 已组队: boolean };

export type 结算效果 = '恐慌' | '平静' | '回骂' | '抢劫' | '抚摸' | '招募' | '遣散' | '无效';

export type 服务端动作 = { 类型: string; 载荷: Record<string, unknown> };

export type 结算 = {
  动作: 交互动作;
  效果: 结算效果;
  提示键: string;
  半径: number;
  持续秒: number;
  服务端动作: 服务端动作 | null;
};


export const 默认锁定参数: 锁定参数 = Object.freeze({
  最大距离: 14,
  视野半角: Math.PI * 0.55,
  距离系数: 5,
  朝向系数: 18,
  类别优先: Object.freeze({ 同伴: 7, 警察: 6, 店员: 5, 动物: 4, 路人: 3, 载具: 2 }),
  恐慌加权: 2.5
});

export const 选项槽顺序: readonly 选项槽[] = Object.freeze(['平静', '敌对', '额外']);

export const 选项名称键: Readonly<Record<交互动作, string>> = Object.freeze({
  威胁: '情境.选项.威胁',
  抢劫: '情境.选项.抢劫',
  安抚: '情境.选项.安抚',
  挑衅: '情境.选项.挑衅',
  抚摸: '情境.选项.抚摸',
  同伴招募: '情境.选项.同伴招募',
  同伴遣散: '情境.选项.同伴遣散'
});

export const 身份键表: Readonly<Record<情景类别, string>> = Object.freeze({
  路人: '情境.身份.路人',
  警察: '情境.身份.警察',
  店员: '情境.身份.店员',
  动物: '情境.身份.动物',
  载具: '情境.身份.载具',
  同伴: '情境.身份.同伴'
});

export const 原因键 = Object.freeze({
  无此目标: '情境.原因.无此目标',
  需要武器: '情境.原因.需要武器',
  未组队: '情境.原因.未组队',
  需服务端: '情境.原因.需服务端'
});

const 威胁半径米 = 6.5;
const 威胁持续秒 = 7;
const 载具威胁半径米 = 6;
const 载具威胁持续秒 = 5;
const 挑衅半径米 = 3;
const 挑衅持续秒 = 4;
const 安抚半径米 = 4.5;

function 取有限数(值: number, 备用 = 0): number {
  return Number.isFinite(值) ? 值 : 备用;
}

function 归一角度(弧度: number): number {
  let 角 = 弧度;
  while (角 > Math.PI) 角 -= Math.PI * 2;
  while (角 < -Math.PI) 角 += Math.PI * 2;
  return 角;
}

export function 目标距离(目标: 情景目标, 参照: 平面位置): number {
  return Math.hypot(取有限数(目标.位置.x) - 取有限数(参照.x), 取有限数(目标.位置.z) - 取有限数(参照.z));
}

export function 目标权重(目标: 情景目标, 参照: 参照物, 参数: 锁定参数 = 默认锁定参数): number {
  const 距离 = 目标距离(目标, 参照);
  if (!Number.isFinite(距离) || 距离 > 参数.最大距离) return Number.NEGATIVE_INFINITY;
  let 朝向分 = 0;
  if (Number.isFinite(参照.朝向)) {
    const dx = 目标.位置.x - 参照.x;
    const dz = 目标.位置.z - 参照.z;
    const 贴脸 = 距离 <= 1.1;
    const 角差 = Math.abs(归一角度(Math.atan2(dx, dz) - Number(参照.朝向)));
    if (!贴脸 && 角差 > 参数.视野半角) return Number.NEGATIVE_INFINITY;
    朝向分 = (贴脸 ? 1 : Math.cos(角差)) * 参数.朝向系数;
  }
  const 类别分 = 参数.类别优先[目标.类别] ?? 0;
  const 恐慌分 = 目标.恐慌中 === true && 目标.类别 === '路人' ? 参数.恐慌加权 : 0;
  return 100 - 距离 * 参数.距离系数 + 朝向分 + 类别分 + 恐慌分;
}

export function 选取锁定目标(目标们: readonly 情景目标[], 参照: 参照物, 参数: 锁定参数 = 默认锁定参数): 锁定目标 | null {
  if (!参照 || !Number.isFinite(参照.x) || !Number.isFinite(参照.z)) return null;
  let 最佳: 锁定目标 | null = null;
  for (const 目标 of 目标们) {
    if (!目标 || typeof 目标.id !== 'string' || 目标.id.length === 0) continue;
    if (!目标.位置 || !Number.isFinite(目标.位置.x) || !Number.isFinite(目标.位置.z)) continue;
    const 权重 = 目标权重(目标, 参照, 参数);
    if (!Number.isFinite(权重)) continue;
    if (最佳 && 权重 <= 最佳.权重) continue;
    最佳 = { ...目标, 位置: { x: 目标.位置.x, z: 目标.位置.z }, 距离: 目标距离(目标, 参照), 权重 };
  }
  return 最佳;
}

function 选项(槽: 选项槽, 动作: 交互动作, 可用: boolean, 原因: string | null): 情景选项 {
  return Object.freeze({ 槽, 动作, 名称键: 选项名称键[动作], 可用, 原因键: 可用 ? null : 原因 });
}

export function 生成选项(目标: 情景目标 | null, 条件: 玩家条件): readonly 情景选项[] {
  if (!目标) {
    const 空 = (槽: 选项槽): 情景选项 => Object.freeze({ 槽, 动作: null, 名称键: 原因键.无此目标, 可用: false, 原因键: 原因键.无此目标 });
    return Object.freeze([空('平静'), 空('敌对'), 空('额外')]);
  }
  const 可抢劫 = 目标.类别 === '店员' && typeof 目标.店面id === 'string' && 目标.店面id.length > 0;
  const 列表: 情景选项[] = [];
  if (目标.类别 === '路人') {
    列表.push(选项('平静', '安抚', true, null), 选项('敌对', '威胁', true, null), 选项('额外', '挑衅', true, null));
  } else if (目标.类别 === '店员') {
    列表.push(选项('平静', '安抚', false, 原因键.需服务端), 选项('敌对', '威胁', false, 原因键.需服务端), 选项('额外', '抢劫', 可抢劫 && 条件.持械, 可抢劫 ? 原因键.需要武器 : 原因键.无此目标));
  } else if (目标.类别 === '动物') {
    列表.push(选项('平静', '抚摸', true, null), 选项('敌对', '挑衅', false, 原因键.需服务端), 选项('额外', '同伴招募', false, 原因键.无此目标));
  } else if (目标.类别 === '警察') {
    列表.push(选项('平静', '安抚', false, 原因键.需服务端), 选项('敌对', '威胁', false, 原因键.需服务端), 选项('额外', '挑衅', false, 原因键.需服务端));
  } else if (目标.类别 === '载具') {
    列表.push(选项('平静', '安抚', false, 原因键.需服务端), 选项('敌对', '威胁', true, null), 选项('额外', '挑衅', false, 原因键.需服务端));
  } else {
    列表.push(选项('平静', '同伴招募', true, null), 选项('敌对', '挑衅', false, 原因键.需服务端), 选项('额外', '同伴遣散', 条件.已组队, 原因键.未组队));
  }
  return Object.freeze(列表);
}

function 结果(动作: 交互动作, 效果: 结算效果, 提示键: string, 半径 = 0, 持续秒 = 0, 服务端动作: 服务端动作 | null = null): 结算 {
  return { 动作, 效果, 提示键, 半径, 持续秒, 服务端动作 };
}

export function 情景反馈类别(结算: 结算): 反馈类别 {
  const 效果 = 结算?.效果;
  if (效果 === '抢劫' || 效果 === '招募' || 效果 === '遣散') return '任务';
  return '上下文提示';
}

export function 结算情景(动作: 交互动作, 目标: 情景目标 | null): 结算 {
  if (!目标) return 结果(动作, '无效', '情境.结果.无效');
  if (动作 === '威胁') {
    if (目标.类别 === '路人') return 结果('威胁', '恐慌', '情境.结果.威胁.逃跑', 威胁半径米, 威胁持续秒);
    if (目标.类别 === '载具') return 结果('威胁', '恐慌', '情境.结果.威胁.惊散', 载具威胁半径米, 载具威胁持续秒);
    return 结果('威胁', '无效', '情境.结果.无效');
  }
  if (动作 === '安抚') {
    if (目标.类别 === '路人') return 结果('安抚', '平静', '情境.结果.安抚.平静', 安抚半径米, 0);
    return 结果('安抚', '无效', '情境.结果.无效');
  }
  if (动作 === '挑衅') {
    if (目标.类别 !== '路人') return 结果('挑衅', '无效', '情境.结果.无效');
    return 结果('挑衅', '回骂', '情境.结果.挑衅.回骂', 挑衅半径米, 挑衅持续秒);
  }
  if (动作 === '抢劫') {
    if (目标.类别 !== '店员' || typeof 目标.店面id !== 'string' || 目标.店面id.length === 0) return 结果('抢劫', '无效', '情境.结果.无效');
    return 结果('抢劫', '抢劫', '情境.结果.抢劫.开始', 0, 0, { 类型: 'rob:start', 载荷: { 商店id: 目标.店面id } });
  }
  if (动作 === '抚摸') {
    if (目标.类别 !== '动物') return 结果('抚摸', '无效', '情境.结果.无效');
    return 结果('抚摸', '抚摸', '情境.结果.抚摸.成功', 0, 0, { 类型: 'animal:interact', 载荷: { 动物id: 目标.服务id ?? 目标.id, 互动: 目标.可抚摸 === true ? 'pet' : 'praise' } });
  }
  if (动作 === '同伴招募') {
    if (目标.类别 !== '同伴') return 结果('同伴招募', '无效', '情境.结果.无效');
    return 结果('同伴招募', '招募', '情境.结果.招募.已发出', 0, 0, { 类型: 'player:interact', 载荷: { 目标: 目标.服务id ?? 目标.id, 动作: 'team:invite' } });
  }
  if (动作 === '同伴遣散') {
    if (目标.类别 !== '同伴') return 结果('同伴遣散', '无效', '情境.结果.无效');
    return 结果('同伴遣散', '遣散', '情境.结果.遣散.完成', 0, 0, { 类型: 'room:leave', 载荷: {} });
  }
  return 结果(动作, '无效', '情境.结果.无效');
}
