import { 篮筐注册表, 篮筐总数, 篮筐达标数 } from './篮球场地.js';
import { 约束世界坐标, 是可行走陆地, 是水域坐标, 水面高度, 玩家出生坐标, 城市边界 } from './罪恶都市世界.js';

export type 篮筐锚点 = {
  id: string;
  x: number;
  z: number;
  命中半径: number;
  真实点位: boolean;
  派生依据: string;
  来源: '当前街区派生的可玩数据';
};

export type 篮筐进度 = {
  已进数: number;
  总数: number;
  达标数: number;
  是否达标: boolean;
  未进篮筐: readonly string[];
  重复上报: readonly string[];
  未知编号: readonly string[];
};

export const 篮筐命中半径 = 4;
export const 篮筐最小间距 = 24;

const 方向表: readonly (readonly [number, number])[] = Object.freeze([
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1]
]);

function 编号(序号: number): string {
  return `篮筐-${序号 < 100 ? String(序号).padStart(2, '0') : String(序号)}`;
}

function 可行(x: number, z: number, 已落: readonly { x: number; z: number }[]): boolean {
  if (x <= 城市边界.最小X || x >= 城市边界.最大X || z <= 城市边界.最小Z || z >= 城市边界.最大Z) return false;
  if (!是可行走陆地({ x, y: 0, z })) return false;
  if (是水域坐标({ x, y: 水面高度, z })) return false;
  for (const 点 of 已落) if (Math.hypot(点.x - x, 点.z - z) < 篮筐最小间距) return false;
  return true;
}

function 派生锚点(): readonly 篮筐锚点[] {
  const 真实 = 篮筐注册表[0];
  const 锚点表: 篮筐锚点[] = [
    Object.freeze({
      id: 真实.id,
      x: 真实.x,
      z: 真实.z,
      命中半径: 篮筐命中半径,
      真实点位: true,
      派生依据: '沿用现有真实篮筐（篮球场地中心），不改坐标',
      来源: '当前街区派生的可玩数据' as const
    })
  ];
  const 已落 = [{ x: 真实.x, z: 真实.z }];
  for (let 序号 = 2; 序号 <= 篮筐总数; 序号++) {
    let 找到: { x: number; z: number } | null = null;
    for (let 尝试 = 0; 尝试 < 3000; 尝试++) {
      const 基点 = 玩家出生坐标(`篮筐-${序号}-${尝试}`);
      const 方向 = 方向表[(序号 * 3 + 尝试) % 8];
      const 偏移 = 4 + ((序号 + 尝试) % 4) * 3;
      const 点 = 约束世界坐标({ x: 基点.x + 方向[0] * 偏移, z: 基点.z + 方向[1] * 偏移 });
      if (!可行(点.x, 点.z, 已落)) continue;
      找到 = { x: 点.x, z: 点.z };
      break;
    }
    if (!找到) throw new Error(`篮筐点位派生失败：第 ${序号} 个（已落 ${已落.length} 个）`);
    已落.push(找到);
    锚点表.push(
      Object.freeze({
        id: 编号(序号),
        x: 找到.x,
        z: 找到.z,
        命中半径: 篮筐命中半径,
        真实点位: false,
        派生依据: `R2 从路网候选取点（种子 篮筐-${序号}-*，约束后落在可行走陆地，与同类间距 ≥ ${篮筐最小间距} 米）`,
        来源: '当前街区派生的可玩数据' as const
      })
    );
  }
  return Object.freeze(锚点表);
}

export const 篮筐点位表: readonly 篮筐锚点[] = 派生锚点();

if (篮筐点位表.length !== 篮筐总数) throw new Error(`篮筐点位表数量 ${篮筐点位表.length} 与 篮筐总数 ${篮筐总数} 不一致`);

const 篮筐索引 = new Map(篮筐点位表.map((锚点) => [锚点.id, 锚点]));

export function 按编号取篮筐(id: unknown): 篮筐锚点 | null {
  return typeof id === 'string' ? 篮筐索引.get(id) ?? null : null;
}

export function 最近篮筐锚点(x: number, z: number, 最大距离: number = Number.POSITIVE_INFINITY): 篮筐锚点 | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  let 最近: 篮筐锚点 | null = null;
  let 最近距离 = 最大距离;
  for (const 锚点 of 篮筐点位表) {
    const 距离 = Math.hypot(锚点.x - x, 锚点.z - z);
    if (距离 <= 最近距离) {
      最近距离 = 距离;
      最近 = 锚点;
    }
  }
  return 最近;
}

export function 计算篮筐进度(已进编号: Iterable<string>): 篮筐进度 {
  const 计数 = new Map<string, number>();
  for (const 编号值 of 已进编号) {
    if (typeof 编号值 !== 'string') continue;
    计数.set(编号值, (计数.get(编号值) ?? 0) + 1);
  }
  const 已进 = new Set<string>();
  const 重复上报: string[] = [];
  const 未知编号: string[] = [];
  for (const [编号值, 次数] of 计数) {
    if (!篮筐索引.has(编号值)) {
      未知编号.push(编号值);
      continue;
    }
    已进.add(编号值);
    if (次数 > 1) 重复上报.push(编号值);
  }
  const 未进篮筐 = 篮筐点位表.filter((锚点) => !已进.has(锚点.id)).map((锚点) => 锚点.id);
  return Object.freeze({
    已进数: 已进.size,
    总数: 篮筐总数,
    达标数: 篮筐达标数,
    是否达标: 已进.size >= 篮筐达标数,
    未进篮筐: Object.freeze(未进篮筐),
    重复上报: Object.freeze(重复上报),
    未知编号: Object.freeze(未知编号)
  });
}
