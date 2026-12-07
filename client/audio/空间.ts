import { 空间参数 } from './合成参数.js';
import { 夹取 } from './合成/随机.js';

export const 声速米每秒 = 343;

export function 空间距离(甲: Readonly<{ x: number; y: number; z: number }>, 乙: Readonly<{ x: number; y: number; z: number }>): number {
  return Math.hypot(甲.x - 乙.x, 甲.y - 乙.y, 甲.z - 乙.z);
}

export function 空间增益(距离: number, 参考米: number = 空间参数.参考距离, 最大米: number = 空间参数.最大距离, 滚动: number = 空间参数.滚动衰减, 指数: number = 空间参数.距离衰减指数): number {
  if (!(距离 < 最大米)) return 0;
  const 归一 = 参考米 / (参考米 + Math.max(0, 距离) * 滚动);
  return Math.pow(归一, 指数);
}

export function 空间截止(距离: number, 最大米: number = 空间参数.最大距离): number {
  const 比例 = 夹取(距离 / Math.max(最大米, 1), 0, 1);
  return 1800 + 14000 * Math.exp(-比例 * 4.2);
}

export function 多普勒倍率(径向速度: number, 基准: number = 声速米每秒, 听者速度: number = 0): number {
  const 比值 = (基准 - 听者速度) / (基准 - 径向速度);
  return 夹取(比值, 0.72, 1.35);
}

export function 立体声像(声源: Readonly<{ x: number; z: number }>, 听者: Readonly<{ x: number; z: number; 朝向?: number }>): number {
  const 相对x = 声源.x - 听者.x;
  const 相对z = 声源.z - 听者.z;
  const 距离 = Math.hypot(相对x, 相对z);
  if (距离 <= 0) return 0;
  const 朝向 = 听者.朝向 ?? 0;
  const 右x = Math.cos(朝向);
  const 右z = -Math.sin(朝向);
  return 夹取((相对x * 右x + 相对z * 右z) / 距离, -1, 1);
}

export function 空间化参数(距离: number): Readonly<{ 增益: number; 截止: number; 静音: boolean }> {
  const 增益 = 空间增益(距离);
  return Object.freeze({ 增益, 截止: 空间截止(距离), 静音: 增益 <= 0 });
}
