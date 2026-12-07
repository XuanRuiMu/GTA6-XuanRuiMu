import type { 领域事件 } from './玩家状态.js';

export type 成就分类 = '剧情' | '战斗' | '驾驶' | '探索' | '收藏' | '经济' | '社交' | '恶搞' | '隐藏';

export const 成就分类表: readonly 成就分类[] = Object.freeze([
  '剧情', '战斗', '驾驶', '探索', '收藏', '经济', '社交', '恶搞', '隐藏'
] as const);

export type 判定形态 = '单次' | '计数' | '去重计数' | '累计数值' | '峰值';
export type 组合模式 = '全部' | '任一';

export type 事件字段匹配 = Readonly<Record<string, string | number | boolean>>;

export interface 成就条件 {
  事件: string;
  形态: 判定形态;
  阈值: number;
  字段?: string;
  匹配?: 事件字段匹配;
}

export interface 成就奖励 {
  现金: number;
  称号: string;
  涂装: string;
  载具: string;
}

export interface 成就定义 {
  id: string;
  分类: 成就分类;
  标题键: string;
  描述键: string;
  隐藏: boolean;
  条件: readonly 成就条件[];
  组合: 组合模式;
  奖励: 成就奖励;
}

export interface 成就状态 {
  进度: Record<string, number>;
  去重: Record<string, string[]>;
  已解锁: string[];
  已领取: string[];
}

export interface 成就存档 {
  版本: number;
  进度: Record<string, number>;
  去重: Record<string, string[]>;
  已解锁: string[];
  已领取: string[];
}

export interface 成就解锁通知 {
  id: string;
  标题键: string;
  分类: 成就分类;
  奖励: 成就奖励;
}

export interface 成就面板行 {
  id: string;
  分类: 成就分类;
  标题键: string;
  描述键: string;
  隐藏: boolean;
  已完成: boolean;
  进度: number;
  阈值: number;
  比例: number;
  已领取: boolean;
  可领取: boolean;
  当前计数: number | null;
  目标计数: number | null;
  奖励: 成就奖励;
}

export interface 成就汇总 {
  已完成: number;
  总数: number;
  比例: number;
  隐藏已完成: number;
  隐藏总数: number;
}

export const 成就存档版本 = 1;
export const 成就进度键分隔符 = '#';
export const 成就去重上限 = 256;
export const 成就已解锁上限 = 512;
export const 成就里程碑总进度分母 = 100;

export const 领域事件清单: readonly string[] = Object.freeze([
  'play:aborted', 'play:started', 'play:finished', 'play:shot', 'play:progress', 'play:placed',
  'play:acted', 'play:timeout', 'economy:cashChanged', 'economy:bankChanged', 'economy:transfer',
  'mission:started', 'mission:completed', 'mission:failed', 'mission:objective', 'mission:aborted', 'mission:skipped',
  'dive:surfaced', 'dive:entered', 'dive:discovered',
  'police:down', 'police:damaged', 'police:tier', 'police:tased', 'police:spike', 'police:roadblock',
  'police:reinforced', 'police:fine', 'police:arrest',
  'player:damaged', 'player:died', 'player:left', 'player:respawned', 'player:wave',
  'combat:melee', 'combat:shot', 'combat:release', 'combat:perfectBlock', 'combat:hit', 'combat:grab',
  'combat:execute', 'combat:escape', 'combat:downed', 'combat:blocked', 'combat:guard', 'combat:dodge',
  'vehicle:hit', 'vehicle:damaged', 'vehicle:seat-restored', 'vehicle:parachute', 'vehicle:landed',
  'vehicle:impact', 'vehicle:exploded', 'vehicle:exited', 'vehicle:entered', 'vehicle:driver-taken-over',
  'swim:entered', 'swim:exited',
  'save:loaded', 'save:saved', 'world:teleported',
  'rob:cutscene', 'rob:started', 'rob:progress', 'rob:miss', 'rob:guard_hit', 'rob:failed', 'rob:escaped', 'rob:control_lost',
  'random:scene', 'random:scene:resolved', 'random:unit:down',
  'inventory:changed', 'inventory:rejected',
  'item:used', 'item:split', 'item:picked', 'item:merged', 'item:dropped', 'item:changed',
  'casino:result', 'gold:earned', 'challenge:completed', 'collection:found',
  'garage:taken', 'garage:summoned', 'garage:stored', 'garage:sold', 'garage:recovered', 'garage:insured',
  'traffic:explosion', 'explosion', 'mod:removed', 'mod:installed',
  'storage:taken', 'storage:stored', 'storage:salvaged', 'storage:rejected', 'storage:opened', 'storage:closed',
  'shop:restocked', 'shop:fled', 'shop:calmed', 'shop:alerted',
  'team:invited', 'team:formed', 'team:disbanded', 'team:declined',
  'room:invite', 'room:invite:accepted',
  'basketball:started', 'basketball:hoop'
] as const);

export const 称号表: Readonly<Record<string, string>> = Object.freeze({
  '称号-海滨新星': '成就.称号.海滨新星',
  '称号-街头传奇': '成就.称号.街头传奇',
  '称号-雷奥尼达之子': '成就.称号.雷奥尼达之子',
  '称号-完美主义者': '成就.称号.完美主义者',
  '称号-收藏大家': '成就.称号.收藏大家',
  '称号-赌神': '成就.称号.赌神',
  '称号-犯罪大亨': '成就.称号.犯罪大亨',
  '称号-罪恶之城传奇': '成就.称号.罪恶之城传奇'
});

export const 成就涂装表: Readonly<Record<string, { 名称键: string; 色码: number }>> = Object.freeze({
  '涂装-霓虹青': { 名称键: '成就.涂装.霓虹青', 色码: 0x62e6e2 },
  '涂装-落日橙': { 名称键: '成就.涂装.落日橙', 色码: 0xff7a45 },
  '涂装-午夜紫': { 名称键: '成就.涂装.午夜紫', 色码: 0x7b4bff },
  '涂装-鎏金': { 名称键: '成就.涂装.鎏金', 色码: 0xd6b25a }
});

export const 成就载具表: readonly string[] = Object.freeze(['轿车', '跑车', '卡车', '巴士', '摩托', '快艇', '直升机'] as const);

function 单次(事件: string, 匹配?: 事件字段匹配): 成就条件 {
  return 匹配 ? { 事件, 形态: '单次', 阈值: 1, 匹配 } : { 事件, 形态: '单次', 阈值: 1 };
}

function 计数(事件: string, 阈值: number, 匹配?: 事件字段匹配): 成就条件 {
  return 匹配 ? { 事件, 形态: '计数', 阈值, 匹配 } : { 事件, 形态: '计数', 阈值 };
}

function 去重计数(事件: string, 字段: string, 阈值: number): 成就条件 {
  return { 事件, 形态: '去重计数', 阈值, 字段 };
}

function 累计数值(事件: string, 字段: string, 阈值: number): 成就条件 {
  return { 事件, 形态: '累计数值', 阈值, 字段 };
}

function 峰值(事件: string, 字段: string, 阈值: number): 成就条件 {
  return { 事件, 形态: '峰值', 阈值, 字段 };
}

function 奖励(现金: number, 称号 = '', 涂装 = '', 载具 = ''): 成就奖励 {
  return Object.freeze({ 现金, 称号, 涂装, 载具 });
}

function 建成就(id: string, 分类: 成就分类, 隐藏: boolean, 条件: readonly 成就条件[], 奖励值: 成就奖励, 组合: 组合模式 = '全部'): 成就定义 {
  return Object.freeze({
    id,
    分类,
    标题键: `成就.${id}.标题`,
    描述键: `成就.${id}.描述`,
    隐藏,
    条件: Object.freeze(条件.map(项 => Object.freeze({ ...项 }))),
    组合,
    奖励: 奖励值
  });
}

export const 成就注册表: readonly 成就定义[] = Object.freeze([
  建成就('剧情-初来乍到', '剧情', false, [计数('mission:completed', 1)], 奖励(1000)),
  建成就('剧情-渐入佳境', '剧情', false, [计数('mission:completed', 5)], 奖励(5000, '称号-海滨新星')),
  建成就('剧情-一城之主', '剧情', false, [计数('mission:completed', 10)], 奖励(20000, '称号-雷奥尼达之子')),
  建成就('剧情-第一次下手', '剧情', false, [单次('rob:escaped')], 奖励(1500)),
  建成就('剧情-连环劫案', '剧情', false, [计数('rob:escaped', 3)], 奖励(12000, '', '涂装-午夜紫')),
  建成就('剧情-步步为营', '剧情', false, [计数('mission:objective', 15)], 奖励(4000)),
  建成就('剧情-街头调解人', '剧情', false, [计数('random:scene:resolved', 5)], 奖励(3000)),
  建成就('剧情-首个金牌', '剧情', false, [单次('gold:earned')], 奖励(2500)),
  建成就('剧情-金牌全收', '剧情', false, [去重计数('gold:earned', '玩法id', 8)], 奖励(30000, '称号-犯罪大亨')),

  建成就('战斗-初试身手', '战斗', false, [计数('combat:hit', 10)], 奖励(800)),
  建成就('战斗-街头霸主', '战斗', false, [计数('combat:hit', 100)], 奖励(6000)),
  建成就('战斗-放倒十人', '战斗', false, [计数('combat:downed', 10)], 奖励(2500)),
  建成就('战斗-处决专家', '战斗', false, [计数('combat:execute', 5)], 奖励(3500)),
  建成就('战斗-完美格挡', '战斗', false, [单次('combat:perfectBlock')], 奖励(1200)),
  建成就('战斗-影步', '战斗', false, [计数('combat:dodge', 25)], 奖励(3000)),
  建成就('战斗-近身缠斗', '战斗', false, [计数('combat:melee', 50)], 奖励(4000)),
  建成就('战斗-枪林弹雨', '战斗', false, [计数('combat:shot', 200)], 奖励(7000)),
  建成就('战斗-警察克星', '战斗', false, [计数('police:down', 20)], 奖励(9000, '称号-街头传奇')),
  建成就('战斗-无声清场', '战斗', false, [计数('combat:execute', 3), 单次('combat:grab')], 奖励(8000, '', '涂装-霓虹青')),

  建成就('驾驶-第一次上路', '驾驶', false, [单次('vehicle:entered')], 奖励(300)),
  建成就('驾驶-老司机', '驾驶', false, [计数('vehicle:entered', 50)], 奖励(3000)),
  建成就('驾驶-四轮腾空', '驾驶', false, [计数('vehicle:landed', 10)], 奖励(2500)),
  建成就('驾驶-空中飞人', '驾驶', false, [计数('vehicle:parachute', 5)], 奖励(2000)),
  建成就('驾驶-碰撞实验', '驾驶', false, [计数('vehicle:impact', 50)], 奖励(1800)),
  建成就('驾驶-人仰马翻', '驾驶', false, [计数('vehicle:hit', 10)], 奖励(2200)),
  建成就('驾驶-连环爆燃', '驾驶', false, [计数('vehicle:exploded', 5)], 奖励(5000)),
  建成就('驾驶-顺手牵车', '驾驶', false, [计数('vehicle:driver-taken-over', 10)], 奖励(2600)),

  建成就('探索-初次下潜', '探索', false, [单次('dive:entered')], 奖励(500)),
  建成就('探索-深海寻宝', '探索', false, [计数('dive:discovered', 3)], 奖励(3000)),
  建成就('探索-海底漫游', '探索', false, [去重计数('dive:discovered', 'pointId', 6)], 奖励(6000, '', '涂装-霓虹青')),
  建成就('探索-踏浪者', '探索', false, [计数('swim:entered', 10)], 奖励(1500)),
  建成就('探索-瞬移旅人', '探索', false, [计数('world:teleported', 10)], 奖励(1000)),
  建成就('探索-浮出水面', '探索', false, [计数('dive:surfaced', 10)], 奖励(2000)),
  建成就('探索-两栖玩家', '探索', false, [计数('swim:entered', 5), 计数('dive:entered', 3)], 奖励(4000)),

  建成就('收藏-第一件收藏', '收藏', false, [单次('collection:found')], 奖励(800)),
  建成就('收藏-收藏家入门', '收藏', false, [计数('collection:found', 5)], 奖励(2500)),
  建成就('收藏-全城珍藏', '收藏', false, [峰值('collection:found', 'count', 14)], 奖励(15000, '称号-收藏大家')),
  建成就('收藏-宝藏猎人', '收藏', false, [累计数值('collection:found', 'focus', 100)], 奖励(5000)),
  建成就('收藏-见多识广', '收藏', false, [去重计数('collection:found', '条目id', 8)], 奖励(6000, '', '涂装-鎏金')),
  建成就('收藏-挑战者', '收藏', false, [计数('challenge:completed', 3)], 奖励(2000)),
  建成就('收藏-挑战全通', '收藏', false, [计数('challenge:completed', 10)], 奖励(9000, '称号-完美主义者')),

  建成就('经济-第一笔收入', '经济', false, [单次('item:picked')], 奖励(200)),
  建成就('经济-拾荒达人', '经济', false, [计数('item:picked', 50)], 奖励(2500)),
  建成就('经济-百万富翁', '经济', false, [峰值('economy:cashChanged', 'cash', 1000000)], 奖励(25000, '称号-犯罪大亨')),
  建成就('经济-改装入门', '经济', false, [单次('mod:installed')], 奖励(1500)),
  建成就('经济-车库开张', '经济', false, [计数('garage:stored', 5)], 奖励(2000)),
  建成就('经济-车商', '经济', false, [计数('garage:sold', 10)], 奖励(4000)),
  建成就('经济-赌场常客', '经济', false, [计数('casino:result', 10)], 奖励(3000)),
  建成就('经济-储物行家', '经济', false, [计数('storage:stored', 20)], 奖励(2200)),

  建成就('社交-举手之劳', '社交', false, [单次('player:wave')], 奖励(200)),
  建成就('社交-组队出发', '社交', false, [单次('team:formed')], 奖励(500)),
  建成就('社交-广交朋友', '社交', false, [计数('team:invited', 5)], 奖励(1500)),
  建成就('社交-常驻房客', '社交', false, [计数('room:invite', 5)], 奖励(1500)),
  建成就('社交-慷慨解囊', '社交', false, [计数('economy:transfer', 10, { 方向: '转出' })], 奖励(3000)),
  建成就('社交-黄金搭档', '社交', false, [计数('team:formed', 5)], 奖励(2500)),

  建成就('恶搞-初次被捕', '恶搞', false, [单次('police:arrest')], 奖励(300)),
  建成就('恶搞-常客', '恶搞', false, [计数('police:arrest', 10)], 奖励(1800)),
  建成就('恶搞-铁人', '恶搞', false, [计数('player:damaged', 20)], 奖励(1500)),
  建成就('恶搞-纵火狂', '恶搞', false, [计数('traffic:explosion', 5)], 奖励(3500)),
  建成就('恶搞-屡败屡抢', '恶搞', false, [计数('rob:failed', 3)], 奖励(1200)),
  建成就('恶搞-惊弓之鸟', '恶搞', false, [计数('shop:alerted', 5)], 奖励(1600)),
  建成就('恶搞-破财消灾', '恶搞', false, [计数('police:fine', 3)], 奖励(2000)),

  建成就('隐藏-完美主义者', '隐藏', true, [计数('combat:perfectBlock', 5), 单次('combat:execute')], 奖励(12000, '称号-完美主义者')),
  建成就('隐藏-夜潜者', '隐藏', true, [计数('dive:entered', 3), 单次('dive:discovered')], 奖励(8000, '', '涂装-午夜紫')),
  建成就('隐藏-街头传说', '隐藏', true, [计数('combat:downed', 50), 计数('police:down', 30)], 奖励(25000, '称号-街头传奇'), '任一'),
  建成就('隐藏-赌神', '隐藏', true, [计数('casino:result', 10, { won: true })], 奖励(15000, '称号-赌神', '', '跑车')),
  建成就('隐藏-空手接招', '隐藏', true, [计数('combat:guard', 30)], 奖励(9000)),
  建成就('隐藏-一路碾过', '隐藏', true, [计数('vehicle:hit', 50)], 奖励(10000, '', '', '卡车')),
  建成就('隐藏-全城漫游', '隐藏', true, [计数('world:teleported', 50)], 奖励(7000, '', '', '直升机'))
] as const);

const 成就索引: ReadonlyMap<string, 成就定义> = new Map(成就注册表.map(定义 => [定义.id, 定义]));

export function 取成就定义(id: string): 成就定义 | null {
  return typeof id === 'string' ? 成就索引.get(id) ?? null : null;
}

export function 成就总数(注册表: readonly 成就定义[] = 成就注册表): number {
  return 注册表.length;
}

export function 空成就状态(): 成就状态 {
  return { 进度: {}, 去重: {}, 已解锁: [], 已领取: [] };
}

function 取负载(事件: 领域事件): Record<string, unknown> {
  const 负载 = (事件 as { payload?: unknown }).payload;
  return 负载 && typeof 负载 === 'object' ? 负载 as Record<string, unknown> : {};
}

export function 匹配事件(条件: 成就条件, 事件: 领域事件): boolean {
  if (!事件 || 条件.事件 !== 事件.type) return false;
  if (!条件.匹配) return true;
  const 负载 = 取负载(事件);
  for (const [键, 值] of Object.entries(条件.匹配)) {
    if (负载[键] !== 值) return false;
  }
  return true;
}

export function 条件键(成就id: string, 序号: number): string {
  return `${成就id}${成就进度键分隔符}${序号}`;
}

export function 推进条件(状态: 成就状态, 键: string, 条件: 成就条件, 事件: 领域事件): boolean {
  if (!匹配事件(条件, 事件)) return false;
  const 负载 = 取负载(事件);
  if (条件.形态 === '单次') {
    状态.进度[键] = 1;
    return true;
  }
  if (条件.形态 === '计数') {
    状态.进度[键] = Math.min(条件.阈值, (状态.进度[键] ?? 0) + 1);
    return true;
  }
  if (条件.形态 === '去重计数') {
    const 值 = 负载[条件.字段 ?? ''];
    if (typeof 值 !== 'string' || 值.length === 0) return false;
    const 表 = 状态.去重[键] ?? (状态.去重[键] = []);
    if (表.includes(值)) return false;
    if (表.length >= 成就去重上限) return false;
    表.push(值);
    状态.进度[键] = 表.length;
    return true;
  }
  const 数值 = Number(负载[条件.字段 ?? '']);
  if (!Number.isFinite(数值)) return false;
  if (条件.形态 === '累计数值') 状态.进度[键] = (状态.进度[键] ?? 0) + 数值;
  else 状态.进度[键] = Math.max(状态.进度[键] ?? 0, 数值);
  return true;
}

export function 条件比例(条件: 成就条件, 状态: 成就状态, 键: string): number {
  if (!Number.isFinite(条件.阈值) || 条件.阈值 <= 0) return 0;
  const 值 = Math.max(0, 状态.进度[键] ?? 0);
  return Math.min(1, 值 / 条件.阈值);
}

export function 成就比例(定义: 成就定义, 状态: 成就状态): number {
  if (状态.已解锁.includes(定义.id)) return 1;
  if (定义.条件.length === 0) return 0;
  let 聚合 = 定义.组合 === '全部' ? 1 : 0;
  for (let 序号 = 0; 序号 < 定义.条件.length; 序号++) {
    const 比例 = 条件比例(定义.条件[序号], 状态, 条件键(定义.id, 序号));
    聚合 = 定义.组合 === '全部' ? Math.min(聚合, 比例) : Math.max(聚合, 比例);
  }
  return 聚合;
}

export function 成就达成(定义: 成就定义, 状态: 成就状态): boolean {
  if (状态.已解锁.includes(定义.id)) return true;
  if (定义.条件.length === 0) return false;
  return 成就比例(定义, 状态) >= 1;
}

export function 单一条件计数(定义: 成就定义, 状态: 成就状态): { 当前: number; 目标: number } | null {
  if (定义.条件.length !== 1) return null;
  const 条件 = 定义.条件[0];
  if (条件.形态 === '单次' || 条件.形态 === '峰值') return null;
  return { 当前: Math.min(条件.阈值, Math.max(0, 状态.进度[条件键(定义.id, 0)] ?? 0)), 目标: 条件.阈值 };
}

function 解锁通知(定义: 成就定义): 成就解锁通知 {
  return { id: 定义.id, 标题键: 定义.标题键, 分类: 定义.分类, 奖励: 定义.奖励 };
}

export class 成就领域 {
  private 状态: 成就状态 = 空成就状态();
  private readonly 注册表: readonly 成就定义[];

  constructor(注册表: readonly 成就定义[] = 成就注册表) {
    this.注册表 = 注册表;
  }

  推进(事件: 领域事件): 成就解锁通知[] {
    if (!事件 || typeof 事件.type !== 'string') return [];
    const 新解锁: 成就解锁通知[] = [];
    for (const 定义 of this.注册表) {
      if (this.状态.已解锁.includes(定义.id)) continue;
      for (let 序号 = 0; 序号 < 定义.条件.length; 序号++) {
        推进条件(this.状态, 条件键(定义.id, 序号), 定义.条件[序号], 事件);
      }
      if (成就达成(定义, this.状态) && this.状态.已解锁.length < 成就已解锁上限) {
        this.状态.已解锁.push(定义.id);
        新解锁.push(解锁通知(定义));
      }
    }
    return 新解锁;
  }

  快照(): 成就状态 {
    return {
      进度: { ...this.状态.进度 },
      去重: Object.fromEntries(Object.entries(this.状态.去重).map(([键, 表]) => [键, [...表]])),
      已解锁: [...this.状态.已解锁],
      已领取: [...this.状态.已领取]
    };
  }

  恢复(存档: 成就存档 | null | undefined): number {
    const 结果 = 反序列化成就(存档);
    this.状态 = 结果.状态;
    return 结果.有效数;
  }

  设置(状态: 成就状态): void {
    this.状态 = 规范化成就状态(状态, this.注册表);
  }

  领取(id: string): 领取结果 {
    return 领取奖励(this.状态, id, this.注册表);
  }

  汇总(): 成就汇总 {
    return 计算成就汇总(this.状态, this.注册表);
  }
}

export type 领取拒绝 = '成就不存在' | '未解锁' | '已领取';

export interface 领取结果 {
  ok: boolean;
  拒绝: 领取拒绝 | null;
  奖励: 成就奖励 | null;
}

export function 领取奖励(状态: 成就状态, id: string, 注册表: readonly 成就定义[] = 成就注册表): 领取结果 {
  const 定义 = 注册表.find(项 => 项.id === id) ?? null;
  if (!定义) return { ok: false, 拒绝: '成就不存在', 奖励: null };
  if (!状态.已解锁.includes(id)) return { ok: false, 拒绝: '未解锁', 奖励: null };
  if (状态.已领取.includes(id)) return { ok: false, 拒绝: '已领取', 奖励: null };
  状态.已领取.push(id);
  return { ok: true, 拒绝: null, 奖励: 定义.奖励 };
}

export function 计算成就汇总(状态: 成就状态, 注册表: readonly 成就定义[] = 成就注册表): 成就汇总 {
  const 有效 = new Set(注册表.map(项 => 项.id));
  const 已解锁 = new Set(状态.已解锁.filter(id => 有效.has(id)));
  const 隐藏 = 注册表.filter(项 => 项.隐藏);
  const 已完成 = Math.min(注册表.length, 已解锁.size);
  return {
    已完成,
    总数: 注册表.length,
    比例: 注册表.length > 0 ? 已完成 / 注册表.length : 0,
    隐藏已完成: 隐藏.filter(项 => 已解锁.has(项.id)).length,
    隐藏总数: 隐藏.length
  };
}

export const 隐藏成就标题键 = '成就.隐藏.标题';
export const 隐藏成就描述键 = '成就.隐藏.描述';

export function 构建成就面板数据(状态: 成就状态, 分类: 成就分类 | '全部' = '全部', 注册表: readonly 成就定义[] = 成就注册表): 成就面板行[] {
  return 注册表
    .filter(定义 => 分类 === '全部' || 定义.分类 === 分类)
    .map(定义 => {
      const 已完成 = 状态.已解锁.includes(定义.id);
      const 遮蔽 = 定义.隐藏 && !已完成;
      const 计数 = 单一条件计数(定义, 状态);
      const 比例 = 遮蔽 ? 0 : 成就比例(定义, 状态);
      return {
        id: 定义.id,
        分类: 定义.分类,
        标题键: 遮蔽 ? 隐藏成就标题键 : 定义.标题键,
        描述键: 遮蔽 ? 隐藏成就描述键 : 定义.描述键,
        隐藏: 定义.隐藏,
        已完成,
        进度: Math.round(比例 * 成就里程碑总进度分母),
        阈值: 成就里程碑总进度分母,
        比例,
        已领取: 状态.已领取.includes(定义.id),
        可领取: 已完成 && !状态.已领取.includes(定义.id),
        当前计数: 遮蔽 || !计数 ? null : 计数.当前,
        目标计数: 遮蔽 || !计数 ? null : 计数.目标,
        奖励: 定义.奖励
      };
    });
}

export function 分类完成数(状态: 成就状态, 分类: 成就分类, 注册表: readonly 成就定义[] = 成就注册表): { 已完成: number; 总数: number } {
  const 组 = 注册表.filter(项 => 项.分类 === 分类);
  return { 已完成: 组.filter(项 => 状态.已解锁.includes(项.id)).length, 总数: 组.length };
}

export function 规范化成就状态(原始: 成就状态 | null | undefined, 注册表: readonly 成就定义[] = 成就注册表): 成就状态 {
  const 状态 = 空成就状态();
  const 有效 = new Set(注册表.map(项 => 项.id));
  const 有效进度键 = new Set<string>();
  for (const 定义 of 注册表) {
    for (let 序号 = 0; 序号 < 定义.条件.length; 序号++) 有效进度键.add(条件键(定义.id, 序号));
  }
  if (!原始 || typeof 原始 !== 'object') return 状态;
  for (const [键, 值] of Object.entries(原始.进度 ?? {})) {
    if (typeof 键 !== 'string' || !有效进度键.has(键) || !Number.isFinite(值) || 值 < 0) continue;
    状态.进度[键] = 值;
  }
  for (const [键, 表] of Object.entries(原始.去重 ?? {})) {
    if (!有效进度键.has(键) || !Array.isArray(表)) continue;
    状态.去重[键] = 表.filter((项): 项 is string => typeof 项 === 'string' && 项.length > 0 && 项.length <= 64).slice(0, 成就去重上限);
  }
  if (Array.isArray(原始.已解锁)) {
    状态.已解锁 = 去重有效(原始.已解锁, 有效);
  }
  if (Array.isArray(原始.已领取)) {
    状态.已领取 = 去重有效(原始.已领取, 有效).filter(id => 状态.已解锁.includes(id));
  }
  return 状态;
}

function 去重有效(列表: readonly unknown[], 有效: ReadonlySet<string>): string[] {
  const 结果: string[] = [];
  for (const 值 of 列表) {
    if (typeof 值 !== 'string' || !有效.has(值) || 结果.includes(值)) continue;
    结果.push(值);
    if (结果.length >= 成就已解锁上限) break;
  }
  return 结果;
}

export function 序列化成就(状态: 成就状态): 成就存档 {
  return {
    版本: 成就存档版本,
    进度: { ...状态.进度 },
    去重: Object.fromEntries(Object.entries(状态.去重).map(([键, 表]) => [键, [...表]])),
    已解锁: [...状态.已解锁],
    已领取: [...状态.已领取]
  };
}

export function 反序列化成就(原始: unknown): { 状态: 成就状态; 有效数: number } {
  const 源 = 原始 && typeof 原始 === 'object' ? 原始 as Partial<成就存档> : null;
  const 状态 = 规范化成就状态(源 ? { 进度: 源.进度 ?? {}, 去重: 源.去重 ?? {}, 已解锁: 源.已解锁 ?? [], 已领取: 源.已领取 ?? [] } : null);
  return { 状态, 有效数: 状态.已解锁.length };
}
