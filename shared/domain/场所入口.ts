import { 可步入场所序列 } from './可步入楼栋.js';
import { 室内场所表, 室外离开位置, 出入口规则表, type 室内场所定义 } from './室内场所.js';
import { 目的地注册表 } from './罪恶都市世界.js';

export const 场所入口离门米 = 出入口规则表.正门.门外距离;

export type 场所入口 = {
  id: string;
  场所id: string;
  x: number;
  z: number;
  heading: number;
  titleKey: string;
};

export function 场所入口坐标(场所: 室内场所定义): { x: number; z: number; 朝向: number } {
  return 室外离开位置(场所, 场所入口离门米);
}

export const 场所入口注册表: readonly 场所入口[] = Object.freeze(可步入场所序列.flatMap(编号 => {
  const 场所 = 室内场所表[编号];
  if (!场所) return [];
  const 位置 = 场所入口坐标(场所);
  return [{ id: `场所入口:${编号}`, 场所id: 编号, x: 位置.x, z: 位置.z, heading: 位置.朝向, titleKey: 场所.名称键 }];
}));

const 场所入口索引 = new Map(场所入口注册表.map(入口 => [入口.id, 入口]));

export function 解析场所入口(id: unknown): 场所入口 | null {
  return typeof id === 'string' ? 场所入口索引.get(id) ?? null : null;
}

export type 出行地点 = { id: string; x: number; z: number; titleKey: string };

export const 出行地点表: readonly 出行地点[] = Object.freeze([
  ...目的地注册表.map(目的地 => ({ id: 目的地.id, x: 目的地.x, z: 目的地.z, titleKey: 目的地.titleKey })),
  ...场所入口注册表.map(入口 => ({ id: 入口.id, x: 入口.x, z: 入口.z, titleKey: 入口.titleKey }))
]);

export function 解析出行地点(id: unknown): 出行地点 | null {
  return 出行地点表.find(地点 => 地点.id === id) ?? null;
}
