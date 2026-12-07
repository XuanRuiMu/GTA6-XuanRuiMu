export type 人行道矩形 = { minX: number; maxX: number; minZ: number; maxZ: number };

import type { 街面道具名 } from './街面道具.js';
import type { 材质族名 } from './材质族.js';
import { 街面道具表 } from './街面道具.js';

export type 街边物件类型 = 街面道具名;

export type 街面区域 = '市区' | '海滨' | '公园' | '机场' | '码头' | '郊区';

export const 街面区域序: readonly 街面区域[] = Object.freeze(['市区', '海滨', '公园', '机场', '码头', '郊区'] as const);

export type 街边物件 = { 类型: 街边物件类型; x: number; z: number; 朝向: number; 种子: number; 挂高?: number };

export type 建筑矩形 = { minX: number; maxX: number; minZ: number; maxZ: number; 高: number };

export type 立面依附 = { 朝向: number; 挂高: number; 距墙: number; x: number; z: number };

export const 立面贴附距离 = 2.6;
export const 立面搜索距离 = 9;
export const 立面出挑 = 0.42;
export const 人行道退让 = 1.25;
export const 人行道退让上限 = 1.9;
export const 首层高下限 = 2.7;
export const 首层高上限 = 4.1;

export type 停车位 = { x: number; z: number; 朝向: number; 色号: number };

export type 摊位类型 = '热狗车' | '报刊摊';

export type 摊点 = { 类型: 摊位类型; x: number; z: number; 朝向: number; 名称键: string };

export const 街边间距 = 6.5;
export const 街边单块上限 = 96;
export const 停车间距 = 7.6;
export const 停车单块上限 = 24;
export const 摊位交互半径 = 2.6;
export const 街道生成半径 = 150;
export const 街道区块阈值 = 45;
export const 街道区块边长 = 120;
export const 街边内缩 = 1.1;
export const 停车外扩 = 1.35;

const 商业区 = new Set([
  'midtown', 'times_square', 'theater', 'flatiron', 'soho', 'nomad', 'financial', 'tribeca',
  'garment', 'murray_hill', 'gramercy', 'stuy_town', 'chelsea', 'east_village', 'hudson_yards',
  'little_italy', 'chinatown', 'lower_east_side', 'two_bridges'
]);
const 住宅区 = new Set([
  'harlem', 'east_harlem', 'morningside', 'uws', 'ues', 'turtle_bay', 'billionaires_row',
  'west_chelsea', 'inwood', 'washington_heights'
]);

export function 确定性哈希(种子: number, 序号: number): number {
  let h = Math.imul((种子 | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((序号 | 0) + 0x165667b1, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2545f491);
  h ^= h >>> 13;
  return ((h >>> 0) % 16777216) / 16777216;
}

export function 街区密度(区域: string): { 街边: number; 停车: number; 霓虹: number } {
  if (商业区.has(区域)) return { 街边: 1, 停车: 0.72, 霓虹: 1 };
  if (住宅区.has(区域)) return { 街边: 0.72, 停车: 0.45, 霓虹: 0.32 };
  return { 街边: 0.4, 停车: 0.18, 霓虹: 0.08 };
}

const 权重表: readonly [街边物件类型, number][] = [
  ['垃圾桶', 3],
  ['消防栓', 2.4],
  ['井盖', 3],
  ['地贴', 1.4],
  ['路牌', 2.6],
  ['邮筒', 0.8],
  ['邮箱', 0.7],
  ['报刊箱', 2.2],
  ['长椅', 2],
  ['停车计时器', 2],
  ['交通锥', 1],
  ['路障', 1.2],
  ['施工路障', 0.8],
  ['水马', 0.7],
  ['临时围栏', 0.6],
  ['交通标志牌', 1.6],
  ['围挡', 1],
  ['花箱', 1.6],
  ['路灯', 1.8],
  ['自动售货机', 0.7],
  ['公用电话', 0.45],
  ['自行车架', 0.7],
  ['护栏', 1.2],
  ['空调机', 0.5],
  ['天线', 0.25],
  ['屋顶水箱', 0.2],
  ['晾衣绳', 0.3],
  ['鸽笼', 0.2],
  ['集装箱堆', 0.1],
  ['吊机', 0.06],
  ['救生员塔', 0.08],
  ['遮阳伞', 0.5],
  ['沙滩椅', 0.7],
  ['冲浪板架', 0.4],
  ['花摊', 0.35],
  ['鱼市摊', 0.3],
  ['热狗摊', 0.35],
  ['冰淇淋车', 0.25],
  ['报刊亭', 0.3],
  ['广告牌', 0.2],
  ['LED屏', 0.2]
];

export function 选物件类型(掷点: number, 商业权重: number, 区域: 街面区域 | null = null): 街边物件类型 {
  const 区权 = (类型: 街边物件类型, 权: number) => (区域 ? 权 * 道具区域权重(类型, 区域) : 权);
  const 权重: [街边物件类型, number][] = 权重表.map(([类型, 权]) => [类型, 区权(类型, 权)]);
  const 商业 = Math.max(0, 商业权重);
  权重.push(['立牌', 区权('立牌', 1.8 * 商业)]);
  权重.push(['遮阳篷', 区权('遮阳篷', 3.4 * 商业)]);
  权重.push(['霓虹招牌', 区权('霓虹招牌', 4.2 * 商业)]);
  权重.push(['广告牌', 区权('广告牌', 1.4 * 商业)]);
  权重.push(['LED屏', 区权('LED屏', 1.6 * 商业)]);
  let 总和 = 0;
  for (const [, 权] of 权重) 总和 += 权;
  if (!(总和 > 0)) return '垃圾桶';
  let 落点 = Math.max(0, Math.min(0.999999, 掷点)) * 总和;
  for (const [类型, 权] of 权重) {
    落点 -= 权;
    if (落点 < 0) return 类型;
  }
  return 权重[0][0];
}

export function 查询立面(x: number, z: number, 建筑表: readonly 建筑矩形[], 搜索距离 = 立面搜索距离): 立面依附 | null {
  let 最优: 立面依附 | null = null;
  for (const 楼 of 建筑表) {
    if (!(楼.高 > 0) || !Number.isFinite(楼.高)) continue;
    if (x > 楼.minX && x < 楼.maxX && z > 楼.minZ && z < 楼.maxZ) return null;
    const 距东 = x - 楼.maxX;
    const 距西 = 楼.minX - x;
    const 距南 = z - 楼.maxZ;
    const 距北 = 楼.minZ - z;
    const 外侧 = Math.max(距东, 距西, 距南, 距北);
    if (外侧 > 搜索距离) continue;
    const 挂高 = Math.min(首层高上限, Math.max(首层高下限, 楼.高 * 0.3));
    const 夹X = Math.min(Math.max(x, 楼.minX), 楼.maxX);
    const 夹Z = Math.min(Math.max(z, 楼.minZ), 楼.maxZ);
    const 依附 = 外侧 === 距东
      ? { 朝向: Math.PI / 2, 挂高, 距墙: 距东, x: 楼.maxX + 立面出挑, z: 夹Z }
      : 外侧 === 距西
        ? { 朝向: -Math.PI / 2, 挂高, 距墙: 距西, x: 楼.minX - 立面出挑, z: 夹Z }
        : 外侧 === 距南
          ? { 朝向: 0, 挂高, 距墙: 距南, x: 夹X, z: 楼.maxZ + 立面出挑 }
          : { 朝向: Math.PI, 挂高, 距墙: 距北, x: 夹X, z: 楼.minZ - 立面出挑 };
    if (!最优 || 依附.距墙 < 最优.距墙) 最优 = 依附;
  }
  return 最优;
}

export function 规划人行道物件(
  矩形: 人行道矩形,
  密度: number,
  种子: number,
  上限 = 街边单块上限,
  建筑表: readonly 建筑矩形[] = [],
  区域: 街面区域 | null = null
): 街边物件[] {
  const 宽 = 矩形.maxX - 矩形.minX;
  const 深 = 矩形.maxZ - 矩形.minZ;
  const 横向 = 宽 >= 深;
  const 长 = 横向 ? 宽 : 深;
  const 窄 = 横向 ? 深 : 宽;
  if (长 < 6 || 窄 < 2.4) return [];
  const 归一 = Math.max(0.35, Math.min(1.4, 密度));
  const 步长 = Math.max(4, 街边间距 / 归一);
  const 内缩 = Math.min(街边内缩, 窄 * 0.3);
  const 边偏移 = 横向 ? [矩形.minZ + 内缩, 矩形.maxZ - 内缩] : [矩形.minX + 内缩, 矩形.maxX - 内缩];
  const 起 = (横向 ? 矩形.minX : 矩形.minZ) + 2.2;
  const 止 = (横向 ? 矩形.maxX : 矩形.maxZ) - 2.2;
  const 结果: 街边物件[] = [];
  for (let 边 = 0; 边 < 2; 边++) {
    let 序 = 0;
    for (let 沿 = 起; 沿 <= 止; 沿 += 步长) {
      序 += 1;
      const 种子值 = (种子 + 边 * 7919 + 序 * 131) >>> 0;
      if (确定性哈希(种子值, 1) > 0.42 + 0.55 * 归一) continue;
      const 抖动 = (确定性哈希(种子值, 2) - 0.5) * 3.2;
      const 法向抖动 = (确定性哈希(种子值, 3) - 0.5) * 内缩 * 0.6;
      const 类型 = 选物件类型(确定性哈希(种子值, 4), 密度 >= 0.9 ? 1 : 密度 >= 0.6 ? 0.4 : 0.12, 区域);
      const 座 = 沿 + 抖动;
      const x = 横向 ? 座 : 边偏移[边] + 法向抖动;
      const z = 横向 ? 边偏移[边] + 法向抖动 : 座;
      if (x < 矩形.minX + 0.4 || x > 矩形.maxX - 0.4 || z < 矩形.minZ + 0.4 || z > 矩形.maxZ - 0.4) continue;
      const 依附 = 建筑表.length ? 查询立面(x, z, 建筑表) : null;
      if (建筑表.length && !依附) continue;
      if (类型 === '遮阳篷' || 类型 === '霓虹招牌') {
        if (!依附) continue;
        结果.push({ 类型, x: 依附.x, z: 依附.z, 朝向: 依附.朝向, 种子: 种子值, 挂高: 依附.挂高 });
        if (结果.length >= 上限) return 结果;
        continue;
      }
      if (依附) {
        const 退让 = 人行道退让 + 确定性哈希(种子值, 6) * (人行道退让上限 - 人行道退让);
        const 沿墙 = 确定性哈希(种子值, 7) * Math.PI * 2;
        const 法向X = Math.sin(依附.朝向);
        const 法向Z = Math.cos(依附.朝向);
        结果.push({
          类型,
          x: 依附.x - 法向X * 立面出挑 + 法向X * 退让,
          z: 依附.z - 法向Z * 立面出挑 + 法向Z * 退让,
          朝向: 类型 === '长椅' || 类型 === '围挡' || 类型 === '报刊箱' || 类型 === '地贴' ? 依附.朝向 : 沿墙,
          种子: 种子值
        });
        if (结果.length >= 上限) return 结果;
        continue;
      }
      结果.push({ 类型, x, z, 朝向: 确定性哈希(种子值, 5) * Math.PI * 2, 种子: 种子值 });
      if (结果.length >= 上限) return 结果;
    }
  }
  return 结果;
}

export function 规划路边停车(矩形: 人行道矩形, 密度: number, 种子: number, 上限 = 停车单块上限): 停车位[] {
  const 宽 = 矩形.maxX - 矩形.minX;
  const 深 = 矩形.maxZ - 矩形.minZ;
  const 横向 = 宽 >= 深;
  const 长 = 横向 ? 宽 : 深;
  if (长 < 14) return [];
  const 归一 = Math.max(0.1, Math.min(1.2, 密度));
  const 步长 = Math.max(6.4, 停车间距 / 归一);
  const 结果: 停车位[] = [];
  const 边偏移 = 横向 ? [矩形.minZ - 停车外扩, 矩形.maxZ + 停车外扩] : [矩形.minX - 停车外扩, 矩形.maxX + 停车外扩];
  for (let 边 = 0; 边 < 2; 边++) {
    let 序 = 0;
    for (let 沿 = (横向 ? 矩形.minX : 矩形.minZ) + 6; 沿 <= (横向 ? 矩形.maxX : 矩形.maxZ) - 6; 沿 += 步长) {
      序 += 1;
      const 种子值 = (种子 + 边 * 5227 + 序 * 311) >>> 0;
      if (确定性哈希(种子值, 1) > 0.32 + 0.6 * 归一) continue;
      const 抖动 = (确定性哈希(种子值, 2) - 0.5) * 1.6;
      const 座 = 沿 + 抖动;
      const x = 横向 ? 座 : 边偏移[边];
      const z = 横向 ? 边偏移[边] : 座;
      结果.push({ x, z, 朝向: 横向 ? 0 : Math.PI / 2, 色号: Math.floor(确定性哈希(种子值, 3) * 8) % 8 });
      if (结果.length >= 上限) return 结果;
    }
  }
  return 结果;
}

export function 分块键(x: number, z: number, 边长 = 街道区块边长): string {
  return `${Math.floor(x / 边长)},${Math.floor(z / 边长)}`;
}

export function 需要重建(
  上次: { x: number; z: number } | null,
  当前: { x: number; z: number },
  阈值 = 街道区块阈值
): boolean {
  if (!上次 || !Number.isFinite(上次.x) || !Number.isFinite(上次.z)) return true;
  if (!Number.isFinite(当前.x) || !Number.isFinite(当前.z)) return false;
  const dx = 当前.x - 上次.x;
  const dz = 当前.z - 上次.z;
  return dx * dx + dz * dz > 阈值 * 阈值;
}

export function 规划摊点(锚点表: readonly { x: number; z: number; 名称键: string }[], 起点: number): 摊点[] {
  const 结果: 摊点[] = [];
  for (let i = 0; i < 锚点表.length; i++) {
    const 锚点 = 锚点表[i];
    if (!Number.isFinite(锚点.x) || !Number.isFinite(锚点.z)) continue;
    const 种子值 = (起点 + i * 977) >>> 0;
    const 角度 = 确定性哈希(种子值, 1) * Math.PI * 2;
    const 偏移 = 7 + 确定性哈希(种子值, 2) * 5;
    const 类型: 摊位类型 = 确定性哈希(种子值, 3) < 0.55 ? '热狗车' : '报刊摊';
    结果.push({
      类型,
      x: 锚点.x + Math.cos(角度) * 偏移,
      z: 锚点.z + Math.sin(角度) * 偏移,
      朝向: 角度 + Math.PI,
      名称键: 类型 === '热狗车' ? '街道.热狗车' : '街道.报刊摊'
    });
  }
  return 结果;
}

export function 最近摊点(位置: { x: number; z: number } | null, 摊点表: readonly 摊点[], 半径 = 摊位交互半径): 摊点 | null {
  if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return null;
  let 最优: 摊点 | null = null;
  let 最优距 = 半径 * 半径;
  for (const 摊点 of 摊点表) {
    const dx = 摊点.x - 位置.x;
    const dz = 摊点.z - 位置.z;
    const 距 = dx * dx + dz * dz;
    if (距 <= 最优距) {
      最优距 = 距;
      最优 = 摊点;
    }
  }
  return 最优;
}

const 区域权重行: Readonly<Record<街面道具名, readonly [number, number, number, number, number, number]>> = Object.freeze({
  垃圾桶: [1, 1, 1, 1, 1, 1],
  消防栓: [1, 0.8, 0.4, 0.6, 0.9, 0.7],
  邮筒: [0.8, 0.6, 0.2, 0.5, 0.5, 0.5],
  邮箱: [0.6, 0.5, 0.2, 0.4, 0.4, 0.5],
  报刊箱: [1, 0.7, 0.3, 0.6, 0.3, 0.5],
  报刊亭: [0.9, 0.6, 0.2, 0.5, 0.2, 0.3],
  长椅: [1, 1, 1, 0.8, 0.8, 0.7],
  路牌: [1, 0.9, 0.8, 1, 0.9, 0.9],
  交通锥: [0.9, 0.5, 0.2, 1, 0.6, 0.5],
  路障: [0.8, 0.4, 0.2, 0.7, 0.7, 0.5],
  施工路障: [0.8, 0.4, 0.2, 0.9, 0.7, 0.4],
  水马: [0.7, 0.4, 0.1, 0.9, 0.6, 0.4],
  临时围栏: [0.6, 0.3, 0.2, 0.8, 0.6, 0.3],
  停车计时器: [1, 0.9, 0.1, 0.6, 0.4, 0.5],
  立牌: [1, 0.9, 0.3, 0.5, 0.4, 0.3],
  花箱: [0.8, 0.9, 1, 0.4, 0.5, 0.6],
  花摊: [0.8, 0.7, 0.7, 0.2, 0.3, 0.4],
  鱼市摊: [0.2, 0.6, 0, 0.1, 1, 0.2],
  热狗摊: [0.9, 0.9, 0.8, 0.4, 0.5, 0.4],
  冰淇淋车: [0.8, 1, 0.9, 0.3, 0.4, 0.4],
  遮阳篷: [1, 0.8, 0.3, 0.4, 0.5, 0.3],
  遮阳伞: [0.3, 1, 0.4, 0.1, 0.3, 0.2],
  沙滩椅: [0, 1, 0, 0, 0.15, 0.05],
  冲浪板架: [0, 1, 0, 0, 0.2, 0],
  霓虹招牌: [1, 0.9, 0.2, 0.4, 0.4, 0.2],
  广告牌: [0.9, 0.8, 0.4, 1, 0.7, 0.6],
  LED屏: [1, 0.8, 0.2, 0.7, 0.5, 0.3],
  井盖: [1, 1, 1, 1, 1, 1],
  地贴: [1, 0.8, 0.7, 0.8, 0.6, 0.5],
  围挡: [0.8, 0.5, 0.4, 0.7, 0.7, 0.5],
  交通标志牌: [1, 0.9, 0.8, 1, 0.9, 0.9],
  路灯: [1, 1, 1, 1, 1, 1],
  自动售货机: [0.7, 0.7, 0.4, 0.6, 0.5, 0.4],
  公用电话: [0.4, 0.4, 0.2, 0.3, 0.3, 0.3],
  自行车架: [0.8, 1, 0.8, 0.4, 0.5, 0.5],
  护栏: [1, 1, 0.6, 0.9, 0.9, 0.6],
  集装箱堆: [0.1, 0.1, 0, 0.3, 1, 0.2],
  吊机: [0.05, 0, 0, 0.2, 1, 0.05],
  救生员塔: [0, 1, 0, 0, 0.3, 0],
  屋顶水箱: [0.6, 0.3, 0.2, 0.3, 0.3, 0.6],
  天线: [0.7, 0.4, 0.2, 0.5, 0.4, 0.7],
  空调机: [0.8, 0.6, 0.3, 0.5, 0.6, 0.6],
  晾衣绳: [0.3, 0.5, 0.2, 0.3, 0.4, 0.9],
  鸽笼: [0.3, 0.4, 0.6, 0.2, 0.4, 0.5]
});

function 展开区域权重(行: readonly [number, number, number, number, number, number]): Readonly<Record<街面区域, number>> {
  return Object.freeze({
    市区: 行[0],
    海滨: 行[1],
    公园: 行[2],
    机场: 行[3],
    码头: 行[4],
    郊区: 行[5]
  });
}

export const 道具区域权重表: Readonly<Record<街面道具名, Readonly<Record<街面区域, number>>>> = Object.freeze(
  Object.fromEntries(
    (Object.keys(街面道具表) as 街面道具名[]).map((名) => [名, 展开区域权重(区域权重行[名] ?? [1, 1, 1, 1, 1, 1])])
  ) as Record<街面道具名, Readonly<Record<街面区域, number>>>
);

export function 道具区域权重(类型: 街面道具名, 区域: 街面区域): number {
  const 行 = 道具区域权重表[类型];
  if (!行) return 0;
  return Math.max(0, 行[区域] ?? 0);
}

export function 家具区域适用(类型: 街面道具名, 区域: 街面区域): boolean {
  return 道具区域权重(类型, 区域) > 0;
}

const 公园街区 = new Set(['central_park', 'battery_park', 'bryantpark', 'madison_square', 'union_square', 'washington_square']);
const 码头街区 = new Set(['hudson_yards', 'chelsea', 'west_chelsea', 'tribeca', 'financial']);
const 机场街区 = new Set(['jfk', 'laguardia', 'airport', 'flushing']);

export function 归类街区(街区: string, 海滨 = false, 码头 = false): 街面区域 {
  if (typeof 街区 !== 'string' || 街区.length === 0) return '郊区';
  if (码头 || 码头街区.has(街区)) return '码头';
  if (海滨) return '海滨';
  if (机场街区.has(街区)) return '机场';
  if (公园街区.has(街区) || 街区.includes('park')) return '公园';
  if (商业区.has(街区)) return '市区';
  if (住宅区.has(街区)) return '市区';
  return '郊区';
}

export const 全天营业: readonly [number, number] = Object.freeze([0, 24] as const);
export const 白天营业: readonly [number, number] = Object.freeze([7, 21] as const);
export const 夜摊营业: readonly [number, number] = Object.freeze([18, 2] as const);

const 营业时段表: Readonly<Partial<Record<街面道具名, readonly [number, number]>>> = Object.freeze({
  报刊亭: 白天营业,
  花摊: 白天营业,
  鱼市摊: Object.freeze([5, 15] as const),
  热狗摊: 白天营业,
  冰淇淋车: 白天营业,
  遮阳伞: Object.freeze([8, 20] as const),
  沙滩椅: Object.freeze([8, 20] as const),
  冲浪板架: 白天营业,
  立牌: 白天营业
});

export const 夜间点亮类: readonly 街面道具名[] = Object.freeze(['路灯', '霓虹招牌', 'LED屏', '自动售货机', '冰淇淋车', '广告牌']);

export const 夜间收摊类: readonly 街面道具名[] = Object.freeze(['报刊亭', '花摊', '鱼市摊', '热狗摊', '冰淇淋车', '遮阳伞', '沙滩椅', '冲浪板架', '立牌']);

export function 夜间收摊(类型: 街面道具名): boolean {
  return 夜间收摊类.includes(类型);
}

export function 营业时段(类型: 街面道具名): readonly [number, number] {
  return 营业时段表[类型] ?? 全天营业;
}

export function 营业中(类型: 街面道具名, 小时: number): boolean {
  const [起, 止] = 营业时段(类型);
  if (!Number.isFinite(小时)) return true;
  if (起 === 止) return false;
  if (起 < 止) return 小时 >= 起 && 小时 < 止;
  return 小时 >= 起 || 小时 < 止;
}

export function 道具可见(类型: 街面道具名, 小时: number, 夜间: boolean): boolean {
  if (!营业中(类型, 小时)) return false;
  if (类型 === '霓虹招牌' || 类型 === 'LED屏') return 夜间 || 小时 >= 18 || 小时 < 6;
  return true;
}

export function 夜间发光(类型: 街面道具名, 夜间: boolean): number {
  if (!夜间) return 0;
  return 夜间点亮类.includes(类型) ? 1 : 0;
}

export type 小动物种类 = '海鸥' | '鸽子' | '蜥蜴' | '流浪猫' | '流浪狗';

export const 小动物种类序: readonly 小动物种类[] = Object.freeze(['海鸥', '鸽子', '蜥蜴', '流浪猫', '流浪狗'] as const);

export type 小动物行为 = '觅食' | '聚集' | '受惊' | '栖息' | '游荡';

export const 小动物行为序: readonly 小动物行为[] = Object.freeze(['觅食', '聚集', '受惊', '栖息', '游荡'] as const);

export type 小动物触发 = '食物' | '同伴' | '惊扰' | '平静' | '天黑' | '天亮';

export interface 小动物习性 {
  区域权重: Readonly<Record<街面区域, number>>;
  活跃时段: readonly [number, number];
  群体规模: readonly [number, number];
  惊扰半径米: number;
  迁移: Readonly<Record<小动物行为, readonly 小动物行为[]>>;
  材质族: 材质族名;
  持久秒: number;
}

const 通用迁移: Readonly<Record<小动物行为, readonly 小动物行为[]>> = Object.freeze({
  觅食: Object.freeze(['聚集', '受惊', '游荡', '栖息'] as const),
  聚集: Object.freeze(['觅食', '受惊', '游荡'] as const),
  受惊: Object.freeze(['栖息', '游荡', '觅食'] as const),
  栖息: Object.freeze(['觅食', '游荡', '受惊'] as const),
  游荡: Object.freeze(['觅食', '聚集', '栖息', '受惊'] as const)
});

function 小动物习性(行: readonly [number, number, number, number, number, number], 时段: readonly [number, number], 群体: readonly [number, number], 惊扰半径米: number, 材质族: 材质族名, 持久秒: number): 小动物习性 {
  return Object.freeze({
    区域权重: 展开区域权重(行),
    活跃时段: Object.freeze([...时段] as [number, number]),
    群体规模: Object.freeze([...群体] as [number, number]),
    惊扰半径米,
    迁移: 通用迁移,
    材质族,
    持久秒
  });
}

export const 小动物表: Readonly<Record<小动物种类, 小动物习性>> = Object.freeze({
  海鸥: 小动物习性([0.7, 1, 0.3, 0.6, 1, 0.3], Object.freeze([5, 20] as const), Object.freeze([3, 9] as const), 9, '塑料', 30),
  鸽子: 小动物习性([1, 0.5, 1, 0.5, 0.6, 0.7], Object.freeze([5, 21] as const), Object.freeze([4, 14] as const), 6, '塑料', 26),
  蜥蜴: 小动物习性([0.3, 0.6, 0.8, 0.2, 0.6, 0.7], Object.freeze([9, 18] as const), Object.freeze([1, 3] as const), 4, '木材', 18),
  流浪猫: 小动物习性([0.8, 0.7, 0.7, 0.3, 0.7, 0.8], Object.freeze([0, 24] as const), Object.freeze([1, 2] as const), 7, '车漆', 40),
  流浪狗: 小动物习性([0.6, 0.7, 0.5, 0.3, 0.6, 0.8], Object.freeze([6, 23] as const), Object.freeze([1, 3] as const), 11, '车漆', 45)
});

export function 小动物密度(种类: 小动物种类, 区域: 街面区域): number {
  const 习性 = 小动物表[种类];
  return 习性 ? Math.max(0, 习性.区域权重[区域] ?? 0) : 0;
}

export function 小动物该出现(种类: 小动物种类, 区域: 街面区域, 小时: number): boolean {
  if (小动物密度(种类, 区域) <= 0) return false;
  const [起, 止] = 小动物表[种类].活跃时段;
  if (!Number.isFinite(小时)) return true;
  if (起 < 止) return 小时 >= 起 && 小时 < 止;
  return 小时 >= 起 || 小时 < 止;
}

export function 迁移行为(种类: 小动物种类, 当前: 小动物行为, 触发: 小动物触发): 小动物行为 {
  const 习性 = 小动物表[种类];
  if (!习性) return 当前;
  if (触发 === '惊扰') return '受惊';
  if (触发 === '天黑') return '栖息';
  if (触发 === '天亮') return '觅食';
  const 候选 = 习性.迁移[当前] ?? 小动物行为序;
  if (触发 === '食物') return 候选.includes('觅食') ? '觅食' : '游荡';
  if (触发 === '同伴') return 候选.includes('聚集') ? '聚集' : 当前;
  if (触发 === '平静') return 当前 === '受惊' ? '游荡' : 当前;
  return 当前;
}

export function 迁移合法(种类: 小动物种类, 从: 小动物行为, 到: 小动物行为): boolean {
  const 习性 = 小动物表[种类];
  if (!习性) return false;
  return (习性.迁移[从] ?? []).includes(到);
}
