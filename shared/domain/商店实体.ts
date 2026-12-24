import { 约束世界坐标 } from './罪恶都市世界.js';
import { 商店坐标表 } from './世界锚点派生.js';
import { 物品定义表 } from './物品定义.js';
import type { 犯罪类型 } from './玩家状态.js';

export type 商店类型 = '便利店' | '当铺' | '珠宝店' | '小银行' | '大金库' | '餐厅' | '酒类店' | '二手店' | '加油站';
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

export interface 商店货架 {
  商品: readonly string[];
  库存: Readonly<Record<string, number>>;
  限购: Readonly<Record<string, number>>;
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
  货架: 商店货架;
  来源: '当前街区块派生的可玩数据';
}

export const 抢劫收益档 = Object.freeze({
  小店: Object.freeze({ 保险箱下限: 2300, 保险箱上限: 7000 }),
  大劫: Object.freeze({ 保险箱下限: 65000, 保险箱上限: 205000 })
});

function 货架商品(商店id: string): readonly string[] {
  return Object.values(物品定义表).filter(定义 => 定义.货架.includes(商店id)).map(定义 => 定义.id);
}

function 建货架(商店id: string, 库存: Readonly<Record<string, number>>, 限购: Readonly<Record<string, number>>): 商店货架 {
  return { 商品: 货架商品(商店id), 库存, 限购 };
}

function 店内点(id: string, 距离: number): { x: number; z: number } {
  const 店 = 商店坐标表[id];
  return { x: 店.x - Math.sin(店.朝向) * 距离, z: 店.z - Math.cos(店.朝向) * 距离 };
}

function 建店(定义: Omit<商店定义, 'x' | 'z' | '来源'> & { x: number; z: number }): 商店定义 {
  const 点 = 约束世界坐标({ x: 定义.x, z: 定义.z });
  return Object.freeze({ ...定义, x: 点.x, z: 点.z, 来源: '当前街区块派生的可玩数据' }) as 商店定义;
}

export const 商店表: Readonly<Record<string, 商店定义>> = Object.freeze({
  'BianLiDian': 建店({
    id: 'BianLiDian',
    type: '便利店',
    titleKey: '商店.便利店',
    x: 商店坐标表['BianLiDian'].x,
    z: 商店坐标表['BianLiDian'].z,
    radius: 6,
    店员数: 1,
    警卫数: 0,
    路人数: 3,
    收银: { ...店内点('BianLiDian', 2.5), 收银毫秒: 5000, 收入下限: 150, 收入上限: 300 },
    监控数: 1,
    监控毫秒: 4000,
    保险箱: { ...店内点('BianLiDian', 5), 开箱毫秒: 8000, 收入下限: 抢劫收益档.小店.保险箱下限, 收入上限: 抢劫收益档.小店.保险箱上限 },
    赃物下限: 60,
    赃物上限: 120,
    基础通缉: 1,
    犯罪: 'rob_store',
      货架: 建货架('BianLiDian', { food: 12, armor: 4, pistolAmmo: 20 }, { food: 3, armor: 1, pistolAmmo: 5 }),
  补货毫秒: 10 * 60 * 1000
  }),
  'DangPu': 建店({
    id: 'DangPu',
    type: '当铺',
    titleKey: '商店.当铺',
    x: 商店坐标表['DangPu'].x,
    z: 商店坐标表['DangPu'].z,
    radius: 6,
    店员数: 1,
    警卫数: 0,
    路人数: 2,
    收银: { ...店内点('DangPu', 2.5), 收银毫秒: 6000, 收入下限: 200, 收入上限: 350 },
    监控数: 1,
    监控毫秒: 4000,
    保险箱: { ...店内点('DangPu', 5), 开箱毫秒: 8000, 收入下限: 抢劫收益档.小店.保险箱下限, 收入上限: 抢劫收益档.小店.保险箱上限 },
    赃物下限: 300,
    赃物上限: 500,
    基础通缉: 1,
    犯罪: 'rob_store',
      货架: 建货架('DangPu', { pistol: 3, smg: 2, shotgun: 2, sniper: 1, grenade: 4, pistolAmmo: 10, armor: 2 }, { smg: 1, sniper: 1, grenade: 2, shotgun: 1, armor: 1 }),
  补货毫秒: 10 * 60 * 1000
  }),
  'ZhuBaoDian': 建店({
    id: 'ZhuBaoDian',
    type: '珠宝店',
    titleKey: '商店.珠宝店',
    x: 商店坐标表['ZhuBaoDian'].x,
    z: 商店坐标表['ZhuBaoDian'].z,
    radius: 7,
    店员数: 2,
    警卫数: 1,
    路人数: 4,
    收银: { ...店内点('ZhuBaoDian', 2.5), 收银毫秒: 6000, 收入下限: 150, 收入上限: 300 },
    监控数: 2,
    监控毫秒: 4000,
    保险箱: { ...店内点('ZhuBaoDian', 5), 开箱毫秒: 10000, 收入下限: 抢劫收益档.大劫.保险箱下限, 收入上限: 抢劫收益档.大劫.保险箱上限 },
    赃物下限: 900,
    赃物上限: 1400,
    基础通缉: 2,
    犯罪: 'jewelry_robbery',
      货架: 建货架('ZhuBaoDian', {}, {}),
  补货毫秒: 15 * 60 * 1000
  }),
  'XiaoYinHang': 建店({
    id: 'XiaoYinHang',
    type: '小银行',
    titleKey: '商店.小银行',
    x: 商店坐标表['XiaoYinHang'].x,
    z: 商店坐标表['XiaoYinHang'].z,
    radius: 8,
    店员数: 3,
    警卫数: 2,
    路人数: 5,
    收银: { ...店内点('XiaoYinHang', 2.5), 收银毫秒: 7000, 收入下限: 250, 收入上限: 400 },
    监控数: 2,
    监控毫秒: 5000,
    保险箱: { ...店内点('XiaoYinHang', 5), 开箱毫秒: 12000, 收入下限: 抢劫收益档.大劫.保险箱下限, 收入上限: 抢劫收益档.大劫.保险箱上限 },
    赃物下限: 2000,
    赃物上限: 3000,
    基础通缉: 2,
    犯罪: 'bank_robbery',
      货架: 建货架('XiaoYinHang', {}, {}),
  补货毫秒: 20 * 60 * 1000
  }),
  'CanTing01': 建店({
    id: 'CanTing01',
    type: '餐厅',
    titleKey: '商店.餐厅',
    x: 商店坐标表['CanTing01'].x,
    z: 商店坐标表['CanTing01'].z,
    radius: 7,
    店员数: 2,
    警卫数: 0,
    路人数: 4,
    收银: { ...店内点('CanTing01', 2.5), 收银毫秒: 5000, 收入下限: 180, 收入上限: 320 },
    监控数: 1,
    监控毫秒: 4000,
    保险箱: { ...店内点('CanTing01', 5), 开箱毫秒: 8000, 收入下限: 抢劫收益档.小店.保险箱下限, 收入上限: 抢劫收益档.小店.保险箱上限 },
    赃物下限: 80,
    赃物上限: 160,
    基础通缉: 1,
    犯罪: 'rob_store',
    货架: 建货架('CanTing01', { food: 16, armor: 3 }, { food: 4, armor: 1 }),
    补货毫秒: 10 * 60 * 1000
  }),
  'JiuLeiDian01': 建店({
    id: 'JiuLeiDian01',
    type: '酒类店',
    titleKey: '商店.酒类店',
    x: 商店坐标表['JiuLeiDian01'].x,
    z: 商店坐标表['JiuLeiDian01'].z,
    radius: 6,
    店员数: 1,
    警卫数: 0,
    路人数: 2,
    收银: { ...店内点('JiuLeiDian01', 2.5), 收银毫秒: 4500, 收入下限: 160, 收入上限: 280 },
    监控数: 1,
    监控毫秒: 4000,
    保险箱: { ...店内点('JiuLeiDian01', 5), 开箱毫秒: 8000, 收入下限: 抢劫收益档.小店.保险箱下限, 收入上限: 抢劫收益档.小店.保险箱上限 },
    赃物下限: 100,
    赃物上限: 200,
    基础通缉: 1,
    犯罪: 'rob_store',
    货架: 建货架('JiuLeiDian01', { food: 20 }, { food: 3 }),
    补货毫秒: 10 * 60 * 1000
  }),
  'ErShouDian01': 建店({
    id: 'ErShouDian01',
    type: '二手店',
    titleKey: '商店.二手店',
    x: 商店坐标表['ErShouDian01'].x,
    z: 商店坐标表['ErShouDian01'].z,
    radius: 6,
    店员数: 1,
    警卫数: 0,
    路人数: 2,
    收银: { ...店内点('ErShouDian01', 2.5), 收银毫秒: 5500, 收入下限: 220, 收入上限: 380 },
    监控数: 1,
    监控毫秒: 4000,
    保险箱: { ...店内点('ErShouDian01', 5), 开箱毫秒: 8000, 收入下限: 抢劫收益档.小店.保险箱下限, 收入上限: 抢劫收益档.小店.保险箱上限 },
    赃物下限: 200,
    赃物上限: 350,
    基础通缉: 1,
    犯罪: 'rob_store',
    货架: 建货架('ErShouDian01', { pistol: 2, smg: 1, shotgun: 1, armor: 2, pistolAmmo: 12 }, { pistol: 1, smg: 1, shotgun: 1, armor: 1 }),
    补货毫秒: 12 * 60 * 1000
  }),
  'JiaYouZhan01': 建店({
    id: 'JiaYouZhan01',
    type: '加油站',
    titleKey: '商店.加油站',
    x: 商店坐标表['JiaYouZhan01'].x,
    z: 商店坐标表['JiaYouZhan01'].z,
    radius: 7,
    店员数: 1,
    警卫数: 0,
    路人数: 3,
    收银: { ...店内点('JiaYouZhan01', 2.5), 收银毫秒: 4000, 收入下限: 140, 收入上限: 260 },
    监控数: 1,
    监控毫秒: 3500,
    保险箱: { ...店内点('JiaYouZhan01', 5), 开箱毫秒: 8000, 收入下限: 抢劫收益档.小店.保险箱下限, 收入上限: 抢劫收益档.小店.保险箱上限 },
    赃物下限: 120,
    赃物上限: 240,
    基础通缉: 1,
    犯罪: 'rob_store',
    货架: 建货架('JiaYouZhan01', { food: 14, armor: 3, pistolAmmo: 16 }, { food: 4, armor: 1, pistolAmmo: 4 }),
    补货毫秒: 10 * 60 * 1000
  }),
  'DaJinKu': 建店({
    id: 'DaJinKu',
    type: '大金库',
    titleKey: '商店.大金库',
    x: 商店坐标表['DaJinKu'].x,
    z: 商店坐标表['DaJinKu'].z,
    radius: 9,
    店员数: 2,
    警卫数: 3,
    路人数: 3,
    收银: { ...店内点('DaJinKu', 2.5), 收银毫秒: 8000, 收入下限: 300, 收入上限: 500 },
    监控数: 3,
    监控毫秒: 5000,
    保险箱: { ...店内点('DaJinKu', 5), 开箱毫秒: 15000, 收入下限: 抢劫收益档.大劫.保险箱下限, 收入上限: 抢劫收益档.大劫.保险箱上限 },
    赃物下限: 4000,
    赃物上限: 6000,
    基础通缉: 3,
    犯罪: 'vault_robbery',
      货架: 建货架('DaJinKu', {}, {}),
  补货毫秒: 30 * 60 * 1000
  })
});

export const 商店顺序: readonly string[] = Object.freeze(['BianLiDian', 'DangPu', 'ZhuBaoDian', 'XiaoYinHang', 'DaJinKu']);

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

export type 货架条目 = { id: string; 剩余: number; 限购: number | null; 已购: number; 可购买: boolean };

export class 商店库存领域 {
  private readonly 库存 = new Map<string, Map<string, number>>();
  private readonly 已购 = new Map<string, Map<string, Map<string, number>>>();

  private 货架(id: string): Map<string, number> | null {
    const 定义 = 商店(id);
    if (!定义) return null;
    let 现有 = this.库存.get(id);
    if (!现有) {
      现有 = new Map(Object.entries(定义.货架.库存));
      this.库存.set(id, 现有);
    }
    return 现有;
  }

  private 玩家记录(玩家id: string): Map<string, Map<string, number>> {
    let 记录 = this.已购.get(玩家id);
    if (!记录) { 记录 = new Map(); this.已购.set(玩家id, 记录); }
    return 记录;
  }

  private 已购数(玩家id: string, 商店id: string, 物品id: string): number {
    return this.玩家记录(玩家id).get(商店id)?.get(物品id) ?? 0;
  }

  可购买(商店id: string, 玩家id: string, 物品id: string): { ok: boolean; reason?: '不在货架' | '缺货' | '超过限购' } {
    const 定义 = 商店(商店id);
    const 库存 = this.货架(商店id);
    if (!定义 || !库存) return { ok: false, reason: '不在货架' };
    if (!定义.货架.商品.includes(物品id) || !库存.has(物品id)) return { ok: false, reason: '不在货架' };
    if ((库存.get(物品id) ?? 0) <= 0) return { ok: false, reason: '缺货' };
    const 上限 = 定义.货架.限购[物品id];
    if (typeof 上限 === 'number' && this.已购数(玩家id, 商店id, 物品id) >= 上限) return { ok: false, reason: '超过限购' };
    return { ok: true };
  }

  结算(商店id: string, 玩家id: string, 物品id: string): boolean {
    if (!this.可购买(商店id, 玩家id, 物品id).ok) return false;
    const 库存 = this.货架(商店id)!;
    库存.set(物品id, (库存.get(物品id) ?? 0) - 1);
    const 记录 = this.玩家记录(玩家id);
    const 店记录 = 记录.get(商店id) ?? new Map<string, number>();
    店记录.set(物品id, (店记录.get(物品id) ?? 0) + 1);
    记录.set(商店id, 店记录);
    return true;
  }

  条目(商店id: string, 玩家id: string): 货架条目[] {
    const 定义 = 商店(商店id);
    const 库存 = this.货架(商店id);
    if (!定义 || !库存) return [];
    return 定义.货架.商品.flatMap(id => {
      const 剩余 = 库存.get(id);
      if (剩余 === undefined) return [];
      const 限购 = 定义.货架.限购[id] ?? null;
      const 已购 = this.已购数(玩家id, 商店id, id);
      return [{ id, 剩余, 限购, 已购, 可购买: 剩余 > 0 && (限购 === null || 已购 < 限购) }];
    });
  }

  快照(玩家id?: string): Record<string, 货架条目[]> {
    const 结果: Record<string, 货架条目[]> = {};
    for (const id of Object.keys(商店表)) {
      const 条目 = this.条目(id, 玩家id ?? '');
      if (条目.length > 0) 结果[id] = 条目;
    }
    return 结果;
  }
}
