export type 船只手感参数 = {
  最高速度: number;
  加速每秒: number;
  阻力每秒: number;
  最小速度: number;
  输入步长秒: number;
  滑行起始毫秒: number;
  滑行距离米: number;
  倒车速度比: number;
};

export const 船只手感_待校准: Readonly<船只手感参数> = Object.freeze({
  最高速度: 18,
  加速每秒: 7,
  阻力每秒: 0.6,
  最小速度: 0.25,
  输入步长秒: 0.025,
  滑行起始毫秒: 150,
  滑行距离米: 30,
  倒车速度比: 0.35
});

export function 推进船只速度(当前速度: number, 有油门: boolean, 步长秒: number): number {
  const 现 = Number.isFinite(当前速度) ? Math.max(0, Math.min(船只手感_待校准.最高速度, 当前速度)) : 0;
  const 步 = Number.isFinite(步长秒) && 步长秒 > 0 ? Math.min(0.1, 步长秒) : 船只手感_待校准.输入步长秒;
  if (有油门) return Math.min(船只手感_待校准.最高速度, 现 + 船只手感_待校准.加速每秒 * 步);
  const 减 = 现 * 船只手感_待校准.阻力每秒 * 步;
  return 现 - 减 < 船只手感_待校准.最小速度 ? 0 : 现 - 减;
}

export function 滑行船只速度(当前速度: number, 步长秒: number): number {
  const 现 = Number.isFinite(当前速度) ? Math.max(0, 当前速度) : 0;
  const 步 = Number.isFinite(步长秒) && 步长秒 > 0 ? 步长秒 : 船只手感_待校准.输入步长秒;
  const 减 = 现 * 船只手感_待校准.阻力每秒 * 步;
  return 现 - 减 < 船只手感_待校准.最小速度 ? 0 : 现 - 减;
}

export function 推算滑行距离(初速 = 船只手感_待校准.最高速度): number {
  let 速 = Math.max(0, Number.isFinite(初速) ? 初速 : 0);
  let 距 = 0;
  const 步 = 船只手感_待校准.输入步长秒;
  for (let 帧 = 0; 帧 < 2000 && 速 > 0; 帧 += 1) {
    距 += 速 * 步;
    速 = 滑行船只速度(速, 步);
  }
  return 距;
}

import { 取车辆参数, 估算极速, 步进车辆状态, 默认调校倍率, type 车辆状态, type 步进结果 } from './车辆驱动模型.js';
import { 辅助默认, type 辅助设置 } from './驾驶辅助.js';

export const 船只驱动车种 = '快艇' as const;

export const 船只驱动参数 = 取车辆参数(船只驱动车种);

export type 船只驱动输入 = Readonly<{ 油门: number; 转向: number }>;

export function 船只模型极速(): number {
  return 估算极速(船只驱动参数);
}

export function 船只驱动步进(状态: 车辆状态, 输入: 船只驱动输入, 间隔秒: number, 辅助: 辅助设置 = 辅助默认): 步进结果 {
  return 步进车辆状态(状态, { 油门: 输入.油门, 刹车: 0, 转向: 输入.转向 }, 船只驱动参数, 辅助, 间隔秒, 默认调校倍率);
}
