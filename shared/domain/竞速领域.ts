import { 解析命名节点 } from './世界路网.js';

export type 竞速状态 = '倒计时' | '进行中' | '已结束';
export type 竞速失败原因 = '超时' | '中止';
export type 竞速成绩档 = '金牌' | '银牌' | '铜牌' | '完赛' | '未完成';
export type 竞速拒绝原因 = '位置跳变' | '超速' | '检查点间隔异常' | '时钟异常' | '位置非法';
export type 竞速违规原因 = '偏离走廊' | '位置跳变' | '超速' | '检查点间隔异常';
export type 竞速开始状态 = '步行' | '驾驶竞速车' | '驾驶其他车';

export interface 竞速坐标 {
  x: number;
  z: number;
}

export interface 路网 {
  大道X: readonly number[];
  街道Z: readonly number[];
}

export interface 赛道检查点 {
  序号: number;
  x: number;
  z: number;
  半径: number;
}

export interface 赛道定义 {
  id: string;
  场地id: string;
  名称: string;
  起点: { x: number; z: number; 半径: number; 朝向: number };
  检查点: 赛道检查点[];
  折线: 竞速坐标[];
  单圈长度: number;
  总圈数: number;
  最少圈毫秒: number;
  最大圈毫秒: number;
  金牌圈毫秒: number;
  走廊容差: number;
  来源: string;
}

export interface 赛道规格 {
  id: string;
  场地id: string;
  名称: string;
  点序: ReadonlyArray<{ 大道: string; 街道: string }>;
  总圈数: number;
  检查点半径: number;
  起点半径: number;
  走廊容差: number;
  最少圈毫秒?: number;
  最大圈毫秒?: number;
  金牌圈毫秒?: number;
  来源: string;
}

export interface 竞速参数 {
  最大速度: number;
  倒计时毫秒: number;
  抢跑距离: number;
  抢跑罚时毫秒: number;
  走廊违规毫秒: number;
  检查点间隔系数: number;
  速度容差: number;
  会话毫秒: number;
  幽灵偏移: number;
  最少圈余量毫秒: number;
  金牌速度: number;
  最大圈毫秒: number;
}

export interface 竞速幽灵 {
  玩家id: string;
  位置: 竞速坐标;
  偏移: number;
}

export interface 竞速局面 {
  赛道id: string;
  圈: number;
  总圈: number;
  检查点: number;
  圈开始毫秒: number;
  上次圈毫秒: number | null;
  最佳圈毫秒: number | null;
  圈速列表: number[];
  违规: boolean;
  违规开始毫秒: number | null;
  倒计时毫秒: number;
  状态: 竞速状态;
  开始毫秒: number;
  上次位置: 竞速坐标;
  上次位置毫秒: number;
  上次检查点毫秒: number;
  完赛毫秒: number | null;
  失败原因: 竞速失败原因 | null;
  抢跑: boolean;
  抢跑罚时毫秒: number;
  幽灵: 竞速幽灵[];
  种子: number;
  校验和: number;
}

export interface 竞速快照 {
  赛道id: string;
  圈: number;
  总圈: number;
  完成圈数: number;
  检查点: number;
  检查点总数: number;
  当前圈毫秒: number;
  上次圈毫秒: number | null;
  最佳圈毫秒: number | null;
  违规: boolean;
  抢跑: boolean;
  倒计时毫秒: number;
  状态: 竞速状态;
  幽灵: Array<{ 玩家id: string; x: number; z: number }>;
  成绩档: 竞速成绩档 | null;
  参赛人数: number;
  名次: number;
  前车差距米: number | null;
  后车差距米: number | null;
}

export interface 竞速结算 {
  赛道id: string;
  完成圈数: number;
  总圈: number;
  完赛: boolean;
  最佳圈毫秒: number | null;
  总毫秒: number;
  成绩档: 竞速成绩档;
  失败原因: 竞速失败原因 | null;
  圈速列表: number[];
  抢跑: boolean;
}

export interface 竞速存档 {
  版本: number;
  赛道id: string;
  局面: 竞速局面;
}

export interface 竞速回放输入 {
  现在: number;
  x: number;
  z: number;
  速度?: number;
}

export interface 竞速回放结果 {
  局面: 竞速局面;
  事件: 竞速推进事件[];
  校验和: number;
  结算: 竞速结算;
}

export interface 竞速开始检查 {
  ok: boolean;
  原因?: '太远' | '未驾驶竞速车' | '已在比赛中';
}

export type 竞速推进事件 =
  | { 类型: '倒计时'; 剩余毫秒: number }
  | { 类型: '开始'; 抢跑: boolean }
  | { 类型: '抢跑'; 罚时毫秒: number }
  | { 类型: '检查点'; 检查点: number; 圈: number }
  | { 类型: '完成一圈'; 圈: number; 圈速毫秒: number; 有效: boolean; 原因: '最少圈' | '最大圈' | '违规' | null }
  | { 类型: '完赛'; 结算: 竞速结算 }
  | { 类型: '违规'; 原因: '偏离走廊' }
  | { 类型: '拒绝'; 原因: 竞速拒绝原因 }
  | { 类型: '超时'; 结算: 竞速结算 };

export const 竞速参数: 竞速参数 = Object.freeze({
  最大速度: 36,
  倒计时毫秒: 3000,
  抢跑距离: 2,
  抢跑罚时毫秒: 3000,
  走廊违规毫秒: 1000,
  检查点间隔系数: 0.98,
  速度容差: 1.1,
  会话毫秒: 20 * 60 * 1000,
  幽灵偏移: 1.5,
  最少圈余量毫秒: 400,
  金牌速度: 28.4,
  最大圈毫秒: 300000
});

export const 赛道规格表: readonly 赛道规格[] = Object.freeze([
  {
    id: '环城',
    场地id: '竞速-环城',
    名称: '环城',
    点序: Object.freeze([
      { 大道: '珊瑚大道', 街道: '群岛北街' },
      { 大道: '海洋大道', 街道: '群岛北街' },
      { 大道: '东岸大道', 街道: '群岛北街' },
      { 大道: '东岸大道', 街道: '礁盘街' },
      { 大道: '东岸大道', 街道: 'Key Lento 街' },
      { 大道: '海洋大道', 街道: 'Key Lento 街' },
      { 大道: '珊瑚大道', 街道: 'Key Lento 街' },
      { 大道: '珊瑚大道', 街道: '礁盘街' },
      { 大道: '海洋大道', 街道: '礁盘街' }
    ]),
    总圈数: 3,
    检查点半径: 15,
    起点半径: 15,
    走廊容差: 25,
    金牌圈毫秒: 240000,
    来源: '世界路网命名节点派生（可玩参数）'
  },
  {
    id: '西岸',
    场地id: '竞速-环城',
    名称: '西岸',
    点序: Object.freeze([
      { 大道: '东岸大道', 街道: '灯塔街' },
      { 大道: '海洋大道', 街道: '灯塔街' },
      { 大道: '海洋大道', 街道: '老城街' },
      { 大道: '珊瑚大道', 街道: '老城街' },
      { 大道: '海滨大道', 街道: '老城街' },
      { 大道: '海滨大道', 街道: '灯塔街' },
      { 大道: '珊瑚大道', 街道: '灯塔街' },
      { 大道: '珊瑚大道', 街道: 'Mile Zero 街' },
      { 大道: '海洋大道', 街道: 'Mile Zero 街' },
      { 大道: '东岸大道', 街道: 'Mile Zero 街' }
    ]),
    总圈数: 3,
    检查点半径: 15,
    起点半径: 15,
    走廊容差: 25,
    金牌圈毫秒: 260000,
    来源: '世界路网命名节点派生（可玩参数）'
  },
  {
    id: '北环',
    场地id: '竞速-环城',
    名称: '北环',
    点序: Object.freeze([
      { 大道: '珊瑚大道', 街道: '群岛北街' },
      { 大道: '海洋大道', 街道: '群岛北街' },
      { 大道: '东岸大道', 街道: '群岛北街' },
      { 大道: '东岸大道', 街道: '哈姆雷特街' },
      { 大道: '海洋大道', 街道: '哈姆雷特街' },
      { 大道: '海洋大道', 街道: '湿地街' },
      { 大道: '东岸大道', 街道: '湿地街' },
      { 大道: '东岸大道', 街道: '草河街' },
      { 大道: '东岸大道', 街道: '小镇街' },
      { 大道: '海洋大道', 街道: '小镇街' },
      { 大道: '海洋大道', 街道: '草河街' },
      { 大道: '珊瑚大道', 街道: '草河街' },
      { 大道: '珊瑚大道', 街道: '湿地街' },
      { 大道: '珊瑚大道', 街道: '哈姆雷特街' }
    ]),
    总圈数: 3,
    检查点半径: 15,
    起点半径: 15,
    走廊容差: 25,
    金牌圈毫秒: 340000,
    最大圈毫秒: 360000,
    来源: '世界路网命名节点派生（可玩参数）'
  },
  {
    id: '泥地赛',
    场地id: '竞速-泥地',
    名称: '泥地赛',
    点序: Object.freeze([
      { 大道: '盖尔霍恩港道', 街道: '甘蔗田街' },
      { 大道: '草河干线', 街道: '甘蔗田街' },
      { 大道: '草河干线', 街道: '糖厂街' },
      { 大道: '盖尔霍恩港道', 街道: '糖厂街' }
    ]),
    总圈数: 2,
    检查点半径: 14,
    起点半径: 14,
    走廊容差: 22,
    来源: '泥地赛道锚点周边的路网命名节点派生（可玩参数）'
  }
]);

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

function 建种子抽样器(种子: number, 序号: number): () => number {
  return 建抽样器((种子 ^ Math.imul(序号, 0x9e3779b9)) >>> 0);
}

function 夹取(值: number, 最小: number, 最大: number): number {
  if (!Number.isFinite(值)) return 最小;
  return Math.min(最大, Math.max(最小, 值));
}

export function 距离(甲: 竞速坐标, 乙: 竞速坐标): number {
  return Math.hypot(甲.x - 乙.x, 甲.z - 乙.z);
}

function 点到线段距离(点: 竞速坐标, 甲: 竞速坐标, 乙: 竞速坐标): number {
  const 段x = 乙.x - 甲.x;
  const 段z = 乙.z - 甲.z;
  const 段长平方 = 段x * 段x + 段z * 段z;
  if (段长平方 <= 1e-12) return 距离(点, 甲);
  const 投影 = 夹取(((点.x - 甲.x) * 段x + (点.z - 甲.z) * 段z) / 段长平方, 0, 1);
  return Math.hypot(点.x - (甲.x + 段x * 投影), 点.z - (甲.z + 段z * 投影));
}

export function 建赛道(_路网: 路网, 规格: 赛道规格): 赛道定义 {
  if (规格.点序.length < 4) throw new Error('赛道至少四个点');
  if (!Number.isInteger(规格.总圈数) || 规格.总圈数 < 1) throw new Error('赛道圈数非法');
  if (!(规格.检查点半径 > 0) || !(规格.起点半径 > 0) || !(规格.走廊容差 > 0)) throw new Error('赛道半径非法');
  const 点: 竞速坐标[] = 规格.点序.map(项 => {
    const 点 = 解析命名节点(项);
    if (!Number.isFinite(点.x) || !Number.isFinite(点.z)) throw new Error('赛道路网点越界');
    return { x: 点.x, z: 点.z };
  });
  for (let i = 0; i < 点.length; i++) {
    const 甲 = 点[i];
    const 乙 = 点[(i + 1) % 点.length];
    if (距离(甲, 乙) <= 0) throw new Error('赛道相邻点重合');
  }
  const 折线 = [...点, 点[0]];
  let 单圈长度 = 0;
  for (let i = 0; i < 折线.length - 1; i++) 单圈长度 += 距离(折线[i], 折线[i + 1]);
  const 最少圈毫秒 = 规格.最少圈毫秒 ?? Math.ceil((单圈长度 / (竞速参数.最大速度 * 竞速参数.检查点间隔系数)) * 1000) + 竞速参数.最少圈余量毫秒;
  const 金牌圈毫秒 = 规格.金牌圈毫秒 ?? Math.round((单圈长度 / 竞速参数.金牌速度) * 1000);
  const 最大圈毫秒 = 规格.最大圈毫秒 ?? 竞速参数.最大圈毫秒;
  const 起点 = 点[0];
  const 朝向 = Math.atan2(点[1].z - 起点.z, 点[1].x - 起点.x);
  const 检查点: 赛道检查点[] = 点.slice(1).map((项, 序) => ({ 序号: 序 + 1, x: 项.x, z: 项.z, 半径: 规格.检查点半径 }));
  return {
    id: 规格.id,
    场地id: 规格.场地id,
    名称: 规格.名称,
    起点: { x: 起点.x, z: 起点.z, 半径: 规格.起点半径, 朝向 },
    检查点,
    折线,
    单圈长度,
    总圈数: 规格.总圈数,
    最少圈毫秒,
    最大圈毫秒,
    金牌圈毫秒,
    走廊容差: 规格.走廊容差,
    来源: 规格.来源
  };
}

export function 建全部赛道(路网: 路网): 赛道定义[] {
  return 赛道规格表.map(规格 => 建赛道(路网, 规格));
}

export function 可开始竞速(赛道: 赛道定义, 玩家位置: 竞速坐标, 状态: 竞速开始状态): 竞速开始检查 {
  if (!Number.isFinite(玩家位置.x) || !Number.isFinite(玩家位置.z)) return { ok: false, 原因: '太远' };
  if (距离(玩家位置, 赛道.起点) > 20) return { ok: false, 原因: '太远' };
  if (状态 === '驾驶其他车') return { ok: false, 原因: '未驾驶竞速车' };
  return { ok: true };
}

export function 建竞速局面(赛道: 赛道定义, 现在: number, 抽样?: () => number): 竞速局面 {
  const 有效现在 = Number.isFinite(现在) ? 现在 : 0;
  const 种子 = 抽样 ? Math.floor(夹取(抽样(), 0, 0.999999) * 4294967296) >>> 0 : (字符串种子(赛道.id) ^ Math.floor(有效现在)) >>> 0;
  return {
    赛道id: 赛道.id,
    圈: 0,
    总圈: 赛道.总圈数,
    检查点: 1,
    圈开始毫秒: 0,
    上次圈毫秒: null,
    最佳圈毫秒: null,
    圈速列表: [],
    违规: false,
    违规开始毫秒: null,
    倒计时毫秒: 竞速参数.倒计时毫秒,
    状态: '倒计时',
    开始毫秒: 有效现在,
    上次位置: { x: 赛道.起点.x, z: 赛道.起点.z },
    上次位置毫秒: 有效现在,
    上次检查点毫秒: 有效现在,
    完赛毫秒: null,
    失败原因: null,
    抢跑: false,
    抢跑罚时毫秒: 0,
    幽灵: [],
    种子,
    校验和: 0
  };
}

export function 加入幽灵(局面: 竞速局面, 玩家id: string, 位置: 竞速坐标): boolean {
  if (局面.幽灵.some(项 => 项.玩家id === 玩家id)) return false;
  if (!Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return false;
  const 随机 = 建种子抽样器(局面.种子, 局面.幽灵.length + 1);
  const 偏移 = (随机() * 2 - 1) * 竞速参数.幽灵偏移;
  局面.幽灵.push({ 玩家id, 位置: { x: 位置.x, z: 位置.z }, 偏移 });
  return true;
}

export function 更新幽灵(局面: 竞速局面, 玩家id: string, 位置: 竞速坐标): boolean {
  if (!Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return false;
  const 幽灵 = 局面.幽灵.find(项 => 项.玩家id === 玩家id);
  if (!幽灵) return false;
  幽灵.位置 = { x: 位置.x, z: 位置.z };
  return true;
}

function 更新校验和(旧: number, 现在: number, 位置: 竞速坐标, 检查点: number, 圈: number): number {
  let 值 = 旧 >>> 0;
  值 = Math.imul(值 ^ (现在 & 0xffffffff), 16777619) >>> 0;
  值 = Math.imul(值 ^ Math.round(位置.x * 100), 2246822519) >>> 0;
  值 = Math.imul(值 ^ Math.round(位置.z * 100), 3266489917) >>> 0;
  值 = Math.imul(值 ^ 检查点, 668265263) >>> 0;
  值 = Math.imul(值 ^ 圈, 374761393) >>> 0;
  return 值 >>> 0;
}

function 上一检查点(赛道: 赛道定义, 检查点: number): 竞速坐标 {
  if (检查点 <= 1) return 赛道.起点;
  if (检查点 <= 赛道.检查点.length) return 赛道.检查点[检查点 - 2];
  return 赛道.检查点[赛道.检查点.length - 1];
}

function 下一检查点(赛道: 赛道定义, 检查点: number): 竞速坐标 {
  if (检查点 <= 赛道.检查点.length) return 赛道.检查点[检查点 - 1];
  return 赛道.起点;
}

export function 竞速成绩档(局面: 竞速局面, 赛道: 赛道定义): 竞速成绩档 {
  if (局面.状态 !== '已结束' || 局面.圈 < 局面.总圈 || 局面.失败原因 !== null) return '未完成';
  const 最佳 = 局面.最佳圈毫秒;
  if (最佳 === null) return '完赛';
  if (最佳 <= 赛道.金牌圈毫秒) return '金牌';
  if (最佳 <= 赛道.金牌圈毫秒 * 1.15) return '银牌';
  if (最佳 <= 赛道.最大圈毫秒) return '铜牌';
  return '完赛';
}

export function 竞速结算(局面: 竞速局面, 赛道: 赛道定义, 现在: number): 竞速结算 {
  const 完赛 = 局面.状态 === '已结束' && 局面.圈 >= 局面.总圈 && 局面.失败原因 === null;
  const 总毫秒 = 完赛 && 局面.完赛毫秒 !== null
    ? 局面.完赛毫秒 - 局面.开始毫秒 - 竞速参数.倒计时毫秒
    : Math.max(0, 现在 - 局面.开始毫秒 - 竞速参数.倒计时毫秒);
  return {
    赛道id: 局面.赛道id,
    完成圈数: 局面.圈,
    总圈: 局面.总圈,
    完赛,
    最佳圈毫秒: 局面.最佳圈毫秒,
    总毫秒,
    成绩档: 完赛 ? 竞速成绩档(局面, 赛道) : '未完成',
    失败原因: 局面.失败原因,
    圈速列表: [...局面.圈速列表],
    抢跑: 局面.抢跑
  };
}

export function 推进竞速(局面: 竞速局面, 赛道: 赛道定义, 现在: number, 位置: 竞速坐标, 速度?: number): 竞速推进事件 | null {
  if (局面.状态 === '已结束') return null;
  if (!Number.isFinite(现在) || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return { 类型: '拒绝', 原因: '位置非法' };
  if (速度 !== undefined && (!Number.isFinite(速度) || 速度 < 0)) return { 类型: '拒绝', 原因: '超速' };
  if (局面.状态 === '倒计时') {
    const 剩余 = Math.max(0, 局面.开始毫秒 + 竞速参数.倒计时毫秒 - 现在);
    if (剩余 > 0) {
      if (!局面.抢跑 && 距离(位置, 赛道.起点) > 竞速参数.抢跑距离) {
        局面.抢跑 = true;
        局面.抢跑罚时毫秒 = 竞速参数.抢跑罚时毫秒;
        return { 类型: '抢跑', 罚时毫秒: 竞速参数.抢跑罚时毫秒 };
      }
      局面.倒计时毫秒 = 剩余;
      return { 类型: '倒计时', 剩余毫秒: 剩余 };
    }
    局面.状态 = '进行中';
    局面.倒计时毫秒 = 0;
    局面.圈开始毫秒 = 现在 + 局面.抢跑罚时毫秒;
    局面.检查点 = 1;
    局面.上次位置 = { x: 位置.x, z: 位置.z };
    局面.上次位置毫秒 = 现在;
    局面.上次检查点毫秒 = 现在;
    return { 类型: '开始', 抢跑: 局面.抢跑 };
  }
  if (现在 - 局面.开始毫秒 > 竞速参数.会话毫秒) {
    局面.状态 = '已结束';
    局面.失败原因 = '超时';
    return { 类型: '超时', 结算: 竞速结算(局面, 赛道, 现在) };
  }
  if (现在 <= 局面.上次位置毫秒) return { 类型: '拒绝', 原因: '时钟异常' };
  const dt = (现在 - 局面.上次位置毫秒) / 1000;
  const 位移 = 距离(局面.上次位置, 位置);
  if (速度 !== undefined && 速度 > 竞速参数.最大速度 * 竞速参数.速度容差) return { 类型: '拒绝', 原因: '超速' };
  if (位移 / dt > 竞速参数.最大速度 * 竞速参数.速度容差) return { 类型: '拒绝', 原因: '位置跳变' };
  局面.上次位置 = { x: 位置.x, z: 位置.z };
  局面.上次位置毫秒 = 现在;
  局面.校验和 = 更新校验和(局面.校验和, 现在, 位置, 局面.检查点, 局面.圈);
  const 走廊距离 = 点到线段距离(位置, 上一检查点(赛道, 局面.检查点), 下一检查点(赛道, 局面.检查点));
  if (走廊距离 > 赛道.走廊容差) {
    if (局面.违规开始毫秒 === null) 局面.违规开始毫秒 = 现在;
    if (!局面.违规 && 现在 - 局面.违规开始毫秒 >= 竞速参数.走廊违规毫秒) {
      局面.违规 = true;
      return { 类型: '违规', 原因: '偏离走廊' };
    }
  } else {
    局面.违规开始毫秒 = null;
  }
  if (局面.检查点 <= 赛道.检查点.length) {
    const 目标 = 赛道.检查点[局面.检查点 - 1];
    if (距离(位置, 目标) <= 目标.半径) {
      const 前点 = 局面.检查点 === 1 ? 赛道.起点 : 赛道.检查点[局面.检查点 - 2];
      const 最小间隔 = (距离(前点, 目标) / 竞速参数.最大速度) * 1000 * 竞速参数.检查点间隔系数;
      if (现在 - 局面.上次检查点毫秒 < 最小间隔) return { 类型: '拒绝', 原因: '检查点间隔异常' };
      局面.检查点 += 1;
      局面.上次检查点毫秒 = 现在;
      局面.校验和 = 更新校验和(局面.校验和, 现在, 位置, 局面.检查点, 局面.圈);
      return { 类型: '检查点', 检查点: 局面.检查点, 圈: 局面.圈 + 1 };
    }
    return null;
  }
  if (距离(位置, 赛道.起点) <= 赛道.起点.半径) {
    const 圈速 = 现在 - 局面.圈开始毫秒;
    let 原因: '最少圈' | '最大圈' | '违规' | null = null;
    if (圈速 < 赛道.最少圈毫秒) 原因 = '最少圈';
    else if (圈速 > 赛道.最大圈毫秒) 原因 = '最大圈';
    else if (局面.违规) 原因 = '违规';
    if (原因 === null) {
      局面.圈 += 1;
      局面.圈速列表.push(圈速);
      局面.上次圈毫秒 = 圈速;
      局面.最佳圈毫秒 = 局面.最佳圈毫秒 === null ? 圈速 : Math.min(局面.最佳圈毫秒, 圈速);
      局面.校验和 = 更新校验和(局面.校验和, 现在, 位置, 局面.检查点, 局面.圈);
      if (局面.圈 >= 局面.总圈) {
        局面.状态 = '已结束';
        局面.完赛毫秒 = 现在;
        return { 类型: '完赛', 结算: 竞速结算(局面, 赛道, 现在) };
      }
      局面.检查点 = 1;
      局面.圈开始毫秒 = 现在;
      局面.违规 = false;
      局面.违规开始毫秒 = null;
      return { 类型: '完成一圈', 圈: 局面.圈, 圈速毫秒: 圈速, 有效: true, 原因: null };
    }
    局面.检查点 = 1;
    局面.圈开始毫秒 = 现在;
    局面.违规 = false;
    局面.违规开始毫秒 = null;
    局面.校验和 = 更新校验和(局面.校验和, 现在, 位置, 局面.检查点, 局面.圈);
    return { 类型: '完成一圈', 圈: 局面.圈, 圈速毫秒: 圈速, 有效: false, 原因 };
  }
  return null;
}

export interface 竞速排位 {
  参赛人数: number;
  名次: number;
  前车差距米: number | null;
  后车差距米: number | null;
}

export const 单人排位: 竞速排位 = Object.freeze({ 参赛人数: 1, 名次: 1, 前车差距米: null, 后车差距米: null });

export function 竞速进度米(局面: 竞速局面, 赛道: 赛道定义): number {
  const 点: 竞速坐标[] = [赛道.起点, ...赛道.检查点.map(项 => ({ x: 项.x, z: 项.z }))];
  const 累计: number[] = [0];
  for (let 序 = 1; 序 < 点.length; 序++) 累计.push(累计[序 - 1] + 距离(点[序 - 1], 点[序]));
  const 已过 = Math.max(0, Math.min(赛道.检查点.length, 局面.检查点 - 1));
  const 下一 = 局面.检查点 <= 赛道.检查点.length ? 点[局面.检查点] : 点[0];
  const 当前 = 局面.上次位置;
  const 到下一 = 距离(当前, 下一);
  const 段长 = 距离(点[已过], 下一);
  const 本圈 = Math.min(累计[已过] + Math.max(0, 段长 - 到下一), 赛道.单圈长度);
  return Math.max(0, 局面.圈 * 赛道.单圈长度 + 本圈);
}

export function 竞速快照(局面: 竞速局面, 赛道: 赛道定义, 现在: number, 排位: 竞速排位 = 单人排位): 竞速快照 {
  return {
    赛道id: 局面.赛道id,
    圈: Math.min(局面.圈 + 1, 局面.总圈),
    总圈: 局面.总圈,
    完成圈数: 局面.圈,
    检查点: 局面.检查点,
    检查点总数: 赛道.检查点.length,
    当前圈毫秒: 局面.状态 === '进行中' ? Math.max(0, 现在 - 局面.圈开始毫秒) : 0,
    上次圈毫秒: 局面.上次圈毫秒,
    最佳圈毫秒: 局面.最佳圈毫秒,
    违规: 局面.违规,
    抢跑: 局面.抢跑,
    倒计时毫秒: 局面.状态 === '倒计时' ? Math.max(0, 局面.开始毫秒 + 竞速参数.倒计时毫秒 - 现在) : 0,
    状态: 局面.状态,
    幽灵: 局面.幽灵.map(项 => ({ 玩家id: 项.玩家id, x: 项.位置.x + 项.偏移, z: 项.位置.z })),
    成绩档: 局面.状态 === '已结束' ? 竞速成绩档(局面, 赛道) : null,
    参赛人数: 排位.参赛人数,
    名次: 排位.名次,
    前车差距米: 排位.前车差距米,
    后车差距米: 排位.后车差距米
  };
}

export function 中止竞速(局面: 竞速局面, 赛道: 赛道定义, 现在: number): 竞速结算 {
  if (局面.状态 !== '已结束') {
    局面.状态 = '已结束';
    局面.失败原因 = '中止';
  }
  return 竞速结算(局面, 赛道, 现在);
}

export function 竞速存档(局面: 竞速局面): 竞速存档 {
  return { 版本: 1, 赛道id: 局面.赛道id, 局面: JSON.parse(JSON.stringify(局面)) as 竞速局面 };
}

export function 读竞速存档(存档: 竞速存档, 赛道: 赛道定义): 竞速局面 | null {
  if (!存档 || 存档.版本 !== 1 || 存档.赛道id !== 赛道.id) return null;
  const 局面 = 存档.局面;
  if (!局面 || 局面.赛道id !== 赛道.id) return null;
  if (!Number.isInteger(局面.圈) || 局面.圈 < 0 || 局面.圈 > 赛道.总圈数) return null;
  if (!Number.isInteger(局面.检查点) || 局面.检查点 < 1 || 局面.检查点 > 赛道.检查点.length + 1) return null;
  if (局面.状态 !== '倒计时' && 局面.状态 !== '进行中' && 局面.状态 !== '已结束') return null;
  return JSON.parse(JSON.stringify(局面)) as 竞速局面;
}

export function 回放竞速(赛道: 赛道定义, 输入: readonly 竞速回放输入[], 种子?: number): 竞速回放结果 | null {
  if (输入.length === 0) return null;
  const 局面 = 建竞速局面(赛道, 输入[0].现在, 种子 === undefined ? undefined : () => ((种子 >>> 0) / 4294967296));
  const 事件: 竞速推进事件[] = [];
  for (const 项 of 输入) {
    const 事件项 = 推进竞速(局面, 赛道, 项.现在, { x: 项.x, z: 项.z }, 项.速度);
    if (事件项) 事件.push(事件项);
  }
  return { 局面, 事件, 校验和: 局面.校验和, 结算: 竞速结算(局面, 赛道, 输入[输入.length - 1].现在) };
}

export function 校验竞速回放(赛道: 赛道定义, 输入: readonly 竞速回放输入[], 期望校验和: number, 种子?: number): boolean {
  const 结果 = 回放竞速(赛道, 输入, 种子);
  return 结果 !== null && 结果.校验和 === 期望校验和;
}
