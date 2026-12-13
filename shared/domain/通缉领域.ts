import type { 犯罪类型, 玩家状态, 领域事件, 向量, 通缉状态, 通缉热区 } from './玩家状态.js';
import { 警力配置, 掩体挡枪 } from './战斗领域.js';
import { 日志实例 } from './日志.js';

export type { 通缉热区 } from './玩家状态.js';

const 犯罪表: Record<犯罪类型, { stars: number; repeat: number; witness: boolean; cooldown: number }> = {
  shot_fired: { stars: 1, repeat: 0, witness: true, cooldown: 0 },
  kill_ped: { stars: 1, repeat: 1, witness: true, cooldown: 0 },
  kill_cop: { stars: 2, repeat: 1, witness: false, cooldown: 0 },
  carjack: { stars: 1, repeat: 0, witness: true, cooldown: 0 },
  steal_police_vehicle: { stars: 2, repeat: 1, witness: false, cooldown: 5 },
  rob_ped: { stars: 1, repeat: 0, witness: true, cooldown: 0 },
  rob_store: { stars: 2, repeat: 1, witness: false, cooldown: 0 },
  hit_cop_vehicle: { stars: 1, repeat: 0, witness: false, cooldown: 8 },
  hit_cop: { stars: 1, repeat: 0, witness: false, cooldown: 8 },
  explosion: { stars: 2, repeat: 1, witness: true, cooldown: 0 },
  attack_helicopter: { stars: 1, repeat: 1, witness: false, cooldown: 6 },
  kill_swat: { stars: 1, repeat: 1, witness: false, cooldown: 0 },
  jewelry_robbery: { stars: 3, repeat: 1, witness: true, cooldown: 0 },
  bank_robbery: { stars: 3, repeat: 1, witness: true, cooldown: 0 },
  vault_robbery: { stars: 4, repeat: 1, witness: true, cooldown: 0 }
};

export type 识别类别 = '外貌' | '车辆' | '武器' | '同伙' | '监控' | '云监控';
export const 识别类别表: readonly 识别类别[] = Object.freeze(['外貌', '车辆', '武器', '同伙', '监控', '云监控']);
export const 可消除识别: readonly 识别类别[] = Object.freeze(['外貌', '车辆', '武器', '同伙', '监控']);
export type 识别描述 = Record<识别类别, number>;

export const 识别参数 = Object.freeze({
  强度上限: 100,
  显示阈值: 1,
  犯罪写入: 45,
  武器枪声: 30,
  同伙写入: 40,
  监控写入: 60,
  云监控写入: 100,
  每秒衰减: 0.5,
  同伙分开半径米: 25,
  同伙离开秒: 3
});

export function 空识别(): 识别描述 {
  return { 外貌: 0, 车辆: 0, 武器: 0, 同伙: 0, 监控: 0, 云监控: 0 };
}

export function 规范化识别(值: unknown): 识别描述 {
  const 源 = 值 && typeof 值 === 'object' ? 值 as Record<string, unknown> : {};
  const 结果 = 空识别();
  for (const 类别 of 识别类别表) {
    const 原文 = 源[类别];
    const 数 = typeof 原文 === 'number' && Number.isFinite(原文) ? 原文 : 0;
    结果[类别] = Math.max(0, Math.min(识别参数.强度上限, Math.round(数)));
  }
  return 结果;
}

export const 犯罪识别表: Readonly<Record<犯罪类型, Partial<Record<识别类别, number>>>> = Object.freeze({
  shot_fired: { 武器: 识别参数.武器枪声, 外貌: 识别参数.犯罪写入 },
  kill_ped: { 外貌: 识别参数.犯罪写入, 武器: 识别参数.武器枪声 },
  kill_cop: { 外貌: 识别参数.犯罪写入, 武器: 识别参数.武器枪声, 监控: 识别参数.监控写入 },
  carjack: { 车辆: 识别参数.犯罪写入, 外貌: 识别参数.犯罪写入 },
  steal_police_vehicle: { 车辆: 识别参数.犯罪写入, 外貌: 识别参数.犯罪写入, 监控: 识别参数.监控写入 },
  rob_ped: { 外貌: 识别参数.犯罪写入 },
  rob_store: { 外貌: 识别参数.犯罪写入, 监控: 识别参数.监控写入, 云监控: 识别参数.云监控写入 },
  hit_cop_vehicle: { 车辆: 识别参数.犯罪写入 },
  hit_cop: { 外貌: 识别参数.犯罪写入 },
  explosion: { 外貌: 识别参数.犯罪写入, 武器: 识别参数.武器枪声, 监控: 识别参数.监控写入 },
  attack_helicopter: { 武器: 识别参数.武器枪声 },
  kill_swat: { 外貌: 识别参数.犯罪写入, 武器: 识别参数.武器枪声 },
  jewelry_robbery: { 外貌: 识别参数.犯罪写入, 车辆: 识别参数.犯罪写入, 监控: 识别参数.监控写入, 云监控: 识别参数.云监控写入 },
  bank_robbery: { 外貌: 识别参数.犯罪写入, 车辆: 识别参数.犯罪写入, 武器: 识别参数.武器枪声, 监控: 识别参数.监控写入, 云监控: 识别参数.云监控写入 },
  vault_robbery: { 外貌: 识别参数.犯罪写入, 车辆: 识别参数.犯罪写入, 武器: 识别参数.武器枪声, 监控: 识别参数.监控写入, 云监控: 识别参数.云监控写入 }
});

export const 识别标题键: Readonly<Record<识别类别, string>> = Object.freeze({
  外貌: 'HUD.识别.外貌',
  车辆: 'HUD.识别.车辆',
  武器: 'HUD.识别.武器',
  同伙: 'HUD.识别.同伙',
  监控: 'HUD.识别.监控',
  云监控: 'HUD.识别.云监控'
});

export function 识别可见(描述: 识别描述): 识别类别[] {
  return 识别类别表.filter(类别 => 描述[类别] >= 识别参数.显示阈值);
}

export type 通缉星态 = '亮' | '灰' | '空心' | '警告' | '全灭';
export const 通缉星态顺序: readonly 通缉星态[] = Object.freeze(['亮', '灰', '空心', '警告', '全灭']);

export function 判定通缉星态(状态: 通缉状态 | string | null | undefined, 星级: unknown, 描述?: 识别描述 | null): 通缉星态 {
  const 级 = Math.max(0, Math.min(6, Math.floor(Number(星级) || 0)));
  if (级 === 0) return '全灭';
  const 原态 = String(状态 ?? '').trim().toLowerCase();
  if (原态 === 'responding' && 级 === 1) return '警告';
  if (原态 === 'searching') {
    const 有描述 = Boolean(描述) && 识别类别表.some(类别 => Number(描述?.[类别]) >= 识别参数.显示阈值);
    return 有描述 ? '灰' : '空心';
  }
  return '亮';
}

export function 写入识别(描述: 识别描述, 类别: 识别类别, 强度: number): void {
  if (!识别类别表.includes(类别)) return;
  const 数 = Number.isFinite(强度) ? 强度 : 0;
  描述[类别] = Math.max(0, Math.min(识别参数.强度上限, 描述[类别] + 数));
}

export function 衰减识别(描述: 识别描述, dt: number): void {
  const 步 = Number.isFinite(dt) && dt > 0 ? dt : 0;
  if (步 <= 0) return;
  for (const 类别 of 可消除识别) 描述[类别] = Math.max(0, 描述[类别] - 步 * 识别参数.每秒衰减);
}

export function 记录犯罪识别(描述: 识别描述, type: 犯罪类型, 有目击: boolean): 识别类别[] {
  const 项 = 犯罪识别表[type];
  if (!项) return [];
  const 写入: 识别类别[] = [];
  for (const 类别 of 识别类别表) {
    const 强度 = 项[类别];
    if (强度 === undefined) continue;
    if (!有目击 && 类别 !== '监控' && 类别 !== '云监控' && 类别 === '外貌') continue;
    写入识别(描述, 类别, 强度);
    写入.push(类别);
  }
  return 写入;
}

export type 警察单位种类 = '步行' | '巡逻车' | '直升机' | '路障' | '钉刺' | '警犬' | '警船' | 'SWAT' | 'NOOSE' | '狙击手' | '坦克' | '军队';
export const 警察单位种类表: readonly 警察单位种类[] = Object.freeze(['步行', '巡逻车', '直升机', '路障', '钉刺', '警犬', '警船', 'SWAT', 'NOOSE', '狙击手', '坦克', '军队']);

export type 警察装备 = '警棍' | '电击枪' | '手枪' | '卡宾' | '霰弹' | '机枪';
export type 警察战术 = '逮捕' | '电击' | 'PIT' | '包夹' | '路障' | '钉刺' | 'K9' | '警船' | '垂降' | '屋顶狙击' | '装甲突击';
export type 警察行为状态 = '巡逻' | '发现' | '追逐' | '射击' | '搜索' | '放弃';
export const 警察行为状态表: readonly 警察行为状态[] = Object.freeze(['巡逻', '发现', '追逐', '射击', '搜索', '放弃']);

export type 警察单位参数 = {
  移动速度: number;
  伤害: number;
  冷却秒: number;
  生命: number;
  视距米: number;
  射程米: number;
  部署半径米: number;
  高度: number;
  命中半径米: number;
  命中身高米: number;
};

export const 警察单位参数_待校准: Readonly<Record<警察单位种类, 警察单位参数>> = Object.freeze({
  步行: { 移动速度: 5.5, 伤害: 5, 冷却秒: 1, 生命: 100, 视距米: 0, 射程米: 2, 部署半径米: 60, 高度: 0, 命中半径米: 0.42, 命中身高米: 1.8 },
  巡逻车: { 移动速度: 12, 伤害: 0, 冷却秒: 1, 生命: 300, 视距米: 0, 射程米: 1, 部署半径米: 0, 高度: 0, 命中半径米: 1.1, 命中身高米: 1.5 },
  直升机: { 移动速度: 18, 伤害: 10, 冷却秒: 1, 生命: 300, 视距米: 200, 射程米: 60, 部署半径米: 45, 高度: 35, 命中半径米: 2.4, 命中身高米: 3 },
  路障: { 移动速度: 0, 伤害: 0, 冷却秒: 1, 生命: 500, 视距米: 0, 射程米: 0, 部署半径米: 90, 高度: 0, 命中半径米: 1.6, 命中身高米: 1.2 },
  钉刺: { 移动速度: 0, 伤害: 15, 冷却秒: 3, 生命: 120, 视距米: 0, 射程米: 3, 部署半径米: 84, 高度: 0, 命中半径米: 1.4, 命中身高米: 0.4 },
  警犬: { 移动速度: 9, 伤害: 12, 冷却秒: 1.2, 生命: 60, 视距米: 0, 射程米: 1.5, 部署半径米: 70, 高度: 0, 命中半径米: 0.38, 命中身高米: 0.9 },
  警船: { 移动速度: 14, 伤害: 8, 冷却秒: 1, 生命: 150, 视距米: 90, 射程米: 25, 部署半径米: 120, 高度: 0, 命中半径米: 1.4, 命中身高米: 1.4 },
  SWAT: { 移动速度: 4.5, 伤害: 12, 冷却秒: 0.9, 生命: 180, 视距米: 90, 射程米: 30, 部署半径米: 100, 高度: 0, 命中半径米: 0.44, 命中身高米: 1.8 },
  NOOSE: { 移动速度: 4.5, 伤害: 14, 冷却秒: 0.8, 生命: 220, 视距米: 95, 射程米: 35, 部署半径米: 110, 高度: 0, 命中半径米: 0.44, 命中身高米: 1.8 },
  狙击手: { 移动速度: 0, 伤害: 18, 冷却秒: 2.5, 生命: 100, 视距米: 120, 射程米: 120, 部署半径米: 110, 高度: 12, 命中半径米: 0.42, 命中身高米: 1.8 },
  坦克: { 移动速度: 6, 伤害: 30, 冷却秒: 2.5, 生命: 600, 视距米: 110, 射程米: 60, 部署半径米: 140, 高度: 0, 命中半径米: 2.6, 命中身高米: 2.6 },
  军队: { 移动速度: 5, 伤害: 16, 冷却秒: 0.7, 生命: 200, 视距米: 110, 射程米: 45, 部署半径米: 130, 高度: 0, 命中半径米: 0.44, 命中身高米: 1.8 }
});

export type 单位表现 = { 实体类别: 'ped' | 'vehicle'; 变体: string; 编号: string; 有生: boolean };

export const 特种单位表现: Readonly<Record<警察单位种类, 单位表现>> = Object.freeze({
  步行: { 实体类别: 'ped', 变体: 'police', 编号: 'foot', 有生: true },
  巡逻车: { 实体类别: 'vehicle', 变体: 'car', 编号: 'patrol', 有生: false },
  直升机: { 实体类别: 'vehicle', 变体: 'helicopter', 编号: 'heli', 有生: true },
  路障: { 实体类别: 'vehicle', 变体: 'car', 编号: 'roadblock', 有生: false },
  钉刺: { 实体类别: 'vehicle', 变体: 'car', 编号: 'spike', 有生: false },
  警犬: { 实体类别: 'ped', 变体: 'police', 编号: 'k9', 有生: true },
  警船: { 实体类别: 'vehicle', 变体: 'boat', 编号: 'boat', 有生: true },
  SWAT: { 实体类别: 'ped', 变体: 'police', 编号: 'swat', 有生: true },
  NOOSE: { 实体类别: 'ped', 变体: 'police', 编号: 'noose', 有生: true },
  狙击手: { 实体类别: 'ped', 变体: 'police', 编号: 'sniper', 有生: true },
  坦克: { 实体类别: 'vehicle', 变体: 'car', 编号: 'tank', 有生: true },
  军队: { 实体类别: 'ped', 变体: 'police', 编号: 'army', 有生: true }
});

export const 特种警力种类表: readonly 警察单位种类[] = Object.freeze(['直升机', '路障', '钉刺', '警犬', '警船', 'SWAT', 'NOOSE', '狙击手', '坦克', '军队']);

export const 警察可见参数 = Object.freeze({ 半径米: 160, 上限: 12 });

export const 逮捕最高星级 = 5;

export type 通缉梯队 = {
  星级: number;
  单位: Readonly<Record<警察单位种类, number>>;
  装备: readonly 警察装备[];
  战术: readonly 警察战术[];
  拔枪: boolean;
  致命: boolean;
  视距米: number;
  听觉米: number;
  射程米: number;
  搜索秒: number;
  热区半径米: number;
  退出冷却秒: number;
};

type 梯队扩展 = {
  单位: Partial<Record<警察单位种类, number>>;
  装备: readonly 警察装备[];
  战术: readonly 警察战术[];
  拔枪: boolean;
  致命: boolean;
  视距米: number;
  听觉米: number;
  射程米: number;
  退出冷却秒: number;
};

function 建梯队(星级: number, 扩展: 梯队扩展): 通缉梯队 {
  const 基础 = 警力配置(星级);
  return Object.freeze({
    星级,
    单位: Object.freeze({
      步行: 基础.步行警员,
      巡逻车: 基础.巡逻车,
      直升机: 基础.空中单位,
      路障: 基础.拦截点,
      钉刺: 0,
      警犬: 0,
      警船: 0,
      SWAT: 0,
      NOOSE: 0,
      狙击手: 0,
      坦克: 0,
      军队: 0,
      ...扩展.单位
    }),
    装备: Object.freeze([...扩展.装备]),
    战术: Object.freeze([...扩展.战术]),
    拔枪: 扩展.拔枪,
    致命: 扩展.致命,
    视距米: 扩展.视距米,
    听觉米: 扩展.听觉米,
    射程米: 扩展.射程米,
    搜索秒: 10 + 星级 * 3,
    热区半径米: 80 + 星级 * 70,
    退出冷却秒: 扩展.退出冷却秒
  });
}

export const 通缉梯队表_待校准: readonly 通缉梯队[] = Object.freeze([
  建梯队(0, { 单位: {}, 装备: [], 战术: [], 拔枪: false, 致命: false, 视距米: 0, 听觉米: 0, 射程米: 0, 退出冷却秒: 0 }),
  建梯队(1, { 单位: {}, 装备: ['警棍', '电击枪'], 战术: ['逮捕', '电击'], 拔枪: false, 致命: false, 视距米: 45, 听觉米: 25, 射程米: 2, 退出冷却秒: 15 }),
  建梯队(2, { 单位: {}, 装备: ['警棍', '电击枪', '手枪'], 战术: ['逮捕', '电击', 'PIT', '包夹'], 拔枪: true, 致命: false, 视距米: 55, 听觉米: 30, 射程米: 8, 退出冷却秒: 20 }),
  建梯队(3, { 单位: { 钉刺: 1, 警犬: 1, 警船: 1 }, 装备: ['手枪', '卡宾', '霰弹'], 战术: ['PIT', '包夹', '路障', '钉刺', 'K9', '警船'], 拔枪: true, 致命: true, 视距米: 70, 听觉米: 35, 射程米: 30, 退出冷却秒: 30 }),
  建梯队(4, { 单位: { 钉刺: 2, 警犬: 1, 警船: 1, SWAT: 2 }, 装备: ['卡宾', '霰弹'], 战术: ['PIT', '包夹', '路障', '钉刺', 'K9', '警船', '垂降'], 拔枪: true, 致命: true, 视距米: 80, 听觉米: 40, 射程米: 35, 退出冷却秒: 40 }),
  建梯队(5, { 单位: { 钉刺: 2, 警犬: 2, 警船: 2, SWAT: 3, NOOSE: 2, 狙击手: 1 }, 装备: ['卡宾', '霰弹', '机枪'], 战术: ['路障', '钉刺', 'K9', '警船', '垂降', '屋顶狙击'], 拔枪: true, 致命: true, 视距米: 90, 听觉米: 45, 射程米: 45, 退出冷却秒: 50 }),
  建梯队(6, { 单位: { 钉刺: 3, 警犬: 2, 警船: 2, SWAT: 4, NOOSE: 3, 狙击手: 1, 坦克: 1, 军队: 1 }, 装备: ['卡宾', '霰弹', '机枪'], 战术: ['路障', '钉刺', 'K9', '警船', '垂降', '屋顶狙击', '装甲突击'], 拔枪: true, 致命: true, 视距米: 110, 听觉米: 50, 射程米: 60, 退出冷却秒: 60 })
]);

export function 通缉梯队(星级: number): 通缉梯队 {
  const 级 = Math.max(0, Math.min(6, Math.floor(Number.isFinite(星级) ? 星级 : 0)));
  return 通缉梯队表_待校准[级]!;
}

export function 单位总数(梯队: 通缉梯队): number {
  return 警察单位种类表.reduce((合计, 种类) => 合计 + 梯队.单位[种类], 0);
}

export const 热区参数_待校准 = Object.freeze({
  冷却收缩每秒比: 0.08,
  全州热区半径米: 4000,
  最小热区半径米: 40,
  热区扩张每秒米: 8,
  每秒降温: 0.1,
  每星升温: 15,
  失线转搜索秒: 2
});

export const 警察火力_待校准 = Object.freeze({
  步行伤害每星: 1,
  每秒伤害上限: 24,
  步行同时开火上限: 2,
  特种同时开火上限: 1,
  新手保护秒: 3,
  新手保护重置秒: 5,
  保底血量: 8
});

export type 警察单位 = { 状态: 警察行为状态; 计时: number; 警觉: number };
export type 警察感知 = { 视线: boolean; 距离: number; 听觉: boolean };
export type 警察指令 = { 状态: 警察行为状态; 开火: boolean; 电击: boolean; 逮捕: boolean; 放弃: boolean; 追击: boolean };

export const 警察行为参数_待校准 = Object.freeze({
  察觉秒: 0.6,
  失线秒: 2,
  放弃秒: 4,
  逮捕距离米: 2,
  电击距离米: 9,
  听觉衰减每秒: 0.4,
  电击体力扣减: 22,
  电击冷却秒: 0.8,
  受控速度比: 0.45
});

export function 初始化警察行为(警觉 = 0): 警察单位 {
  return { 状态: 警觉 > 0 ? '发现' : '巡逻', 计时: 0, 警觉: Math.max(0, Math.min(1, 警觉)) };
}

export function 强制转态(单位: 警察单位, 状态: 警察行为状态): void {
  单位.状态 = 状态;
  单位.计时 = 0;
}

const 转态 = 强制转态;

export function 推进警察行为(单位: 警察单位, 感知: 警察感知, 梯队: 通缉梯队, dt: number): 警察指令 {
  const 步 = Number.isFinite(dt) && dt > 0 ? dt : 0;
  const 视线 = 感知.视线 === true;
  const 听觉 = 感知.听觉 === true;
  const 距离 = Number.isFinite(感知.距离) ? Math.max(0, 感知.距离) : Infinity;
  单位.计时 += 步;
  if (视线) 单位.警觉 = 1;
  else if (听觉) 单位.警觉 = Math.max(单位.警觉, 0.6);
  else 单位.警觉 = Math.max(0, 单位.警觉 - 步 * 警察行为参数_待校准.听觉衰减每秒);
  let 开火 = false;
  let 电击 = false;
  let 逮捕 = false;
  let 放弃 = false;
  switch (单位.状态) {
    case '巡逻':
      if (听觉) 转态(单位, '发现');
      else if (视线) 转态(单位, '发现');
      break;
    case '发现':
      if (视线 || 听觉) {
        if (单位.计时 >= 警察行为参数_待校准.察觉秒) 转态(单位, '追逐');
      } else if (单位.计时 >= 警察行为参数_待校准.察觉秒) 转态(单位, '搜索');
      break;
    case '追逐':
      if (视线) {
        单位.计时 = 0;
        if (梯队.拔枪) 转态(单位, '射击');
        else if (距离 <= 警察行为参数_待校准.逮捕距离米) 逮捕 = true;
        else if (梯队.战术.includes('电击') && 距离 <= 警察行为参数_待校准.电击距离米) 电击 = true;
      } else if (听觉) {
        单位.计时 = 0;
      } else if (单位.计时 >= 警察行为参数_待校准.失线秒) {
        转态(单位, '搜索');
      }
      break;
    case '射击':
      if (!视线 || 距离 > 梯队.射程米 * 1.2) 转态(单位, '追逐');
      else if (距离 <= 警察行为参数_待校准.逮捕距离米) 逮捕 = !梯队.致命;
      else if (梯队.致命) 开火 = true;
      else if (梯队.战术.includes('电击') && 距离 <= 警察行为参数_待校准.电击距离米) 电击 = true;
      break;
    case '搜索':
      if (视线) 转态(单位, '追逐');
      else if (单位.计时 >= 梯队.搜索秒) 转态(单位, '放弃');
      break;
    case '放弃':
      放弃 = 单位.计时 >= 警察行为参数_待校准.放弃秒;
      break;
  }
  return { 状态: 单位.状态, 开火, 电击, 逮捕, 放弃, 追击: 单位.状态 === '追逐' || 单位.状态 === '射击' };
}

export function 视线受阻(从: 向量, 到: 向量, 目标蹲伏 = false): boolean {
  return 掩体挡枪({ 开火者: 从, 目标: 到, 目标蹲伏, 开火者蹲伏: false }) !== null;
}

export function 听见声响(距离: number, 噪声半径米: number): boolean {
  return Number.isFinite(距离) && Number.isFinite(噪声半径米) && 距离 <= 噪声半径米;
}

export function 观察判定(视野: { 视距米: number; 听力米: number; 蹲伏?: boolean; 室内?: boolean }, 从: 向量, 到: 向量, 噪声半径米 = 0): 警察感知 {
  const 距离 = Math.hypot(到.x - 从.x, 到.z - 从.z);
  const 视线 = 视野.室内 !== true && 距离 <= 视野.视距米 && !视线受阻(从, 到, 视野.蹲伏 === true);
  const 听觉 = 听见声响(距离, Math.max(视野.听力米, 噪声半径米));
  return { 视线, 距离, 听觉 };
}

export type 清场原因 = 'police' | '死亡' | 'respawn' | '逮捕' | 'evaded';

export type 识别消除动作 = '换装' | '换车' | '喷漆' | '换枪' | '同伙分开' | '摧毁监控';

export const 识别消除去向: Readonly<Record<识别消除动作, 识别类别>> = Object.freeze({
  换装: '外貌',
  换车: '车辆',
  喷漆: '车辆',
  换枪: '武器',
  同伙分开: '同伙',
  摧毁监控: '监控'
});

export class 识别跟踪器 {
  描述: 识别描述 = 空识别();
   private 同伙分开秒 = 0;
  记犯罪(type: 犯罪类型, 有目击 = true): 识别类别[] {
    return 记录犯罪识别(this.描述, type, 有目击);
  }
  记同伙(强度 = 识别参数.同伙写入): void {
    写入识别(this.描述, '同伙', 强度);
    this.同伙分开秒 = 0;
  }
  记监控(云 = false): void {
    写入识别(this.描述, 云 ? '云监控' : '监控', 云 ? 识别参数.云监控写入 : 识别参数.监控写入);
  }
  推进(dt: number, 同伙距离米?: number): void {
    衰减识别(this.描述, dt);
    if (this.描述.同伙 <= 0) { this.同伙分开秒 = 0; return; }
    const 距离 = typeof 同伙距离米 === 'number' && Number.isFinite(同伙距离米) ? 同伙距离米 : null;
    if (距离 === null) return;
    if (距离 > 识别参数.同伙分开半径米) {
      this.同伙分开秒 += Number.isFinite(dt) && dt > 0 ? dt : 0;
      if (this.同伙分开秒 >= 识别参数.同伙离开秒) { this.描述.同伙 = 0; this.同伙分开秒 = 0; }
    } else this.同伙分开秒 = 0;
  }
  消除(动作: 识别消除动作): 识别类别 | null {
    const 类别 = 识别消除去向[动作];
    if (!类别 || this.描述[类别] <= 0) return null;
    this.描述[类别] = 0;
    if (类别 === '同伙') this.同伙分开秒 = 0;
    return 类别;
  }
  列表(): 识别类别[] {
    return 识别可见(this.描述);
  }
  重置(): void {
    this.描述 = 空识别();
    this.同伙分开秒 = 0;
  }
}

export const 允许清场原因: readonly 清场原因[] = Object.freeze(['police', '死亡']);

export class 通缉领域 {
  private time = 0;
  private lastSeenAt = -Infinity;
  private lastCrimeAt = new Map<犯罪类型, number>();
  private searchTime = 0;
  private 退出冷却到 = -Infinity;
  state: 通缉状态 = 'none';
  识别 = new 识别跟踪器();
  searchCenter: 向量 | null = null;
  searchRadius = 0;
  constructor(private readonly player: 玩家状态) {}
  犯罪(type: 犯罪类型, position: 向量, witnessed: boolean, events: 领域事件[]): boolean {
    const def = 犯罪表[type];
    if (!def || (!witnessed && def.witness && this.player.wantedLevel === 0)) return false;
    if (this.time - (this.lastCrimeAt.get(type) ?? -Infinity) < def.cooldown) return false;
    this.lastCrimeAt.set(type, this.time);
    const previous = this.player.wantedLevel;
    this.player.crimeRecord[type] = (this.player.crimeRecord[type] ?? 0) + 1;
    this.识别.记犯罪(type, witnessed);
    this.player.wantedLevel = Math.min(6, previous + (previous ? def.repeat : def.stars));
    this.player.wantedHeat = Math.min(100, this.player.wantedHeat + 热区参数_待校准.每星升温 * (this.player.wantedLevel - previous));
    this.state = previous === 0 || this.player.wantedLevel <= 1 ? 'responding' : 'active';
    this.searchCenter = { ...position };
    this.searchTime = 0;
    this.searchRadius = 0;
    this.退出冷却到 = -Infinity;
    events.push({ type: 'wanted:changed', actorId: this.player.id, payload: { level: this.player.wantedLevel, previous, crime: type, 警告: this.state === 'responding' } });
    if (previous < 5 && this.player.wantedLevel >= 5) events.push({ type: 'wanted:inevitable', actorId: this.player.id, payload: { level: this.player.wantedLevel } });
    if (this.player.wantedLevel === 6) events.push({ type: 'wanted:statewide', actorId: this.player.id, payload: { 热区半径米: 热区参数_待校准.全州热区半径米 } });
    日志实例().信息('通缉', '通缉星级变化', { 玩家: this.player.id, 犯罪: type, 原星级: previous, 现星级: this.player.wantedLevel, 热度: this.player.wantedHeat, 目击: witnessed });
    return true;
  }
  推进(dt: number, playerPos: 向量, seen: boolean, events: 领域事件[], 同伙距离米?: number): void {
    if (!Number.isFinite(dt) || dt < 0) return;
    this.time += dt;
    if (this.player.wantedLevel === 0) {
      if (this.退出冷却中()) this.searchRadius = Math.max(0, this.searchRadius - this.searchRadius * 热区参数_待校准.冷却收缩每秒比 * dt);
      return;
    }
    this.识别.推进(dt, 同伙距离米);
    if (seen) {
      this.state = 'active';
      this.lastSeenAt = this.time;
      this.searchTime = 0;
      return;
    }
    if (this.state === 'active' && this.time - this.lastSeenAt > 热区参数_待校准.失线转搜索秒) {
      this.state = 'searching';
      events.push({ type: 'wanted:searching', actorId: this.player.id });
    }
    if (this.state !== 'active') {
      const 梯队 = 通缉梯队(this.player.wantedLevel);
      this.searchTime += dt;
      this.searchRadius = Math.min(梯队.热区半径米, 热区参数_待校准.最小热区半径米 + this.searchTime * 热区参数_待校准.热区扩张每秒米);
      const distance = this.searchCenter ? Math.hypot(playerPos.x - this.searchCenter.x, playerPos.z - this.searchCenter.z) : 0;
      if (this.player.wantedLevel < 6 && distance > this.searchRadius && this.searchTime > 梯队.搜索秒) this.降星(events);
    }
    this.player.wantedHeat = Math.max(0, this.player.wantedHeat - dt * (this.player.wantedLevel >= 6 ? 0 : 热区参数_待校准.每秒降温));
  }
  降星(events: 领域事件[]): void {
    const 原星级 = this.player.wantedLevel;
    if (原星级 >= 6) return;
    if (原星级 <= 1) { this.清除('evaded', events); return; }
    this.player.wantedLevel = 原星级 - 1;
    this.player.wantedHeat = Math.max(0, this.player.wantedHeat - 热区参数_待校准.每星升温);
    this.state = 'searching';
    this.searchTime = 0;
    this.searchRadius = 0;
    this.searchCenter = null;
    events.push({ type: 'wanted:changed', actorId: this.player.id, payload: { level: this.player.wantedLevel, previous: 原星级, crime: 'evade' } });
    日志实例().信息('通缉', '通缉降一星', { 玩家: this.player.id, 原星级, 现星级: this.player.wantedLevel });
  }
  清除(reason: 清场原因, events: 领域事件[]): boolean {
    if (this.player.wantedLevel >= 6 && !允许清场原因.includes(reason)) return false;
    const 退出秒 = 通缉梯队(this.player.wantedLevel).退出冷却秒;
    日志实例().信息('通缉', '通缉解除', { 玩家: this.player.id, 原因: reason, 原星级: this.player.wantedLevel });
    const 原热区 = 通缉梯队(this.player.wantedLevel).热区半径米;
    this.player.wantedLevel = 0;
    this.state = 'none';
    this.识别.重置();
    this.searchTime = 0;
    this.lastSeenAt = -Infinity;
    this.退出冷却到 = this.time + 退出秒;
    if (退出秒 > 0) this.searchRadius = Math.max(this.searchRadius, 原热区);
    events.push({ type: 'wanted:cleared', actorId: this.player.id, payload: { reason, 冷却秒: 退出秒 } });
    return true;
  }
  星态(): 通缉星态 {
    return 判定通缉星态(this.state, this.player.wantedLevel, this.识别.描述);
  }
  热区(): 通缉热区 | null {
    if (!this.searchCenter) return null;
    if (this.player.wantedLevel >= 6) return { x: this.searchCenter.x, z: this.searchCenter.z, 半径: 热区参数_待校准.全州热区半径米 };
    if (this.player.wantedLevel === 0 && !this.退出冷却中()) return null;
    const 半径 = this.player.wantedLevel > 0 ? Math.max(this.searchRadius, 40) : this.searchRadius;
    if (!(半径 > 0)) return null;
    return { x: this.searchCenter.x, z: this.searchCenter.z, 半径 };
  }
  退出冷却中(): boolean {
    return this.time < this.退出冷却到;
  }
}
