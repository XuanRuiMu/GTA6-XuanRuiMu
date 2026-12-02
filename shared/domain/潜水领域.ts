import { 约束水域坐标, 是水域坐标, 水面高度, 最低潜水高度, type 世界坐标 } from './罪恶都市世界.js';

export { 水面高度, 最低潜水高度 };
export const 最大潜水深度 = 90;
export const 潜水参数 = Object.freeze({
  最大氧气: 60,
  氧气消耗每秒: 1,
  下潜速度: 6,
  上潜速度: 8,
  发现半径: 12,
  发现奖励: 250,
  推进最小秒数: 0.05,
  推进最大秒数: 5
});

export type 潜水发现点 = { id: string; x: number; y: number; z: number; 来源: '当前海岸线派生的可玩数据' };
export type 潜水参与者 = { id: string; 坐标: 世界坐标; 存活: boolean; 在载具中: boolean };
export type 潜水动作 = 'enter' | 'exit' | 'vertical';
export type 潜水结果 = { ok: true; reason: 'ENTERED' | 'EXITED' | 'INPUT_ACCEPTED' } | { ok: false; reason: 'INVALID_ACTION' | 'INVALID_ID' | 'NOT_ALIVE' | 'IN_VEHICLE' | 'INVALID_POSITION' | 'NOT_IN_WATER' | 'ALREADY_ACTIVE' | 'NOT_ACTIVE' | 'INVALID_INPUT' };
export type 发现结果 = { ok: true; reason: 'DISCOVERED'; reward: number } | { ok: false; reason: 'INVALID_ID' | 'NOT_ACTIVE' | 'UNKNOWN_POINT' | 'ALREADY_FOUND' | 'OUT_OF_RANGE' | 'INVALID_TIMESTAMP' | 'STALE_REQUEST' };
export type 潜水快照 = { active: boolean; position: 世界坐标; verticalInput: number; oxygen: number; elapsed: number; foundIds: string[] };

const 发现点坐标: ReadonlyArray<{ x: number; y: number; z: number }> = Object.freeze([
  { x: -2097, y: -6, z: -7050 },
  { x: -2117, y: -8, z: -6258 },
  { x: 1333, y: -10, z: -5576 },
  { x: -2087, y: -12, z: -4280 },
  { x: 1549, y: -14, z: -3910 },
  { x: -2067, y: -16, z: -2992 },
  { x: -2047, y: -6, z: -1672 },
  { x: 1383, y: -8, z: -1326 },
  { x: -2038, y: -10, z: -837 },
  { x: -1933, y: -12, z: -294 },
  { x: -2024, y: -14, z: 243 },
  { x: 1233, y: -16, z: 528 },
  { x: 1363, y: -6, z: 972 },
  { x: 1409, y: -8, z: 1408 },
  { x: -1868, y: -10, z: 1605 },
  { x: -1749, y: -12, z: 1796 },
  { x: -1603, y: -14, z: 1962 },
  { x: -1578, y: -16, z: 2279 },
  { x: -1527, y: -6, z: 2602 },
  { x: -1135, y: -8, z: 3178 },
  { x: -815, y: -10, z: 3882 },
  { x: -1528, y: -12, z: 2600 },
  { x: -660, y: -14, z: 4427 },
  { x: -559, y: -16, z: 4586 },
  { x: 1220, y: -6, z: 5009 },
  { x: -456, y: -8, z: 5378 },
  { x: -519, y: -10, z: 5524 },
  { x: 917, y: -12, z: 5606 },
  { x: -284, y: -14, z: 6055 },
  { x: -52, y: -16, z: 6268 },
  { x: 582, y: -6, z: 6373 },
  { x: 514, y: -8, z: 6475 },
  { x: 317, y: -10, z: 6508 }
]);

export const 发现注册表: readonly 潜水发现点[] = Object.freeze(
  发现点坐标.map((point, index) => Object.freeze({
    id: `水下发现-${String(index + 1).padStart(2, '0')}`,
    ...point,
    来源: '当前海岸线派生的可玩数据'
  }))
);

export type 水域目的地 = { id: string; x: number; z: number; heading: number; titleKey: string; 类别: '水域'; 来源: '当前海岸线派生的可玩数据' };

export const 水域目的地注册表: readonly 水域目的地[] = Object.freeze(
  发现注册表.map((点, 序号) => {
    const 水面 = 约束水域坐标({ x: 点.x, y: 水面高度, z: 点.z });
    return Object.freeze({
      id: `qianshui${String(序号 + 1).padStart(2, '0')}`,
      x: 水面.x,
      z: 水面.z,
      heading: 0,
      titleKey: '地点.水下发现点',
      类别: '水域' as const,
      来源: '当前海岸线派生的可玩数据'
    });
  })
);

const 水域目的地索引 = new Map(水域目的地注册表.map(目的地 => [目的地.id, 目的地]));

export function 解析水域目的地(id: unknown): 水域目的地 | null {
  return typeof id === 'string' ? 水域目的地索引.get(id) ?? null : null;
}

export type 潜水状态 = { active: boolean; position: 世界坐标; verticalInput: number; oxygen: number; elapsed: number; foundIds: Set<string>; player: 潜水参与者 };
const 合法编号 = (id: unknown): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64;
const 坐标有效 = (value: unknown): value is 世界坐标 => {
  if (!value || typeof value !== 'object') return false;
  const point = value as Partial<世界坐标>;
  return [point.x, point.y, point.z].every(值 => typeof 值 === 'number' && Number.isFinite(值));
};
const 在水中 = (point: 世界坐标): boolean => {
  return 是水域坐标(point);
};
const 复制坐标 = (point: 世界坐标): 世界坐标 => ({ x: point.x, y: point.y, z: point.z });
const 成功 = (reason: 'ENTERED' | 'EXITED' | 'INPUT_ACCEPTED'): 潜水结果 => ({ ok: true, reason });
const 失败 = (reason: Extract<潜水结果, { ok: false }>['reason']): 潜水结果 => ({ ok: false, reason });

export class 潜水领域 {
  private readonly 状态 = new Map<string, 潜水状态>();
  private readonly 发现索引 = new Map(发现注册表.map(point => [point.id, point]));

  进入(id: unknown, player: 潜水参与者 | null | undefined, action: unknown, input: unknown = 0): 潜水结果 {
    if (!合法编号(id)) return 失败('INVALID_ID');
    if (action === 'exit') return this.退出(id);
    if (action === 'vertical') return this.输入(id, player, action, input);
    if (action !== 'enter') return 失败('INVALID_ACTION');
    if (!player) return 失败('INVALID_POSITION');
    if (!player.存活) return 失败('NOT_ALIVE');
    if (player.在载具中) return 失败('IN_VEHICLE');
    if (!坐标有效(player.坐标)) return 失败('INVALID_POSITION');
    if (!在水中(player.坐标)) return 失败('NOT_IN_WATER');
    if (this.状态.get(id)?.active) return 失败('ALREADY_ACTIVE');
    const 起始位置 = 复制坐标(player.坐标);
    起始位置.y = Math.max(水面高度 - 最大潜水深度, Math.min(水面高度, player.坐标.y));
    const 已发现 = this.状态.get(id)?.foundIds ?? new Set<string>();
    this.状态.set(id, { active: true, position: 起始位置, verticalInput: 0, oxygen: 潜水参数.最大氧气, elapsed: 0, foundIds: 已发现, player });
    return 成功('ENTERED');
  }

  输入(id: unknown, player: 潜水参与者 | null | undefined, action: unknown, input: unknown = 0): 潜水结果 {
    if (!合法编号(id)) return 失败('INVALID_ID');
    if (action === 'enter') return this.进入(id, player, action, input);
    if (action === 'exit') return this.退出(id);
    if (action !== 'vertical') return 失败('INVALID_ACTION');
    const state = this.状态.get(id);
    if (!state?.active) return 失败('NOT_ACTIVE');
    if (typeof input !== 'number' || !Number.isFinite(input)) state.verticalInput = 0;
    else state.verticalInput = Math.max(-1, Math.min(1, input));
    return 成功('INPUT_ACCEPTED');
  }

  退出(id: unknown): 潜水结果 {
    if (!合法编号(id)) return 失败('INVALID_ID');
    const state = this.状态.get(id);
    if (!state?.active) return 失败('NOT_ACTIVE');
    state.active = false;
    state.verticalInput = 0;
    state.position = { ...state.position, y: 水面高度 };
    state.player.坐标 = 复制坐标(state.position);
    return 成功('EXITED');
  }

  推进(id: unknown, seconds: unknown): 潜水快照 | null {
    if (!合法编号(id)) return null;
    if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return null;
    if (seconds < 潜水参数.推进最小秒数 || seconds > 潜水参数.推进最大秒数) return null;
    if (seconds > 2 && (seconds % 1 !== 0 && seconds % 0.05 !== 0)) return null;
    const state = this.状态.get(id);
    if (!state?.active) return null;
    const 步长 = seconds;
    const 垂直速度 = state.verticalInput < 0 ? 潜水参数.下潜速度 : 潜水参数.上潜速度;
    const 新高度 = state.position.y + state.verticalInput * 垂直速度 * 步长;
    state.position.y = Math.max(最低潜水高度, Math.min(水面高度, Math.round(新高度 * 100) / 100));
    state.elapsed = Math.round((state.elapsed + 步长) * 100) / 100;
    state.oxygen = Math.max(0, Math.round((state.oxygen - 潜水参数.氧气消耗每秒 * 步长) * 100) / 100);
    if (state.oxygen === 0) {
      state.active = false;
      state.verticalInput = 0;
      state.position = { ...state.position, y: 水面高度 };
    }
    state.player.坐标 = 复制坐标(state.position);
    return this.复制状态(state);
  }

  发现(id: unknown, pointId: unknown, _observed: unknown, serverTime: unknown): 发现结果 {
    if (!合法编号(id) || typeof pointId !== 'string') return { ok: false, reason: 'INVALID_ID' };
    if (typeof serverTime !== 'number' || !Number.isFinite(serverTime) || serverTime < 0 || serverTime > 1e15) return { ok: false, reason: 'INVALID_TIMESTAMP' };
    const state = this.状态.get(id);
    if (!state?.active) return { ok: false, reason: 'NOT_ACTIVE' };
    if (serverTime < state.elapsed) return { ok: false, reason: 'STALE_REQUEST' };
    if (state.oxygen === 0) return { ok: false, reason: 'NOT_ACTIVE' };
    const point = this.发现索引.get(pointId);
    if (!point) return { ok: false, reason: 'UNKNOWN_POINT' };
    if (state.foundIds.has(pointId)) return { ok: false, reason: 'ALREADY_FOUND' };
    if (!坐标有效(state.position)) return { ok: false, reason: 'OUT_OF_RANGE' };
    const 距离 = Math.hypot(state.position.x - point.x, state.position.y - point.y, state.position.z - point.z);
    if (距离 > 潜水参数.发现半径) return { ok: false, reason: 'OUT_OF_RANGE' };
    state.foundIds.add(pointId);
    state.player.坐标 = 复制坐标(state.position);
    return { ok: true, reason: 'DISCOVERED', reward: 潜水参数.发现奖励 };
  }

  同步坐标(id: unknown, 坐标: unknown): boolean {
    if (!合法编号(id) || !坐标有效(坐标)) return false;
    const state = this.状态.get(id);
    if (!state?.active) return false;
    if (!在水中(坐标)) return false;
    const 水平距离 = Math.hypot(坐标.x - state.position.x, 坐标.z - state.position.z);
    if (水平距离 > 5) return false;
    state.position.x = 坐标.x;
    state.position.y = 坐标.y;
    state.position.z = 坐标.z;
    state.player.坐标 = 复制坐标(state.position);
    return true;
  }

  移除(id: unknown): void {
    if (合法编号(id)) this.状态.delete(id);
  }

  存档(id: unknown): string[] {
    if (!合法编号(id)) return [];
    const state = this.状态.get(id);
    return state ? [...state.foundIds].filter(pointId => this.发现索引.has(pointId)) : [];
  }

  恢复(id: unknown, player: 潜水参与者 | null | undefined, save: unknown, 活动 = false, 氧气: number = 潜水参数.最大氧气): boolean {
    if (!合法编号(id) || !Array.isArray(save) || this.状态.has(id)) return false;
    if (!player || !player.存活 || player.在载具中 || !坐标有效(player.坐标)) return false;
    if (活动 && !在水中(player.坐标)) return false;
    const foundIds = new Set<string>();
    for (const pointId of save) {
      if (!合法编号(pointId) || !this.发现索引.has(pointId)) continue;
      foundIds.add(pointId);
    }
    const 起始位置 = 复制坐标(player.坐标);
    if (活动) 起始位置.y = Math.max(水面高度 - 最大潜水深度, Math.min(水面高度, player.坐标.y));
    const 恢复氧气 = 活动 ? Math.max(1, Math.min(潜水参数.最大氧气, Number.isFinite(氧气) ? Math.round(氧气) : 潜水参数.最大氧气)) : 潜水参数.最大氧气;
    this.状态.set(id, { active: 活动, position: 起始位置, verticalInput: 0, oxygen: 恢复氧气, elapsed: 0, foundIds, player });
    return true;
  }

  快照(id: unknown): 潜水快照 | null {
    if (!合法编号(id)) return null;
    const state = this.状态.get(id);
    return state ? this.复制状态(state) : null;
  }

  private 复制状态(state: 潜水状态): 潜水快照 {
    return { active: state.active, position: 复制坐标(state.position), verticalInput: state.verticalInput, oxygen: state.oxygen, elapsed: state.elapsed, foundIds: [...state.foundIds] };
  }
}
