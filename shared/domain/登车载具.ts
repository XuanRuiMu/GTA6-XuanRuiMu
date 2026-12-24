import { 座位清单, 座位序号, 规范化座位, type 座位标识 } from './载具锚点.js';

export const 登车半径米 = 4;
export const 抢车半径米 = 1.9;

export const 登车重试次数 = 6;
export const 登车重试间隔毫秒 = 120;

export type 登车来源 = '服务端' | '街面';

export type 登车候选 = {
  id: string;
  x: number;
  z: number;
  来源?: 登车来源;
  有司机?: boolean;
  朝向?: number;
  型号?: string;
  槽?: number;
};

export function 到候选距离(位置: { x: number; z: number }, 候选: 登车候选): number {
  return Math.hypot(候选.x - 位置.x, 候选.z - 位置.z);
}

export function 是否可抢车(距离米: number, 有司机: boolean): boolean {
  return Boolean(有司机) && Number.isFinite(距离米) && 距离米 <= 抢车半径米;
}

export type 登车交互结论 = {
  id: string;
  距离米: number;
  有司机: boolean;
  抢车: boolean;
  来源: 登车来源;
  x: number;
  z: number;
  朝向?: number;
  型号?: string;
  槽?: number;
};

export function 选最近登车候选(位置: { x: number; z: number }, 候选们: readonly 登车候选[]): 登车候选 | null {
  let 最近: { 候选: 登车候选; 距离: number } | null = null;
  for (const 候选 of 候选们) {
    const 距离 = Math.hypot(候选.x - 位置.x, 候选.z - 位置.z);
    if (!Number.isFinite(距离) || 距离 >= 登车半径米) continue;
    if (!最近 || 距离 < 最近.距离) 最近 = { 候选, 距离 };
  }
  return 最近 ? 最近.候选 : null;
}

export type 登车拒绝码 =
  | 'VEHICLE_NOT_FOUND'
  | 'ALREADY_IN_VEHICLE'
  | 'TOO_FAR'
  | 'MISSION_OWNED'
  | 'SEAT_TAKEN'
  | 'SEAT_FULL'
  | 'SEAT_UNAVAILABLE'
  | 'SESSION_LOCKED';

export type 登车校验输入 = {
  载具: { id: string; seats?: number; 任务归属?: string } | null;
  玩家id: string;
  在座载具: string | null;
  平面距离米: number;
  占用座位: readonly string[];
  座位: 座位标识;
  玩法锁定: boolean;
};

export type 登车结论 = { 允许: true } | { 允许: false; 码: 登车拒绝码; 距离米: number | null };

export function 校验登车(输入: 登车校验输入): 登车结论 {
  const 距离米 = Number.isFinite(输入.平面距离米) ? 输入.平面距离米 : null;
  if (输入.玩法锁定) return { 允许: false, 码: 'SESSION_LOCKED', 距离米 };
  if (!输入.载具) return { 允许: false, 码: 'VEHICLE_NOT_FOUND', 距离米: null };
  if (输入.在座载具) return { 允许: false, 码: 'ALREADY_IN_VEHICLE', 距离米 };
  if (距离米 === null || 距离米 > 登车半径米) return { 允许: false, 码: 'TOO_FAR', 距离米 };
  if (输入.载具.任务归属 && 输入.载具.任务归属 !== 输入.玩家id) return { 允许: false, 码: 'MISSION_OWNED', 距离米 };
  const 座位总数 = Math.max(1, Math.floor(Number(输入.载具.seats ?? 2)));
  if (输入.占用座位.length >= 座位总数) return { 允许: false, 码: 'SEAT_FULL', 距离米 };
  if (座位序号(输入.座位) >= 座位总数) return { 允许: false, 码: 'SEAT_UNAVAILABLE', 距离米 };
  if (输入.占用座位.includes(规范化座位(输入.座位))) return { 允许: false, 码: 'SEAT_TAKEN', 距离米 };
  return { 允许: true };
}

export function 取空座(占用座位: readonly string[], 座位总数: unknown): 座位标识 | null {
  const 总数 = Math.max(1, Math.floor(Number(座位总数)));
  for (const 座位 of 座位清单) {
    if (座位序号(座位) >= 总数) break;
    if (!占用座位.includes(座位)) return 座位;
  }
  return null;
}

export function 下个空座(当前: unknown, 占用座位: readonly string[], 座位总数: unknown): 座位标识 | null {
  const 总数 = Math.max(1, Math.floor(Number(座位总数)));
  const 起 = 座位序号(当前);
  for (let 步 = 1; 步 <= 座位清单.length; 步++) {
    const 座位 = 座位清单[(起 + 步) % 座位清单.length];
    if (座位序号(座位) >= 总数) continue;
    if (座位 === 规范化座位(当前)) continue;
    if (!占用座位.includes(座位)) return 座位;
  }
  return null;
}

export function 登车拒绝文本键(码: 登车拒绝码): string {
  if (码 === 'TOO_FAR') return '载具.太远';
  if (码 === 'VEHICLE_NOT_FOUND') return '载具.不存在';
  if (码 === 'ALREADY_IN_VEHICLE') return '载具.已在车上';
  if (码 === 'MISSION_OWNED') return '载具.任务专属';
  if (码 === 'SESSION_LOCKED') return '载具.玩法进行中';
  return '载具.没有空座';
}
