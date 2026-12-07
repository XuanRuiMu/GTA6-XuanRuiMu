export const 翻覆角度 = 1.18;
export const 临翻角度 = 0.42;
export const 朝天角度 = 2.24;
export const 扶正需要毫秒 = 1500;
export const 扶正动画毫秒 = 900;

export const 初始姿态 = Object.freeze({ 横滚: 0, 俯仰: 0, 横滚速度: 0, 俯仰速度: 0, 状态: '正常' });

export function 判定姿态状态(横滚, 俯仰) {
  const 最大 = Math.max(Math.abs(横滚), Math.abs(俯仰));
  if (最大 >= 翻覆角度) return '翻覆';
  if (最大 >= 临翻角度) return '临翻';
  return '正常';
}

export function 是否朝天(横滚, 俯仰) {
  return Math.max(Math.abs(横滚), Math.abs(俯仰)) >= 朝天角度;
}

export const 帧间转向率上限 = 3.5;
export const 帧间位移余量 = 6;

function 夹(值, 下限, 上限) {
  const 数 = Number.isFinite(值) ? 值 : 下限;
  return Math.max(下限, Math.min(上限, 数));
}

export function 帧间行驶量({ 前位置, 位置, 前朝向, 朝向, 速度, 间隔秒 }) {
  if (!Number.isFinite(间隔秒) || 间隔秒 <= 0) return { 位移: 0, 转向率: 0, 跳变: false };
  const 速 = Math.abs(Number.isFinite(速度) ? 速度 : 0);
  const 直线 = Math.hypot((位置?.x ?? 0) - (前位置?.x ?? 0), (位置?.z ?? 0) - (前位置?.z ?? 0)) / 间隔秒;
  const 上限 = 速 * 1.5 + 帧间位移余量;
  const 跳变 = !Number.isFinite(直线) || 直线 > 上限;
  const 差角 = Number.isFinite(前朝向) ? Math.atan2(Math.sin((Number(朝向) || 0) - 前朝向), Math.cos((Number(朝向) || 0) - 前朝向)) : 0;
  return { 位移: 跳变 ? 速 : Math.max(0, 直线), 转向率: 夹(差角 / 间隔秒, -帧间转向率上限, 帧间转向率上限), 跳变 };
}

export function 步进姿态(前, 输入, dt) {
  if (!Number.isFinite(dt) || dt <= 0) return 前;
  const 步 = Math.min(dt, 0.05);
  const 速度 = Number.isFinite(输入.速度) ? 输入.速度 : 0;
  const 转向 = Number.isFinite(输入.转向率) ? 输入.转向率 : 0;
  const 侧向 = Number.isFinite(输入.横向加速度) ? 输入.横向加速度 : 速度 * 转向;
  const 纵向 = Number.isFinite(输入.纵向加速度) ? 输入.纵向加速度 : 0;
  const 离心 = 侧向 * Math.min(1, Math.abs(速度) / 18);
  const 已翻覆 = 判定姿态状态(前.横滚, 前.俯仰) === '翻覆';

  let 横滚速度 = 前.横滚速度 + (离心 * 2.6 + (输入.横滚冲击 || 0)) * 步;
  let 俯仰速度 = 前.俯仰速度 - (纵向 * 0.9 + (输入.俯仰冲击 || 0)) * 步;

  if (!已翻覆) {
    横滚速度 += (-前.横滚 * 26 - 横滚速度 * 7.2) * 步;
    俯仰速度 += (-前.俯仰 * 26 - 俯仰速度 * 7.2) * 步;
  } else {
    横滚速度 -= 横滚速度 * 1.4 * 步;
    俯仰速度 -= 俯仰速度 * 1.4 * 步;
  }

  if (Math.abs(速度) < 0.6 && !已翻覆) {
    横滚速度 *= 1 - Math.min(1, 步 * 9);
    俯仰速度 *= 1 - Math.min(1, 步 * 9);
  }

  const 角度上限 = 朝天角度 + 0.35;
  const 横滚 = 夹(前.横滚 + 横滚速度 * 步, -角度上限, 角度上限);
  const 俯仰 = 夹(前.俯仰 + 俯仰速度 * 步, -角度上限, 角度上限);
  return { 横滚, 俯仰, 横滚速度: 夹(横滚速度, -角度上限 * 12, 角度上限 * 12), 俯仰速度: 夹(俯仰速度, -角度上限 * 12, 角度上限 * 12), 状态: 判定姿态状态(横滚, 俯仰) };
}

export function 翻覆锁定速度(速度, 姿态, 朝天) {
  if (姿态.状态 !== '翻覆') return 速度;
  return 朝天 ? 0 : 速度 * 0.2;
}

export function 扶正进度(按住毫秒) {
  if (!Number.isFinite(按住毫秒) || 按住毫秒 <= 0) return 0;
  return Math.min(1, 按住毫秒 / 扶正需要毫秒);
}

export function 扶正插值(姿态, 进度) {
  const 剩余 = Math.max(0, 1 - Math.min(1, Number(进度) || 0));
  return { 横滚: 姿态.横滚 * 剩余, 俯仰: 姿态.俯仰 * 剩余 };
}

export function 取减速度(前速度, 当前速度, 间隔秒) {
  const 前 = Number.isFinite(前速度) ? 前速度 : 0;
  const 今 = Number.isFinite(当前速度) ? 当前速度 : 0;
  if (!Number.isFinite(间隔秒) || 间隔秒 <= 0) return 0;
  return (前 - 今) / 间隔秒;
}

export function 姿态转速上限(速度) {
  const 绝对值 = Math.abs(Number.isFinite(速度) ? 速度 : 0);
  return 0.9 + Math.min(1.6, 绝对值 * 0.06);
}
