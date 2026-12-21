export type 动画层 = '上半身' | '下半身';

export const 下半身骨名: readonly string[] = Object.freeze(['Hips', 'UpperLeg_L', 'UpperLeg_R', 'LowerLeg_L', 'LowerLeg_R', 'Foot_L', 'Foot_R', 'Toe_L', 'Toe_R']);

export const 上半身骨名: readonly string[] = Object.freeze(['Spine', 'Chest', 'Neck', 'Head', 'Shoulder_L', 'Shoulder_R', 'UpperArm_L', 'UpperArm_R', 'LowerArm_L', 'LowerArm_R', 'Hand_L', 'Hand_R']);

export function 轨道层(轨道名: string): 动画层 | null {
  if (typeof 轨道名 !== 'string' || 轨道名.length === 0) return null;
  const 点 = 轨道名.indexOf('.');
  const 骨名 = 点 < 0 ? 轨道名 : 轨道名.slice(0, 点);
  if (下半身骨名.includes(骨名)) return '下半身';
  if (上半身骨名.includes(骨名)) return '上半身';
  return null;
}

export const 覆盖动作清单: readonly string[] = Object.freeze(['aim', 'fire', 'reload', 'hit', 'wave', 'meleeLeft', 'meleeRight', 'meleeKick']);

export function 是覆盖动作(名称: string): boolean {
  return 覆盖动作清单.includes(名称);
}

export const 循环动作清单: readonly string[] = Object.freeze(['idle', 'walk', 'run', 'sprint', 'crouch', 'swim']);

export function 是循环动作(名称: string): boolean {
  return 循环动作清单.includes(名称);
}

export const 默认循环动作 = 'idle';

export function 归一化动作(名称: string, 可用: readonly string[] = []): string {
  if (typeof 名称 === 'string' && 可用.length && 可用.includes(名称)) return 名称;
  if (是循环动作(名称)) return 名称;
  if (覆盖动作清单.includes(名称)) return 名称;
  if (名称 === 'jump' || 名称 === 'climb' || 名称 === 'death') return 名称;
  return 默认循环动作;
}

export function 下层动作(名称: string, 当前: string): string {
  if (!是覆盖动作(名称)) return 名称;
  return 当前 || 默认循环动作;
}

export function 上层动作(名称: string, 下层: string): string {
  return 是覆盖动作(名称) ? 名称 : 下层;
}

export function 覆盖保持秒数(名称: string, 片段时长: number): number {
  const 时长 = Number.isFinite(片段时长) && 片段时长 > 0 ? 片段时长 : 0.4;
  if (名称 === 'fire') return Math.min(0.6, Math.max(0.18, 时长 * 0.9));
  if (名称 === 'hit') return Math.min(0.5, Math.max(0.16, 时长 * 0.8));
  if (名称 === 'reload') return Math.min(1.6, Math.max(0.5, 时长 * 0.92));
  if (名称 === 'meleeLeft' || 名称 === 'meleeRight' || 名称 === 'meleeKick') return Math.min(0.35, Math.max(0.2, 时长 * 0.7));
  return 0;
}

export const 转身时间常数 = 0.06;
export const 转身最大偏移 = Math.PI;

export function 角度差(目标: number, 当前: number): number {
  const 原始 = 目标 - 当前;
  if (!Number.isFinite(原始)) return 0;
  return Math.atan2(Math.sin(原始), Math.cos(原始));
}

export function 转身滞后(偏移: number, 新增: number, dt: number, 时间常数 = 转身时间常数): number {
  const 平滑 = Math.max(0, Number.isFinite(dt) ? dt : 0);
  const 衰减 = Math.exp(-平滑 / Math.max(0.001, 时间常数));
  const 值 = (Number.isFinite(偏移) ? 偏移 : 0) * 衰减 + (Number.isFinite(新增) ? 新增 : 0);
  return Math.max(-转身最大偏移, Math.min(转身最大偏移, 值));
}

export const 坡地最大倾角 = 0.34;

export function 坡地倾角(前方高度: number, 后方高度: number, 采样距离: number, 上限 = 坡地最大倾角): number {
  const 前 = Number.isFinite(前方高度) ? 前方高度 : 0;
  const 后 = Number.isFinite(后方高度) ? 后方高度 : 0;
  const 距 = Number.isFinite(采样距离) && 采样距离 > 0.05 ? 采样距离 : 1;
  const 角 = Math.atan2(前 - 后, 距 * 2);
  return Math.max(-上限, Math.min(上限, 角));
}

export function 落地缓冲下降(强度: number): number {
  const 值 = Math.max(0, Math.min(1, Number.isFinite(强度) ? 强度 : 0));
  return 0.17 * 值;
}

export function 落地冲击强度(垂直速度: number): number {
  const 速 = Math.abs(Number.isFinite(垂直速度) ? 垂直速度 : 0);
  return Math.max(0, Math.min(1, (速 - 1.2) / 6));
}

export function 缓冲衰减(当前: number, dt: number, 时间常数 = 0.09): number {
  const 平 = Math.max(0, Number.isFinite(dt) ? dt : 0);
  return 当前 * Math.exp(-平 / Math.max(0.001, 时间常数));
}

export type 演出参数 = Readonly<{ 相机距离: number; 时长: number; 去色: number; 横幅秒: number }>;

export const 任务开始演出: 演出参数 = Object.freeze({ 相机距离: -0.85, 时长: 1.8, 去色: 0, 横幅秒: 2.6 });
export const 任务完成演出: 演出参数 = Object.freeze({ 相机距离: 1.4, 时长: 2.2, 去色: 0, 横幅秒: 3.2 });
export const 任务失败演出: 演出参数 = Object.freeze({ 相机距离: 0.6, 时长: 2.6, 去色: 0.35, 横幅秒: 2.8 });

export function 演出偏移(参数: 演出参数, 已过: number): number {
  const 时 = Math.max(0.001, 参数.时长);
  const 过 = Math.max(0, Number.isFinite(已过) ? 已过 : 0);
  if (过 >= 时) return 0;
  const 比例 = 过 / 时;
  const 包络 = 比例 < 0.28 ? 比例 / 0.28 : 1 - (比例 - 0.28) / 0.72;
  return 参数.相机距离 * Math.max(0, Math.min(1, 包络));
}

export function 去色衰减(参数: 演出参数, 已过: number): number {
  const 时 = Math.max(0.001, 参数.时长);
  const 过 = Math.max(0, Number.isFinite(已过) ? 已过 : 0);
  if (过 >= 时) return 0;
  return 参数.去色 * (1 - 过 / 时);
}

export function 惊呼概率(距离: number): number {
  const 距 = Math.max(0, Number.isFinite(距离) ? 距离 : 999);
  if (距 > 32) return 0;
  return Math.max(0.15, Math.min(0.92, 1 - 距 / 34));
}

export function 闲聊间隔(距离: number, 警笛: boolean): number {
  const 距 = Math.max(0, Number.isFinite(距离) ? 距离 : 0);
  const 基础 = 1.6 + Math.min(1, 距 / 14) * 2.9;
  return 警笛 ? 基础 * 0.55 : 基础;
}
