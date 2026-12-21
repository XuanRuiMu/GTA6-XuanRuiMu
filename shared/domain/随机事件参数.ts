export const 城区判定半径米 = 1200;
export const 事件上限 = 2;
export const 生成间隔毫秒 = 35_000;
export const 生成概率 = 0.6;
export const 保底间隔毫秒 = 60_000;
export const 事件间距米 = 30;
export const 事件保留毫秒 = 5000;
export const 生成节拍tick = 20;
export const 事件可见半径米 = 200;
export const 事件通报半径米 = 80;
export const 玩家碰撞半径米 = 0.32;
export const 敌对单位半径米 = 0.45;
export const 敌对单位身高米 = 1.8;
export const 落点安全余量米 = 1.2;
export const 落点尝试次数 = 4;
export const 默认冷却毫秒 = 7 * 60_000;
export const 默认持续毫秒 = 90_000;
export const 默认权重 = 1;
export const 默认观察半径米 = 8;
export const 默认介入半径米 = 8;
export const 默认落点距离米 = 20;
export const 拒绝告警冷却毫秒 = 30_000;
export const 行为触发上限 = 2;
export const 行为触发持续毫秒 = 15_000;
export const 行为触发上报半径米 = 80;

export interface 随机事件参数 {
  城区判定半径米: number;
  事件上限: number;
  生成间隔毫秒: number;
  生成概率: number;
  保底间隔毫秒: number;
  事件间距米: number;
  事件保留毫秒: number;
  生成节拍tick: number;
  事件可见半径米: number;
  事件通报半径米: number;
  玩家碰撞半径米: number;
  敌对单位半径米: number;
  敌对单位身高米: number;
  落点安全余量米: number;
  落点尝试次数: number;
  默认冷却毫秒: number;
  默认持续毫秒: number;
  默认权重: number;
  默认观察半径米: number;
  默认介入半径米: number;
  默认落点距离米: number;
  拒绝告警冷却毫秒: number;
  行为触发上限: number;
  行为触发持续毫秒: number;
  行为触发上报半径米: number;
}

export const 默认随机事件参数: 随机事件参数 = Object.freeze({
  城区判定半径米,
  事件上限,
  生成间隔毫秒,
  生成概率,
  保底间隔毫秒,
  事件间距米,
  事件保留毫秒,
  生成节拍tick,
  事件可见半径米,
  事件通报半径米,
  玩家碰撞半径米,
  敌对单位半径米,
  敌对单位身高米,
  落点安全余量米,
  落点尝试次数,
  默认冷却毫秒,
  默认持续毫秒,
  默认权重,
  默认观察半径米,
  默认介入半径米,
  默认落点距离米,
  拒绝告警冷却毫秒,
  行为触发上限,
  行为触发持续毫秒,
  行为触发上报半径米
});

export interface 随机事件参数解析结果 {
  参数: 随机事件参数;
  告警: readonly string[];
}

type 数值规则 = '正数' | '非负数' | '概率' | '正整数' | '非负整数';

const 数值规则表: Readonly<Record<keyof 随机事件参数, 数值规则>> = Object.freeze({
  城区判定半径米: '正数',
  事件上限: '正整数',
  生成间隔毫秒: '正数',
  生成概率: '概率',
  保底间隔毫秒: '正数',
  事件间距米: '非负数',
  事件保留毫秒: '非负整数',
  生成节拍tick: '正整数',
  事件可见半径米: '正数',
  事件通报半径米: '非负数',
  玩家碰撞半径米: '正数',
  敌对单位半径米: '正数',
  敌对单位身高米: '正数',
  落点安全余量米: '非负数',
  落点尝试次数: '正整数',
  默认冷却毫秒: '正数',
  默认持续毫秒: '正数',
  默认权重: '非负数',
  默认观察半径米: '非负数',
  默认介入半径米: '非负数',
  默认落点距离米: '正数',
  拒绝告警冷却毫秒: '非负整数',
  行为触发上限: '正整数',
  行为触发持续毫秒: '正数',
  行为触发上报半径米: '非负数'
});

function 合格数值(值: unknown, 规则: 数值规则): boolean {
  if (typeof 值 !== 'number' || !Number.isFinite(值)) return false;
  if (规则 === '概率') return 值 >= 0 && 值 <= 1;
  if (规则 === '正整数') return Number.isInteger(值) && 值 >= 1;
  if (规则 === '非负整数') return Number.isInteger(值) && 值 >= 0;
  if (规则 === '正数') return 值 > 0;
  if (规则 === '非负数') return 值 >= 0;
  return false;
}

export function 解析随机事件参数(原始: unknown): 随机事件参数解析结果 {
  const 告警: string[] = [];
  const 输出: Record<string, number> = { ...默认随机事件参数 };
  if (原始 === undefined || 原始 === null) return { 参数: Object.freeze(默认随机事件参数), 告警 };
  if (typeof 原始 !== 'object' || Array.isArray(原始)) {
    return { 参数: 默认随机事件参数, 告警: ['随机事件参数不是对象，回落默认值'] };
  }
  for (const 键 of Object.keys(数值规则表) as Array<keyof 随机事件参数>) {
    const 值 = (原始 as Record<string, unknown>)[键];
    if (值 === undefined) continue;
    if (!合格数值(值, 数值规则表[键])) {
      告警.push(`随机事件参数.${键} 非法，回落默认值 ${默认随机事件参数[键]}`);
      输出[键] = 默认随机事件参数[键];
      continue;
    }
    输出[键] = 值 as number;
  }
  if (输出.保底间隔毫秒 < 输出.生成间隔毫秒) {
    告警.push('随机事件参数.保底间隔毫秒 小于生成间隔毫秒，回落默认值');
    输出.保底间隔毫秒 = 默认随机事件参数.保底间隔毫秒;
  }
  return { 参数: Object.freeze(输出 as unknown as 随机事件参数), 告警: Object.freeze(告警) };
}
