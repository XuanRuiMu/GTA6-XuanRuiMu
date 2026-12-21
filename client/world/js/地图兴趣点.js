import { 玩法定义表 } from '../../../shared/domain/玩法领域.js';
import { 收藏注册表 } from '../../../shared/domain/收藏领域.js';
import { 发现注册表 } from '../../../shared/domain/潜水领域.js';
import { 任务定义表 } from '../../../shared/domain/任务领域.js';
import { 商店表 } from '../../../shared/domain/商店实体.js';
import { 室内场所表, 室内场所序列 } from '../../../shared/domain/室内场所.js';
import { 地图类别定义, 场所类别, 兴趣点可见 } from './地图筛选.js';

const 有限 = 值 => Number.isFinite(Number(值));

function 建点(类别, id, x, z, 名称键) {
  return Object.freeze({ 类别, id, x: Number(x), z: Number(z), 名称键: typeof 名称键 === 'string' ? 名称键 : '' });
}

function 场所兴趣点() {
  const 结果 = [];
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    if (!场所 || !有限(场所.门?.x) || !有限(场所.门?.z)) continue;
    结果.push(建点(场所类别(场所.用途), 场所.id, 场所.门.x, 场所.门.z, 场所.名称键));
  }
  return 结果;
}

function 玩法兴趣点() {
  const 结果 = [];
  for (const 玩法 of Object.values(玩法定义表)) {
    for (const 场地 of 玩法.场地) {
      if (!有限(场地.x) || !有限(场地.z)) continue;
      结果.push(建点('玩法', 场地.id, 场地.x, 场地.z, 场地.titleKey));
    }
  }
  return 结果;
}

function 收藏兴趣点() {
  return 收藏注册表.filter(条目 => 有限(条目.x) && 有限(条目.z)).map(条目 => 建点('收藏', 条目.id, 条目.x, 条目.z, 条目.titleKey));
}

function 发现兴趣点() {
  return 发现注册表.filter(点 => 有限(点.x) && 有限(点.z)).map(点 => 建点('发现', 点.id, 点.x, 点.z, ''));
}

function 任务目标坐标(目标) {
  if (有限(目标?.x) && 有限(目标?.z)) return { x: Number(目标.x), z: Number(目标.z) };
  if (目标?.type === '抢劫' && typeof 目标.shopId === 'string') {
    const 店 = 商店表[目标.shopId];
    if (店 && 有限(店.x) && 有限(店.z)) return { x: 店.x, z: 店.z };
  }
  return null;
}

function 任务兴趣点() {
  const 结果 = [];
  for (const 任务 of Object.values(任务定义表)) {
    const 已见 = new Set();
    for (const 目标 of 任务.objectives) {
      const 坐标 = 任务目标坐标(目标);
      if (!坐标) continue;
      const 键 = `${Math.round(坐标.x)}|${Math.round(坐标.z)}`;
      if (已见.has(键)) continue;
      已见.add(键);
      结果.push(建点('任务', 任务.id, 坐标.x, 坐标.z, 任务.titleKey));
    }
  }
  return 结果;
}

let 缓存 = null;

export function 地图兴趣点列表() {
  if (缓存) return 缓存;
  缓存 = Object.freeze([...场所兴趣点(), ...玩法兴趣点(), ...收藏兴趣点(), ...发现兴趣点(), ...任务兴趣点()]);
  return 缓存;
}

export function 可见兴趣点列表(状态) {
  return 地图兴趣点列表().filter(点 => 兴趣点可见(状态, 点.类别));
}

export function 类别兴趣点计数() {
  const 计数 = {};
  for (const 类别 of 地图类别定义) 计数[类别.编号] = 0;
  for (const 点 of 地图兴趣点列表()) 计数[点.类别] = (计数[点.类别] || 0) + 1;
  return 计数;
}

export function 已收集收藏集合(列表) {
  const 集 = new Set();
  if (Array.isArray(列表)) for (const 编号 of 列表) if (typeof 编号 === 'string' && 编号.length > 0) 集.add(编号);
  return 集;
}

export function 兴趣点已收集(点, 已收集) {
  if (!点 || 点.类别 !== '收藏') return false;
  return 已收集 instanceof Set ? 已收集.has(点.id) : false;
}
