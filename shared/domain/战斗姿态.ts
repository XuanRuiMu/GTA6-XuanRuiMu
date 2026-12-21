import { 取掩体, type 掩体高度 } from './战斗领域.js';
import { 武器表, type 武器编号 } from './武器定义.js';

export type 战斗姿态 = {
  正在瞄准: boolean;
  正在开枪: boolean;
  正在换弹: boolean;
  在掩体: boolean;
  掩体高度类型: '高' | '低' | '无';
  瞄准俯仰角: number;
  持枪类型: '无' | '手枪' | '霰弹枪' | '步枪';
  当前武器后坐力进度: number;
};

const 持枪归类: Readonly<Record<string, 战斗姿态['持枪类型']>> = Object.freeze({
  fists: '无',
  pistol: '手枪',
  smg: '手枪',
  shotgun: '霰弹枪',
  rifle: '步枪',
  sniper: '步枪',
  grenade: '无'
});

export function 归类持枪(武器: unknown): 战斗姿态['持枪类型'] {
  return typeof 武器 === 'string' ? 持枪归类[武器] ?? '无' : '无';
}

export function 后坐力进度(距上次开火毫秒: number, 武器: unknown): number {
  const 定义 = typeof 武器 === 'string' && Object.prototype.hasOwnProperty.call(武器表, 武器) ? 武器表[武器 as 武器编号] : null;
  const 恢复毫秒 = 定义 && 定义.rpm > 0 ? Math.max(120, 60000 / 定义.rpm) : 300;
  if (!Number.isFinite(距上次开火毫秒) || 距上次开火毫秒 < 0) return 0;
  return Math.max(0, Math.min(1, 1 - 距上次开火毫秒 / 恢复毫秒));
}

type 战斗姿态自己 = { weapon?: unknown; 本地模式?: unknown; 姿态?: { 蹲伏?: unknown; 瞄准?: unknown; 掩体?: { 高度?: unknown } | null }; weapons?: Record<string, { magazine?: number }> };

export type 编排覆盖层 = Readonly<{ 状态: string; 占用层: '全身' | '上半身覆盖'; 到: number }>;

export function 编排覆盖优先(输入: { 编排覆盖?: 编排覆盖层 | null; 请求状态?: string; 现在: number }): string {
  const 覆盖 = 输入?.编排覆盖;
  const 现在 = Number(输入?.现在);
  const 时刻 = Number.isFinite(现在) ? 现在 : 0;
  if (覆盖 && typeof 覆盖.状态 === 'string' && 覆盖.状态.length > 0 && Number.isFinite(覆盖.到) && 覆盖.到 > 时刻) return 覆盖.状态;
  return typeof 输入?.请求状态 === 'string' ? 输入.请求状态 : '';
}

export function 计算战斗姿态(输入: {
  快照?: { self?: (战斗姿态自己 & { position?: { x: number; y: number; z: number } }) | null } | null;
  现在: number;
  上次开火: number;
  换弹到: number;
  开枪中: boolean;
  仰角?: number;
}): 战斗姿态 {
  const 自己 = 输入.快照?.self ?? {};
  const 姿态 = 自己.姿态 ?? {};
  const 掩体高度 = typeof 姿态.掩体?.高度 === 'string' ? 姿态.掩体.高度 as 掩体高度 : null;
  const 手上武器 = typeof 自己.weapon === 'string' ? 自己.weapon : '';
  const 弹匣 = 手上武器 && 自己.weapons ? Number(自己.weapons[手上武器]?.magazine ?? 0) : 0;
  const 俯仰 = Number(输入.仰角 ?? 0);
  return {
    正在瞄准: 姿态.瞄准 === true,
    正在开枪: 输入.开枪中 === true,
    正在换弹: Number.isFinite(输入.换弹到) && 输入.换弹到 > 输入.现在,
    在掩体: Boolean(掩体高度) || Boolean(自己.position && 取掩体(自己.position)),
    掩体高度类型: 掩体高度 === '高' || 掩体高度 === '低' ? 掩体高度 : '无',
    瞄准俯仰角: Number.isFinite(俯仰) ? Math.max(-1, Math.min(1, 俯仰)) : 0,
    持枪类型: 归类持枪(手上武器),
    当前武器后坐力进度: 弹匣 <= 0 && 手上武器 !== 'fists' ? 0 : 后坐力进度(输入.现在 - 输入.上次开火, 手上武器)
  };
}
