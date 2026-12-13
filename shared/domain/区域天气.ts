import {
  天气参数表,
  插值天气参数,
  选择下一天气,
  取保持秒数,
  取时刻时段,
  创建随机数,
  type 天气参数,
  type 天气类型
} from './天气.js';
import { 区域表, type 区域id, type 区域边界 } from './区域表.js';
import { 每分钟真实秒数, 一天游戏分钟 } from './世界时钟.js';

export type 季节 = '春' | '夏' | '秋' | '冬';

export type 季节参数 = {
  季节: 季节;
  起始日: number;
  天数: number;
  日照小时: number;
  植被色: readonly [number, number, number];
  降水倍率: number;
  云量偏移: number;
  风速偏移: number;
  能见度倍率: number;
  雨量倍率: number;
  闪电倍率: number;
  气温: number;
  风暴期: boolean;
};

export type 季节日程 = {
  id: string;
  名称: string;
  一年天数: number;
  季节表: readonly 季节参数[];
};

const 冻结季节 = (项: 季节参数): 季节参数 => Object.freeze({
  ...项,
  植被色: Object.freeze([...项.植被色]) as unknown as readonly [number, number, number]
});

export const 标准季节日程: 季节日程 = Object.freeze({
  id: '标准',
  名称: '温带四季',
  一年天数: 365,
  季节表: Object.freeze([
    冻结季节({ 季节: '春', 起始日: 0, 天数: 92, 日照小时: 12.2, 植被色: [0.36, 0.56, 0.26], 降水倍率: 1.05, 云量偏移: 0, 风速偏移: 0, 能见度倍率: 1, 雨量倍率: 1, 闪电倍率: 1, 气温: 24, 风暴期: false }),
    冻结季节({ 季节: '夏', 起始日: 92, 天数: 93, 日照小时: 14.1, 植被色: [0.22, 0.45, 0.16], 降水倍率: 1.35, 云量偏移: 0.02, 风速偏移: 0.6, 能见度倍率: 0.98, 雨量倍率: 1.15, 闪电倍率: 1.25, 气温: 31, 风暴期: false }),
    冻结季节({ 季节: '秋', 起始日: 185, 天数: 91, 日照小时: 11.6, 植被色: [0.55, 0.42, 0.18], 降水倍率: 0.85, 云量偏移: 0.03, 风速偏移: 0.3, 能见度倍率: 0.94, 雨量倍率: 0.9, 闪电倍率: 0.9, 气温: 22, 风暴期: false }),
    冻结季节({ 季节: '冬', 起始日: 276, 天数: 89, 日照小时: 9.8, 植被色: [0.42, 0.44, 0.26], 降水倍率: 0.75, 云量偏移: 0.06, 风速偏移: 1.2, 能见度倍率: 0.88, 雨量倍率: 0.85, 闪电倍率: 0.7, 气温: 15, 风暴期: true })
  ])
});

export const 亚热带季节日程: 季节日程 = Object.freeze({
  id: '亚热带',
  名称: '雷奥尼达季节',
  一年天数: 365,
  季节表: Object.freeze([
    冻结季节({ 季节: '春', 起始日: 0, 天数: 120, 日照小时: 11.8, 植被色: [0.34, 0.55, 0.24], 降水倍率: 1.1, 云量偏移: 0.01, 风速偏移: 0.4, 能见度倍率: 1, 雨量倍率: 1.1, 闪电倍率: 1.1, 气温: 27, 风暴期: false }),
    冻结季节({ 季节: '夏', 起始日: 120, 天数: 150, 日照小时: 13.4, 植被色: [0.2, 0.42, 0.14], 降水倍率: 1.5, 云量偏移: 0.04, 风速偏移: 1.1, 能见度倍率: 0.96, 雨量倍率: 1.2, 闪电倍率: 1.4, 气温: 33, 风暴期: false }),
    冻结季节({ 季节: '秋', 起始日: 270, 天数: 60, 日照小时: 11.2, 植被色: [0.48, 0.46, 0.2], 降水倍率: 0.6, 云量偏移: 0, 风速偏移: 0.2, 能见度倍率: 1.02, 雨量倍率: 0.8, 闪电倍率: 0.8, 气温: 26, 风暴期: false }),
    冻结季节({ 季节: '冬', 起始日: 330, 天数: 35, 日照小时: 10.2, 植被色: [0.4, 0.47, 0.28], 降水倍率: 0.5, 云量偏移: 0.02, 风速偏移: 1.6, 能见度倍率: 0.95, 雨量倍率: 0.75, 闪电倍率: 0.6, 气温: 20, 风暴期: true })
  ])
});

export const 季节日程表: Readonly<Record<string, 季节日程>> = Object.freeze({
  标准: 标准季节日程,
  亚热带: 亚热带季节日程
});

export const 区域天气混合半径米 = 20;
export const 水洼消退秒 = 60;
export const 水洼显示阈值 = 0.12;
export const 飓风风速 = 34;
export const 飓风能见度米 = 900;
export const 飓风最短持续秒 = 900;
export const 飓风最长持续秒 = 1800;
export const 飓风日概率 = 0.35;
export const 飓风冷却游戏日 = 3;

export const 区域气候表: Readonly<Record<区域id, { 雨倾向: number; 雾倾向: number; 晴朗倾向: number }>> = Object.freeze({
  罪恶都市: Object.freeze({ 雨倾向: 0.35, 雾倾向: 0.2, 晴朗倾向: 1.4 }),
  雷奥尼达群岛: Object.freeze({ 雨倾向: 0.9, 雾倾向: 0.6, 晴朗倾向: 1 }),
  草河: Object.freeze({ 雨倾向: 1.3, 雾倾向: 1.1, 晴朗倾向: 0.7 }),
  盖尔霍恩港: Object.freeze({ 雨倾向: 1.6, 雾倾向: 0.8, 晴朗倾向: 0.6 }),
  安布罗西亚: Object.freeze({ 雨倾向: 0.8, 雾倾向: 0.5, 晴朗倾向: 1 }),
  卡拉加山: Object.freeze({ 雨倾向: 1.1, 雾倾向: 1.8, 晴朗倾向: 0.6 })
});

export function 取季节日程(编号: unknown): 季节日程 {
  return 季节日程表[typeof 编号 === 'string' ? 编号 : ''] ?? 标准季节日程;
}

export function 取年内日(游戏分钟: number, 日程: 季节日程 = 标准季节日程): number {
  const 天 = Number.isFinite(游戏分钟) ? Math.floor(游戏分钟 / 一天游戏分钟) : 0;
  const 模 = 天 % 日程.一年天数;
  return 模 < 0 ? 模 + 日程.一年天数 : 模;
}

export function 按游戏分钟取季节(日程: 季节日程, 游戏分钟: number): 季节参数 {
  const 日 = 取年内日(游戏分钟, 日程);
  let 命中 = 日程.季节表[0];
  for (const 项 of 日程.季节表) if (日 >= 项.起始日) 命中 = 项;
  return 命中;
}

export function 季节日照窗口(季节: 季节参数): { 日出: number; 日落: number } {
  const 半昼 = Math.max(0.5, Math.min(23.5, 季节.日照小时)) / 2;
  return { 日出: 12 - 半昼, 日落: 12 + 半昼 };
}

export function 季节是白天(季节: 季节参数, 小时: number): boolean {
  const 窗口 = 季节日照窗口(季节);
  const 时 = ((小时 % 24) + 24) % 24;
  return 时 >= 窗口.日出 && 时 <= 窗口.日落;
}

export function 应用季节修正(参数: 天气参数, 季节: 季节参数): 天气参数 {
  return {
    ...参数,
    云量: Math.max(0, Math.min(1, 参数.云量 + 季节.云量偏移)),
    能见度米: Math.max(60, 参数.能见度米 * 季节.能见度倍率),
    雨量: Math.max(0, Math.min(1, 参数.雨量 * 季节.雨量倍率)),
    风速: Math.max(0, 参数.风速 + 季节.风速偏移),
    闪电频率: Math.max(0, 参数.闪电频率 * 季节.闪电倍率),
    闪电强度: Math.max(0, Math.min(1, 参数.闪电强度 * 季节.闪电倍率)),
    地面积水: Math.max(0, Math.min(1, 参数.地面积水 * (0.9 + 季节.降水倍率 * 0.1)))
  };
}

export const 飓风参数: 天气参数 = Object.freeze({
  云量: 1,
  云高米: 1500,
  能见度米: 飓风能见度米,
  雨量: 1,
  风速: 飓风风速,
  风向度: 120,
  湿度: 1,
  闪电频率: 0.6,
  闪电强度: 0.9,
  地面积水: 1,
  天空浑浊度: 1,
  光照压暗: 0.72
});

export function 叠加飓风(参数: 天气参数, 强度: number): 天气参数 {
  const 比 = Math.max(0, Math.min(1, Number.isFinite(强度) ? 强度 : 1));
  const 叠加 = 插值天气参数(参数, 飓风参数, 比);
  return { ...叠加, 地面积水: Math.max(参数.地面积水, 飓风参数.地面积水 * 比) };
}

export function 推进水洼(当前: number, 雨量: number, 真实秒: number): number {
  const 值 = Number.isFinite(当前) ? Math.max(0, Math.min(1, 当前)) : 0;
  const 步 = Number.isFinite(真实秒) && 真实秒 > 0 ? 真实秒 : 0;
  if (雨量 > 0.03) return Math.min(1, 值 + 步 * (0.03 + Math.min(1, 雨量) * 0.06));
  return Math.max(0, 值 - (步 * 值) / 水洼消退秒);
}

export type 区域天气状态 = {
  区域id: 区域id;
  天气: 天气类型;
  已持续秒: number;
  保持秒: number;
  水洼: number;
  飓风: boolean;
};

export type 飓风状态 = {
  活跃: boolean;
  强度: number;
  区域: 区域id | null;
  剩余秒: number;
  起始游戏日: number;
};

export type 区域天气快照 = {
  种子: number;
  游戏分钟: number;
  季节: 季节;
  季节日程: string;
  日照小时: number;
  植被色: readonly [number, number, number];
  降水倍率: number;
  风暴期: boolean;
  飓风: 飓风状态;
  区域表: 区域天气状态[];
};

export type 天气覆盖 = {
  区域: Partial<Record<区域id, 天气类型>>;
  季节?: 季节;
  飓风?: 区域id;
};

const 雨类天气: readonly 天气类型[] = Object.freeze(['小雨', '大雨', '雷雨', '夜雨']);
const 季节序: readonly 季节[] = Object.freeze(['春', '夏', '秋', '冬']);

export function 解析天气覆盖(文本: unknown): 天气覆盖 {
  const 结果: 天气覆盖 = { 区域: {} };
  if (typeof 文本 !== 'string' || 文本.trim() === '') return 结果;
  for (const 片段 of 文本.split(';')) {
    const 等号 = 片段.indexOf('=');
    if (等号 <= 0) continue;
    const 键 = 片段.slice(0, 等号).trim();
    const 值 = 片段.slice(等号 + 1).trim();
    if (!键 || !值) continue;
    if (键 === '季节' && 季节序.includes(值 as 季节)) 结果.季节 = 值 as 季节;
    else if (键 === '飓风' && 区域表.some(区域 => 区域.id === 值)) 结果.飓风 = 值 as 区域id;
    else if (区域表.some(区域 => 区域.id === 键) && 值 in 天气参数表) 结果.区域[键 as 区域id] = 值 as 天气类型;
  }
  return 结果;
}

const 点到边界距离 = (边界: 区域边界, x: number, z: number): number => {
  const dx = x < 边界.minX ? 边界.minX - x : x > 边界.maxX ? x - 边界.maxX : 0;
  const dz = z < 边界.minZ ? 边界.minZ - z : z > 边界.maxZ ? z - 边界.maxZ : 0;
  return Math.hypot(dx, dz);
};

export function 区域权重(x: number, z: number, 半径 = 区域天气混合半径米): Array<{ 区域id: 区域id; 权重: number }> {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return [{ 区域id: '罪恶都市', 权重: 1 }];
  const 原始 = 区域表.map(区域 => {
    const 距离 = 点到边界距离(区域.bounds, x, z);
    return { 区域id: 区域.id, 距离, 权重: Math.max(0, 1 - 距离 / Math.max(1, 半径)) };
  });
  const 总和 = 原始.reduce((累加, 项) => 累加 + 项.权重, 0);
  if (总和 <= 0) {
    const 最近 = 原始.reduce((甲, 乙) => (乙.距离 < 甲.距离 ? 乙 : 甲));
    return [{ 区域id: 最近.区域id, 权重: 1 }];
  }
  return 原始.filter(项 => 项.权重 > 0).map(项 => ({ 区域id: 项.区域id, 权重: 项.权重 / 总和 }));
}

export function 区域天气参数(状态: 区域天气状态 | null | undefined, 季节: 季节参数): 天气参数 {
  const 基础 = 应用季节修正(天气参数表[状态?.天气 ?? '晴'], 季节);
  return 状态?.飓风 ? 叠加飓风(基础, 1) : 基础;
}

export function 混合区域天气(
  状态表: readonly 区域天气状态[],
  权重表: readonly { 区域id: 区域id; 权重: number }[],
  季节: 季节参数
): 天气参数 {
  if (权重表.length === 0) return 应用季节修正(天气参数表.晴, 季节);
  const 取参数 = (编号: 区域id): 天气参数 => 区域天气参数(状态表.find(项 => 项.区域id === 编号), 季节);
  let 累加 = 取参数(权重表[0].区域id);
  let 已计 = 权重表[0].权重;
  for (let i = 1; i < 权重表.length; i++) {
    const 项 = 权重表[i];
    const 合 = 已计 + 项.权重;
    累加 = 插值天气参数(累加, 取参数(项.区域id), 项.权重 / Math.max(1e-6, 合));
    已计 = 合;
  }
  return 累加;
}

export function 点雨量(
  状态表: readonly 区域天气状态[],
  季节: 季节参数,
  x: number,
  z: number,
  半径 = 30
): number {
  const 权重 = 区域权重(x, z, 半径);
  let 雨量 = 0;
  for (const 项 of 权重) 雨量 += 区域天气参数(状态表.find(状态 => 状态.区域id === 项.区域id), 季节).雨量 * 项.权重;
  return 雨量;
}

export class 区域天气引擎 {
  private 游戏分钟: number;
  private readonly 种子: number;
  private readonly 日程: 季节日程;
  private readonly 状态表: 区域天气状态[];
  private readonly 转移序号: number[] = [];
  private 飓风状态: 飓风状态 = { 活跃: false, 强度: 1, 区域: null, 剩余秒: 0, 起始游戏日: -1 };
  private 上次掷骰日 = -1;
  private 季节强制: 季节 | null = null;
  private 覆盖: 天气覆盖 = { 区域: {} };

  constructor(选项: { 种子?: number; 游戏分钟?: number; 季节日程?: string } = {}) {
    this.种子 = Number.isFinite(选项.种子) ? Math.floor(选项.种子 as number) : 91357;
    this.游戏分钟 = Number.isFinite(选项.游戏分钟) ? (选项.游戏分钟 as number) : 0;
    this.日程 = 取季节日程(选项.季节日程);
    this.状态表 = 区域表.map((区域, 序) => {
      const 随机 = 创建随机数(this.种子 + 序 * 104729);
      const 天气: 天气类型 = 随机() < 0.5 ? '晴' : 随机() < 0.5 ? '少云' : '多云';
      this.转移序号.push(0);
      return {
        区域id: 区域.id,
        天气,
        已持续秒: Math.floor(随机() * 120),
        保持秒: 取保持秒数(天气, this.种子 + 序 * 7919),
        水洼: 天气参数表[天气].地面积水,
        飓风: false
      };
    });
  }

  get 当前游戏分钟(): number {
    return this.游戏分钟;
  }

  get 当前季节(): 季节参数 {
    const 季节 = 按游戏分钟取季节(this.日程, this.游戏分钟);
    if (!this.季节强制) return 季节;
    return this.日程.季节表.find(项 => 项.季节 === this.季节强制) ?? 季节;
  }

  设置覆盖(覆盖: 天气覆盖): void {
    this.覆盖 = { 区域: { ...覆盖.区域 }, 季节: 覆盖.季节, 飓风: 覆盖.飓风 };
    this.季节强制 = 覆盖.季节 ?? null;
    for (const 状态 of this.状态表) {
      const 指定 = this.覆盖.区域[状态.区域id];
      if (!指定) continue;
      if (状态.天气 !== 指定) {
        状态.天气 = 指定;
        状态.已持续秒 = 0;
        状态.保持秒 = 取保持秒数(指定, this.种子 + 区域表.findIndex(区域 => 区域.id === 状态.区域id) * 7919);
      }
      状态.水洼 = Math.max(状态.水洼, 天气参数表[指定].地面积水);
    }
    if (this.覆盖.飓风) this.启用飓风(this.覆盖.飓风, 1);
  }

  设定区域天气(区域id值: 区域id, 天气: 天气类型): boolean {
    const 状态 = this.状态表.find(项 => 项.区域id === 区域id值);
    if (!状态) return false;
    this.覆盖.区域[区域id值] = 天气;
    状态.天气 = 天气;
    状态.已持续秒 = 0;
    状态.保持秒 = 取保持秒数(天气, this.种子 + 区域表.findIndex(区域 => 区域.id === 区域id值) * 7919);
    状态.水洼 = Math.max(状态.水洼, 天气参数表[天气].地面积水);
    return true;
  }

  启用飓风(区域id值: 区域id, 强度 = 1): void {
    this.飓风状态 = { 活跃: true, 强度: Math.max(0.2, Math.min(1, 强度)), 区域: 区域id值, 剩余秒: 飓风最长持续秒, 起始游戏日: this.当天序 };
    for (const 状态 of this.状态表) 状态.飓风 = 状态.区域id === 区域id值;
  }

  结束飓风(): void {
    this.飓风状态 = { 活跃: false, 强度: 1, 区域: null, 剩余秒: 0, 起始游戏日: this.飓风状态.起始游戏日 };
    for (const 状态 of this.状态表) 状态.飓风 = false;
  }

  推进(真实秒: number): void {
    const 步 = Number.isFinite(真实秒) && 真实秒 > 0 ? Math.min(3600, 真实秒) : 0;
    if (步 <= 0) return;
    this.游戏分钟 += 步 / 每分钟真实秒数;
    const 季节 = this.当前季节;
    this.推进飓风(步, 季节);
    const 小时 = ((this.游戏分钟 % 一天游戏分钟) / 60) % 24;
    const 时段名 = 取时刻时段(小时);
    for (let 序 = 0; 序 < this.状态表.length; 序++) {
      const 状态 = this.状态表[序];
      const 强制 = this.覆盖.区域[状态.区域id];
      if (强制 && 状态.天气 !== 强制) {
        状态.天气 = 强制;
        状态.已持续秒 = 0;
      }
      状态.已持续秒 += 步;
      const 参数 = 区域天气参数(状态, 季节);
      状态.水洼 = 推进水洼(状态.水洼, 参数.雨量, 步);
      if (状态.飓风 || 强制) continue;
      状态.保持秒 -= 步;
      if (状态.保持秒 > 0) continue;
      const 目标 = this.选下一天气(状态, 序, 时段名, 季节);
      状态.天气 = 目标;
      状态.已持续秒 = 0;
      状态.保持秒 = 取保持秒数(目标, this.种子 + 序 * 7919 + (++this.转移序号[序]) * 104729);
    }
  }

  快照(): 区域天气快照 {
    const 季节 = this.当前季节;
    return {
      种子: this.种子,
      游戏分钟: this.游戏分钟,
      季节: 季节.季节,
      季节日程: this.日程.id,
      日照小时: 季节.日照小时,
      植被色: 季节.植被色,
      降水倍率: 季节.降水倍率,
      风暴期: 季节.风暴期,
      飓风: { ...this.飓风状态 },
      区域表: this.状态表.map(状态 => ({ ...状态 }))
    };
  }

  有效参数(区域id值: 区域id): 天气参数 {
    return 区域天气参数(this.状态表.find(项 => 项.区域id === 区域id值), this.当前季节);
  }

  取区域状态(区域id值: 区域id): 区域天气状态 | null {
    return this.状态表.find(项 => 项.区域id === 区域id值) ?? null;
  }

  private get 当天序(): number {
    return Math.floor(this.游戏分钟 / 一天游戏分钟);
  }

  private 推进飓风(步: number, 季节: 季节参数): void {
    if (this.飓风状态.活跃) {
      this.飓风状态.剩余秒 -= 步;
      if (this.飓风状态.剩余秒 <= 0) this.结束飓风();
      return;
    }
    if (this.覆盖.飓风 || !季节.风暴期) return;
    if (this.飓风状态.起始游戏日 >= 0 && this.当天序 - this.飓风状态.起始游戏日 < 飓风冷却游戏日) return;
    if (this.当天序 === this.上次掷骰日) return;
    this.上次掷骰日 = this.当天序;
    const 随机 = 创建随机数(this.种子 ^ Math.imul(this.当天序 + 1, 2654435761));
    if (随机() > 飓风日概率) return;
    const 候选 = 区域表.filter(区域 => 区域.滨海);
    const 选中 = 候选[Math.floor(随机() * 候选.length) % 候选.length];
    this.飓风状态 = {
      活跃: true,
      强度: 0.85 + 随机() * 0.15,
      区域: 选中.id,
      剩余秒: 飓风最短持续秒 + 随机() * (飓风最长持续秒 - 飓风最短持续秒),
      起始游戏日: this.当天序
    };
    for (const 状态 of this.状态表) 状态.飓风 = 状态.区域id === 选中.id;
  }

  private 选下一天气(状态: 区域天气状态, 序: number, 时段名: ReturnType<typeof 取时刻时段>, 季节: 季节参数): 天气类型 {
    const 目标 = 选择下一天气(状态.天气, this.种子 + 序 * 7919 + (this.转移序号[序] + 1) * 104729, 时段名);
    const 气候 = 区域气候表[状态.区域id];
    const 随机 = 创建随机数(this.种子 + 序 * 7919 + (this.转移序号[序] + 1) * 15485863);
    const 雨倾向 = Math.min(2, 气候.雨倾向 * 季节.降水倍率);
    if (雨类天气.includes(目标)) return 随机() < 0.5 + 雨倾向 * 0.25 ? 目标 : '多云';
    if (目标 === '雾') return 随机() < 0.3 + Math.min(0.6, 气候.雾倾向 * 0.25) ? '雾' : '多云';
    if (目标 === '晴') {
      if (随机() < Math.min(0.5, 0.16 * 雨倾向)) return 时段名 === '夜晚' || 时段名 === '深夜' ? '夜雨' : '小雨';
      return 随机() < Math.min(0.9, 0.45 + 气候.晴朗倾向 * 0.25) ? '晴' : '少云';
    }
    return 目标;
  }
}

export function 解析区域天气快照(原值: unknown): 区域天气快照 | null {
  if (!原值 || typeof 原值 !== 'object' || Array.isArray(原值)) return null;
  const 表 = 原值 as Record<string, unknown>;
  const 区域列表 = 表.区域表;
  if (!Array.isArray(区域列表) || 区域列表.length === 0) return null;
  const 区域状态: 区域天气状态[] = [];
  for (const 项 of 区域列表) {
    if (!项 || typeof 项 !== 'object') continue;
    const 记 = 项 as Record<string, unknown>;
    const 区域 = 区域表.find(候选 => 候选.id === 记.区域id);
    if (!区域) continue;
    if (typeof 记.天气 !== 'string' || !(记.天气 in 天气参数表)) continue;
    区域状态.push({
      区域id: 区域.id,
      天气: 记.天气 as 天气类型,
      已持续秒: Number.isFinite(记.已持续秒) ? Number(记.已持续秒) : 0,
      保持秒: Number.isFinite(记.保持秒) ? Number(记.保持秒) : 0,
      水洼: Number.isFinite(记.水洼) ? Math.max(0, Math.min(1, Number(记.水洼))) : 0,
      飓风: 记.飓风 === true
    });
  }
  if (区域状态.length === 0) return null;
  const 飓风源 = (表.飓风 && typeof 表.飓风 === 'object' ? 表.飓风 : {}) as Record<string, unknown>;
  const 飓风区域 = 区域表.find(候选 => 候选.id === 飓风源.区域);
  const 植被色 = Array.isArray(表.植被色) && 表.植被色.length === 3 && 表.植被色.every(值 => Number.isFinite(值))
    ? Object.freeze(表.植被色.map(值 => Math.max(0, Math.min(1, Number(值))))) as unknown as readonly [number, number, number]
    : Object.freeze([0.36, 0.56, 0.26]) as unknown as readonly [number, number, number];
  return {
    种子: Number.isFinite(表.种子) ? Number(表.种子) : 0,
    游戏分钟: Number.isFinite(表.游戏分钟) ? Number(表.游戏分钟) : 0,
    季节: 季节序.includes(表.季节 as 季节) ? 表.季节 as 季节 : '春',
    季节日程: typeof 表.季节日程 === 'string' ? 表.季节日程 : '标准',
    日照小时: Number.isFinite(表.日照小时) ? Number(表.日照小时) : 12,
    植被色,
    降水倍率: Number.isFinite(表.降水倍率) ? Number(表.降水倍率) : 1,
    风暴期: 表.风暴期 === true,
    飓风: {
      活跃: 飓风源.活跃 === true,
      强度: Number.isFinite(飓风源.强度) ? Math.max(0, Math.min(1, Number(飓风源.强度))) : 1,
      区域: 飓风区域 ? 飓风区域.id : null,
      剩余秒: Number.isFinite(飓风源.剩余秒) ? Math.max(0, Number(飓风源.剩余秒)) : 0,
      起始游戏日: Number.isFinite(飓风源.起始游戏日) ? Number(飓风源.起始游戏日) : -1
    },
    区域表: 区域状态
  };
}
