export type 射击靶靶纸 = {
  id: string;
  x: number;
  y: number;
  z: number;
  朝向: number;
  宽: number;
  高: number;
};

export type 射击记录 = {
  靶纸id: string | null;
  环数: number;
  u: number;
  v: number;
};

export type 射击靶会话 = {
  玩家id: string;
  场地id: string;
  靶纸: readonly 射击靶靶纸[];
  记录: 射击记录[];
  开始毫秒: number;
  上次开火: number;
};

export type 射击靶开火结果 =
  | { ok: true; 靶纸id: string | null; 环数: number; u: number; v: number; 得分: number; 命中数: number; 回合: number; 剩余发数: number }
  | { ok: false; 原因: '无会话' | '不是枪械' | '没有弹药' | '射速限制' | '发数用尽' | '已超时' | '离靶场太远' | '瞄准越界' };

export type 射击靶结算结果 = {
  得分: number;
  命中数: number;
  发射数: number;
  胜利: boolean;
  用时毫秒: number;
};

export const 靶纸宽 = 1;
export const 靶纸高 = 1.4;
export const 靶面半径 = 0.5;
export const 靶心半径 = 0.05;
export const 环宽 = 0.05;
export const 靶位数 = 5;
export const 靶距 = 20;
export const 靶心高度 = 1.4;
export const 每回合发数 = 5;
export const 射击靶回合数 = 3;
export const 射击靶时限毫秒 = 5 * 60 * 1000;
export const 射击靶最远距离 = 30;
export const 最大俯仰 = 1.2;
export const 射击靶胜利环数 = 75;
export const 射击靶金牌环数 = 120;

export function 建靶场(场地id: string, 中心: { x: number; z: number }): 射击靶靶纸[] {
  const 表: 射击靶靶纸[] = [];
  for (let 序号 = 0; 序号 < 靶位数; 序号++) {
    const 偏移 = (序号 - (靶位数 - 1) / 2) * 2;
    表.push(Object.freeze({
      id: `${场地id}-靶-${序号 + 1}`,
      x: 中心.x + 偏移,
      y: 靶心高度,
      z: 中心.z + 靶距,
      朝向: Math.PI,
      宽: 靶纸宽,
      高: 靶纸高
    }));
  }
  return 表;
}

export function 靶场中心(会话: 射击靶会话): { x: number; z: number } {
  const 中 = 会话.靶纸[Math.floor(会话.靶纸.length / 2)] ?? { x: 0, z: 0 };
  return { x: 中.x, z: 中.z - 靶距 };
}

export function 环数(距靶心: number): number {
  if (!Number.isFinite(距靶心) || 距靶心 < 0) return 0;
  if (距靶心 <= 靶心半径) return 10;
  if (距靶心 > 靶面半径) return 0;
  return Math.max(1, 10 - Math.ceil((距靶心 - 靶心半径) / 环宽));
}

function 确定性抖动(种子: number, 序号: number): number {
  let 值 = (Math.imul(种子 ^ (序号 * 2654435761), 2246822519) >>> 0) / 4294967296;
  值 = (值 + Math.imul(序号 + 1, 3266489917) / 4294967296) % 1;
  return 值 * 2 - 1;
}

export function 掷射线(起点: { x: number; y: number; z: number }, heading: number, 俯仰: number, 靶纸表: readonly 射击靶靶纸[]): 射击记录 | null {
  const 水平 = Math.cos(俯仰);
  const 方向 = { x: Math.sin(heading) * 水平, y: Math.sin(俯仰), z: Math.cos(heading) * 水平 };
  let 最近: { 记录: 射击记录; 距离: number } | null = null;
  for (const 靶纸 of 靶纸表) {
    const 法线 = { x: Math.sin(靶纸.朝向), y: 0, z: Math.cos(靶纸.朝向) };
    const 分母 = 方向.x * 法线.x + 方向.z * 法线.z;
    if (Math.abs(分母) < 1e-6) continue;
    const 分子 = (靶纸.x - 起点.x) * 法线.x + (靶纸.z - 起点.z) * 法线.z;
    const t = 分子 / 分母;
    if (!(t > 0) || t > 射击靶最远距离 * 2) continue;
    if (最近 && t >= 最近.距离) continue;
    const 命中点 = { x: 起点.x + 方向.x * t, y: 起点.y + 方向.y * t, z: 起点.z + 方向.z * t };
    const 右 = { x: -法线.z, y: 0, z: 法线.x };
    const u = (命中点.x - 靶纸.x) * 右.x + (命中点.z - 靶纸.z) * 右.z;
    const v = 命中点.y - 靶纸.y;
    if (Math.abs(u) > 靶纸.宽 / 2 || Math.abs(v) > 靶纸.高 / 2) continue;
    const 环 = 环数(Math.hypot(u, v));
    最近 = { 记录: { 靶纸id: 靶纸.id, 环数: 环, u: Math.round(u * 1000) / 1000, v: Math.round(v * 1000) / 1000 }, 距离: t };
  }
  return 最近 ? 最近.记录 : null;
}

export function 建射击靶会话(玩家id: string, 场地id: string, 中心: { x: number; z: number }, 现在: number): 射击靶会话 {
  return { 玩家id, 场地id, 靶纸: 建靶场(场地id, 中心), 记录: [], 开始毫秒: 现在, 上次开火: -Infinity };
}

function 总发数(): number {
  return 每回合发数 * 射击靶回合数;
}

export function 射击靶开火(
  会话: 射击靶会话,
  起点: { x: number; y: number; z: number },
  场地: { x: number; z: number },
  heading: number,
  俯仰: number,
  射速毫秒: number,
  种子: number,
  散布度: number,
  现在: number
): 射击靶开火结果 {
  if (现在 - 会话.开始毫秒 > 射击靶时限毫秒) return { ok: false, 原因: '已超时' };
  if (会话.记录.length >= 总发数()) return { ok: false, 原因: '发数用尽' };
  if (现在 - 会话.上次开火 < Math.max(60, 射速毫秒)) return { ok: false, 原因: '射速限制' };
  if (!Number.isFinite(俯仰) || Math.abs(俯仰) > 最大俯仰) return { ok: false, 原因: '瞄准越界' };
  if (Math.hypot(起点.x - 场地.x, 起点.z - 场地.z) > 射击靶最远距离) return { ok: false, 原因: '离靶场太远' };
  const 散布 = Math.max(0, Math.min(12, 散布度)) * Math.PI / 180;
  const 序号 = 会话.记录.length + 1;
  const 偏航 = heading + 确定性抖动(种子, 序号) * 散布 * 0.5;
  const 偏俯仰 = 俯仰 + 确定性抖动(种子 ^ 0x9e3779b9, 序号) * 散布 * 0.5;
  会话.上次开火 = 现在;
  const 记录 = 掷射线(起点, 偏航, 偏俯仰, 会话.靶纸) ?? { 靶纸id: null, 环数: 0, u: 0, v: 0 };
  会话.记录.push(记录);
  return {
    ok: true,
    ...记录,
    得分: 会话.记录.reduce((和, 项) => 和 + 项.环数, 0),
    命中数: 会话.记录.filter(项 => 项.环数 > 0).length,
    回合: Math.min(射击靶回合数, Math.floor((会话.记录.length - 1) / 每回合发数) + 1),
    剩余发数: Math.max(0, 总发数() - 会话.记录.length)
  };
}

export function 射击靶结算(会话: 射击靶会话, 现在: number): 射击靶结算结果 {
  const 得分 = 会话.记录.reduce((和, 项) => 和 + 项.环数, 0);
  return {
    得分,
    命中数: 会话.记录.filter(项 => 项.环数 > 0).length,
    发射数: 会话.记录.length,
    胜利: 得分 >= 射击靶胜利环数,
    用时毫秒: Math.max(0, 现在 - 会话.开始毫秒)
  };
}

export function 射击靶快照(会话: 射击靶会话, 现在: number): Record<string, unknown> {
  const 得分 = 会话.记录.reduce((和, 项) => 和 + 项.环数, 0);
  return {
    类型: '射击靶',
    玩法id: '射击靶',
    场地id: 会话.场地id,
    靶纸: 会话.靶纸.map(项 => ({ ...项 })),
    回合: Math.min(射击靶回合数, Math.floor(会话.记录.length / 每回合发数) + 1),
    发射数: 会话.记录.length,
    剩余发数: Math.max(0, 总发数() - 会话.记录.length),
    得分,
    命中数: 会话.记录.filter(项 => 项.环数 > 0).length,
    记录: 会话.记录.map(项 => ({ ...项 })),
    剩余毫秒: Math.max(0, 会话.开始毫秒 + 射击靶时限毫秒 - 现在)
  };
}
