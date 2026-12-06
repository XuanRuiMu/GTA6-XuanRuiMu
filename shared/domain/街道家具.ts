export type 人行道矩形 = { minX: number; maxX: number; minZ: number; maxZ: number };

export type 街边物件类型 =
  | '消防栓'
  | '垃圾桶'
  | '邮筒'
  | '报刊箱'
  | '长椅'
  | '路牌'
  | '交通锥'
  | '路障'
  | '交通标志牌'
  | '停车计时器'
  | '立牌'
  | '花箱'
  | '遮阳篷'
  | '霓虹招牌'
  | '井盖'
  | '地贴'
  | '围挡';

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
  ['邮筒', 1],
  ['报刊箱', 2.2],
  ['长椅', 2],
  ['停车计时器', 2],
  ['交通锥', 1],
  ['路障', 1.2],
  ['交通标志牌', 1.6],
  ['围挡', 1],
  ['花箱', 1.6]
];

export function 选物件类型(掷点: number, 商业权重: number): 街边物件类型 {
  const 权重: [街边物件类型, number][] = 权重表.map(([类型, 权]) => [类型, 权]);
  const 商业 = Math.max(0, 商业权重);
  权重.push(['立牌', 1.8 * 商业]);
  权重.push(['遮阳篷', 3.4 * 商业]);
  权重.push(['霓虹招牌', 4.2 * 商业]);
  let 总和 = 0;
  for (const [, 权] of 权重) 总和 += 权;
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
  建筑表: readonly 建筑矩形[] = []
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
      const 类型 = 选物件类型(确定性哈希(种子值, 4), 密度 >= 0.9 ? 1 : 密度 >= 0.6 ? 0.4 : 0.12);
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
