export type 无人机环 = {
  id: string;
  序号: number;
  x: number;
  y: number;
  z: number;
  朝向: number;
  半径: number;
};

export type 无人机输入 = { 前: number; 右: number; 上: number };

export type 无人机会话 = {
  玩家id: string;
  场地id: string;
  中心: { x: number; z: number };
  环表: readonly 无人机环[];
  位置: { x: number; y: number; z: number };
  速度: { x: number; y: number; z: number };
  已穿: number[];
  开始毫秒: number;
  失控: string | null;
};

export type 无人机结算结果 = {
  环数: number;
  总环数: number;
  完成: boolean;
  胜利: boolean;
  用时毫秒: number;
  失控: string | null;
};

export const 无人机环半径 = 3;
export const 无人机环数 = 5;
export const 无人机限高 = 120;
export const 无人机最低高 = 1.2;
export const 无人机活动半径 = 140;
export const 无人机最大速度 = 18;
export const 无人机加速度 = 14;
export const 无人机阻尼 = 1.6;
export const 无人机时限毫秒 = 120 * 1000;
export const 无人机胜利环数 = 3;
export const 无人机机体半径 = 0.6;
export const 无人机环净空 = 6;

export type 楼顶高度探测 = (x: number, z: number, 半径: number) => number;

export function 建无人机赛道(场地id: string, 中心: { x: number; z: number }, 楼顶高度?: 楼顶高度探测): 无人机环[] {
  const 表: 无人机环[] = [];
  let 上一高度 = 0;
  for (let 序号 = 0; 序号 < 无人机环数; 序号++) {
    const 角 = (序号 / 无人机环数) * Math.PI * 2;
    const 半径 = 60;
    const x = 中心.x + Math.sin(角) * 半径;
    const z = 中心.z + Math.cos(角) * 半径;
    const 楼顶 = 楼顶高度 ? 楼顶高度(x, z, 无人机机体半径) : 0;
    const 高度 = Math.min(无人机限高 - 4, Math.max(14 + 序号 * 7, 上一高度 + 7, 楼顶 + 无人机环净空));
    上一高度 = 高度;
    表.push(Object.freeze({ id: `${场地id}-环-${序号 + 1}`, 序号, x, y: 高度, z, 朝向: 角 + Math.PI, 半径: 无人机环半径 }));
  }
  return 表;
}

export function 建无人机会话(玩家id: string, 场地id: string, 中心: { x: number; z: number }, 现在: number, 楼顶高度?: 楼顶高度探测): 无人机会话 {
  return {
    玩家id,
    场地id,
    中心: { ...中心 },
    环表: 建无人机赛道(场地id, 中心, 楼顶高度),
    位置: { x: 中心.x, y: 6, z: 中心.z },
    速度: { x: 0, y: 0, z: 0 },
    已穿: [],
    开始毫秒: 现在,
    失控: null
  };
}

export function 下一个环(会话: 无人机会话): 无人机环 | null {
  return 会话.环表[会话.已穿.length] ?? null;
}

function 单位速度(输入: 无人机输入): { x: number; y: number; z: number; 长: number } {
  const 前 = Number.isFinite(输入.前) ? Math.max(-1, Math.min(1, 输入.前)) : 0;
  const 右 = Number.isFinite(输入.右) ? Math.max(-1, Math.min(1, 输入.右)) : 0;
  const 上 = Number.isFinite(输入.上) ? Math.max(-1, Math.min(1, 输入.上)) : 0;
  const 长 = Math.hypot(前, 右, 上);
  return { x: 右, y: 上, z: 前, 长 };
}

function 穿环判定(会话: 无人机会话, 旧位置: { x: number; y: number; z: number }): boolean {
  const 目标 = 下一个环(会话);
  if (!目标) return false;
  const 法线 = { x: Math.sin(目标.朝向), y: 0, z: Math.cos(目标.朝向) };
  const 位移 = { x: 会话.位置.x - 旧位置.x, y: 会话.位置.y - 旧位置.y, z: 会话.位置.z - 旧位置.z };
  const 分母 = 位移.x * 法线.x + 位移.z * 法线.z;
  if (Math.abs(分母) < 1e-6) return false;
  const 分子 = (目标.x - 旧位置.x) * 法线.x + (目标.z - 旧位置.z) * 法线.z;
  const t = 分子 / 分母;
  if (!(t >= 0 && t <= 1)) return false;
  const 命中 = { x: 旧位置.x + 位移.x * t, y: 旧位置.y + 位移.y * t, z: 旧位置.z + 位移.z * t };
  if (Math.hypot(命中.x - 目标.x, 命中.z - 目标.z, 命中.y - 目标.y) > 目标.半径) return false;
  会话.已穿.push(目标.序号);
  return true;
}

export function 推进无人机(会话: 无人机会话, 输入: 无人机输入, dt: number, 现在: number): void {
  if (会话.失控 || 现在 - 会话.开始毫秒 > 无人机时限毫秒) return;
  const 步长 = Number.isFinite(dt) && dt > 0 ? Math.min(0.5, dt) : 0;
  if (步长 === 0) return;
  const 意图 = 单位速度(输入);
  const 增益 = 意图.长 > 1 ? 1 / 意图.长 : 1;
  const 阻尼系数 = Math.exp(-无人机阻尼 * 步长);
  会话.速度.x = 会话.速度.x * 阻尼系数 + 意图.x * 增益 * 无人机加速度 * 步长;
  会话.速度.y = 会话.速度.y * 阻尼系数 + 意图.y * 增益 * 无人机加速度 * 步长;
  会话.速度.z = 会话.速度.z * 阻尼系数 + 意图.z * 增益 * 无人机加速度 * 步长;
  const 速度长 = Math.hypot(会话.速度.x, 会话.速度.y, 会话.速度.z);
  if (速度长 > 无人机最大速度) {
    const 缩放 = 无人机最大速度 / 速度长;
    会话.速度.x *= 缩放;
    会话.速度.y *= 缩放;
    会话.速度.z *= 缩放;
  }
  const 旧位置 = { ...会话.位置 };
  会话.位置.x += 会话.速度.x * 步长;
  会话.位置.y += 会话.速度.y * 步长;
  会话.位置.z += 会话.速度.z * 步长;
  if (会话.位置.y < 无人机最低高) {
    会话.位置.y = 无人机最低高;
    会话.速度.y = Math.max(0, 会话.速度.y);
    if (速度长 > 无人机最大速度 * 0.85) 会话.失控 = '撞地';
  }
  if (会话.位置.y > 无人机限高) {
    会话.位置.y = 无人机限高;
    会话.速度.y = Math.min(0, 会话.速度.y);
  }
  const 水平距离 = Math.hypot(会话.位置.x - 会话.中心.x, 会话.位置.z - 会话.中心.z);
  if (水平距离 > 无人机活动半径) {
    会话.失控 = '飞出场地';
    const 缩放 = 无人机活动半径 / 水平距离;
    会话.位置.x = 会话.中心.x + (会话.位置.x - 会话.中心.x) * 缩放;
    会话.位置.z = 会话.中心.z + (会话.位置.z - 会话.中心.z) * 缩放;
    会话.速度.x = 0;
    会话.速度.z = 0;
    return;
  }
  穿环判定(会话, 旧位置);
}

export function 判定撞楼(会话: 无人机会话, 楼顶高度: (x: number, z: number, 半径: number) => number): boolean {
  if (会话.失控) return false;
  const 顶 = 楼顶高度(会话.位置.x, 会话.位置.z, 无人机机体半径);
  if (!(顶 > 0) || 会话.位置.y >= 顶) return false;
  会话.失控 = '撞楼';
  return true;
}

export function 无人机结算(会话: 无人机会话, 现在: number): 无人机结算结果 {
  const 环数 = 会话.已穿.length;
  return {
    环数,
    总环数: 会话.环表.length,
    完成: 环数 >= 会话.环表.length,
    胜利: 环数 >= 无人机胜利环数,
    用时毫秒: Math.max(0, 现在 - 会话.开始毫秒),
    失控: 会话.失控
  };
}

export function 无人机快照(会话: 无人机会话, 现在: number): Record<string, unknown> {
  const 下一个 = 下一个环(会话);
  return {
    类型: '无人机',
    玩法id: '无人机',
    场地id: 会话.场地id,
    无人机: { ...会话.位置 },
    朝向: Math.hypot(会话.速度.x, 会话.速度.z) > 0.5 ? Math.atan2(会话.速度.x, 会话.速度.z) : 0,
    速度: Math.round(Math.hypot(会话.速度.x, 会话.速度.y, 会话.速度.z) * 10) / 10,
    高度: Math.round(会话.位置.y * 10) / 10,
    环表: 会话.环表.map(项 => ({ ...项 })),
    已穿: [...会话.已穿],
    下一个环: 下一个 ? { ...下一个 } : null,
    环数: 会话.已穿.length,
    总环数: 会话.环表.length,
    失控: 会话.失控,
    剩余毫秒: Math.max(0, 会话.开始毫秒 + 无人机时限毫秒 - 现在)
  };
}
