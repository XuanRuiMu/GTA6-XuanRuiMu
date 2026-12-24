import { 街面叙事参数 } from './街面叙事参数.js';
import { 概念车锚点 } from './载具锚点.js';

export type 司机阶段 = '走向' | '理论' | '回车' | '离车';

export interface 下车判定输入 {
  拦路秒: number;
  车速: number;
  警戒级别: string;
  玩家前方米: number;
  已下车: boolean;
  距上次下车秒: number;
  在场司机数: number;
}

export function 推进拦路秒(旧值: number, 拦路: boolean, dt: number): number {
  const 秒 = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
  const 旧 = Number.isFinite(旧值) && 旧值 > 0 ? 旧值 : 0;
  return 拦路 ? 旧 + 秒 : Math.max(0, 旧 - 秒 * 2);
}

export function 应下车(输入: 下车判定输入): boolean {
  if (输入.已下车) return false;
  const 级别 = 输入.警戒级别;
  if (级别 !== '刹停' && 级别 !== '刹不住') return false;
  if (级别 === '刹停' && !(输入.车速 <= 街面叙事参数.停车速度阈值)) return false;
  if (!(输入.玩家前方米 > 0 && 输入.玩家前方米 < 街面叙事参数.最远理论距离米)) return false;
  if (!(输入.拦路秒 >= 街面叙事参数.下车秒)) return false;
  if (输入.距上次下车秒 < 街面叙事参数.再下车冷却秒) return false;
  return 输入.在场司机数 < 街面叙事参数.司机上限;
}

export interface 行走结论 {
  x: number;
  z: number;
  朝向: number;
  到达: boolean;
}

export function 推进行走(当前位置: { x: number; z: number }, 目标: { x: number; z: number }, dt: number): 行走结论 {
  const 朝向 = Math.atan2(目标.x - 当前位置.x, 目标.z - 当前位置.z);
  const 距离 = Math.hypot(目标.x - 当前位置.x, 目标.z - 当前位置.z);
  const 秒 = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
  if (!Number.isFinite(距离) || 距离 <= 0.3) return { x: 当前位置.x, z: 当前位置.z, 朝向, 到达: true };
  const 步 = Math.min(距离, 街面叙事参数.步行速度米每秒 * 秒);
  return { x: 当前位置.x + (目标.x - 当前位置.x) / 距离 * 步, z: 当前位置.z + (目标.z - 当前位置.z) / 距离 * 步, 朝向, 到达: 距离 - 步 <= 0.3 };
}

export function 理论站位(玩家: { x: number; z: number }, 车门: { x: number; z: number }): { x: number; z: number } {
  const 到玩家X = 玩家.x - 车门.x;
  const 到玩家Z = 玩家.z - 车门.z;
  const 距离 = Math.hypot(到玩家X, 到玩家Z);
  if (!(距离 > 0.2)) return { x: 车门.x, z: 车门.z };
  return {
    x: 玩家.x - 到玩家X / 距离 * 街面叙事参数.站位距玩家米,
    z: 玩家.z - 到玩家Z / 距离 * 街面叙事参数.站位距玩家米
  };
}

export function 上车位(载具: { x: number; z: number; yaw: number }): { x: number; z: number } {
  const 前 = Math.sin(载具.yaw), 右 = Math.cos(载具.yaw);
  return {
    x: 载具.x + 右 * 概念车锚点.门外.侧移米 + 前 * 概念车锚点.门外.前后米,
    z: 载具.z - 前 * 概念车锚点.门外.侧移米 + 右 * 概念车锚点.门外.前后米
  };
}

export function 离车位(车门: { x: number; z: number }, 载具: { yaw: number }): { x: number; z: number } {
  return {
    x: 车门.x + Math.cos(载具.yaw) * 街面叙事参数.下车后离车米,
    z: 车门.z - Math.sin(载具.yaw) * 街面叙事参数.下车后离车米
  };
}

export type 报案方式 = '打电话' | '走向警察';

export interface 目击判定输入 {
  目击者: { x: number; z: number; 朝向: number };
  事件: { x: number; z: number };
  遮挡: boolean;
  距离上限米?: number;
  视野半角弧度?: number;
}

function 有限数(值: unknown, 兜底: number): number {
  return typeof 值 === 'number' && Number.isFinite(值) ? 值 : 兜底;
}

export function 可目击(输入: 目击判定输入): boolean {
  if (!输入?.目击者 || !输入.事件) return false;
  if (输入.遮挡) return false;
  const dx = 有限数(输入.事件.x, NaN) - 有限数(输入.目击者.x, NaN);
  const dz = 有限数(输入.事件.z, NaN) - 有限数(输入.目击者.z, NaN);
  const 距离 = Math.hypot(dx, dz);
  if (!Number.isFinite(距离) || 距离 > 有限数(输入.距离上限米, 街面叙事参数.目击半径米)) return false;
  if (距离 <= 0.4) return true;
  const 朝向 = 有限数(输入.目击者.朝向, 0);
  const 夹角 = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - 朝向), Math.cos(Math.atan2(dx, dz) - 朝向)));
  return 夹角 <= 有限数(输入.视野半角弧度, 街面叙事参数.目击视野半角弧度);
}

export function 报案时长毫秒(抽样: () => number): number {
  const 值 = typeof 抽样 === 'function' ? 抽样() : 0;
  const 随机 = Number.isFinite(值) ? Math.max(0, Math.min(0.999999, 值)) : 0;
  const 跨度 = Math.max(0, 街面叙事参数.报案最长毫秒 - 街面叙事参数.报案最短毫秒 - 1);
  return Math.min(街面叙事参数.报案最长毫秒, 街面叙事参数.报案最短毫秒 + Math.floor(随机 * (跨度 + 1)));
}

export function 选择报案者<T extends { x: number; z: number; 距离米?: number }>(
  事件: { x: number; z: number },
  候选: readonly T[],
  上限: number = 街面叙事参数.同时报案上限
): T[] {
  const 名额 = Math.max(0, Math.min(街面叙事参数.同时报案上限, Math.floor(有限数(上限, 街面叙事参数.同时报案上限))));
  if (名额 <= 0 || !输入有点(事件)) return [];
  const 有序 = 候选
    .filter(项 => 输入有点(项))
    .map(项 => ({ 项, 距离米: Math.hypot(项.x - 事件.x, 项.z - 事件.z) }))
    .sort((甲, 乙) => 甲.距离米 - 乙.距离米);
  return 有序.slice(0, 名额).map(项 => 项.项);
}

function 输入有点(点: { x: number; z: number } | null | undefined): 点 is { x: number; z: number } {
  return Boolean(点) && Number.isFinite(点!.x) && Number.isFinite(点!.z);
}

export function 报案方式(距最近警察米: number | null): 报案方式 {
  if (typeof 距最近警察米 === 'number' && Number.isFinite(距最近警察米) && 距最近警察米 <= 街面叙事参数.报案求警半径米) return '走向警察';
  return '打电话';
}
