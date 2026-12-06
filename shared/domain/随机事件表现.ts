import type { 介入方式, 随机事件类别 } from './随机事件.js';

export type 随机事件标志 = '警车' | '斗殴' | '翻车' | '运钞车' | '故障车';

export interface 随机事件表现 {
  标志: 随机事件标志;
  名称键: string;
  观察键: string;
  图标: string;
  结果键: Readonly<Record<介入方式, string>>;
}

const 结果键 = Object.freeze({
  制止: '随机事件.结果.制止',
  参与: '随机事件.结果.参与',
  报警: '随机事件.结果.报警'
});

export const 随机事件场景表现表: Readonly<Record<随机事件类别, 随机事件表现>> = Object.freeze({
  街头抢劫: Object.freeze({ 标志: '斗殴', 名称键: '随机事件.街头抢劫', 观察键: '随机事件.街头抢劫观察', 图标: '◆', 结果键 }),
  街头斗殴: Object.freeze({ 标志: '斗殴', 名称键: '随机事件.街头斗殴', 观察键: '随机事件.街头斗殴观察', 图标: '◆', 结果键 }),
  运钞车被劫: Object.freeze({ 标志: '运钞车', 名称键: '随机事件.运钞车被劫', 观察键: '随机事件.运钞车被劫观察', 图标: '◆', 结果键 }),
  翻车事故: Object.freeze({ 标志: '翻车', 名称键: '随机事件.翻车事故', 观察键: '随机事件.翻车事故观察', 图标: '◆', 结果键 }),
  警车追逐: Object.freeze({ 标志: '警车', 名称键: '随机事件.警车追逐', 观察键: '随机事件.警车追逐观察', 图标: '★', 结果键 }),
  故障车求救: Object.freeze({ 标志: '故障车', 名称键: '随机事件.故障车求救', 观察键: '随机事件.故障车求救观察', 图标: '●', 结果键 }),
  抛锚面包车: Object.freeze({ 标志: '故障车', 名称键: '随机事件.抛锚面包车', 观察键: '随机事件.抛锚面包车观察', 图标: '●', 结果键 })
});

export const 随机事件场景表现数 = Object.keys(随机事件场景表现表).length;

export function 取随机事件场景表现(类别: unknown): 随机事件表现 | null {
  if (typeof 类别 !== 'string') return null;
  if (!Object.hasOwn(随机事件场景表现表, 类别)) return null;
  return 随机事件场景表现表[类别 as 随机事件类别];
}
