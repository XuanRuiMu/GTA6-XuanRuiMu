import { 目的地注册表, 约束世界坐标 } from './罪恶都市世界.js';
import type { 犯罪类型 } from './玩家状态.js';
import { 物品名称键 } from './物品定义.js';
import { 天气类型序, type 天气类型 } from './天气.js';
import {
  默认随机事件参数,
  解析随机事件参数,
  城区判定半径米,
  事件保留毫秒,
  事件可见半径米,
  type 随机事件参数
} from './随机事件参数.js';

export type 随机事件类别 = '街头抢劫' | '街头斗殴' | '运钞车被劫' | '翻车事故' | '警车追逐' | '故障车求救' | '抛锚面包车';

export type 扩充随机事件类别 = '街头艺人' | '卖假货摊贩' | '追债' | '宠物走失' | '游轮靠岸' | '施工封路' | '消防演练' | '车友聚会';

export type 全部随机事件类别 = 随机事件类别 | 扩充随机事件类别;

export type 玩家选项 = '给钱' | '帮忙' | '无视' | '报警';

export const 玩家选项序: readonly 玩家选项[] = Object.freeze(['给钱', '帮忙', '无视', '报警'] as const);

export type 随机事件城区 = '市区' | '海滨' | '公园' | '机场' | '码头' | '郊区';

export type 介入方式 = '制止' | '参与' | '报警';

export type 主动介入方式 = '参与' | '报警';

export type 事件阶段 = '进行中' | '已处置' | '已过期';

export const 介入方式顺序: readonly 介入方式[] = Object.freeze(['制止', '参与', '报警'] as const);

export interface 赃物定义 {
  物品id: string;
  名称键: string;
}

export interface 现场奖励 {
  专注: number;
  通缉犯罪: 犯罪类型 | null;
}

export interface 敌对编制 {
  数量: number;
  生命: number;
}

export type 随机事件台词 = { 喊话: string; 挑衅: string };

export function 随机事件台词键(id: string): 随机事件台词 {
  return Object.freeze({ 喊话: `随机事件.${id}.喊话`, 挑衅: `随机事件.${id}.挑衅` });
}

export interface 随机事件定义 {
  id: string;
  类别: 随机事件类别;
  城区: readonly 随机事件城区[];
  时段: readonly [number, number];
  权重: number;
  冷却毫秒: number;
  持续毫秒: number;
  观察半径米: number;
  介入半径米: number;
  落点距离米: number;
  介入: readonly 主动介入方式[];
  单位: 敌对编制;
  赃物: 赃物定义 | null;
  奖励: Readonly<Record<主动介入方式, 现场奖励>>;
  制止专注: number;
  台词: 随机事件台词;
}

const 赃物袋 = Object.freeze({ 物品id: '赃物袋', 名称键: 物品名称键('赃物袋') });
const 现金袋 = Object.freeze({ 物品id: '现金袋', 名称键: 物品名称键('现金袋') });
const 货袋 = Object.freeze({ 物品id: '散落货袋', 名称键: 物品名称键('散落货袋') });

const 随机事件原始表: readonly Omit<随机事件定义, '台词'>[] = Object.freeze([
  Object.freeze({
    id: 'street-robbery',
    类别: '街头抢劫' as const,
    城区: Object.freeze(['市区', '海滨', '码头', '公园'] as const),
    时段: Object.freeze([0, 24] as const),
    权重: 26,
    冷却毫秒: 9 * 60_000,
    持续毫秒: 90_000,
    观察半径米: 10,
    介入半径米: 12,
    落点距离米: 24,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 1, 生命: 100 }),
    赃物: 赃物袋,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 2, 通缉犯罪: 'rob_ped' as const }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 6
  }),
  Object.freeze({
    id: 'street-brawl',
    类别: '街头斗殴' as const,
    城区: Object.freeze(['市区', '海滨'] as const),
    时段: Object.freeze([0, 24] as const),
    权重: 22,
    冷却毫秒: 8 * 60_000,
    持续毫秒: 80_000,
    观察半径米: 9,
    介入半径米: 11,
    落点距离米: 22,
    介入: Object.freeze(['报警'] as const),
    单位: Object.freeze({ 数量: 2, 生命: 80 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 0, 通缉犯罪: null }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 5
  }),
  Object.freeze({
    id: 'armored-truck',
    类别: '运钞车被劫' as const,
    城区: Object.freeze(['市区', '郊区'] as const),
    时段: Object.freeze([9, 19] as const),
    权重: 12,
    冷却毫秒: 15 * 60_000,
    持续毫秒: 110_000,
    观察半径米: 14,
    介入半径米: 14,
    落点距离米: 28,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 2, 生命: 120 }),
    赃物: 现金袋,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 3, 通缉犯罪: 'bank_robbery' as const }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 10
  }),
  Object.freeze({
    id: 'rolled-truck',
    类别: '翻车事故' as const,
    城区: Object.freeze(['市区', '郊区', '码头'] as const),
    时段: Object.freeze([0, 24] as const),
    权重: 18,
    冷却毫秒: 7 * 60_000,
    持续毫秒: 80_000,
    观察半径米: 12,
    介入半径米: 12,
    落点距离米: 20,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 0, 生命: 0 }),
    赃物: 货袋,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 3, 通缉犯罪: 'rob_ped' as const }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 0
  }),
  Object.freeze({
    id: 'police-pursuit',
    类别: '警车追逐' as const,
    城区: Object.freeze(['市区', '郊区', '机场'] as const),
    时段: Object.freeze([0, 24] as const),
    权重: 14,
    冷却毫秒: 10 * 60_000,
    持续毫秒: 90_000,
    观察半径米: 16,
    介入半径米: 16,
    落点距离米: 34,
    介入: Object.freeze(['报警'] as const),
    单位: Object.freeze({ 数量: 1, 生命: 100 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 0, 通缉犯罪: null }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 8
  }),
  Object.freeze({
    id: 'stalled-car',
    类别: '故障车求救' as const,
    城区: Object.freeze(['市区', '郊区', '海滨'] as const),
    时段: Object.freeze([0, 24] as const),
    权重: 16,
    冷却毫秒: 8 * 60_000,
    持续毫秒: 70_000,
    观察半径米: 8,
    介入半径米: 9,
    落点距离米: 18,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 0, 生命: 0 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 5, 通缉犯罪: null }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 0
  }),
  Object.freeze({
    id: 'broken-van',
    类别: '抛锚面包车' as const,
    城区: Object.freeze(['海滨', '郊区'] as const),
    时段: Object.freeze([8, 20] as const),
    权重: 8,
    冷却毫秒: 20 * 60_000,
    持续毫秒: 70_000,
    观察半径米: 9,
    介入半径米: 10,
    落点距离米: 20,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 0, 生命: 0 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 4, 通缉犯罪: null }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 0
  })
]);

export const 随机事件定义表: readonly 随机事件定义[] = Object.freeze(
  随机事件原始表.map((项) => Object.freeze({ ...项, 台词: 随机事件台词键(项.id) }))
);

export interface 事件后果 {
  选项: 玩家选项;
  结果键: string;
  专注: number;
  通缉犯罪: 犯罪类型 | null;
  物品: string | null;
  结束事件: boolean;
  好感: number;
  触发敌对: boolean;
}

export interface 现场布置 {
  角色: readonly string[];
  道具: readonly string[];
  载具: readonly string[];
}

export interface 脚本步骤 {
  步: string;
  台词键: string;
  毫秒: number;
}

export interface 事件触发条件 {
  天气: readonly 天气类型[];
  最少玩家: number;
}

export interface 扩充随机事件定义 extends Omit<随机事件定义, '类别'> {
  类别: 扩充随机事件类别;
  触发: 事件触发条件;
  现场: 现场布置;
  脚本: readonly 脚本步骤[];
  选项: Readonly<Record<玩家选项, 事件后果>>;
  奖励区间: readonly [number, number];
}

export type 任意随机事件定义 = 随机事件定义 | 扩充随机事件定义;

export const 全部天气: readonly 天气类型[] = Object.freeze([...天气类型序]);
export const 晴朗天气: readonly 天气类型[] = Object.freeze(['晴', '少云', '多云'] as const);
export const 干燥天气: readonly 天气类型[] = Object.freeze(['晴', '少云', '多云', '阴'] as const);
export const 事件最少玩家 = 1;
export const 后果专注上限 = 30;

export function 事件结果键(id: string, 选项: 玩家选项): string {
  return `随机事件.${id}.选项.${选项}`;
}

export function 事件步骤键(id: string, 步: string): string {
  return `随机事件.${id}.步骤.${步}`;
}

interface 后果覆盖 {
  专注?: number;
  通缉犯罪?: 犯罪类型 | null;
  物品?: string | null;
  结束事件?: boolean;
  好感?: number;
  触发敌对?: boolean;
}

function 建选项表(id: string, 覆盖: Readonly<Partial<Record<玩家选项, 后果覆盖>>>): Readonly<Record<玩家选项, 事件后果>> {
  const 组装 = (选项: 玩家选项): 事件后果 => {
    const 项 = 覆盖[选项] ?? {};
    return Object.freeze({
      选项,
      结果键: 事件结果键(id, 选项),
      专注: Math.max(0, Math.min(后果专注上限, 项.专注 ?? 0)),
      通缉犯罪: 项.通缉犯罪 ?? null,
      物品: 项.物品 ?? null,
      结束事件: 项.结束事件 ?? 选项 !== '无视',
      好感: 项.好感 ?? 0,
      触发敌对: 项.触发敌对 ?? false
    });
  };
  return Object.freeze({ 给钱: 组装('给钱'), 帮忙: 组装('帮忙'), 无视: 组装('无视'), 报警: 组装('报警') });
}

function 建脚本(id: string, 步们: readonly (readonly [string, number])[]): readonly 脚本步骤[] {
  return Object.freeze(步们.map(([步, 毫秒]) => Object.freeze({ 步, 台词键: 事件步骤键(id, 步), 毫秒 })));
}

function 建现场(角色: readonly string[], 道具: readonly string[], 载具: readonly string[]): 现场布置 {
  return Object.freeze({ 角色: Object.freeze([...角色]), 道具: Object.freeze([...道具]), 载具: Object.freeze([...载具]) });
}

const 扩充随机事件原始表: readonly Omit<扩充随机事件定义, '台词'>[] = Object.freeze([
  Object.freeze({
    id: 'street-performer',
    类别: '街头艺人' as const,
    城区: Object.freeze(['市区', '海滨', '公园'] as const),
    时段: Object.freeze([10, 23] as const),
    权重: 14,
    冷却毫秒: 8 * 60_000,
    持续毫秒: 120_000,
    观察半径米: 12,
    介入半径米: 9,
    落点距离米: 20,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 0, 生命: 0 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 3, 通缉犯罪: null }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 0,
    触发: Object.freeze({ 天气: 晴朗天气, 最少玩家: 事件最少玩家 }),
    现场: 建现场(['街头艺人', '围观者甲', '围观者乙'], ['吉他', '琴盒', '音箱'], []),
    脚本: 建脚本('street-performer', [['摆摊', 0], ['开唱', 6_000], ['要赏', 30_000], ['收摊', 100_000]]),
    选项: 建选项表('street-performer', {
      给钱: { 专注: 5, 好感: 2 },
      帮忙: { 专注: 3, 好感: 1 },
      无视: { 好感: -1 },
      报警: { 专注: 0, 好感: -2 }
    }),
    奖励区间: Object.freeze([0, 5] as const)
  }),
  Object.freeze({
    id: 'fake-vendor',
    类别: '卖假货摊贩' as const,
    城区: Object.freeze(['市区', '海滨', '码头'] as const),
    时段: Object.freeze([9, 21] as const),
    权重: 12,
    冷却毫秒: 10 * 60_000,
    持续毫秒: 110_000,
    观察半径米: 10,
    介入半径米: 8,
    落点距离米: 22,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 1, 生命: 60 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 2, 通缉犯罪: 'rob_ped' as const }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 4,
    触发: Object.freeze({ 天气: 干燥天气, 最少玩家: 事件最少玩家 }),
    现场: 建现场(['摊贩', '挑货路人'], ['折叠桌', '仿表盒', '遮阳布'], ['面包车']),
    脚本: 建脚本('fake-vendor', [['开摊', 0], ['揽客', 8_000], ['被识破', 40_000], ['收摊跑路', 90_000]]),
    选项: 建选项表('fake-vendor', {
      给钱: { 专注: 1, 好感: -1 },
      帮忙: { 专注: 2, 通缉犯罪: 'rob_ped' },
      无视: { 好感: 0 },
      报警: { 专注: 0, 好感: 1 }
    }),
    奖励区间: Object.freeze([0, 4] as const)
  }),
  Object.freeze({
    id: 'debt-collection',
    类别: '追债' as const,
    城区: Object.freeze(['市区', '郊区', '海滨'] as const),
    时段: Object.freeze([0, 24] as const),
    权重: 11,
    冷却毫秒: 12 * 60_000,
    持续毫秒: 100_000,
    观察半径米: 11,
    介入半径米: 10,
    落点距离米: 21,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 2, 生命: 90 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 4, 通缉犯罪: 'rob_ped' as const }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 6,
    触发: Object.freeze({ 天气: 全部天气, 最少玩家: 事件最少玩家 }),
    现场: 建现场(['债主', '打手', '欠债人'], ['账本', '棒球棍'], []),
    脚本: 建脚本('debt-collection', [['堵门', 0], ['催账', 7_000], ['动手', 35_000], ['撤离', 85_000]]),
    选项: 建选项表('debt-collection', {
      给钱: { 专注: 2, 好感: 1 },
      帮忙: { 专注: 4, 通缉犯罪: 'rob_ped', 触发敌对: true },
      无视: { 好感: -1 },
      报警: { 专注: 0, 好感: 1 }
    }),
    奖励区间: Object.freeze([0, 6] as const)
  }),
  Object.freeze({
    id: 'lost-pet',
    类别: '宠物走失' as const,
    城区: Object.freeze(['公园', '郊区', '海滨', '市区'] as const),
    时段: Object.freeze([6, 21] as const),
    权重: 13,
    冷却毫秒: 9 * 60_000,
    持续毫秒: 120_000,
    观察半径米: 9,
    介入半径米: 8,
    落点距离米: 16,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 0, 生命: 0 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 6, 通缉犯罪: null }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 0,
    触发: Object.freeze({ 天气: 全部天气, 最少玩家: 事件最少玩家 }),
    现场: 建现场(['宠物主人'], ['寻狗启事', '牵引绳'], []),
    脚本: 建脚本('lost-pet', [['贴启事', 0], ['呼喊', 5_000], ['找到', 60_000], ['道谢', 110_000]]),
    选项: 建选项表('lost-pet', {
      给钱: { 专注: 0, 好感: 1 },
      帮忙: { 专注: 6, 好感: 2 },
      无视: { 好感: -1 },
      报警: { 专注: 0, 好感: 0 }
    }),
    奖励区间: Object.freeze([0, 6] as const)
  }),
  Object.freeze({
    id: 'cruise-arrival',
    类别: '游轮靠岸' as const,
    城区: Object.freeze(['码头', '海滨'] as const),
    时段: Object.freeze([7, 20] as const),
    权重: 9,
    冷却毫秒: 30 * 60_000,
    持续毫秒: 150_000,
    观察半径米: 18,
    介入半径米: 12,
    落点距离米: 30,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 0, 生命: 0 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 4, 通缉犯罪: null }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 0,
    触发: Object.freeze({ 天气: 干燥天气, 最少玩家: 事件最少玩家 }),
    现场: 建现场(['游客甲', '游客乙', '码头工人'], ['行李箱', '缆绳', '指示牌'], ['游轮', '摆渡车']),
    脚本: 建脚本('cruise-arrival', [['靠泊', 0], ['下船', 20_000], ['搬行李', 50_000], ['离港', 130_000]]),
    选项: 建选项表('cruise-arrival', {
      给钱: { 专注: 0, 好感: 0 },
      帮忙: { 专注: 4, 好感: 2 },
      无视: { 好感: 0 },
      报警: { 专注: 0, 好感: -1 }
    }),
    奖励区间: Object.freeze([0, 4] as const)
  }),
  Object.freeze({
    id: 'road-work',
    类别: '施工封路' as const,
    城区: Object.freeze(['市区', '码头', '郊区'] as const),
    时段: Object.freeze([7, 18] as const),
    权重: 14,
    冷却毫秒: 6 * 60_000,
    持续毫秒: 140_000,
    观察半径米: 14,
    介入半径米: 10,
    落点距离米: 24,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 0, 生命: 0 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 3, 通缉犯罪: null }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 0,
    触发: Object.freeze({ 天气: 干燥天气, 最少玩家: 事件最少玩家 }),
    现场: 建现场(['施工员甲', '施工员乙'], ['交通锥', '水马', '施工牌'], ['工程车', '压路机']),
    脚本: 建脚本('road-work', [['封路', 0], ['开挖', 15_000], ['铺料', 70_000], ['撤障', 125_000]]),
    选项: 建选项表('road-work', {
      给钱: { 专注: 0, 好感: 0 },
      帮忙: { 专注: 3, 好感: 1 },
      无视: { 好感: 0 },
      报警: { 专注: 0, 好感: -1 }
    }),
    奖励区间: Object.freeze([0, 3] as const)
  }),
  Object.freeze({
    id: 'fire-drill',
    类别: '消防演练' as const,
    城区: Object.freeze(['市区', '码头', '机场'] as const),
    时段: Object.freeze([9, 17] as const),
    权重: 10,
    冷却毫秒: 20 * 60_000,
    持续毫秒: 130_000,
    观察半径米: 16,
    介入半径米: 11,
    落点距离米: 26,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 0, 生命: 0 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 5, 通缉犯罪: null }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 0,
    触发: Object.freeze({ 天气: 晴朗天气, 最少玩家: 事件最少玩家 }),
    现场: 建现场(['消防员甲', '消防员乙', '教官'], ['消防水带', '演练烟饼', '警戒带'], ['消防车']),
    脚本: 建脚本('fire-drill', [['集合', 0], ['放烟', 12_000], ['灭火', 45_000], ['讲评', 115_000]]),
    选项: 建选项表('fire-drill', {
      给钱: { 专注: 0, 好感: 0 },
      帮忙: { 专注: 5, 好感: 2 },
      无视: { 好感: 0 },
      报警: { 专注: 0, 好感: -1 }
    }),
    奖励区间: Object.freeze([0, 5] as const)
  }),
  Object.freeze({
    id: 'car-meet',
    类别: '车友聚会' as const,
    城区: Object.freeze(['市区', '郊区', '码头'] as const),
    时段: Object.freeze([19, 24] as const),
    权重: 13,
    冷却毫秒: 14 * 60_000,
    持续毫秒: 150_000,
    观察半径米: 16,
    介入半径米: 12,
    落点距离米: 30,
    介入: Object.freeze(['参与', '报警'] as const),
    单位: Object.freeze({ 数量: 0, 生命: 0 }),
    赃物: null,
    奖励: Object.freeze({
      参与: Object.freeze({ 专注: 3, 通缉犯罪: null }),
      报警: Object.freeze({ 专注: 0, 通缉犯罪: null })
    }),
    制止专注: 0,
    触发: Object.freeze({ 天气: 晴朗天气, 最少玩家: 事件最少玩家 }),
    现场: 建现场(['车友甲', '车友乙', '围观者'], ['霓虹灯牌', '折叠椅', '音箱'], ['改装车甲', '改装车乙']),
    脚本: 建脚本('car-meet', [['聚集', 0], ['亮灯', 10_000], ['比直线', 45_000], ['散场', 130_000]]),
    选项: 建选项表('car-meet', {
      给钱: { 专注: 0, 好感: 0 },
      帮忙: { 专注: 3, 好感: 1 },
      无视: { 好感: 0 },
      报警: { 专注: 0, 好感: -2 }
    }),
    奖励区间: Object.freeze([0, 3] as const)
  })
]);

export const 随机事件扩充表: readonly 扩充随机事件定义[] = Object.freeze(
  扩充随机事件原始表.map((项) => Object.freeze({ ...项, 台词: 随机事件台词键(项.id) }))
);

export const 全部随机事件定义表: readonly 任意随机事件定义[] = Object.freeze([
  ...随机事件定义表,
  ...随机事件扩充表
]);

export interface 随机事件表装配结果 {
  表: readonly 任意随机事件定义[];
  告警: readonly string[];
}

const 城区取值: readonly 随机事件城区[] = Object.freeze(['市区', '海滨', '公园', '机场', '码头', '郊区'] as const);
const 介入取值: readonly 主动介入方式[] = Object.freeze(['参与', '报警'] as const);

function 是对象(值: unknown): 值 is Record<string, unknown> {
  return typeof 值 === 'object' && 值 !== null && !Array.isArray(值);
}

function 取字符串(项: Record<string, unknown>, 键: string): string | null {
  const 值 = 项[键];
  return typeof 值 === 'string' && 值.trim().length > 0 ? 值 : null;
}

function 取数值(项: Record<string, unknown>, 键: string, 回退: number, 规则: 数值规则, 告警: string[], 序: number): number {
  const 值 = 项[键];
  if (合格数值(值, 规则)) return 值 as number;
  告警.push(`第 ${序} 条 ${键} 缺失或非法，回落 ${回退}`);
  return 回退;
}

type 数值规则 = '正数' | '非负数' | '概率' | '正整数' | '非负整数';

function 合格数值(值: unknown, 规则: 数值规则): boolean {
  if (typeof 值 !== 'number' || !Number.isFinite(值)) return false;
  if (规则 === '概率') return 值 >= 0 && 值 <= 1;
  if (规则 === '正整数') return Number.isInteger(值) && 值 >= 1;
  if (规则 === '非负整数') return Number.isInteger(值) && 值 >= 0;
  if (规则 === '正数') return 值 > 0;
  if (规则 === '非负数') return 值 >= 0;
  return false;
}

function 取时段(项: Record<string, unknown>, 告警: string[], 序: number): readonly [number, number] {
  const 值 = 项.时段;
  if (Array.isArray(值) && 值.length === 2) {
    const [开始, 结束] = 值;
    if (typeof 开始 === 'number' && Number.isFinite(开始) && typeof 结束 === 'number' && Number.isFinite(结束) && 开始 >= 0 && 开始 < 结束 && 结束 <= 24) {
      return Object.freeze([开始, 结束] as const);
    }
  }
  告警.push(`第 ${序} 条 时段 缺失或非法，回落 [0,24]`);
  return Object.freeze([0, 24] as const);
}

function 取城区(项: Record<string, unknown>, 告警: string[], 序: number): readonly 随机事件城区[] {
  const 值 = 项.城区;
  if (Array.isArray(值)) {
    const 合格 = 值.filter((项值): 项值 is 随机事件城区 => typeof 项值 === 'string' && 城区取值.includes(项值 as 随机事件城区));
    if (合格.length > 0) return Object.freeze([...new Set(合格)]);
  }
  告警.push(`第 ${序} 条 城区 缺失或非法，已丢弃该条`);
  return Object.freeze([]);
}

function 取介入(项: Record<string, unknown>, 告警: string[], 序: number): readonly 主动介入方式[] {
  const 值 = 项.介入;
  if (Array.isArray(值)) {
    const 合格 = 值.filter((项值): 项值 is 主动介入方式 => typeof 项值 === 'string' && 介入取值.includes(项值 as 主动介入方式));
    if (合格.length > 0) return Object.freeze([...new Set(合格)]);
  }
  告警.push(`第 ${序} 条 介入 缺失或非法，回落 ['报警']`);
  return Object.freeze(['报警'] as const);
}

function 取单位(项: Record<string, unknown>, 告警: string[], 序: number): { 数量: number; 生命: number } {
  const 值 = 项.单位;
  if (是对象(值)) {
    const 数量 = 合格数值(值.数量, '非负整数') ? 值.数量 as number : null;
    const 生命 = 合格数值(值.生命, '非负数') ? 值.生命 as number : null;
    if (数量 !== null && 生命 !== null) return Object.freeze({ 数量, 生命 });
  }
  告警.push(`第 ${序} 条 单位 缺失或非法，回落 0 人`);
  return Object.freeze({ 数量: 0, 生命: 0 });
}

function 取赃物(项: Record<string, unknown>, 告警: string[], 序: number): 赃物定义 | null {
  const 值 = 项.赃物;
  if (值 === null || 值 === undefined) return null;
  if (是对象(值)) {
    const 物品id = 取字符串(值, '物品id');
    const 名称键 = 取字符串(值, '名称键');
    if (物品id && 名称键) return Object.freeze({ 物品id, 名称键 });
  }
  告警.push(`第 ${序} 条 赃物 缺失或非法，回落 null`);
  return null;
}

function 取奖励(项: Record<string, unknown>, 告警: string[], 序: number): Readonly<Record<主动介入方式, 现场奖励>> {
  const 值 = 项.奖励;
  const 组装 = (方式: 主动介入方式): 现场奖励 => {
    const 包 = 是对象(值) ? 值[方式] : null;
    if (!是对象(包)) return Object.freeze({ 专注: 0, 通缉犯罪: null });
    const 专注 = 合格数值(包.专注, '非负数') ? 包.专注 as number : 0;
    const 犯罪 = typeof 包.通缉犯罪 === 'string' ? 包.通缉犯罪 as 犯罪类型 : null;
    return Object.freeze({ 专注, 通缉犯罪: 犯罪 });
  };
  if (!是对象(值)) 告警.push(`第 ${序} 条 奖励 缺失或非法，回落零奖励`);
  return Object.freeze({ 参与: 组装('参与'), 报警: 组装('报警') });
}

function 取触发(项: Record<string, unknown>, 告警: string[], 序: number): 事件触发条件 {
  const 值 = 项.触发;
  if (是对象(值)) {
    const 天气 = Array.isArray(值.天气)
      ? 值.天气.filter((项值): 项值 is 天气类型 => typeof 项值 === 'string' && 天气类型序.includes(项值 as 天气类型))
      : [];
    const 最少玩家 = 合格数值(值.最少玩家, '正整数') ? 值.最少玩家 as number : 事件最少玩家;
    return Object.freeze({ 天气: Object.freeze(天气.length > 0 ? 天气 : [...天气类型序]), 最少玩家 });
  }
  告警.push(`第 ${序} 条 触发 缺失或非法，回落全天气`);
  return Object.freeze({ 天气: 全部天气, 最少玩家: 事件最少玩家 });
}

function 取现场(项: Record<string, unknown>, 告警: string[], 序: number): 现场布置 {
  const 值 = 项.现场;
  const 取列表 = (键: string): string[] => {
    const 表 = 是对象(值) ? 值[键] : null;
    if (!Array.isArray(表)) return [];
    return 表.filter((项值): 项值 is string => typeof 项值 === 'string' && 项值.length > 0);
  };
  if (!是对象(值)) 告警.push(`第 ${序} 条 现场 缺失或非法，回落空现场`);
  return 建现场(取列表('角色'), 取列表('道具'), 取列表('载具'));
}

function 取脚本(项: Record<string, unknown>, 告警: string[], 序: number): readonly 脚本步骤[] {
  const 值 = 项.脚本;
  if (!Array.isArray(值)) {
    告警.push(`第 ${序} 条 脚本 缺失或非法，回落空脚本`);
    return Object.freeze([]);
  }
  const 步们: 脚本步骤[] = [];
  for (const 步 of 值) {
    if (!是对象(步)) continue;
    const 名 = 取字符串(步, '步');
    const 台词键 = 取字符串(步, '台词键');
    const 毫秒 = 合格数值(步.毫秒, '非负数') ? 步.毫秒 as number : null;
    if (!名 || !台词键 || 毫秒 === null) continue;
    步们.push(Object.freeze({ 步: 名, 台词键, 毫秒 }));
  }
  return Object.freeze(步们);
}

function 取选项(项: Record<string, unknown>, id: string, 告警: string[], 序: number): Readonly<Record<玩家选项, 事件后果>> {
  const 值 = 项.选项;
  const 组装 = (选项: 玩家选项): 事件后果 => {
    const 包 = 是对象(值) ? 值[选项] : null;
    if (!是对象(包)) return Object.freeze({ 选项, 结果键: 事件结果键(id, 选项), 专注: 0, 通缉犯罪: null, 物品: null, 结束事件: 选项 !== '无视', 好感: 0, 触发敌对: false });
    const 专注 = 合格数值(包.专注, '非负数') ? Math.min(后果专注上限, 包.专注 as number) : 0;
    return Object.freeze({
      选项,
      结果键: 事件结果键(id, 选项),
      专注,
      通缉犯罪: typeof 包.通缉犯罪 === 'string' ? 包.通缉犯罪 as 犯罪类型 : null,
      物品: typeof 包.物品 === 'string' ? 包.物品 : null,
      结束事件: typeof 包.结束事件 === 'boolean' ? 包.结束事件 : 选项 !== '无视',
      好感: 合格数值(包.好感, '非负数') ? 包.好感 as number : 0,
      触发敌对: 包.触发敌对 === true
    });
  };
  if (!是对象(值)) 告警.push(`第 ${序} 条 选项 缺失或非法，回落零后果`);
  return Object.freeze({ 给钱: 组装('给钱'), 帮忙: 组装('帮忙'), 无视: 组装('无视'), 报警: 组装('报警') });
}

function 取奖励区间(项: Record<string, unknown>, 告警: string[], 序: number): readonly [number, number] {
  const 值 = 项.奖励区间;
  if (Array.isArray(值) && 值.length === 2) {
    const [低, 高] = 值;
    if (typeof 低 === 'number' && Number.isFinite(低) && typeof 高 === 'number' && Number.isFinite(高) && 低 >= 0 && 低 <= 高) {
      return Object.freeze([低, 高] as const);
    }
  }
  告警.push(`第 ${序} 条 奖励区间 缺失或非法，回落 [0,0]`);
  return Object.freeze([0, 0] as const);
}

function 装配一条(原始: unknown, 参数: 随机事件参数, 告警: string[], 序: number): 任意随机事件定义 | null {
  if (!是对象(原始)) {
    告警.push(`第 ${序} 条不是对象，已丢弃`);
    return null;
  }
  const id = 取字符串(原始, 'id');
  const 类别 = 取字符串(原始, '类别');
  if (!id) {
    告警.push(`第 ${序} 条 id 缺失，已丢弃`);
    return null;
  }
  if (!类别) {
    告警.push(`第 ${序} 条 类别 缺失，已丢弃`);
    return null;
  }
  const 城区 = 取城区(原始, 告警, 序);
  if (城区.length === 0) return null;
  const 基础 = {
    id,
    类别: 类别 as 随机事件类别,
    城区,
    时段: 取时段(原始, 告警, 序),
    权重: 取数值(原始, '权重', 参数.默认权重, '非负数', 告警, 序),
    冷却毫秒: 取数值(原始, '冷却毫秒', 参数.默认冷却毫秒, '正数', 告警, 序),
    持续毫秒: 取数值(原始, '持续毫秒', 参数.默认持续毫秒, '正数', 告警, 序),
    观察半径米: 取数值(原始, '观察半径米', 参数.默认观察半径米, '非负数', 告警, 序),
    介入半径米: 取数值(原始, '介入半径米', 参数.默认介入半径米, '非负数', 告警, 序),
    落点距离米: 取数值(原始, '落点距离米', 参数.默认落点距离米, '正数', 告警, 序),
    介入: 取介入(原始, 告警, 序),
    单位: 取单位(原始, 告警, 序),
    赃物: 取赃物(原始, 告警, 序),
    奖励: 取奖励(原始, 告警, 序),
    制止专注: 取数值(原始, '制止专注', 0, '非负数', 告警, 序),
    台词: 随机事件台词键(id)
  };
  const 扩充字段 = ['选项', '触发', '现场', '脚本', '奖励区间'];
  if (!扩充字段.some(键 => Object.hasOwn(原始, 键))) return Object.freeze(基础);
  const 扩充: 扩充随机事件定义 = {
    ...基础,
    类别: 类别 as 扩充随机事件类别,
    触发: 取触发(原始, 告警, 序),
    现场: 取现场(原始, 告警, 序),
    脚本: 取脚本(原始, 告警, 序),
    选项: 取选项(原始, id, 告警, 序),
    奖励区间: 取奖励区间(原始, 告警, 序)
  };
  return Object.freeze(扩充);
}

export function 装配事件表(原始: unknown, 参数: 随机事件参数 = 默认随机事件参数): 随机事件表装配结果 {
  const 告警: string[] = [];
  if (!Array.isArray(原始) || 原始.length === 0) {
    return { 表: 全部随机事件定义表, 告警: ['随机事件表为空，回落内置默认表'] };
  }
  const 表: 任意随机事件定义[] = [];
  const 已用id = new Set<string>();
  for (let 序 = 1; 序 <= 原始.length; 序 += 1) {
    const 定义 = 装配一条(原始[序 - 1], 参数, 告警, 序);
    if (!定义) continue;
    if (已用id.has(定义.id)) {
      告警.push(`第 ${序} 条 id ${定义.id} 重复，已丢弃`);
      continue;
    }
    已用id.add(定义.id);
    表.push(定义);
  }
  if (表.length === 0) {
    告警.push('随机事件表没有合法条目，回落内置默认表');
    return { 表: 全部随机事件定义表, 告警: Object.freeze(告警) };
  }
  return { 表: Object.freeze(表), 告警: Object.freeze(告警) };
}

export function 是扩充事件(定义: 任意随机事件定义): 定义 is 扩充随机事件定义 {
  return Object.hasOwn(定义, '选项');
}

export function 取事件选项(定义: 任意随机事件定义, 选项: 玩家选项): 事件后果 | null {
  if (是扩充事件(定义)) return 定义.选项[选项] ?? null;
  if (选项 === '帮忙') return 基础选项后果(定义, '帮忙', 定义.奖励.参与);
  if (选项 === '报警') return 基础选项后果(定义, '报警', 定义.奖励.报警);
  if (选项 === '给钱') {
    return Object.freeze({ 选项, 结果键: 事件结果键(定义.id, 选项), 专注: 0, 通缉犯罪: null, 物品: null, 结束事件: true, 好感: 0, 触发敌对: false });
  }
  return Object.freeze({ 选项, 结果键: 事件结果键(定义.id, 选项), 专注: 0, 通缉犯罪: null, 物品: null, 结束事件: false, 好感: -1, 触发敌对: false });
}

function 基础选项后果(定义: 随机事件定义, 选项: 玩家选项, 奖励: 现场奖励): 事件后果 {
  return Object.freeze({
    选项,
    结果键: 事件结果键(定义.id, 选项),
    专注: Math.max(0, Math.min(后果专注上限, 奖励.专注)),
    通缉犯罪: 奖励.通缉犯罪,
    物品: null,
    结束事件: true,
    好感: 0,
    触发敌对: false
  });
}

export function 天气命中(定义: 任意随机事件定义, 天气: 天气类型 | null | undefined): boolean {
  if (!是扩充事件(定义)) return true;
  if (!天气) return true;
  return 定义.触发.天气.includes(天气);
}

export function 事件可触发(
  定义: 任意随机事件定义,
  城区: 随机事件城区,
  小时: number,
  天气: 天气类型 | null,
  现在: number,
  上次: number | undefined
): boolean {
  if (!定义.城区.includes(城区)) return false;
  if (!时段命中(定义, 小时)) return false;
  if (!天气命中(定义, 天气)) return false;
  return 现在 - (上次 ?? Number.NEGATIVE_INFINITY) >= 定义.冷却毫秒;
}

export function 取随机事件定义(类别: unknown): 任意随机事件定义 | null {
  if (typeof 类别 !== 'string') return null;
  return 全部随机事件定义表.find(定义 => 定义.类别 === 类别) ?? null;
}


export function 判定城区(x: number, z: number): 随机事件城区 {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return '郊区';
  let 城区: 随机事件城区 = '郊区';
  let 最近 = 城区判定半径米;
  for (const 目的地 of 目的地注册表) {
    const 距离 = Math.hypot(目的地.x - x, 目的地.z - z);
    if (距离 < 最近) {
      最近 = 距离;
      城区 = 目的地.类别;
    }
  }
  return 城区;
}

export function 时段命中(定义: 任意随机事件定义, 小时: number): boolean {
  if (!Number.isFinite(小时)) return false;
  const [开始, 结束] = 定义.时段;
  return 小时 >= 开始 && 小时 < 结束;
}

export function 是候选(定义: 任意随机事件定义, 城区: 随机事件城区, 小时: number, 现在: number, 上次: number | undefined): boolean {
  if (!定义.城区.includes(城区)) return false;
  if (!时段命中(定义, 小时)) return false;
  return 现在 - (上次 ?? Number.NEGATIVE_INFINITY) >= 定义.冷却毫秒;
}

export interface 敌对单位快照 {
  id: string;
  x: number;
  z: number;
  生命: number;
  倒地: boolean;
}

export interface 事件快照 {
  id: string;
  类别: 全部随机事件类别;
  城区: 随机事件城区;
  x: number;
  z: number;
  生成时刻: number;
  到期时刻: number;
  阶段: 事件阶段;
  处置方式: 介入方式 | null;
  处置玩家: string | null;
  单位: 敌对单位快照[];
  全部倒地: boolean;
  赃物: 赃物定义 | null;
  赃物可取: boolean;
}

export interface 编排输入 {
  现在: number;
  小时: number;
  天气?: 天气类型 | null;
  玩家们: ReadonlyArray<{ id: string; x: number; z: number }>;
}

export type 生成拒绝原因 =
  | '无人可生成'
  | '未到生成间隔'
  | '事件已满'
  | '概率未中'
  | '无候选'
  | '落点在玩家碰撞体积内'
  | '距最近事件过近'
  | '无可视落点';

export interface 生成诊断 {
  原因: 生成拒绝原因;
  类别?: string;
  距离米?: number;
  判定距离米?: number;
}

export interface 编排结果 {
  新事件: 事件快照[];
  过期: 事件快照[];
  拒绝: 生成诊断 | null;
}

export interface 落点判定 {
  可见: boolean;
  安全: boolean;
  最近距离米: number;
  判定距离米: number;
}

export function 判定落点(
  落点: { x: number; z: number },
  玩家们: ReadonlyArray<{ x: number; z: number }>,
  参数: 随机事件参数 = 默认随机事件参数
): 落点判定 {
  let 最近距离米 = Number.POSITIVE_INFINITY;
  let 可见 = false;
  for (const 玩家 of 玩家们) {
    const 距离 = Math.hypot(落点.x - 玩家.x, 落点.z - 玩家.z);
    if (!Number.isFinite(距离)) continue;
    if (距离 < 最近距离米) 最近距离米 = 距离;
    if (距离 <= 参数.事件可见半径米) 可见 = true;
  }
  if (!Number.isFinite(最近距离米)) return { 可见: false, 安全: false, 最近距离米, 判定距离米: Number.NEGATIVE_INFINITY };
  const 判定距离米 = 最近距离米 - 参数.玩家碰撞半径米 - 参数.敌对单位半径米;
  return { 可见, 安全: 判定距离米 >= 参数.落点安全余量米, 最近距离米, 判定距离米 };
}

export interface 触发判定输入 {
  定义: 任意随机事件定义;
  城区: 随机事件城区;
  小时: number;
  天气?: 天气类型 | null;
  现在: number;
  距上次事件毫秒?: number;
  距上次同类毫秒?: number;
  落点: { x: number; z: number };
  玩家们: ReadonlyArray<{ x: number; z: number }>;
  参数?: 随机事件参数;
}

export type 触发判定 =
  | { 可: true }
  | { 可: false; 原因: 生成拒绝原因; 类别: string; 距离米?: number; 判定距离米?: number };

export function 判定可生成(输入: 触发判定输入): 触发判定 {
  const 参数 = 输入.参数 ?? 默认随机事件参数;
  const 定义 = 输入.定义;
  if (!定义.城区.includes(输入.城区)) return { 可: false, 原因: '无候选', 类别: 定义.类别 };
  if (!时段命中(定义, 输入.小时)) return { 可: false, 原因: '无候选', 类别: 定义.类别 };
  if (!天气命中(定义, 输入.天气 ?? null)) return { 可: false, 原因: '无候选', 类别: 定义.类别 };
  const 距上次同类 = 输入.距上次同类毫秒;
  if (typeof 距上次同类 === 'number' && Number.isFinite(距上次同类) && 距上次同类 < 定义.冷却毫秒) return { 可: false, 原因: '无候选', 类别: 定义.类别 };
  const 距上次事件 = 输入.距上次事件毫秒;
  if (typeof 距上次事件 === 'number' && Number.isFinite(距上次事件) && 距上次事件 < 参数.生成间隔毫秒) return { 可: false, 原因: '未到生成间隔', 类别: 定义.类别 };
  const 落点 = 判定落点(输入.落点, 输入.玩家们, 参数);
  if (!落点.安全) return { 可: false, 原因: '落点在玩家碰撞体积内', 类别: 定义.类别, 距离米: 落点.最近距离米, 判定距离米: 落点.判定距离米 };
  if (!落点.可见) return { 可: false, 原因: '无可视落点', 类别: 定义.类别, 距离米: 落点.最近距离米 };
  return { 可: true };
}

export type 介入拒绝原因 = '事件不存在' | '已处置' | '已过期' | '距离过远' | '不支持该介入' | '敌对未清理' | '赃物未出现' | '赃物已取走' | '无敌对可报警';

export type 介入结果 =
  | { ok: true; 事件: 事件快照; 方式: 主动介入方式; 专注: number; 通缉犯罪: 犯罪类型 | null; 赃物: 赃物定义 | null }
  | { ok: false; 原因: 介入拒绝原因 };

export type 击倒结果 = { 命中: boolean; 倒地: boolean; 全部倒地: boolean; 首次全部倒地: boolean; 事件: 事件快照 | null };

interface 进行中事件 {
  快照: 事件快照;
  定义: 任意随机事件定义;
}

function 抽样索引(抽样: () => number, 长度: number): number {
  if (长度 <= 0) return 0;
  const 值 = Math.min(0.999999, Math.max(0, Number(抽样()) || 0));
  return Math.floor(值 * 长度);
}

function 按权重抽取(定义们: readonly 任意随机事件定义[], 抽样: () => number): 任意随机事件定义 | null {
  const 总权重 = 定义们.reduce((和, 定义) => 和 + Math.max(0, 定义.权重), 0);
  if (!(总权重 > 0)) return 定义们[0] ?? null;
  let 掷 = Math.min(0.999999, Math.max(0, Number(抽样()) || 0)) * 总权重;
  for (const 定义 of 定义们) {
    掷 -= Math.max(0, 定义.权重);
    if (掷 < 0) return 定义;
  }
  return 定义们[定义们.length - 1] ?? null;
}

function 复制快照(事件: 事件快照): 事件快照 {
  return { ...事件, 单位: 事件.单位.map(单位 => ({ ...单位 })) };
}

export interface 随机事件编排配置 {
  参数?: unknown;
  事件表?: unknown;
}

export class 随机事件编排 {
  private readonly 抽样: () => number;
  readonly 参数: 随机事件参数;
  readonly 定义表: readonly 任意随机事件定义[];
  readonly 告警: readonly string[];
  private 上次生成 = Number.NEGATIVE_INFINITY;
  private 上次成功 = Number.NEGATIVE_INFINITY;
  private readonly 上次类别 = new Map<全部随机事件类别, number>();
  private readonly 进行中 = new Map<string, 进行中事件>();
  private 序号 = 0;
  private 单位序号 = 0;

  constructor(抽样: () => number = Math.random, 配置: 随机事件编排配置 = {}) {
    this.抽样 = 抽样;
    const 解析 = 解析随机事件参数(配置.参数);
    this.参数 = 解析.参数;
    if (配置.事件表 === undefined) {
      this.定义表 = 全部随机事件定义表;
      this.告警 = 解析.告警;
    } else {
      const 组装 = 装配事件表(配置.事件表, this.参数);
      this.定义表 = 组装.表;
      this.告警 = Object.freeze([...解析.告警, ...组装.告警]);
    }
  }

  推进(输入: 编排输入): 编排结果 {
    const 过期 = this.清理(输入.现在);
    const 新事件: 事件快照[] = [];
    const 拒绝 = (原因: 生成拒绝原因, 额外: Omit<生成诊断, '原因'> = {}): 编排结果 => ({ 新事件, 过期, 拒绝: { 原因, ...额外 } });
    if (!Array.isArray(输入.玩家们) || 输入.玩家们.length === 0) return 拒绝('无人可生成');
    const 玩家们 = 输入.玩家们.filter(玩家 => 玩家 && Number.isFinite(玩家.x) && Number.isFinite(玩家.z));
    if (玩家们.length === 0) return 拒绝('无人可生成');
    if (!Number.isFinite(输入.现在)) return 拒绝('无人可生成');
    if (输入.现在 - this.上次生成 < this.参数.生成间隔毫秒) return 拒绝('未到生成间隔');
    this.上次生成 = 输入.现在;
    if (this.进行中数() >= this.参数.事件上限) return 拒绝('事件已满');
    const 首次 = !Number.isFinite(this.上次成功);
    const 到保底 = !首次 && 输入.现在 - this.上次成功 >= this.参数.保底间隔毫秒;
    if (!到保底 && this.抽样() > this.参数.生成概率) {
      if (首次) this.上次成功 = 输入.现在;
      return 拒绝('概率未中');
    }
    const 玩家 = 玩家们[抽样索引(this.抽样, 玩家们.length)];
    const 城区 = 判定城区(玩家.x, 玩家.z);
    const 候选 = this.定义表.filter(定义 =>
      事件可触发(定义, 城区, 输入.小时, 输入.天气 ?? null, 输入.现在, this.上次类别.get(定义.类别))
      && !this.有类别进行中(定义.类别)
    );
    if (候选.length === 0) return 拒绝('无候选');
    const 定义 = 按权重抽取(候选, this.抽样);
    if (!定义) return 拒绝('无候选');
    const 距上次事件毫秒 = this.上次成功 === Number.NEGATIVE_INFINITY ? Number.POSITIVE_INFINITY : 输入.现在 - this.上次成功;
    const 距上次同类毫秒 = this.上次类别.has(定义.类别) ? 输入.现在 - this.上次类别.get(定义.类别)! : Number.POSITIVE_INFINITY;
    let 落点拒绝: 生成诊断 | null = null;
    for (let 次 = 0; 次 < this.参数.落点尝试次数; 次 += 1) {
      const 角 = Math.min(0.999999, Math.max(0, Number(this.抽样()) || 0)) * Math.PI * 2;
      const 点 = 约束世界坐标({
        x: 玩家.x + Math.sin(角) * 定义.落点距离米,
        y: 0,
        z: 玩家.z + Math.cos(角) * 定义.落点距离米
      });
      const 判定 = 判定可生成({
        定义,
        城区,
        小时: 输入.小时,
        天气: 输入.天气 ?? null,
        现在: 输入.现在,
        距上次事件毫秒,
        距上次同类毫秒,
        落点: 点,
        玩家们,
        参数: this.参数
      });
      if (!判定.可) {
        落点拒绝 = {
          原因: 判定.原因,
          类别: 定义.类别,
          ...(判定.距离米 === undefined ? {} : { 距离米: 判定.距离米 }),
          ...(判定.判定距离米 === undefined ? {} : { 判定距离米: 判定.判定距离米 })
        };
        if (判定.原因 === '落点在玩家碰撞体积内') break;
        continue;
      }
      const 最近事件距离 = this.距最近事件(点.x, 点.z);
      if (最近事件距离 < this.参数.事件间距米) {
        落点拒绝 = { 原因: '距最近事件过近', 类别: 定义.类别, 距离米: 最近事件距离 };
        continue;
      }
      this.序号 = Math.min(1e9, this.序号 + 1);
      const 快照: 事件快照 = {
        id: `random-${this.序号}`,
        类别: 定义.类别,
        城区,
        x: 点.x,
        z: 点.z,
        生成时刻: 输入.现在,
        到期时刻: 输入.现在 + 定义.持续毫秒,
        阶段: '进行中',
        处置方式: null,
        处置玩家: null,
        单位: this.建单位(定义, 点.x, 点.z),
        全部倒地: 定义.单位.数量 === 0,
        赃物: 定义.赃物,
        赃物可取: false
      };
      if (定义.单位.数量 === 0) 快照.赃物可取 = 定义.赃物 !== null;
      this.进行中.set(快照.id, { 快照, 定义 });
      this.上次类别.set(定义.类别, 输入.现在);
      this.上次成功 = 输入.现在;
      新事件.push(复制快照(快照));
      return { 新事件, 过期, 拒绝: null };
    }
    if (首次) this.上次成功 = 输入.现在;
    return { 新事件, 过期, 拒绝: 落点拒绝 ?? { 原因: '无可视落点', 类别: 定义.类别 } };
  }

  受击(事件id: string, 单位id: string, 伤害: number, 玩家id: string, 现在: number): 击倒结果 {
    const 事件 = this.进行中.get(事件id);
    if (!事件 || 事件.快照.阶段 !== '进行中' || 现在 >= 事件.快照.到期时刻) return { 命中: false, 倒地: false, 全部倒地: false, 首次全部倒地: false, 事件: null };
    const 单位 = 事件.快照.单位.find(项 => 项.id === 单位id);
    if (!单位 || 单位.倒地) return { 命中: false, 倒地: false, 全部倒地: 事件.快照.全部倒地, 首次全部倒地: false, 事件: 复制快照(事件.快照) };
    const 实际伤害 = Number.isFinite(伤害) && 伤害 > 0 ? 伤害 : 0;
    单位.生命 = Math.max(0, 单位.生命 - 实际伤害);
    单位.倒地 = 单位.生命 <= 0;
    if (!单位.倒地) return { 命中: true, 倒地: false, 全部倒地: 事件.快照.全部倒地, 首次全部倒地: false, 事件: 复制快照(事件.快照) };
    const 全部倒地 = 事件.快照.单位.every(项 => 项.倒地);
    const 首次 = 全部倒地 && !事件.快照.全部倒地;
    if (首次) {
      事件.快照.全部倒地 = true;
      事件.快照.赃物可取 = 事件.定义.赃物 !== null;
      事件.快照.处置玩家 = 玩家id;
      if (!事件.定义.赃物) {
        事件.快照.阶段 = '已处置';
        事件.快照.处置方式 = '制止';
      }
    }
    return { 命中: true, 倒地: true, 全部倒地, 首次全部倒地: 首次, 事件: 复制快照(事件.快照) };
  }

  介入(玩家id: string, 事件id: string, 方式: 主动介入方式, 位置: { x: number; z: number } | null | undefined, 现在: number): 介入结果 {
    const 事件 = this.进行中.get(事件id);
    if (!事件) return { ok: false, 原因: '事件不存在' };
    if (事件.快照.阶段 === '已处置') return { ok: false, 原因: '已处置' };
    if (事件.快照.阶段 === '已过期' || 现在 >= 事件.快照.到期时刻) {
      事件.快照.阶段 = '已过期';
      return { ok: false, 原因: '已过期' };
    }
    if (!事件.定义.介入.includes(方式)) return { ok: false, 原因: '不支持该介入' };
    const 奖励 = 事件.定义.奖励[方式];
    if (!奖励) return { ok: false, 原因: '不支持该介入' };
    const x = Number(位置?.x);
    const z = Number(位置?.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return { ok: false, 原因: '距离过远' };
    if (Math.hypot(x - 事件.快照.x, z - 事件.快照.z) > 事件.定义.介入半径米) return { ok: false, 原因: '距离过远' };
    if (方式 === '参与') {
      if (!事件.快照.全部倒地) return { ok: false, 原因: '敌对未清理' };
      if (!事件.定义.赃物) return { ok: false, 原因: '不支持该介入' };
      if (!事件.快照.赃物可取) return { ok: false, 原因: '赃物已取走' };
      事件.快照.赃物可取 = false;
      事件.快照.阶段 = '已处置';
      事件.快照.处置方式 = '参与';
      事件.快照.处置玩家 = 玩家id;
      return { ok: true, 事件: 复制快照(事件.快照), 方式, 专注: 奖励.专注, 通缉犯罪: 奖励.通缉犯罪, 赃物: 事件.定义.赃物 };
    }
    if (事件.快照.单位.length > 0 && !事件.快照.单位.some(项 => !项.倒地)) return { ok: false, 原因: '无敌对可报警' };
    事件.快照.阶段 = '已处置';
    事件.快照.处置方式 = '报警';
    事件.快照.处置玩家 = 玩家id;
    return { ok: true, 事件: 复制快照(事件.快照), 方式, 专注: 0, 通缉犯罪: null, 赃物: null };
  }

  快照(观察点?: { x: number; z: number } | null, 半径米 = 事件可见半径米): 事件快照[] {
    return [...this.进行中.values()]
      .filter(项 => 项.快照.阶段 === '进行中')
      .filter(项 => !观察点 || Math.hypot(项.快照.x - 观察点.x, 项.快照.z - 观察点.z) <= 半径米)
      .map(项 => 复制快照(项.快照));
  }

  取事件(事件id: string): 事件快照 | null {
    const 事件 = this.进行中.get(事件id);
    return 事件 ? 复制快照(事件.快照) : null;
  }

  清场(): void {
    this.进行中.clear();
    this.上次类别.clear();
    this.上次生成 = Number.NEGATIVE_INFINITY;
    this.上次成功 = Number.NEGATIVE_INFINITY;
    this.序号 = 0;
    this.单位序号 = 0;
  }

  private 建单位(定义: 任意随机事件定义, x: number, z: number): 敌对单位快照[] {
    const 列表: 敌对单位快照[] = [];
    for (let 序 = 0; 序 < 定义.单位.数量; 序 += 1) {
      this.单位序号 = Math.min(1e9, this.单位序号 + 1);
      const 角 = (序 / Math.max(1, 定义.单位.数量)) * Math.PI * 2;
      列表.push({
        id: `unit-${this.单位序号}`,
        x: x + Math.sin(角) * 1.4,
        z: z + Math.cos(角) * 1.4,
        生命: 定义.单位.生命,
        倒地: false
      });
    }
    return 列表;
  }

  private 清理(现在: number): 事件快照[] {
    const 过期: 事件快照[] = [];
    for (const [id, 事件] of this.进行中) {
      if (事件.快照.阶段 === '进行中' && 现在 >= 事件.快照.到期时刻) {
        事件.快照.阶段 = '已过期';
        过期.push(复制快照(事件.快照));
      }
      if (事件.快照.阶段 !== '进行中' && 现在 - 事件.快照.到期时刻 >= 事件保留毫秒) this.进行中.delete(id);
    }
    return 过期;
  }

  private 进行中数(): number {
    let 数 = 0;
    for (const 事件 of this.进行中.values()) if (事件.快照.阶段 === '进行中') 数 += 1;
    return 数;
  }

  private 有类别进行中(类别: 全部随机事件类别): boolean {
    for (const 事件 of this.进行中.values()) if (事件.快照.阶段 === '进行中' && 事件.快照.类别 === 类别) return true;
    return false;
  }

  private 距最近事件(x: number, z: number): number {
    let 最近 = Number.POSITIVE_INFINITY;
    for (const 事件 of this.进行中.values()) {
      if (事件.快照.阶段 !== '进行中') continue;
      const 距离 = Math.hypot(事件.快照.x - x, 事件.快照.z - z);
      if (距离 < 最近) 最近 = 距离;
    }
    return 最近;
  }
}
