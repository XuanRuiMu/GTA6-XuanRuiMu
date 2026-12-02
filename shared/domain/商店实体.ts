import { 约束世界坐标 } from './罪恶都市世界.js';
import type { 犯罪类型 } from './玩家状态.js';

export type 商店类型 = '便利店' | '当铺' | '珠宝店' | '小银行' | '大金库';
export type 商店营业状态 = '营业' | '警报' | '关门补货';
export type 店员状态 = '值守' | '惊恐' | '逃跑';
export type 警卫状态 = '巡逻' | '警戒' | '追击';
export type 路人心态 = '行走' | '避让' | '逃跑';

export interface 收银口定义 {
  x: number;
  z: number;
  收银毫秒: number;
  收入下限: number;
  收入上限: number;
}

export interface 保险箱定义 {
  x: number;
  z: number;
  开箱毫秒: number;
  收入下限: number;
  收入上限: number;
}

export interface 商店定义 {
  id: string;
  type: 商店类型;
  titleKey: string;
  x: number;
  z: number;
  radius: number;
  店员数: number;
  警卫数: number;
  路人数: number;
  收银: 收银口定义;
  监控数: number;
  监控毫秒: number;
  保险箱: 保险箱定义 | null;
  赃物下限: number;
  赃物上限: number;
  基础通缉: number;
  犯罪: 犯罪类型;
  补货毫秒: number;
  来源: '当前街区块派生的可玩数据';
}

function 建店(定义: Omit<商店定义, 'x' | 'z' | '来源'> & { x: number; z: number }): 商店定义 {
  const 点 = 约束世界坐标({ x: 定义.x, z: 定义.z });
  return Object.freeze({ ...定义, x: 点.x, z: 点.z, 来源: '当前街区块派生的可玩数据' }) as 商店定义;
}

export const 商店表: Readonly<Record<string, 商店定义>> = Object.freeze({
  'bianli-dian': 建店({
    id: 'bianli-dian',
    type: '便利店',
    titleKey: '商店.便利店',
    x: -1851,
    z: -2980,
    radius: 6,
    店员数: 1,
    警卫数: 0,
    路人数: 3,
    收银: { x: -1851, z: -2982.5, 收银毫秒: 5000, 收入下限: 150, 收入上限: 300 },
    监控数: 1,
    监控毫秒: 4000,
    保险箱: null,
    赃物下限: 60,
    赃物上限: 120,
    基础通缉: 1,
    犯罪: 'rob_store',
    补货毫秒: 10 * 60 * 1000
  }),
  'dangpu': 建店({
    id: 'dangpu',
    type: '当铺',
    titleKey: '商店.当铺',
    x: -6,
    z: 486,
    radius: 6,
    店员数: 1,
    警卫数: 0,
    路人数: 2,
    收银: { x: -6, z: 483.5, 收银毫秒: 6000, 收入下限: 200, 收入上限: 350 },
    监控数: 1,
    监控毫秒: 4000,
    保险箱: { x: -10, z: 490, 开箱毫秒: 8000, 收入下限: 500, 收入上限: 800 },
    赃物下限: 300,
    赃物上限: 500,
    基础通缉: 1,
    犯罪: 'rob_store',
    补货毫秒: 10 * 60 * 1000
  }),
  'zhubao-dian': 建店({
    id: 'zhubao-dian',
    type: '珠宝店',
    titleKey: '商店.珠宝店',
    x: 155.2,
    z: 455,
    radius: 7,
    店员数: 2,
    警卫数: 1,
    路人数: 4,
    收银: { x: 155.2, z: 452.5, 收银毫秒: 6000, 收入下限: 150, 收入上限: 300 },
    监控数: 2,
    监控毫秒: 4000,
    保险箱: { x: 150, z: 460, 开箱毫秒: 10000, 收入下限: 2000, 收入上限: 3500 },
    赃物下限: 900,
    赃物上限: 1400,
    基础通缉: 2,
    犯罪: 'jewelry_robbery',
    补货毫秒: 15 * 60 * 1000
  }),
  'xiaoyinhang': 建店({
    id: 'xiaoyinhang',
    type: '小银行',
    titleKey: '商店.小银行',
    x: -296,
    z: 477,
    radius: 8,
    店员数: 3,
    警卫数: 2,
    路人数: 5,
    收银: { x: -296, z: 474.5, 收银毫秒: 7000, 收入下限: 250, 收入上限: 400 },
    监控数: 2,
    监控毫秒: 5000,
    保险箱: { x: -300, z: 482, 开箱毫秒: 12000, 收入下限: 4000, 收入上限: 6000 },
    赃物下限: 2000,
    赃物上限: 3000,
    基础通缉: 2,
    犯罪: 'bank_robbery',
    补货毫秒: 20 * 60 * 1000
  }),
  'dajinku': 建店({
    id: 'dajinku',
    type: '大金库',
    titleKey: '商店.大金库',
    x: -851,
    z: -5660,
    radius: 9,
    店员数: 2,
    警卫数: 3,
    路人数: 3,
    收银: { x: -851, z: -5662.5, 收银毫秒: 8000, 收入下限: 300, 收入上限: 500 },
    监控数: 3,
    监控毫秒: 5000,
    保险箱: { x: -855, z: -5655, 开箱毫秒: 15000, 收入下限: 8000, 收入上限: 12000 },
    赃物下限: 4000,
    赃物上限: 6000,
    基础通缉: 3,
    犯罪: 'vault_robbery',
    补货毫秒: 30 * 60 * 1000
  })
});

export const 商店顺序: readonly string[] = Object.freeze(['bianli-dian', 'dangpu', 'zhubao-dian', 'xiaoyinhang', 'dajinku']);

export function 商店(id: unknown): 商店定义 | null {
  return typeof id === 'string' && Object.hasOwn(商店表, id) ? 商店表[id] : null;
}

export function 店内距离(定义: 商店定义, 坐标: { x: number; z: number }): number {
  return Math.hypot(坐标.x - 定义.x, 坐标.z - 定义.z);
}

export function 在收银口(定义: 商店定义, 坐标: { x: number; z: number }, 容差 = 3): boolean {
  return Math.hypot(坐标.x - 定义.收银.x, 坐标.z - 定义.收银.z) <= 容差;
}

export function 在保险箱旁(定义: 商店定义, 坐标: { x: number; z: number }, 容差 = 3): boolean {
  return Boolean(定义.保险箱) && Math.hypot(坐标.x - 定义.保险箱!.x, 坐标.z - 定义.保险箱!.z) <= 容差;
}

export function 收入区间(下限: number, 上限: number, 抽样: () => number): number {
  if (!Number.isFinite(下限) || !Number.isFinite(上限) || 下限 > 上限) return Math.max(0, Math.floor(下限) || 0);
  return Math.min(上限, 下限 + Math.floor(抽样() * (上限 - 下限 + 1)));
}
