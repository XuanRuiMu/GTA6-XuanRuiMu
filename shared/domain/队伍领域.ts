export const 队伍参数 = Object.freeze({
  成员上限: 4,
  邀请有效毫秒: 60000,
  邀请上限: 20,
  拒绝冷却毫秒: 120000,
  邀请编号长度上限: 128
});

export type 队伍拒绝码 =
  | 'TEAM_ALREADY_IN'
  | 'TEAM_NOT_IN'
  | 'TEAM_FULL'
  | 'TEAM_TARGET_MISSING'
  | 'TEAM_TARGET_IN_TEAM'
  | 'TEAM_INVITE_MISSING'
  | 'TEAM_INVITE_EXPIRED'
  | 'TEAM_COOLDOWN'
  | 'TEAM_NOT_LEADER'
  | 'TEAM_TARGET_NOT_IN'
  | 'TEAM_SELF'
  | 'TEAM_INVITE_LIMIT';

export const 队伍拒绝文案键: Readonly<Record<队伍拒绝码, string>> = Object.freeze({
  TEAM_ALREADY_IN: '队伍.拒绝.已在队伍',
  TEAM_NOT_IN: '队伍.拒绝.未在队伍',
  TEAM_FULL: '队伍.拒绝.队伍已满',
  TEAM_TARGET_MISSING: '队伍.拒绝.对方不存在',
  TEAM_TARGET_IN_TEAM: '队伍.拒绝.对方已在队伍',
  TEAM_INVITE_MISSING: '队伍.拒绝.邀请不存在',
  TEAM_INVITE_EXPIRED: '队伍.拒绝.邀请已过期',
  TEAM_COOLDOWN: '队伍.拒绝.邀请冷却',
  TEAM_NOT_LEADER: '队伍.拒绝.非队长',
  TEAM_TARGET_NOT_IN: '队伍.拒绝.目标不在队伍',
  TEAM_SELF: '队伍.拒绝.不能邀请自己',
  TEAM_INVITE_LIMIT: '队伍.拒绝.邀请过多'
});

export type 队伍成员项 = { id: string; 加入毫秒: number };

export type 队伍记录 = { id: string; 队长id: string; 成员: 队伍成员项[]; 创建毫秒: number };

export type 队伍邀请 = { id: string; 队伍id: string; 邀请人id: string; 被邀请人id: string; 创建毫秒: number; 过期毫秒: number };

export type 队伍状态 = {
  序号: number;
  队伍表: Record<string, 队伍记录>;
  成员队伍: Record<string, string>;
  邀请表: Record<string, 队伍邀请>;
  拒绝冷却: Record<string, number>;
};

export type 队伍成员视图 = { id: string; 队长: boolean };

export type 队伍视图 = { 队伍id: string; 队长id: string; 成员: 队伍成员视图[]; 成员数: number; 上限: number };

export type 队伍邀请视图 = { 编号: string; 队伍id: string; 邀请人id: string; 剩余毫秒: number };

export type 队伍结果 = { ok: true; 队伍: 队伍记录 } | { ok: false; 码: 队伍拒绝码 };

export function 建队伍状态(): 队伍状态 {
  return { 序号: 0, 队伍表: {}, 成员队伍: {}, 邀请表: {}, 拒绝冷却: {} };
}

export function 取玩家队伍(状态: 队伍状态, 玩家id: string): 队伍记录 | null {
  const 队伍id = 状态.成员队伍[玩家id];
  return 队伍id ? 状态.队伍表[队伍id] ?? null : null;
}

export function 建队伍(状态: 队伍状态, 队长id: string, 现在: number): 队伍结果 {
  if (取玩家队伍(状态, 队长id)) return { ok: false, 码: 'TEAM_ALREADY_IN' };
  状态.序号 += 1;
  const 队伍: 队伍记录 = { id: `队伍:${状态.序号}`, 队长id, 成员: [{ id: 队长id, 加入毫秒: 现在 }], 创建毫秒: 现在 };
  状态.队伍表[队伍.id] = 队伍;
  状态.成员队伍[队长id] = 队伍.id;
  return { ok: true, 队伍 };
}

export function 邀请加入(状态: 队伍状态, 邀请人id: string, 被邀请人id: string, 玩家存在: boolean, 现在: number):
  { ok: true; 邀请: 队伍邀请 } | { ok: false; 码: 队伍拒绝码 } {
  if (邀请人id === 被邀请人id) return { ok: false, 码: 'TEAM_SELF' };
  const 队伍 = 取玩家队伍(状态, 邀请人id);
  if (!队伍) return { ok: false, 码: 'TEAM_NOT_IN' };
  if (!玩家存在) return { ok: false, 码: 'TEAM_TARGET_MISSING' };
  if (取玩家队伍(状态, 被邀请人id)) return { ok: false, 码: 'TEAM_TARGET_IN_TEAM' };
  if (队伍.成员.length >= 队伍参数.成员上限) return { ok: false, 码: 'TEAM_FULL' };
  const 冷却 = 状态.拒绝冷却[`${被邀请人id}:${队伍.id}`];
  if (冷却 !== undefined && 冷却 > 现在) return { ok: false, 码: 'TEAM_COOLDOWN' };
  const 已有 = Object.values(状态.邀请表).filter(邀请 => 邀请.队伍id === 队伍.id);
  if (已有.length >= 队伍参数.邀请上限) return { ok: false, 码: 'TEAM_INVITE_LIMIT' };
  for (const [键, 邀请] of Object.entries(状态.邀请表)) if (邀请.被邀请人id === 被邀请人id && 邀请.队伍id === 队伍.id) delete 状态.邀请表[键];
  状态.序号 += 1;
  const 邀请: 队伍邀请 = { id: `邀请:${队伍.id}:${被邀请人id}:${状态.序号}`, 队伍id: 队伍.id, 邀请人id, 被邀请人id, 创建毫秒: 现在, 过期毫秒: 现在 + 队伍参数.邀请有效毫秒 };
  状态.邀请表[邀请.id] = 邀请;
  return { ok: true, 邀请 };
}

export function 接受邀请(状态: 队伍状态, 玩家id: string, 邀请id: string, 现在: number): 队伍结果 {
  const 邀请 = 状态.邀请表[邀请id];
  if (!邀请 || 邀请.被邀请人id !== 玩家id) return { ok: false, 码: 'TEAM_INVITE_MISSING' };
  if (邀请.过期毫秒 <= 现在) {
    delete 状态.邀请表[邀请id];
    return { ok: false, 码: 'TEAM_INVITE_EXPIRED' };
  }
  if (取玩家队伍(状态, 玩家id)) return { ok: false, 码: 'TEAM_ALREADY_IN' };
  const 队伍 = 状态.队伍表[邀请.队伍id];
  if (!队伍) {
    delete 状态.邀请表[邀请id];
    return { ok: false, 码: 'TEAM_INVITE_MISSING' };
  }
  if (队伍.成员.length >= 队伍参数.成员上限) return { ok: false, 码: 'TEAM_FULL' };
  队伍.成员.push({ id: 玩家id, 加入毫秒: 现在 });
  状态.成员队伍[玩家id] = 队伍.id;
  for (const [键, 项] of Object.entries(状态.邀请表)) if (项.被邀请人id === 玩家id) delete 状态.邀请表[键];
  return { ok: true, 队伍 };
}

export function 拒绝邀请(状态: 队伍状态, 玩家id: string, 邀请id: string, 现在: number): boolean {
  const 邀请 = 状态.邀请表[邀请id];
  if (!邀请 || 邀请.被邀请人id !== 玩家id) return false;
  delete 状态.邀请表[邀请id];
  if (状态.队伍表[邀请.队伍id]) 状态.拒绝冷却[`${玩家id}:${邀请.队伍id}`] = 现在 + 队伍参数.拒绝冷却毫秒;
  清理过期邀请(状态, 现在);
  return true;
}

export type 离队结果 = { ok: true; 解散: boolean; 新队长?: string } | { ok: false; 码: 队伍拒绝码 };

export function 离开队伍(状态: 队伍状态, 玩家id: string, _现在: number): 离队结果 {
  const 队伍 = 取玩家队伍(状态, 玩家id);
  if (!队伍) return { ok: false, 码: 'TEAM_NOT_IN' };
  const 位置 = 队伍.成员.findIndex(项 => 项.id === 玩家id);
  if (位置 >= 0) 队伍.成员.splice(位置, 1);
  delete 状态.成员队伍[玩家id];
  for (const [键, 邀请] of Object.entries(状态.邀请表)) if (邀请.被邀请人id === 玩家id) delete 状态.邀请表[键];
  if (队伍.成员.length === 0) {
    删除队伍(状态, 队伍.id);
    return { ok: true, 解散: true };
  }
  if (队伍.队长id === 玩家id) {
    队伍.队长id = 队伍.成员[0].id;
    return { ok: true, 解散: false, 新队长: 队伍.队长id };
  }
  return { ok: true, 解散: false };
}

export function 踢出成员(状态: 队伍状态, 队长id: string, 目标id: string, 现在: number): 离队结果 {
  const 队伍 = 取玩家队伍(状态, 队长id);
  if (!队伍) return { ok: false, 码: 'TEAM_NOT_IN' };
  if (队伍.队长id !== 队长id) return { ok: false, 码: 'TEAM_NOT_LEADER' };
  if (目标id === 队长id) return { ok: false, 码: 'TEAM_SELF' };
  const 目标队伍 = 取玩家队伍(状态, 目标id);
  if (!目标队伍 || 目标队伍.id !== 队伍.id) return { ok: false, 码: 'TEAM_TARGET_NOT_IN' };
  const 位置 = 队伍.成员.findIndex(项 => 项.id === 目标id);
  if (位置 >= 0) 队伍.成员.splice(位置, 1);
  delete 状态.成员队伍[目标id];
  for (const [键, 邀请] of Object.entries(状态.邀请表)) if (邀请.被邀请人id === 目标id) delete 状态.邀请表[键];
  清理过期邀请(状态, 现在);
  return { ok: true, 解散: false };
}

export function 转移队长(状态: 队伍状态, 队长id: string, 新队长id: string): 队伍结果 {
  const 队伍 = 取玩家队伍(状态, 队长id);
  if (!队伍) return { ok: false, 码: 'TEAM_NOT_IN' };
  if (队伍.队长id !== 队长id) return { ok: false, 码: 'TEAM_NOT_LEADER' };
  if (新队长id === 队长id) return { ok: false, 码: 'TEAM_SELF' };
  if (!队伍.成员.some(项 => 项.id === 新队长id)) return { ok: false, 码: 'TEAM_TARGET_NOT_IN' };
  队伍.队长id = 新队长id;
  return { ok: true, 队伍 };
}

export function 清理过期邀请(状态: 队伍状态, 现在: number): number {
  let 清理 = 0;
  for (const [键, 邀请] of Object.entries(状态.邀请表)) {
    if (邀请.过期毫秒 <= 现在 || !状态.队伍表[邀请.队伍id]) {
      delete 状态.邀请表[键];
      清理 += 1;
    }
  }
  for (const [键, 到期] of Object.entries(状态.拒绝冷却)) if (到期 <= 现在) delete 状态.拒绝冷却[键];
  return 清理;
}

export function 队伍视图(状态: 队伍状态, 玩家id: string): 队伍视图 | null {
  const 队伍 = 取玩家队伍(状态, 玩家id);
  if (!队伍) return null;
  return {
    队伍id: 队伍.id,
    队长id: 队伍.队长id,
    成员: 队伍.成员.map(项 => ({ id: 项.id, 队长: 项.id === 队伍.队长id })),
    成员数: 队伍.成员.length,
    上限: 队伍参数.成员上限
  };
}

export function 玩家邀请列表(状态: 队伍状态, 玩家id: string, 现在: number): 队伍邀请视图[] {
  清理过期邀请(状态, 现在);
  return Object.values(状态.邀请表)
    .filter(邀请 => 邀请.被邀请人id === 玩家id)
    .map(邀请 => ({ 编号: 邀请.id, 队伍id: 邀请.队伍id, 邀请人id: 邀请.邀请人id, 剩余毫秒: Math.max(0, 邀请.过期毫秒 - 现在) }));
}

export function 队伍成员id列表(状态: 队伍状态, 队伍id: string): string[] {
  return (状态.队伍表[队伍id]?.成员 ?? []).map(项 => 项.id);
}

function 删除队伍(状态: 队伍状态, 队伍id: string): void {
  const 队伍 = 状态.队伍表[队伍id];
  if (队伍) for (const 成员 of 队伍.成员) delete 状态.成员队伍[成员.id];
  delete 状态.队伍表[队伍id];
  for (const [键, 邀请] of Object.entries(状态.邀请表)) if (邀请.队伍id === 队伍id) delete 状态.邀请表[键];
}
