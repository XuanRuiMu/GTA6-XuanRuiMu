import type { 掩体高度 } from './战斗领域.js';
import { 应换弹, type 交战难度, type 平面坐标 } from './枪战模型.js';

export type 战术状态 =
  | '待机'
  | '警戒'
  | '搜索'
  | '交火'
  | '掩体'
  | '换位'
  | '压制'
  | '包夹'
  | '冲锋'
  | '撤退'
  | '求援'
  | '投降'
  | '倒地'
  | '死亡';

export const 战术状态表: readonly 战术状态[] = Object.freeze([
  '待机', '警戒', '搜索', '交火', '掩体', '换位', '压制', '包夹', '冲锋', '撤退', '求援', '投降', '倒地', '死亡'
]);

export const 合法转移表: Readonly<Record<战术状态, readonly 战术状态[]>> = Object.freeze({
  待机: Object.freeze(['警戒', '搜索', '交火', '投降', '倒地', '死亡'] as const),
  警戒: Object.freeze(['待机', '搜索', '交火', '投降', '倒地', '死亡'] as const),
  搜索: Object.freeze(['警戒', '交火', '待机', '投降', '倒地', '死亡'] as const),
  交火: Object.freeze(['掩体', '换位', '压制', '包夹', '冲锋', '撤退', '求援', '搜索', '投降', '倒地', '死亡'] as const),
  掩体: Object.freeze(['交火', '换位', '压制', '包夹', '冲锋', '撤退', '求援', '投降', '倒地', '死亡'] as const),
  换位: Object.freeze(['交火', '掩体', '压制', '包夹', '冲锋', '撤退', '求援', '投降', '倒地', '死亡'] as const),
  压制: Object.freeze(['交火', '掩体', '换位', '包夹', '冲锋', '撤退', '求援', '投降', '倒地', '死亡'] as const),
  包夹: Object.freeze(['交火', '掩体', '换位', '压制', '冲锋', '撤退', '求援', '投降', '倒地', '死亡'] as const),
  冲锋: Object.freeze(['交火', '掩体', '换位', '压制', '撤退', '投降', '倒地', '死亡'] as const),
  撤退: Object.freeze(['求援', '掩体', '换位', '交火', '投降', '倒地', '死亡'] as const),
  求援: Object.freeze(['掩体', '交火', '压制', '撤退', '投降', '倒地', '死亡'] as const),
  投降: Object.freeze(['倒地', '死亡'] as const),
  倒地: Object.freeze(['死亡'] as const),
  死亡: Object.freeze([] as const)
});

export function 允许转移(从: 战术状态, 到: 战术状态): boolean {
  return 合法转移表[从]?.includes(到) ?? false;
}

export type 战术角色 = '压制' | '推进';

export const 掩体评估参数 = Object.freeze({
  覆盖权重: 0.5,
  高度权重: 0.25,
  距离权重: 0.25,
  距离封顶米: 30,
  低掩体分: 0.55,
  高掩体分: 1,
  队友半径米: 3,
  队友占位惩罚: 0.32,
  占位惩罚上限: 0.64,
  评分下限: 0
});

export type 掩体候选 = { id: string; 位置: 平面坐标; 朝向: number; 等级: 掩体高度 };
export type 掩体评分 = { id: string; 评分: number; 覆盖角度度: number; 等级: 掩体高度 };

const 规整角 = (角: number): number => {
  let 值 = 角;
  while (值 > Math.PI) 值 -= Math.PI * 2;
  while (值 < -Math.PI) 值 += Math.PI * 2;
  return 值;
};

export function 评估掩体(
  候选: readonly 掩体候选[],
  自身位置: 平面坐标,
  玩家位置: 平面坐标,
  队友占位: readonly (平面坐标 & { 掩体id?: string })[] = []
): 掩体评分[] {
  const 结果: 掩体评分[] = [];
  for (const 掩体 of 候选) {
    const dx = 玩家位置.x - 掩体.位置.x;
    const dz = 玩家位置.z - 掩体.位置.z;
    const 方位 = Math.atan2(dz, dx);
    const 覆盖角度 = Math.abs(规整角(方位 - 掩体.朝向)) / (Math.PI / 180);
    const 覆盖分 = 1 - Math.min(Math.PI, Math.abs(规整角(方位 - 掩体.朝向))) / Math.PI;
    const 等级分 = 掩体.等级 === '高' ? 掩体评估参数.高掩体分 : 掩体评估参数.低掩体分;
    const 自身距离 = Math.hypot(自身位置.x - 掩体.位置.x, 自身位置.z - 掩体.位置.z);
    const 距离分 = 1 - Math.min(自身距离, 掩体评估参数.距离封顶米) / 掩体评估参数.距离封顶米;
    let 挤占 = 0;
    for (const 队友 of 队友占位) {
      if (队友.掩体id === 掩体.id) 挤占 += 掩体评估参数.队友占位惩罚;
      else if (Math.hypot(队友.x - 掩体.位置.x, 队友.z - 掩体.位置.z) <= 掩体评估参数.队友半径米) 挤占 += 掩体评估参数.队友占位惩罚;
    }
    const 评分 = Math.max(
      掩体评估参数.评分下限,
      覆盖分 * 掩体评估参数.覆盖权重 +
        等级分 * 掩体评估参数.高度权重 +
        距离分 * 掩体评估参数.距离权重 -
        Math.min(掩体评估参数.占位惩罚上限, 挤占)
    );
    结果.push({ id: 掩体.id, 评分, 覆盖角度度: 覆盖角度, 等级: 掩体.等级 });
  }
  结果.sort((甲, 乙) => (乙.评分 - 甲.评分) || (甲.id < 乙.id ? -1 : 甲.id > 乙.id ? 1 : 0));
  return 结果;
}

export const 包夹参数 = Object.freeze({
  首选半径米: 18,
  备选半径米: 26,
  正面半角弧度: Math.PI / 3,
  角度步长弧度: Math.PI / 12,
  点最小间距米: 5,
  队友避让米: 4,
  最大点数: 6
});

export type 包夹输入 = { 玩家位置: 平面坐标; 玩家朝向: number; 队友位置?: readonly 平面坐标[]; 数量: number };

export function 分配包夹点(输入: 包夹输入): 平面坐标[] {
  const 数量 = Math.max(0, Math.min(包夹参数.最大点数, Math.floor(Number.isFinite(输入?.数量) ? 输入.数量 : 0)));
  if (数量 === 0) return [];
  const 玩家 = 输入.玩家位置;
  const 朝向 = Number.isFinite(输入.玩家朝向) ? 输入.玩家朝向 : 0;
  const 队友 = 输入.队友位置 ?? [];
  const 候选: 平面坐标[] = [];
  const 步数 = Math.round((Math.PI * 2 - 包夹参数.正面半角弧度 * 2) / 包夹参数.角度步长弧度) + 1;
  for (let 环 = 0; 环 < 2; 环++) {
    const 半径 = 环 === 0 ? 包夹参数.首选半径米 : 包夹参数.备选半径米;
    for (let 步 = 0; 步 < 步数; 步++) {
      const 偏 = 包夹参数.正面半角弧度 + 步 * 包夹参数.角度步长弧度;
      const 角 = 朝向 + (步 % 2 === 0 ? 偏 : Math.PI * 2 - 偏);
      候选.push({ x: 玩家.x + Math.cos(角) * 半径, z: 玩家.z + Math.sin(角) * 半径 });
    }
  }
  const 已选: 平面坐标[] = [];
  const 最近距离 = (点: 平面坐标): number => {
    let 最近 = Infinity;
    for (const 已 of 已选) 最近 = Math.min(最近, Math.hypot(点.x - 已.x, 点.z - 已.z));
    for (const 友 of 队友) 最近 = Math.min(最近, Math.hypot(点.x - 友.x, 点.z - 友.z));
    return 最近;
  };
  while (已选.length < 数量) {
    let 最佳: 平面坐标 | null = null;
    let 最佳距离 = -Infinity;
    for (const 点 of 候选) {
      if (已选.some((已) => Math.hypot(已.x - 点.x, 已.z - 点.z) < 包夹参数.点最小间距米)) continue;
      const 距 = 最近距离(点);
      if (距 > 最佳距离) {
        最佳距离 = 距;
        最佳 = 点;
      }
    }
    if (!最佳) break;
    已选.push(最佳);
  }
  return 已选;
}

export const 推进参数 = Object.freeze({
  压制阈值: 55,
  压制持续秒: 1.2,
  推进距离上限米: 35,
  推进血量下限: 0.25,
  压制最小距离米: 10
});

export type 队员推进信息 = { id: string; 掩体评分: number; 弹药比例: number; 距离米: number };
export type 推进角色分配 = { id: string; 角色: 战术角色 };

export function 分配推进角色(队员: readonly 队员推进信息[], 压制人数 = 1): 推进角色分配[] {
  const 压制数 = Math.max(0, Math.min(队员.length, Math.floor(Number.isFinite(压制人数) ? 压制人数 : 0)));
  const 排序 = 队员
    .slice()
    .sort(
      (甲, 乙) =>
        (乙.掩体评分 - 甲.掩体评分) ||
        (乙.弹药比例 - 甲.弹药比例) ||
        (甲.距离米 - 乙.距离米) ||
        (甲.id < 乙.id ? -1 : 甲.id > 乙.id ? 1 : 0)
    );
  return 排序.map((队员项, 序) => ({ id: 队员项.id, 角色: 序 < 压制数 ? '压制' : '推进' }));
}

export function 可推进(压制: { 压制值: number; 距上次开火秒: number }, 推进者: { 距离米: number; 血量比例: number }): boolean {
  const 压 = Number.isFinite(压制?.压制值) ? 压制.压制值 : 0;
  const 火 = Number.isFinite(压制?.距上次开火秒) ? 压制.距上次开火秒 : Infinity;
  const 距 = Number.isFinite(推进者?.距离米) ? 推进者.距离米 : Infinity;
  const 血 = Number.isFinite(推进者?.血量比例) ? 推进者.血量比例 : 0;
  return 压 >= 推进参数.压制阈值 && 火 <= 推进参数.压制持续秒 && 距 <= 推进参数.推进距离上限米 && 血 > 推进参数.推进血量下限;
}

export const 投雷战术参数 = Object.freeze({
  最小距离米: 8,
  最大距离米: 26,
  需要躲藏秒: 3,
  冷却秒: 25,
  同队上限: 3,
  投雷概率: 0.7,
  高掩体额外概率: 0.2,
  概率上限: 0.95
});

export type 投雷判断 = {
  距离米: number;
  玩家躲藏秒: number;
  同队已投: number;
  冷却剩余秒: number;
  玩家掩体等级?: 掩体高度 | null;
};

export function 应投雷(输入: 投雷判断): boolean {
  const 距 = Number.isFinite(输入?.距离米) ? 输入.距离米 : 0;
  if (距 < 投雷战术参数.最小距离米 || 距 > 投雷战术参数.最大距离米) return false;
  if (!(Number.isFinite(输入.玩家躲藏秒) && 输入.玩家躲藏秒 >= 投雷战术参数.需要躲藏秒)) return false;
  if (!(Number.isFinite(输入.同队已投) && 输入.同队已投 < 投雷战术参数.同队上限)) return false;
  if (!(Number.isFinite(输入.冷却剩余秒) && 输入.冷却剩余秒 <= 0)) return false;
  return 输入.玩家掩体等级 === '低' || 输入.玩家掩体等级 === '高';
}

export function 投雷概率(玩家掩体等级: 掩体高度 | null | undefined, 随机值 = 0.5): boolean {
  const 概率 = Math.min(
    投雷战术参数.概率上限,
    投雷战术参数.投雷概率 + (玩家掩体等级 === '高' ? 投雷战术参数.高掩体额外概率 : 0)
  );
  return Math.max(0, Math.min(1, Number.isFinite(随机值) ? 随机值 : 0.5)) < 概率;
}

export const 士气参数 = Object.freeze({
  初始: 0.8,
  每同伴死亡: 0.16,
  连续死亡加权: 0.05,
  崩溃阈值: 0.3,
  基础投降概率: 0.04,
  低血加成: 0.45,
  包围加成: 0.1,
  无掩体加成: 0.2,
  崩溃权重: 0.3,
  难度系数: Object.freeze<Record<交战难度, number>>({ 简单: 1.3, 普通: 1, 困难: 0.75, 精英: 0.55 }),
  概率上限: 0.95,
  撤退血量比例: 0.3,
  撤退士气比例: 0.25
});

export function 士气值(连续死亡数: number, 初始 = 士气参数.初始): number {
  const 死 = Math.max(0, Math.floor(Number.isFinite(连续死亡数) ? 连续死亡数 : 0));
  const 基 = Number.isFinite(初始) ? 初始 : 士气参数.初始;
  const 损 = 士气参数.每同伴死亡 * 死 + 士气参数.连续死亡加权 * 死 * (死 - 1) * 0.5;
  return Math.max(0, Math.min(1, 基 - 损));
}

export function 崩溃概率(连续死亡数: number, 士气: number, 难度: 交战难度 = '普通'): number {
  const 士 = Math.max(0, Math.min(1, Number.isFinite(士气) ? 士气 : 0));
  const 系数 = 士气参数.难度系数[难度] ?? 1;
  const 死 = Math.max(0, Math.floor(Number.isFinite(连续死亡数) ? 连续死亡数 : 0));
  return Math.min(1, (1 - 士) * 系数 + 死 * 0.01);
}

export function 投降概率(连续死亡数: number, 血量比例: number, 掩体评分: number, 包围数: number, 难度: 交战难度 = '普通'): number {
  const 血 = Math.max(0, Math.min(1, Number.isFinite(血量比例) ? 血量比例 : 1));
  const 掩 = Math.max(0, Math.min(1, Number.isFinite(掩体评分) ? 掩体评分 : 0));
  const 围 = Math.max(0, Math.floor(Number.isFinite(包围数) ? 包围数 : 0));
  const 概率 =
    士气参数.基础投降概率 * (士气参数.难度系数[难度] ?? 1) +
    (1 - 血) * 士气参数.低血加成 +
    围 * 士气参数.包围加成 +
    (1 - 掩) * 士气参数.无掩体加成 +
    崩溃概率(连续死亡数, 士气值(连续死亡数), 难度) * 士气参数.崩溃权重;
  return Math.min(士气参数.概率上限, 概率);
}

export function 应投降(输入: { 连续死亡数: number; 血量比例: number; 掩体评分: number; 包围数: number; 难度?: 交战难度; 随机值?: number }): boolean {
  const 概率 = 投降概率(输入.连续死亡数, 输入.血量比例, 输入.掩体评分, 输入.包围数, 输入.难度 ?? '普通');
  const 随机 = Math.max(0, Math.min(1, Number.isFinite(输入.随机值) ? (输入.随机值 as number) : 0.5));
  return 输入.血量比例 < 0.35 && 输入.包围数 >= 3 && 输入.掩体评分 < 0.25 && 随机 < 概率;
}

export const 增援参数 = Object.freeze({ 每波人数: 2, 波次上限: 3, 同时在场上限: 8, 间隔秒: 12, 求援延迟秒: 1.5 });

export function 增援批次(已派波次: number, 已派人数: number, 在场人数: number): number {
  const 波 = Math.max(0, Math.floor(Number.isFinite(已派波次) ? 已派波次 : 0));
  if (波 >= 增援参数.波次上限) return 0;
  const 派 = Math.max(0, Math.floor(Number.isFinite(已派人数) ? 已派人数 : 0));
  const 场 = Math.max(0, Math.floor(Number.isFinite(在场人数) ? 在场人数 : 0));
  const 容量 = 增援参数.波次上限 * 增援参数.每波人数 - 派;
  return Math.max(0, Math.min(增援参数.每波人数, 增援参数.同时在场上限 - 场, 容量));
}

export const 冲锋参数 = Object.freeze({ 近战距离米: 26, 秃弹距离米: 12, 弹药下限: 0.05, 士气下限: 0.35, 近战士气下限: 0.4 });

export function 应冲锋(输入: { 近战?: boolean; 距离米: number; 弹药比例: number; 士气: number; 玩家可见?: boolean }): boolean {
  const 距 = Number.isFinite(输入?.距离米) ? 输入.距离米 : Infinity;
  const 弹 = Number.isFinite(输入?.弹药比例) ? 输入.弹药比例 : 1;
  const 气 = Number.isFinite(输入?.士气) ? 输入.士气 : 0;
  if (输入.玩家可见 === false) return false;
  if (输入.近战 === true) return 距 <= 冲锋参数.近战距离米 && 气 >= 冲锋参数.近战士气下限;
  return 弹 <= 冲锋参数.弹药下限 && 距 <= 冲锋参数.秃弹距离米 && 气 >= 冲锋参数.士气下限;
}

export type 战术感知 = {
  单位id: string;
  位置: 平面坐标;
  玩家位置: 平面坐标;
  玩家朝向: number;
  玩家可见: boolean;
  距离米: number;
  血量比例: number;
  士气: number;
  弹药比例: number;
  近战?: boolean;
  被压制值?: number;
  掩体评分?: number;
  同掩体人数?: number;
  队友数?: number;
  包围数?: number;
  同伴连续死亡数?: number;
  已求援?: boolean;
  已交火?: boolean;
  角色?: 战术角色;
  难度?: 交战难度;
  射程米?: number;
  警戒半径米?: number;
  玩家躲藏秒?: number;
  同队已投雷?: number;
  投雷冷却剩余秒?: number;
  玩家掩体等级?: 掩体高度 | null;
  掩体点?: 平面坐标 | null;
  包夹点?: 平面坐标 | null;
  弹匣容量?: number;
  距上次开火秒?: number;
  随机种子?: number;
};

export type 战术决策 = {
  状态: 战术状态;
  目标点: 平面坐标 | null;
  开火: boolean;
  推进: boolean;
  压制: boolean;
  投雷: boolean;
  换弹: boolean;
  呼叫增援: boolean;
};

export function 新建战术决策(): 战术决策 {
  return { 状态: '待机', 目标点: null, 开火: false, 推进: false, 压制: false, 投雷: false, 换弹: false, 呼叫增援: false };
}

const 有限数值 = (值: unknown, 默认值: number): number => (typeof 值 === 'number' && Number.isFinite(值) ? 值 : 默认值);

export function 混洗随机(种子: number): number {
  const x = Math.sin(有限数值(种子, 0) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export function 单位种子(单位id: string): number {
  let 值 = 2166136261;
  for (let i = 0; i < 单位id.length; i++) {
    值 ^= 单位id.charCodeAt(i);
    值 = Math.imul(值, 16777619);
  }
  return Math.abs(值 % 100000) / 100000;
}

function 归一状态(当前: 战术状态, 候选: 战术状态): 战术状态 {
  if (候选 === 当前) return 当前;
  if (允许转移(当前, 候选)) return 候选;
  if (允许转移(当前, '交火')) return '交火';
  return 当前;
}

export function 决策战术(当前: 战术状态, 感知: 战术感知, 输出: 战术决策 = 新建战术决策()): 战术决策 {
  输出.目标点 = null;
  输出.开火 = false;
  输出.推进 = false;
  输出.压制 = false;
  输出.投雷 = false;
  输出.换弹 = false;
  输出.呼叫增援 = false;
  const 血 = Math.max(0, Math.min(1, 有限数值(感知?.血量比例, 1)));
  const 气 = Math.max(0, Math.min(1, 有限数值(感知?.士气, 士气值(有限数值(感知?.同伴连续死亡数, 0)))));
  const 压 = Math.max(0, 有限数值(感知?.被压制值, 0));
  const 距 = Math.max(0, 有限数值(感知?.距离米, 0));
  const 火力 = 压 >= 推进参数.压制阈值;
  const 掩分 = Math.max(0, Math.min(1, 有限数值(感知?.掩体评分, 0)));
  const 队友 = Math.max(0, Math.floor(有限数值(感知?.队友数, 0)));
  const 围 = Math.max(0, Math.floor(有限数值(感知?.包围数, 队友)));
  const 角色 = 感知?.角色 ?? (队友 > 0 ? '推进' : '压制');
  const 随机 = 混洗随机(有限数值(感知?.随机种子, 单位种子(String(感知?.单位id ?? ''))));
  if (当前 === '死亡') {
    输出.状态 = '死亡';
    return 输出;
  }
  if (血 <= 0) {
    输出.状态 = 归一状态(当前, '倒地');
    return 输出;
  }
  if (当前 === '倒地') {
    输出.状态 = '倒地';
    return 输出;
  }
  let 候选: 战术状态;
  if (应投降({ 连续死亡数: 有限数值(感知?.同伴连续死亡数, 0), 血量比例: 血, 掩体评分: 掩分, 包围数: 围, 难度: 感知?.难度 ?? '普通', 随机值: 随机 })) {
    候选 = '投降';
  } else if (血 < 士气参数.撤退血量比例 || 气 < 士气参数.撤退士气比例) {
    候选 = 感知?.已求援 ? '撤退' : '求援';
  } else if (应冲锋({ 近战: 感知?.近战, 距离米: 距, 弹药比例: 有限数值(感知?.弹药比例, 1), 士气: 气, 玩家可见: 感知?.玩家可见 })) {
    候选 = '冲锋';
  } else if (感知?.玩家可见) {
    if (火力) 候选 = 当前 === '掩体' && 有限数值(感知?.同掩体人数, 0) > 0 ? '换位' : '掩体';
    else if (角色 === '压制' && 距 >= 推进参数.压制最小距离米) 候选 = '压制';
    else if (当前 === '掩体' && 掩分 < 0.35) 候选 = '换位';
    else if (角色 === '推进' && 队友 >= 1 && 距 > 12 && 血 > 0.55 && 气 > 0.55) 候选 = '包夹';
    else if (血 < 0.65 && 掩分 >= 0.45) 候选 = '掩体';
    else if (距 <= 有限数值(感知?.射程米, 90)) 候选 = '交火';
    else 候选 = 当前 === '搜索' ? '搜索' : '交火';
  } else if (感知?.已交火) {
    候选 = '搜索';
  } else if (距 <= 有限数值(感知?.警戒半径米, 30)) {
    候选 = '警戒';
  } else {
    候选 = '待机';
  }
  const 状态 = 归一状态(当前, 候选);
  输出.状态 = 状态;
  if (状态 === '包夹' && 感知?.包夹点) 输出.目标点 = 感知.包夹点;
  else if (状态 === '掩体' || 状态 === '换位') 输出.目标点 = 感知?.掩体点 ?? null;
  else if (状态 === '冲锋') 输出.目标点 = 感知?.玩家位置 ?? null;
  else if (状态 === '撤退') {
    const dx = 有限数值(感知?.位置?.x, 0) - 有限数值(感知?.玩家位置?.x, 0);
    const dz = 有限数值(感知?.位置?.z, 0) - 有限数值(感知?.玩家位置?.z, 0);
    const 长 = Math.hypot(dx, dz) || 1;
    输出.目标点 = { x: 有限数值(感知?.位置?.x, 0) + (dx / 长) * 30, z: 有限数值(感知?.位置?.z, 0) + (dz / 长) * 30 };
  }
  输出.开火 = (状态 === '交火' || 状态 === '掩体' || 状态 === '压制' || 状态 === '包夹' || 状态 === '冲锋') && 感知?.玩家可见 === true && 有限数值(感知?.弹药比例, 1) > 0;
  输出.压制 = 状态 === '压制';
  输出.推进 = 状态 === '包夹' || 状态 === '冲锋' || 状态 === '换位';
  输出.换弹 = 应换弹(
    Math.round(有限数值(感知?.弹药比例, 1) * 有限数值(感知?.弹匣容量, 30)),
    有限数值(感知?.弹匣容量, 30),
    状态 === '交火' || 状态 === '压制',
    有限数值(感知?.距上次开火秒, 0)
  );
  输出.投雷 =
    应投雷({
      距离米: 距,
      玩家躲藏秒: 有限数值(感知?.玩家躲藏秒, 0),
      同队已投: 有限数值(感知?.同队已投雷, 0),
      冷却剩余秒: 有限数值(感知?.投雷冷却剩余秒, 0),
      玩家掩体等级: 感知?.玩家掩体等级 ?? null
    }) && 投雷概率(感知?.玩家掩体等级 ?? null, 随机);
  输出.呼叫增援 = 状态 === '求援' && 感知?.已求援 !== true;
  return 输出;
}

export const 战术网格参数 = Object.freeze({ 单元米: 12, 邻域半径米: 24 });

export class 战术空间网格 {
  private readonly 单元 = new Map<string, number[]>();
  private 点: 平面坐标[] = [];

  重建(点: readonly 平面坐标[]): void {
    for (const 桶 of this.单元.values()) 桶.length = 0;
    this.点 = [];
    for (let i = 0; i < 点.length; i++) {
      const 项 = 点[i]!;
      this.点.push(项);
      const 键 = `${Math.floor(项.x / 战术网格参数.单元米)},${Math.floor(项.z / 战术网格参数.单元米)}`;
      let 桶 = this.单元.get(键);
      if (!桶) {
        桶 = [];
        this.单元.set(键, 桶);
      }
      桶.push(i);
    }
  }

  邻域(中心: 平面坐标, 半径: number, 输出: number[] = []): number[] {
    输出.length = 0;
    const 半 = Math.max(0, Number.isFinite(半径) ? 半径 : 0);
    const 格 = Math.ceil(半 / 战术网格参数.单元米);
    const 中x = Math.floor(中心.x / 战术网格参数.单元米);
    const 中z = Math.floor(中心.z / 战术网格参数.单元米);
    const 平方 = 半 * 半;
    for (let dx = -格; dx <= 格; dx++) {
      for (let dz = -格; dz <= 格; dz++) {
        const 桶 = this.单元.get(`${中x + dx},${中z + dz}`);
        if (!桶) continue;
        for (const 序 of 桶) {
          const 点 = this.点[序]!;
          const ex = 点.x - 中心.x;
          const ez = 点.z - 中心.z;
          if (ex * ex + ez * ez <= 平方) 输出.push(序);
        }
      }
    }
    return 输出;
  }
}

export const 决策降频参数 = Object.freeze({ 近距米: 30, 中距米: 70, 近距帧: 1, 中距帧: 4, 远距帧: 8 });

export function 决策间隔帧(距离米: number): number {
  const 距 = Math.max(0, 有限数值(距离米, Infinity));
  if (距 <= 决策降频参数.近距米) return 决策降频参数.近距帧;
  if (距 <= 决策降频参数.中距米) return 决策降频参数.中距帧;
  return 决策降频参数.远距帧;
}

export function 本帧应决策(序号: number, 帧号: number, 距离米: number): boolean {
  const 间 = 决策间隔帧(距离米);
  const 序 = Math.floor(有限数值(序号, 0));
  const 帧 = Math.floor(有限数值(帧号, 0));
  return 间 <= 1 || 帧 % 间 === 序 % 间;
}

export class 战术决策池 {
  private readonly 池: 战术决策[] = [];

  取(序号: number): 战术决策 {
    const 序 = Math.max(0, Math.floor(有限数值(序号, 0)));
    let 槽 = this.池[序];
    if (!槽) {
      槽 = 新建战术决策();
      this.池[序] = 槽;
    }
    return 槽;
  }

  重置(): void {
    this.池.length = 0;
  }
}

export type 战术单位 = {
  id: string;
  难度: 交战难度;
  状态: 战术状态;
  已求援: boolean;
  已交火: boolean;
  决策: 战术决策;
};

export function 新建战术单位(id: string, 难度: 交战难度 = '普通'): 战术单位 {
  return { id, 难度, 状态: '待机', 已求援: false, 已交火: false, 决策: 新建战术决策() };
}

function 组装感知(单位: 战术单位, 感知: Partial<战术感知>): 战术感知 {
  return {
    单位id: 单位.id,
    位置: { x: 0, z: 0 },
    玩家位置: { x: 0, z: 0 },
    玩家朝向: 0,
    玩家可见: false,
    距离米: 0,
    血量比例: 1,
    士气: 士气值(感知.同伴连续死亡数 ?? 0),
    弹药比例: 1,
    ...感知,
    难度: 感知.难度 ?? 单位.难度,
    已求援: 单位.已求援,
    已交火: 单位.已交火 || 单位.状态 === '交火'
  };
}

export function 推进战术状态(单位: 战术单位, 感知: Partial<战术感知>, 帧号: number, 决策: 战术决策 = 新建战术决策()): 战术单位 {
  const 索引 = Math.round(单位种子(单位.id) * 100000);
  if (!本帧应决策(索引, 帧号, 有限数值(感知?.距离米, Infinity))) return 单位;
  决策战术(单位.状态, 组装感知(单位, 感知), 决策);
  return {
    ...单位,
    状态: 决策.状态,
    已求援: 单位.已求援 || 决策.呼叫增援,
    已交火: 单位.已交火 || 决策.状态 === '交火' || 决策.开火,
    决策
  };
}

export function 推进战术单位(单位: 战术单位, 感知: Partial<战术感知>, 帧号: number, 池?: 战术决策池): 战术决策 {
  const 索引 = Math.round(单位种子(单位.id) * 100000);
  if (!本帧应决策(索引, 帧号, 有限数值(感知?.距离米, Infinity))) return 单位.决策;
  const 槽 = 池?.取(索引) ?? 单位.决策;
  const 下一 = 推进战术状态(单位, 感知, 帧号, 槽);
  单位.状态 = 下一.状态;
  单位.已求援 = 下一.已求援;
  单位.已交火 = 下一.已交火;
  单位.决策 = 下一.决策;
  return 下一.决策;
}
