export type 球位类型 = '发球台' | '球道' | '长草' | '沙坑' | '果岭' | '水域' | '界外';
export type 杆种 = '木杆' | '铁杆' | '挖起杆' | '推杆';
export type 高尔夫玩法 = '迷你高尔夫' | '传统高尔夫';
export type 高尔夫状态 = '进行中' | '已结束';
export type 高尔夫结束原因 = '完成' | '全部退出' | '会话超时';
export type 高尔夫胜负 = '进行中' | '我方胜' | '我方负' | '平局';
export type 上限模式 = '固定杆数' | '标准杆加';

export interface 坐标点 {
  x: number;
  z: number;
}

export interface 高尔夫参数 {
  最大初速: number;
  球道摩擦: number;
  地形系数: Readonly<Record<球位类型, number>>;
  杆种系数: Readonly<Record<杆种, number>>;
  长草偏差: number;
  沙坑偏差: number;
  墙恢复: number;
  洞判定半径: number;
  洞速上限: number;
  擦洞半径: number;
  停球速度: number;
  风系数: number;
  最大风力: number;
  风阻系数: number;
  单杆秒上限: number;
  单杆步数上限: number;
}

export interface 球洞区域 {
  类型: 球位类型;
  点: 坐标点[];
}

export interface 墙体 {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

export interface 球洞定义 {
  id: string;
  序号: number;
  标准杆: number;
  发球点: 坐标点;
  洞位: 坐标点;
  果岭半径: number;
  区域: 球洞区域[];
  墙体: 墙体[];
  洞长: number;
  模板: string;
  来源: string;
}

export interface 球场定义 {
  id: string;
  玩法id: 高尔夫玩法;
  洞: 球洞定义[];
  标准杆合计: number;
  每洞杆数上限: number;
  上限模式: 上限模式;
  上限值: number;
  封顶加杆: number;
  参数: 高尔夫参数;
  来源: string;
}

export interface 高尔夫参赛者 {
  玩家id: string;
  球: 坐标点;
  总杆数: number;
  本洞杆数: number;
  已进洞: boolean;
  已完成本洞: boolean;
  已退出: boolean;
  每洞杆数: number[];
}

export interface 高尔夫局面 {
  球场id: string;
  洞序: number;
  参赛者: 高尔夫参赛者[];
  当前: number;
  开始毫秒: number;
  状态: 高尔夫状态;
  种子: number;
  击球序号: number;
  结束原因: 高尔夫结束原因 | null;
}

export interface 高尔夫击球结果 {
  玩家id: string;
  洞序: number;
  停球: 坐标点;
  球位: 球位类型;
  进洞: boolean;
  擦洞: boolean;
  罚杆: number;
  杆数: number;
  总杆数: number;
  下一手: number;
  本洞结束: boolean;
  整局结束: boolean;
  胜负: 高尔夫胜负;
  胜者: string | null;
  击球序号: number;
  杆种: 杆种;
}

export interface 高尔夫风 {
  风向弧度: number;
  风力: number;
  向量: 坐标点;
}

export interface 高尔夫快照 {
  球场id: string;
  洞序号: number;
  洞数: number;
  标准杆: number;
  总杆数: number;
  本洞杆数: number;
  剩余杆数: number;
  球: 坐标点;
  洞位: 坐标点;
  球位: 球位类型;
  已进洞: boolean;
  已退出: boolean;
  轮到: boolean;
  对手: Array<{ 玩家id: string; 总杆数: number; 本洞杆数: number; 已进洞: boolean; 已退出: boolean }>;
  杆差: number;
  风向弧度: number;
  风力: number;
  状态: 高尔夫状态;
  胜负: 高尔夫胜负;
  击球序号: number;
}

export type 高尔夫推进事件 = { 类型: '会话超时'; 结束原因: '会话超时' };

export const 高尔夫加入窗口毫秒 = 60_000;
export const 高尔夫会话毫秒 = 45 * 60 * 1000;
export const 高尔夫球半径 = 0.05;

export const 迷你高尔夫参数: 高尔夫参数 = Object.freeze({
  最大初速: 8,
  球道摩擦: 2.2,
  地形系数: Object.freeze({ 发球台: 1, 球道: 1, 长草: 0.65, 沙坑: 0.5, 果岭: 1, 水域: 0, 界外: 0 }),
  杆种系数: Object.freeze({ 木杆: 1, 铁杆: 0.85, 挖起杆: 0.65, 推杆: 0.25 }),
  长草偏差: (4 * Math.PI) / 180,
  沙坑偏差: (6 * Math.PI) / 180,
  墙恢复: 0.75,
  洞判定半径: 0.06,
  洞速上限: 1.6,
  擦洞半径: 0.09,
  停球速度: 0.05,
  风系数: 1,
  最大风力: 3,
  风阻系数: 0.08,
  单杆秒上限: 60,
  单杆步数上限: 20000
});

export const 传统高尔夫参数: 高尔夫参数 = Object.freeze({
  最大初速: 26,
  球道摩擦: 3.4,
  地形系数: Object.freeze({ 发球台: 1, 球道: 1, 长草: 0.65, 沙坑: 0.5, 果岭: 1, 水域: 0, 界外: 0 }),
  杆种系数: Object.freeze({ 木杆: 1, 铁杆: 0.85, 挖起杆: 0.65, 推杆: 0.25 }),
  长草偏差: (4 * Math.PI) / 180,
  沙坑偏差: (6 * Math.PI) / 180,
  墙恢复: 0,
  洞判定半径: 0.06,
  洞速上限: 1.6,
  擦洞半径: 0.09,
  停球速度: 0.05,
  风系数: 1,
  最大风力: 8,
  风阻系数: 0.12,
  单杆秒上限: 60,
  单杆步数上限: 20000
});

const 杆种列表: readonly 杆种[] = Object.freeze(['木杆', '铁杆', '挖起杆', '推杆']);
const 球位优先顺序: readonly 球位类型[] = Object.freeze(['水域', '沙坑', '果岭', '发球台', '球道', '长草']);

interface 球场规格 {
  id: string;
  玩法id: 高尔夫玩法;
  标准杆列表: readonly number[];
  上限模式: 上限模式;
  上限值: number;
  封顶加杆: number;
  来源: string;
}

function 重复标准杆(杆: number, 次数: number): readonly number[] {
  return Object.freeze(Array.from({ length: 次数 }, () => 杆));
}

const 国王鳄标准杆 = Object.freeze([...重复标准杆(2, 12), ...重复标准杆(3, 6)]);
const 边疆标准杆 = Object.freeze([...重复标准杆(2, 11), ...重复标准杆(3, 7)]);
const 恐龙标准杆 = Object.freeze([...重复标准杆(2, 12), ...重复标准杆(3, 6)]);
const 叶链标准杆 = Object.freeze([...重复标准杆(3, 2), ...重复标准杆(4, 6), ...重复标准杆(5, 1)]);
const 海尔山标准杆 = Object.freeze([...重复标准杆(3, 4), ...重复标准杆(4, 12), ...重复标准杆(5, 2)]);

const 球场规格表: Readonly<Record<string, 球场规格>> = Object.freeze({
  国王鳄: { id: '国王鳄', 玩法id: '迷你高尔夫', 标准杆列表: 国王鳄标准杆, 上限模式: '固定杆数', 上限值: 6, 封顶加杆: 3, 来源: '一手来源：18 洞 Par 42；par 分布为可玩参数' },
  边疆: { id: '边疆', 玩法id: '迷你高尔夫', 标准杆列表: 边疆标准杆, 上限模式: '固定杆数', 上限值: 6, 封顶加杆: 3, 来源: '一手来源：18 洞 Par 43；par 分布为可玩参数' },
  恐龙: { id: '恐龙', 玩法id: '迷你高尔夫', 标准杆列表: 恐龙标准杆, 上限模式: '固定杆数', 上限值: 6, 封顶加杆: 3, 来源: '洞数与免费有来源；Par 42 为可玩参数' },
  叶链: { id: '叶链', 玩法id: '传统高尔夫', 标准杆列表: 叶链标准杆, 上限模式: '标准杆加', 上限值: 4, 封顶加杆: 4, 来源: '9 洞有来源；Par 35 为可玩参数' },
  海尔山: { id: '海尔山', 玩法id: '传统高尔夫', 标准杆列表: 海尔山标准杆, 上限模式: '标准杆加', 上限值: 4, 封顶加杆: 4, 来源: '一手来源：18 洞 Par 70' }
});

function 字符串种子(文本: string): number {
  let 值 = 2166136261;
  for (let i = 0; i < 文本.length; i++) {
    值 ^= 文本.charCodeAt(i);
    值 = Math.imul(值, 16777619);
  }
  return 值 >>> 0;
}

function 建抽样器(种子: number): () => number {
  let 状态 = 种子 >>> 0;
  return () => {
    状态 = (状态 + 0x6d2b79f5) >>> 0;
    let 值 = 状态;
    值 = Math.imul(值 ^ (值 >>> 15), 值 | 1);
    值 ^= 值 + Math.imul(值 ^ (值 >>> 7), 值 | 61);
    return ((值 ^ (值 >>> 14)) >>> 0) / 4294967296;
  };
}

function 混合种子(文本: string, 序号: number, 尝试: number): number {
  return (字符串种子(文本) ^ Math.imul(序号 + 1, 0x9e3779b9) ^ Math.imul(尝试 + 1, 0x85ebca6b)) >>> 0;
}

function 建种子抽样器(种子: number, 序号: number): () => number {
  return 建抽样器((种子 ^ Math.imul(序号, 0x9e3779b9)) >>> 0);
}

function 夹取(值: number, 最小: number, 最大: number): number {
  if (!Number.isFinite(值)) return 最小;
  return Math.min(最大, Math.max(最小, 值));
}

function 洗牌(数组: number[], 随机: () => number): number[] {
  for (let i = 数组.length - 1; i > 0; i--) {
    const j = Math.floor(随机() * (i + 1));
    const 临时 = 数组[i];
    数组[i] = 数组[j];
    数组[j] = 临时;
  }
  return 数组;
}

function 矩形多边形(x1: number, z1: number, x2: number, z2: number): 坐标点[] {
  return [
    { x: x1, z: z1 },
    { x: x2, z: z1 },
    { x: x2, z: z2 },
    { x: x1, z: z2 }
  ];
}

function 圆多边形(中心x: number, 中心z: number, 半径: number, 段数: number): 坐标点[] {
  const 点: 坐标点[] = [];
  for (let i = 0; i < 段数; i++) {
    const 角 = (i / 段数) * Math.PI * 2;
    点.push({ x: 中心x + Math.cos(角) * 半径, z: 中心z + Math.sin(角) * 半径 });
  }
  return 点;
}

function 圆墙体(中心x: number, 中心z: number, 半径: number, 段数: number): 墙体[] {
  const 点 = 圆多边形(中心x, 中心z, 半径, 段数);
  const 墙: 墙体[] = [];
  for (let i = 0; i < 点.length; i++) {
    const 甲 = 点[i];
    const 乙 = 点[(i + 1) % 点.length];
    墙.push({ x1: 甲.x, z1: 甲.z, x2: 乙.x, z2: 乙.z });
  }
  return 墙;
}

function 线段矩形(甲: 坐标点, 乙: 坐标点, 宽: number): 坐标点[] {
  const dx = 乙.x - 甲.x;
  const dz = 乙.z - 甲.z;
  const 长 = Math.hypot(dx, dz);
  if (长 <= 0) return [];
  const 法x = -dz / 长;
  const 法z = dx / 长;
  const 半 = 宽 / 2;
  return [
    { x: 甲.x + 法x * 半, z: 甲.z + 法z * 半 },
    { x: 乙.x + 法x * 半, z: 乙.z + 法z * 半 },
    { x: 乙.x - 法x * 半, z: 乙.z - 法z * 半 },
    { x: 甲.x - 法x * 半, z: 甲.z - 法z * 半 }
  ];
}

function 点在多边形内(x: number, z: number, 点: 坐标点[]): boolean {
  if (点.length < 3) return false;
  let 内 = false;
  for (let i = 0, j = 点.length - 1; i < 点.length; j = i++) {
    const 甲 = 点[i];
    const 乙 = 点[j];
    const 相交 = 甲.z > z !== 乙.z > z && x < ((乙.x - 甲.x) * (z - 甲.z)) / (乙.z - 甲.z) + 甲.x;
    if (相交) 内 = !内;
  }
  return 内;
}

export function 判定球位(洞: 球洞定义, x: number, z: number): 球位类型 {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return '界外';
  for (const 类型 of 球位优先顺序) {
    for (const 区域 of 洞.区域) {
      if (区域.类型 === 类型 && 点在多边形内(x, z, 区域.点)) return 类型;
    }
  }
  return '界外';
}

export function 校验球洞(洞: 球洞定义, 玩法id: 高尔夫玩法): boolean {
  if (!Number.isFinite(洞.洞长) || 洞.洞长 <= 0) return false;
  if (!Number.isFinite(洞.果岭半径) || 洞.果岭半径 <= 0) return false;
  if (!Number.isFinite(洞.发球点.x) || !Number.isFinite(洞.发球点.z)) return false;
  if (!Number.isFinite(洞.洞位.x) || !Number.isFinite(洞.洞位.z)) return false;
  const 发球位 = 判定球位(洞, 洞.发球点.x, 洞.发球点.z);
  const 洞位 = 判定球位(洞, 洞.洞位.x, 洞.洞位.z);
  if (发球位 === '界外' || 发球位 === '水域') return false;
  if (洞位 !== '果岭') return false;
  const 采样数 = Math.max(2, Math.ceil(洞.洞长 / 0.5));
  for (let i = 1; i < 采样数; i++) {
    const 比例 = i / 采样数;
    const x = 洞.发球点.x + (洞.洞位.x - 洞.发球点.x) * 比例;
    const z = 洞.发球点.z + (洞.洞位.z - 洞.发球点.z) * 比例;
    if (判定球位(洞, x, z) === '水域') return false;
  }
  if (玩法id === '迷你高尔夫') {
    if (洞.标准杆 === 2) return 洞.洞长 <= 12;
  if (洞.标准杆 === 3) return 洞.洞长 <= 160;
    return false;
  }
  if (洞.标准杆 === 3) return 洞.洞长 <= 160;
  if (洞.标准杆 === 4) return 洞.洞长 > 160 && 洞.洞长 <= 320;
  if (洞.标准杆 === 5) return 洞.洞长 > 320;
  return false;
}

function 造迷你球洞(球场id: string, 序号: number, 标准杆: number, 尝试: number): 球洞定义 {
  const 随机 = 建抽样器(混合种子(球场id, 序号, 尝试));
  const 长度 = 标准杆 === 2 ? 8 + 随机() * 4 : 13 + 随机() * 7;
  const 宽 = 4.2 + 随机() * 1.2;
  const 发球点 = { x: 1, z: 0 };
  const 果岭半径 = 1.4;
  const 洞位 = { x: 长度 - 果岭半径 - 0.2, z: (随机() * 2 - 1) * (宽 / 2 - 果岭半径 - 0.2) };
  const 模板 = 标准杆 === 2 ? (随机() < 0.5 ? '直道' : '折线') : ['柱阵', '窄门', '回旋'][Math.floor(随机() * 3)];
  const 区域: 球洞区域[] = [
    { 类型: '球道', 点: 矩形多边形(0, -宽 / 2, 长度, 宽 / 2) },
    { 类型: '果岭', 点: 圆多边形(洞位.x, 洞位.z, 果岭半径, 16) },
    { 类型: '发球台', 点: 圆多边形(发球点.x, 发球点.z, 0.8, 12) }
  ];
  const 墙体: 墙体[] = [
    { x1: 0, z1: -宽 / 2, x2: 长度, z2: -宽 / 2 },
    { x1: 0, z1: 宽 / 2, x2: 长度, z2: 宽 / 2 },
    { x1: 0, z1: -宽 / 2, x2: 0, z2: 宽 / 2 },
    { x1: 长度, z1: -宽 / 2, x2: 长度, z2: 宽 / 2 }
  ];
  if (模板 === '折线') {
    墙体.push({ x1: 长度 * 0.5, z1: -宽 / 2, x2: 长度 * 0.5, z2: 宽 * 0.15 });
  } else if (模板 === '窄门') {
    墙体.push({ x1: 长度 * 0.5, z1: -宽 / 2, x2: 长度 * 0.5, z2: -0.6 });
    墙体.push({ x1: 长度 * 0.5, z1: 0.6, x2: 长度 * 0.5, z2: 宽 / 2 });
  } else if (模板 === '回旋') {
    墙体.push({ x1: 长度 * 0.55, z1: -宽 / 2, x2: 长度 * 0.55, z2: 宽 * 0.1 });
    墙体.push({ x1: 长度 * 0.55, z1: 宽 * 0.1, x2: 长度 * 0.45, z2: 宽 * 0.1 });
    墙体.push({ x1: 长度 * 0.45, z1: 宽 * 0.1, x2: 长度 * 0.45, z2: -宽 / 2 });
  } else if (模板 === '柱阵') {
    const 数量 = 2 + Math.floor(随机() * 2);
    for (let i = 0; i < 数量; i++) {
      const 中心x = 长度 * (0.3 + 0.18 * i);
      const 中心z = (随机() * 2 - 1) * (宽 * 0.22);
      const 半径 = 0.35 + 随机() * 0.15;
      墙体.push(...圆墙体(中心x, 中心z, 半径, 8));
    }
  }
  return { id: `${球场id}-${序号 + 1}`, 序号, 标准杆, 发球点, 洞位, 果岭半径, 区域, 墙体, 洞长: 长度, 模板, 来源: '可玩参数' };
}

function 造中心线(长度: number, 模板: string, 随机: () => number): 坐标点[] {
  if (模板 === '直洞' || 模板 === '岛果岭') return [{ x: 0, z: 0 }, { x: 长度, z: 0 }];
  if (模板 === '左狗腿' || 模板 === '右狗腿') {
    const 角 = (0.12 + 随机() * 0.12) * (模板 === '左狗腿' ? 1 : -1);
    const 第一段 = 长度 * 0.55;
    const 第二段 = 长度 * 0.45;
    return [
      { x: 0, z: 0 },
      { x: 第一段, z: 0 },
      { x: 第一段 + 第二段 * Math.cos(角), z: 第二段 * Math.sin(角) }
    ];
  }
  const 角 = 0.1 + 随机() * 0.08;
  const 段 = 长度 / 3;
  const 甲 = { x: 段 * Math.cos(角), z: 段 * Math.sin(角) };
  const 乙 = { x: 甲.x + 段 * Math.cos(-角), z: 甲.z + 段 * Math.sin(-角) };
  const 丙 = { x: 乙.x + 段, z: 乙.z };
  return [{ x: 0, z: 0 }, 甲, 乙, 丙];
}

function 造传统球洞(球场id: string, 序号: number, 标准杆: number, 尝试: number): 球洞定义 {
  const 随机 = 建抽样器(混合种子(球场id, 序号, 尝试));
  const 长度 = 标准杆 === 3 ? 90 + 随机() * 69 : 标准杆 === 4 ? 161 + 随机() * 159 : 321 + 随机() * 159;
  const 宽 = 38 + 随机() * 6;
  const 果岭半径 = 15 + 随机() * 3;
  const 模板 = 标准杆 === 3 ? (随机() < 0.5 ? '直洞' : '岛果岭') : 标准杆 === 4 ? (随机() < 0.5 ? '左狗腿' : '右狗腿') : '双折';
  const 中心线 = 造中心线(长度, 模板, 随机);
  const 发球点 = { x: 2, z: 0 };
  const 洞位 = 中心线[中心线.length - 1];
  const 区域: 球洞区域[] = [];
  for (let i = 0; i < 中心线.length - 1; i++) {
    const 甲 = 中心线[i];
    const 乙 = 中心线[i + 1];
    区域.push({ 类型: '长草', 点: 线段矩形(甲, 乙, 宽) });
    区域.push({ 类型: '球道', 点: 线段矩形(甲, 乙, 宽 * 0.55) });
    if (i > 0) {
      区域.push({ 类型: '长草', 点: 圆多边形(甲.x, 甲.z, 宽 / 2, 16) });
      区域.push({ 类型: '球道', 点: 圆多边形(甲.x, 甲.z, 宽 * 0.275, 16) });
    }
  }
  区域.push({ 类型: '果岭', 点: 圆多边形(洞位.x, 洞位.z, 果岭半径, 24) });
  区域.push({ 类型: '发球台', 点: 圆多边形(发球点.x, 发球点.z, 2, 16) });
  const 沙坑数 = Math.floor(随机() * 3);
  for (let i = 0; i < 沙坑数; i++) {
    const 侧 = i === 0 ? 1 : -1;
    const 中心x = 洞位.x - 果岭半径 - 8 - 随机() * 4;
    const 中心z = 洞位.z + 侧 * (果岭半径 * 0.6 + 随机() * 4);
    const 半径 = 3 + 随机() * 2;
    区域.push({ 类型: '沙坑', 点: 圆多边形(中心x, 中心z, 半径, 12) });
  }
  if (模板 === '直洞' || 模板 === '岛果岭') {
    const 水x = 长度 * (0.45 + 随机() * 0.1);
    const 水z = (随机() < 0.5 ? -1 : 1) * (宽 * 0.32);
    const 水r = 6 + 随机() * 3;
    区域.push({ 类型: '水域', 点: 圆多边形(水x, 水z, 水r, 16) });
  }
  return { id: `${球场id}-${序号 + 1}`, 序号, 标准杆, 发球点, 洞位, 果岭半径, 区域, 墙体: [], 洞长: 长度, 模板, 来源: '可玩参数' };
}

const 球场缓存 = new Map<string, 球场定义>();

export function 建球场(球场id: string): 球场定义 {
  const 已有 = 球场缓存.get(球场id);
  if (已有) return 已有;
  const 规格 = 球场规格表[球场id];
  if (!规格) throw new Error('球场不存在');
  const 参数 = 规格.玩法id === '迷你高尔夫' ? 迷你高尔夫参数 : 传统高尔夫参数;
  const 随机 = 建抽样器(字符串种子(球场id));
  const 标准杆序列 = 洗牌([...规格.标准杆列表], 随机);
  const 球洞列表: 球洞定义[] = [];
  for (let 序号 = 0; 序号 < 标准杆序列.length; 序号++) {
    const 标准杆 = 标准杆序列[序号];
    let 球洞: 球洞定义 | null = null;
    for (let 尝试 = 0; 尝试 < 20; 尝试++) {
      const 候选 = 规格.玩法id === '迷你高尔夫'
        ? 造迷你球洞(球场id, 序号, 标准杆, 尝试)
        : 造传统球洞(球场id, 序号, 标准杆, 尝试);
      if (校验球洞(候选, 规格.玩法id)) {
        球洞 = 候选;
        break;
      }
    }
    if (!球洞) throw new Error('球洞生成失败');
    球洞列表.push(球洞);
  }
  const 球场: 球场定义 = Object.freeze({
    id: 球场id,
    玩法id: 规格.玩法id,
    洞: Object.freeze(球洞列表) as unknown as 球洞定义[],
    标准杆合计: 球洞列表.reduce((和, 球洞) => 和 + 球洞.标准杆, 0),
    每洞杆数上限: 规格.上限模式 === '固定杆数' ? 规格.上限值 : 0,
    上限模式: 规格.上限模式,
    上限值: 规格.上限值,
    封顶加杆: 规格.封顶加杆,
    参数,
    来源: 规格.来源
  });
  球场缓存.set(球场id, 球场);
  return 球场;
}

export function 全部球场(): 球场定义[] {
  return Object.keys(球场规格表).map(球场id => 建球场(球场id));
}

export function 最大击球距离(参数: 高尔夫参数): number {
  return (参数.最大初速 ** 2) / (2 * 参数.球道摩擦);
}

export function 击球距离(球位: 球位类型, 杆种: 杆种, 力度: number, 参数: 高尔夫参数): number {
  const 地形 = 参数.地形系数[球位] ?? 0;
  const 杆 = 参数.杆种系数[杆种] ?? 0;
  if (!Number.isFinite(力度) || 力度 <= 0) return 0;
  return Math.min(1, 力度) * 最大击球距离(参数) * 地形 * 杆;
}

interface 滚动状态 {
  x: number;
  z: number;
  vx: number;
  vz: number;
}

interface 滚动结果 {
  停球: 坐标点;
  球位: 球位类型;
  进洞: boolean;
  擦洞: boolean;
  罚杆: number;
}

function 线段交点(甲x: number, 甲z: number, 乙x: number, 乙z: number, 丙x: number, 丙z: number, 丁x: number, 丁z: number): 坐标点 | null {
  const 方向甲x = 乙x - 甲x;
  const 方向甲z = 乙z - 甲z;
  const 方向乙x = 丁x - 丙x;
  const 方向乙z = 丁z - 丙z;
  const 分母 = 方向甲x * 方向乙z - 方向甲z * 方向乙x;
  if (Math.abs(分母) < 1e-12) return null;
  const 差x = 丙x - 甲x;
  const 差z = 丙z - 甲z;
  const t = (差x * 方向乙z - 差z * 方向乙x) / 分母;
  const u = (差x * 方向甲z - 差z * 方向甲x) / 分母;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: 甲x + 方向甲x * t, z: 甲z + 方向甲z * t };
}

function 处理墙体(洞: 球洞定义, 参数: 高尔夫参数, 上x: number, 上z: number, 状态: 滚动状态): boolean {
  for (const 墙 of 洞.墙体) {
    const 交点 = 线段交点(上x, 上z, 状态.x, 状态.z, 墙.x1, 墙.z1, 墙.x2, 墙.z2);
    if (!交点) continue;
    const 墙dx = 墙.x2 - 墙.x1;
    const 墙dz = 墙.z2 - 墙.z1;
    const 长 = Math.hypot(墙dx, 墙dz);
    if (长 <= 0) continue;
    let 法x = -墙dz / 长;
    let 法z = 墙dx / 长;
    if (法x * (上x - 交点.x) + 法z * (上z - 交点.z) < 0) {
      法x = -法x;
      法z = -法z;
    }
    const 法向 = 状态.vx * 法x + 状态.vz * 法z;
    if (法向 >= 0) continue;
    状态.vx -= 2 * 法向 * 法x;
    状态.vz -= 2 * 法向 * 法z;
    状态.vx *= 参数.墙恢复;
    状态.vz *= 参数.墙恢复;
    状态.x = 交点.x + 法x * 高尔夫球半径;
    状态.z = 交点.z + 法z * 高尔夫球半径;
    return true;
  }
  return false;
}

function 滚动(洞: 球洞定义, 参数: 高尔夫参数, 起点: 坐标点, 角度: number, 初速: number, 风: 坐标点): 滚动结果 {
  const 状态: 滚动状态 = { x: 起点.x, z: 起点.z, vx: Math.cos(角度) * 初速, vz: Math.sin(角度) * 初速 };
  let 最后合法 = { x: 状态.x, z: 状态.z };
  let 进洞 = false;
  let 擦洞 = false;
  let 罚杆 = 0;
  let 时间 = 0;
  let 步数 = 0;
  const dt = 0.01;
  while (步数 < 参数.单杆步数上限 && 时间 < 参数.单杆秒上限) {
    const 速度 = Math.hypot(状态.vx, 状态.vz);
    if (速度 <= 参数.停球速度) break;
    const 上x = 状态.x;
    const 上z = 状态.z;
    状态.x += 状态.vx * dt;
    状态.z += 状态.vz * dt;
    const 距洞 = Math.hypot(状态.x - 洞.洞位.x, 状态.z - 洞.洞位.z);
    if (距洞 <= 参数.洞判定半径 && 速度 <= 参数.洞速上限) {
      进洞 = true;
      break;
    }
    if (距洞 <= 参数.擦洞半径 && 速度 > 参数.洞速上限) {
      擦洞 = true;
      状态.vx *= 0.5;
      状态.vz *= 0.5;
    }
    处理墙体(洞, 参数, 上x, 上z, 状态);
    const 球位 = 判定球位(洞, 状态.x, 状态.z);
    if (球位 === '水域' || 球位 === '界外') {
      罚杆 = 1;
      状态.x = 最后合法.x;
      状态.z = 最后合法.z;
      break;
    }
    最后合法 = { x: 状态.x, z: 状态.z };
    const 系数 = 参数.地形系数[球位];
    const 摩擦 = 系数 > 0 ? 参数.球道摩擦 / 系数 : 参数.球道摩擦;
    const 当前速度 = Math.hypot(状态.vx, 状态.vz);
    const 新速度 = Math.max(0, 当前速度 - 摩擦 * dt);
    if (新速度 <= 0) {
      状态.vx = 0;
      状态.vz = 0;
    } else {
      const 比例 = 新速度 / 当前速度;
      状态.vx *= 比例;
      状态.vz *= 比例;
    }
    状态.vx += 风.x * 参数.风系数 * dt;
    状态.vz += 风.z * 参数.风系数 * dt;
    时间 += dt;
    步数 += 1;
  }
  const 球位 = 判定球位(洞, 状态.x, 状态.z);
  return { 停球: { x: 状态.x, z: 状态.z }, 球位, 进洞, 擦洞, 罚杆 };
}

function 造参赛者(玩家id: string, 发球点: 坐标点): 高尔夫参赛者 {
  return {
    玩家id,
    球: { x: 发球点.x, z: 发球点.z },
    总杆数: 0,
    本洞杆数: 0,
    已进洞: false,
    已完成本洞: false,
    已退出: false,
    每洞杆数: []
  };
}

function 当前洞上限(球场: 球场定义, 洞: 球洞定义): number {
  return 球场.上限模式 === '固定杆数' ? 球场.上限值 : 洞.标准杆 + 球场.上限值;
}

function 玩家总杆数(玩家: 高尔夫参赛者): number {
  return 玩家.总杆数 + (玩家.已完成本洞 ? 0 : 玩家.本洞杆数);
}

function 所有活跃已完成(局面: 高尔夫局面): boolean {
  return 局面.参赛者.every(项 => 项.已退出 || 项.已完成本洞);
}

function 下一个活跃未完成(局面: 高尔夫局面, 起点: number): number {
  const 总数 = 局面.参赛者.length;
  for (let 偏移 = 1; 偏移 <= 总数; 偏移++) {
    const 索引 = (起点 + 偏移) % 总数;
    const 玩家 = 局面.参赛者[索引];
    if (!玩家.已退出 && !玩家.已完成本洞) return 索引;
  }
  return -1;
}

function 进洞推进(局面: 高尔夫局面): void {
  const 球场 = 建球场(局面.球场id);
  if (局面.洞序 + 1 >= 球场.洞.length) {
    局面.状态 = '已结束';
    局面.结束原因 = '完成';
    return;
  }
  局面.洞序 += 1;
  const 洞 = 球场.洞[局面.洞序];
  for (const 玩家 of 局面.参赛者) {
    if (玩家.已退出) continue;
    玩家.本洞杆数 = 0;
    玩家.已进洞 = false;
    玩家.已完成本洞 = false;
    玩家.球 = { x: 洞.发球点.x, z: 洞.发球点.z };
  }
  const 首个 = 局面.参赛者.findIndex(玩家 => !玩家.已退出);
  局面.当前 = 首个 >= 0 ? 首个 : 0;
}

function 计算胜者(局面: 高尔夫局面): string | null {
  if (局面.状态 !== '已结束' || 局面.结束原因 !== '完成') return null;
  const 球场 = 建球场(局面.球场id);
  const 完成者 = 局面.参赛者.filter(玩家 => 玩家.每洞杆数.length === 球场.洞.length);
  if (完成者.length === 0) return null;
  if (完成者.length === 1) return 完成者[0].玩家id;
  const 甲 = 完成者[0];
  const 乙 = 完成者[1];
  if (甲.总杆数 < 乙.总杆数) return 甲.玩家id;
  if (乙.总杆数 < 甲.总杆数) return 乙.玩家id;
  return null;
}

function 玩家胜负(局面: 高尔夫局面, 玩家id: string): 高尔夫胜负 {
  if (局面.状态 !== '已结束') return '进行中';
  const 胜者 = 计算胜者(局面);
  if (胜者 === null) return '平局';
  return 胜者 === 玩家id ? '我方胜' : '我方负';
}

export function 洞内风(局面: 高尔夫局面): 高尔夫风 {
  const 参数 = 建球场(局面.球场id).参数;
  const 随机 = 建种子抽样器(局面.种子 ?? 0, (局面.洞序 + 1) * 7919);
  const 风向弧度 = 随机() * Math.PI * 2;
  const 风力 = 随机() * 参数.最大风力;
  return { 风向弧度, 风力, 向量: { x: Math.cos(风向弧度) * 风力 * 参数.风阻系数, z: Math.sin(风向弧度) * 风力 * 参数.风阻系数 } };
}

export function 建高尔夫局面(球场id: string, 玩家id: string, 现在: number, 种子?: number): 高尔夫局面 {
  const 球场 = 建球场(球场id);
  const 洞 = 球场.洞[0];
  const 有效现在 = Number.isFinite(现在) ? 现在 : 0;
  const 默认种子 = (字符串种子(球场id) ^ 字符串种子(玩家id) ^ Math.floor(有效现在)) >>> 0;
  const 有效种子 = 种子 !== undefined && Number.isFinite(种子) ? 种子 >>> 0 : 默认种子;
  return {
    球场id,
    洞序: 0,
    参赛者: [造参赛者(玩家id, 洞.发球点)],
    当前: 0,
    开始毫秒: 有效现在,
    状态: '进行中',
    种子: 有效种子,
    击球序号: 0,
    结束原因: null
  };
}

export function 加入高尔夫(局面: 高尔夫局面, 玩家id: string, 现在: number): boolean {
  if (局面.状态 !== '进行中') return false;
  if (局面.参赛者.length >= 2) return false;
  if (局面.参赛者.some(项 => 项.玩家id === 玩家id)) return false;
  if (!Number.isFinite(现在)) return false;
  if (现在 - 局面.开始毫秒 > 高尔夫加入窗口毫秒) return false;
  if (局面.洞序 !== 0) return false;
  const 已有 = 局面.参赛者[0];
  if (已有 && 已有.已完成本洞) return false;
  const 球场 = 建球场(局面.球场id);
  局面.参赛者.push(造参赛者(玩家id, 球场.洞[0].发球点));
  return true;
}

export function 当前可击球(局面: 高尔夫局面, 玩家id: string): boolean {
  if (局面.状态 !== '进行中') return false;
  const 索引 = 局面.参赛者.findIndex(项 => 项.玩家id === 玩家id);
  if (索引 < 0 || 索引 !== 局面.当前) return false;
  const 玩家 = 局面.参赛者[索引];
  if (玩家.已退出 || 玩家.已进洞 || 玩家.已完成本洞) return false;
  const 球场 = 建球场(局面.球场id);
  const 洞 = 球场.洞[局面.洞序];
  return 玩家.本洞杆数 < 当前洞上限(球场, 洞);
}

export function 放置高尔夫球(局面: 高尔夫局面, 玩家id: string, x: number, z: number): boolean {
  if (局面.状态 !== '进行中') return false;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  const 索引 = 局面.参赛者.findIndex(项 => 项.玩家id === 玩家id);
  if (索引 < 0) return false;
  const 玩家 = 局面.参赛者[索引];
  if (玩家.已退出 || 玩家.已完成本洞) return false;
  const 球场 = 建球场(局面.球场id);
  const 洞 = 球场.洞[局面.洞序];
  const 球位 = 判定球位(洞, x, z);
  if (球位 === '水域' || 球位 === '界外') return false;
  玩家.球 = { x, z };
  return true;
}

export function 高尔夫击球(
  局面: 高尔夫局面,
  玩家id: string,
  角度: number,
  力度: number,
  杆种: 杆种,
  抽样?: () => number,
  风?: 坐标点
): 高尔夫击球结果 | null {
  if (!Number.isFinite(角度) || !Number.isFinite(力度)) return null;
  if (力度 <= 0 || 力度 > 1) return null;
  if (!杆种列表.includes(杆种)) return null;
  if (风 !== undefined && (!Number.isFinite(风.x) || !Number.isFinite(风.z))) return null;
  if (!当前可击球(局面, 玩家id)) return null;
  const 球场 = 建球场(局面.球场id);
  const 洞 = 球场.洞[局面.洞序];
  const 索引 = 局面.参赛者.findIndex(项 => 项.玩家id === 玩家id);
  if (索引 < 0) return null;
  const 玩家 = 局面.参赛者[索引];
  const 球位 = 判定球位(洞, 玩家.球.x, 玩家.球.z);
  if (球位 === '水域' || 球位 === '界外') return null;
  const 参数 = 球场.参数;
  const 偏差 = 球位 === '长草' ? 参数.长草偏差 : 球位 === '沙坑' ? 参数.沙坑偏差 : 0;
  const 取随机 = 抽样 ?? 建种子抽样器(局面.种子, 局面.击球序号 + 1);
  const 随机值 = 偏差 > 0 ? 夹取(取随机(), 0, 0.999999) : 0.5;
  const 实际角度 = 角度 + (随机值 * 2 - 1) * 偏差;
  const 初速 = 参数.最大初速 * Math.sqrt(力度 * 参数.杆种系数[杆种]);
  const 风向量 = 风 ?? { x: 0, z: 0 };
  const 滚动结果 = 滚动(洞, 参数, 玩家.球, 实际角度, 初速, 风向量);
  const 原洞序 = 局面.洞序;
  局面.击球序号 += 1;
  玩家.本洞杆数 += 1;
  if (滚动结果.罚杆 > 0) 玩家.本洞杆数 += 滚动结果.罚杆;
  玩家.球 = 滚动结果.进洞 ? { x: 洞.洞位.x, z: 洞.洞位.z } : { x: 滚动结果.停球.x, z: 滚动结果.停球.z };
  const 上限 = 当前洞上限(球场, 洞);
  let 完成本洞 = false;
  let 记录杆数 = 玩家.本洞杆数;
  if (滚动结果.进洞) {
    完成本洞 = true;
  } else if (玩家.本洞杆数 >= 上限) {
    完成本洞 = true;
    记录杆数 = 洞.标准杆 + 球场.封顶加杆;
    玩家.本洞杆数 = 记录杆数;
  }
  if (完成本洞) {
    玩家.每洞杆数.push(记录杆数);
    玩家.总杆数 += 记录杆数;
    玩家.已进洞 = 滚动结果.进洞;
    玩家.已完成本洞 = true;
  }
  const 总杆数 = 玩家总杆数(玩家);
  let 本洞结束 = false;
  if (所有活跃已完成(局面)) {
    进洞推进(局面);
    本洞结束 = true;
  } else {
    const 下一个 = 下一个活跃未完成(局面, 索引);
    局面.当前 = 下一个 >= 0 ? 下一个 : 索引;
  }
  const 整局结束 = 局面.状态 === '已结束';
  const 胜者 = 整局结束 ? 计算胜者(局面) : null;
  const 胜负: 高尔夫胜负 = !整局结束 ? '进行中' : 胜者 === null ? '平局' : 胜者 === 玩家id ? '我方胜' : '我方负';
  return {
    玩家id,
    洞序: 原洞序,
    停球: 滚动结果.进洞 ? { x: 洞.洞位.x, z: 洞.洞位.z } : { x: 滚动结果.停球.x, z: 滚动结果.停球.z },
    球位: 滚动结果.进洞 ? '果岭' : 滚动结果.球位,
    进洞: 滚动结果.进洞,
    擦洞: 滚动结果.擦洞,
    罚杆: 滚动结果.罚杆,
    杆数: 记录杆数,
    总杆数,
    下一手: 整局结束 ? -1 : 局面.当前,
    本洞结束,
    整局结束,
    胜负,
    胜者,
    击球序号: 局面.击球序号,
    杆种
  };
}

export function 跳过当前(局面: 高尔夫局面): boolean {
  if (局面.状态 !== '进行中') return false;
  const 当前 = 局面.参赛者[局面.当前];
  if (!当前 || 当前.已退出 || 当前.已完成本洞) return false;
  const 下一个 = 下一个活跃未完成(局面, 局面.当前);
  if (下一个 < 0 || 下一个 === 局面.当前) return false;
  局面.当前 = 下一个;
  return true;
}

export function 退出高尔夫(局面: 高尔夫局面, 玩家id: string): boolean {
  if (局面.状态 !== '进行中') return false;
  const 索引 = 局面.参赛者.findIndex(项 => 项.玩家id === 玩家id);
  if (索引 < 0) return false;
  const 玩家 = 局面.参赛者[索引];
  if (玩家.已退出) return false;
  玩家.已退出 = true;
  if (局面.参赛者.every(项 => 项.已退出)) {
    局面.状态 = '已结束';
    局面.结束原因 = '全部退出';
    return true;
  }
  if (局面.当前 === 索引) {
    if (所有活跃已完成(局面)) {
      进洞推进(局面);
    } else {
      const 下一个 = 下一个活跃未完成(局面, 索引);
      局面.当前 = 下一个 >= 0 ? 下一个 : 索引;
    }
  } else if (所有活跃已完成(局面)) {
    进洞推进(局面);
  }
  return true;
}

export function 推进高尔夫(局面: 高尔夫局面, 现在: number): 高尔夫推进事件 | null {
  if (局面.状态 !== '进行中') return null;
  if (!Number.isFinite(现在)) return null;
  if (现在 - 局面.开始毫秒 < 高尔夫会话毫秒) return null;
  局面.状态 = '已结束';
  局面.结束原因 = '会话超时';
  return { 类型: '会话超时', 结束原因: '会话超时' };
}

export function 高尔夫快照(局面: 高尔夫局面, 玩家id: string): 高尔夫快照 {
  const 球场 = 建球场(局面.球场id);
  const 洞 = 球场.洞[局面.洞序];
  const 索引 = 局面.参赛者.findIndex(项 => 项.玩家id === 玩家id);
  if (索引 < 0) throw new Error('玩家不在局中');
  const 玩家 = 局面.参赛者[索引];
  const 风 = 洞内风(局面);
  const 对手 = 局面.参赛者
    .filter((_, 序号) => 序号 !== 索引)
    .map(项 => ({
      玩家id: 项.玩家id,
      总杆数: 玩家总杆数(项),
      本洞杆数: 项.本洞杆数,
      已进洞: 项.已进洞,
      已退出: 项.已退出
    }));
  return {
    球场id: 局面.球场id,
    洞序号: 局面.洞序 + 1,
    洞数: 球场.洞.length,
    标准杆: 洞.标准杆,
    总杆数: 玩家总杆数(玩家),
    本洞杆数: 玩家.本洞杆数,
    剩余杆数: Math.max(0, 当前洞上限(球场, 洞) - 玩家.本洞杆数),
    球: { x: 玩家.球.x, z: 玩家.球.z },
    洞位: { x: 洞.洞位.x, z: 洞.洞位.z },
    球位: 判定球位(洞, 玩家.球.x, 玩家.球.z),
    已进洞: 玩家.已进洞,
    已退出: 玩家.已退出,
    轮到: 当前可击球(局面, 玩家id),
    对手,
    杆差: 玩家总杆数(玩家) - 球场.标准杆合计,
    风向弧度: 风.风向弧度,
    风力: 风.风力,
    状态: 局面.状态,
    胜负: 玩家胜负(局面, 玩家id),
    击球序号: 局面.击球序号
  };
}

export function 高尔夫结束(局面: 高尔夫局面): '我方胜' | '我方负' | '平局' | null {
  if (局面.状态 !== '已结束') return null;
  const 胜者 = 计算胜者(局面);
  if (胜者 === null) return '平局';
  return 胜者 === 局面.参赛者[0]?.玩家id ? '我方胜' : '我方负';
}

export function 高尔夫胜者(局面: 高尔夫局面): string | null {
  if (局面.状态 !== '已结束') return null;
  return 计算胜者(局面);
}
