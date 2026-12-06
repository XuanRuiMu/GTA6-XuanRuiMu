import type { 犯罪类型 } from './玩家状态.js';

export interface 犯罪项定义 {
  键: 犯罪类型;
  标题键: string;
}

export const 犯罪项定义: readonly 犯罪项定义[] = Object.freeze([
  Object.freeze({ 键: 'shot_fired', 标题键: '暂停.犯罪.开枪' }),
  Object.freeze({ 键: 'kill_ped', 标题键: '暂停.犯罪.击杀平民' }),
  Object.freeze({ 键: 'kill_cop', 标题键: '暂停.犯罪.击杀警员' }),
  Object.freeze({ 键: 'kill_swat', 标题键: '暂停.犯罪.击杀特警' }),
  Object.freeze({ 键: 'attack_helicopter', 标题键: '暂停.犯罪.袭击直升机' }),
  Object.freeze({ 键: 'explosion', 标题键: '暂停.犯罪.制造爆炸' }),
  Object.freeze({ 键: 'carjack', 标题键: '暂停.犯罪.劫车' }),
  Object.freeze({ 键: 'steal_police_vehicle', 标题键: '暂停.犯罪.盗警车' }),
  Object.freeze({ 键: 'rob_ped', 标题键: '暂停.犯罪.抢劫路人' }),
  Object.freeze({ 键: 'rob_store', 标题键: '暂停.犯罪.抢劫商店' }),
  Object.freeze({ 键: 'hit_cop_vehicle', 标题键: '暂停.犯罪.撞击警车' }),
  Object.freeze({ 键: 'hit_cop', 标题键: '暂停.犯罪.袭击警员' }),
  Object.freeze({ 键: 'jewelry_robbery', 标题键: '暂停.犯罪.珠宝劫案' }),
  Object.freeze({ 键: 'bank_robbery', 标题键: '暂停.犯罪.银行劫案' }),
  Object.freeze({ 键: 'vault_robbery', 标题键: '暂停.犯罪.金库劫案' })
] as const);

export type 犯罪记录行 = 犯罪项定义 & { 次数: number };

export function 犯罪次数(统计: unknown, 键: 犯罪类型): number {
  if (!统计 || typeof 统计 !== 'object') return 0;
  const 值 = (统计 as Record<string, unknown>)[键];
  if (typeof 值 !== 'number' || !Number.isSafeInteger(值) || 值 < 0) return 0;
  return 值;
}

export function 犯罪总计(统计: unknown): number {
  return 犯罪项定义.reduce((合计, 项) => 合计 + 犯罪次数(统计, 项.键), 0);
}

export function 非零犯罪记录(统计: unknown): 犯罪记录行[] {
  return 犯罪项定义
    .flatMap(项 => {
      const 次数 = 犯罪次数(统计, 项.键);
      return 次数 > 0 ? [{ ...项, 次数 }] : [];
    })
    .sort((甲, 乙) => 乙.次数 - 甲.次数);
}
