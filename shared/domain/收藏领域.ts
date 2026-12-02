import { 约束世界坐标 } from './罪恶都市世界.js';
import { 日志实例 } from './日志.js';
import type { 向量 } from './玩家状态.js';

export type 收藏类型 = '收藏卡' | '杂志' | '书籍' | '漫画' | '彩蛋' | '冥想点' | '动物观察' | '违禁品';

export type 收藏来源分级 = '派生数据' | '待补充';

export interface 收藏条目 {
  id: string;
  类型: 收藏类型;
  titleKey: string;
  x: number;
  z: number;
  来源: string;
  来源分级: 收藏来源分级;
  focus: number;
  cash: number;
}

function 建条目(id: string, 类型: 收藏类型, titleKey: string, x: number, z: number, focus: number, cash = 0, 来源分级: 收藏来源分级 = '派生数据'): 收藏条目 {
  const 点 = 约束世界坐标({ x, z });
  const 来源 = 来源分级 === '待补充'
    ? '待补充：点位无一手来源，GTA6 官方与现有攻略均未给出与该坐标对应的彩蛋'
    : '当前街区块派生的可玩数据';
  return Object.freeze({ id, 类型, titleKey, x: 点.x, z: 点.z, 来源, 来源分级, focus, cash });
}

export const 收藏注册表: readonly 收藏条目[] = Object.freeze([
  建条目('收藏卡-01', '收藏卡', '收藏.收藏卡01', -1830, -2950, 5),
  建条目('收藏卡-02', '收藏卡', '收藏.收藏卡02', 4, 470, 5),
  建条目('杂志-01', '杂志', '收藏.杂志01', -6, 480, 4),
  建条目('书籍-01', '书籍', '收藏.书籍01', -300, 470, 4),
  建条目('漫画-01', '漫画', '收藏.漫画01', 155, 450, 4),
  建条目('冥想-01', '冥想点', '收藏.冥想01', -584.8, -1204.3, 6),
  建条目('冥想-02', '冥想点', '收藏.冥想02', -859.7, -5668.5, 6),
  建条目('彩蛋-01', '彩蛋', '收藏.彩蛋01', -12, 8, 7, 0, '待补充'),
  建条目('彩蛋-02', '彩蛋', '收藏.彩蛋02', 1409, 1408, 7, 0, '待补充'),
  建条目('观察-01', '动物观察', '收藏.观察01', 4, 4, 3),
  建条目('观察-02', '动物观察', '收藏.观察02', 100, -1204.3, 3),
  建条目('火烈鸟-01', '违禁品', '收藏.火烈鸟01', -1900, -2990, 8),
  建条目('火烈鸟-02', '违禁品', '收藏.火烈鸟02', 155.2, 455, 8),
  建条目('火烈鸟-03', '违禁品', '收藏.火烈鸟03', -851, -5660, 8)
]);

export const 收藏总数 = 收藏注册表.length;

export type 收集结果 = '已收集' | '距离过远' | '条目不存在';

export type 随机事件类型 = '救护车' | '警车追逐' | '街头抢劫' | 'UFO 目击' | '动物救助';

export type 随机事件结果 =
  | { ok: true; 事件: 随机事件类型; focus: number; cash: number }
  | { ok: false; 原因: '冷却中' | '无空档' };

const 事件表: ReadonlyArray<{ 事件: 随机事件类型; focus: number; cash: number; 来源: string }> = Object.freeze([
  { 事件: '救护车', focus: 3, cash: 0, 来源: '当前街区块派生的可玩数据' },
  { 事件: '警车追逐', focus: 4, cash: 0, 来源: '当前街区块派生的可玩数据' },
  { 事件: '街头抢劫', focus: 2, cash: 50, 来源: '当前街区块派生的可玩数据' },
  { 事件: 'UFO 目击', focus: 6, cash: 0, 来源: '当前街区块派生的可玩数据' },
  { 事件: '动物救助', focus: 5, cash: 0, 来源: '当前街区块派生的可玩数据' }
]);

export class 收藏领域 {
  private readonly 已收 = new Set<string>();
  private readonly 已结算 = new Set<string>();
  private readonly 事件冷却 = new Map<string, number>();
  private readonly 事件日志时刻 = new Map<string, number>();
  private readonly 抽样: () => number;

  constructor(抽样: () => number = Math.random) { this.抽样 = 抽样; }

  收集(玩家id: string, 条目id: string, 坐标: 向量, 现在: number): 收集结果 {
    const 条目 = 收藏注册表.find(项 => 项.id === 条目id);
    if (!条目) {
      日志实例().警告('收藏', '收集被拒', { 玩家: 玩家id, 条目: 条目id, 原因: '条目不存在' });
      return '条目不存在';
    }
    if (this.已收.has(`${玩家id}:${条目id}`)) {
      日志实例().追踪('收藏', '收集被拒', { 玩家: 玩家id, 条目: 条目id, 原因: '已收集' });
      return '已收集';
    }
    const 距离 = Math.hypot(坐标.x - 条目.x, 坐标.z - 条目.z);
    if (距离 > 5) {
      日志实例().追踪('收藏', '收集被拒', { 玩家: 玩家id, 条目: 条目id, 原因: '距离过远', 距离: Math.round(距离 * 10) / 10 });
      return '距离过远';
    }
    this.已收.add(`${玩家id}:${条目id}`);
    日志实例().信息('收藏', '收集成功', { 玩家: 玩家id, 条目: 条目id, 类型: 条目.类型, 距离: Math.round(距离 * 10) / 10, 时刻: 现在 });
    return '已收集';
  }

  结算(玩家id: string, 条目id: string): { ok: boolean; focus: number; cash: number } {
    const 条目 = 收藏注册表.find(项 => 项.id === 条目id);
    const 键 = `${玩家id}:${条目id}`;
    if (!条目 || !this.已收.has(键) || this.已结算.has(键)) return { ok: false, focus: 0, cash: 0 };
    this.已结算.add(键);
    return { ok: true, focus: 条目.focus, cash: 条目.cash };
  }

  收集表(玩家id: string): string[] {
    const 前缀 = `${玩家id}:`;
    return [...this.已收].filter(键 => 键.startsWith(前缀)).map(键 => 键.slice(前缀.length));
  }

  恢复收集(玩家id: string, 条目表: readonly string[]): void {
    for (const 条目id of 条目表) {
      if (typeof 条目id !== 'string' || 条目id.length === 0 || 条目id.length > 64) continue;
      if (!收藏注册表.some(条目 => 条目.id === 条目id)) continue;
      this.已收.add(`${玩家id}:${条目id}`);
      this.已结算.add(`${玩家id}:${条目id}`);
    }
  }

  移除(玩家id: string): void {
    const 前缀 = `${玩家id}:`;
    for (const 键 of [...this.已收]) if (键.startsWith(前缀)) this.已收.delete(键);
    for (const 键 of [...this.已结算]) if (键.startsWith(前缀)) this.已结算.delete(键);
    this.事件冷却.delete(玩家id);
  }

  随机事件(玩家id: string, 现在: number): 随机事件结果 {
    const 上次 = this.事件冷却.get(玩家id) ?? -Infinity;
    const 间隔 = 5 * 60 * 1000;
    if (现在 - 上次 < 间隔) {
      this.记录事件拒收(玩家id, 现在, '冷却中', { 剩余毫秒: Math.round(间隔 - (现在 - 上次)) });
      return { ok: false, 原因: '冷却中' };
    }
    this.事件冷却.set(玩家id, 现在);
    if (this.抽样() > 0.75) {
      this.记录事件拒收(玩家id, 现在, '无空档', {});
      return { ok: false, 原因: '无空档' };
    }
    const 条目 = 事件表[Math.min(事件表.length - 1, Math.floor(this.抽样() * 事件表.length))];
    日志实例().信息('随机事件', '随机事件生成', { 玩家: 玩家id, 事件: 条目.事件, 专注: 条目.focus, 现金: 条目.cash });
    return { ok: true, 事件: 条目.事件, focus: 条目.focus, cash: 条目.cash };
  }

  private 记录事件拒收(玩家id: string, 现在: number, 原因: '冷却中' | '无空档', 字段: Record<string, unknown>): void {
    const 上次记录 = this.事件日志时刻.get(玩家id) ?? -Infinity;
    if (现在 - 上次记录 < 10000) return;
    this.事件日志时刻.set(玩家id, 现在);
    日志实例().追踪('随机事件', '未生成', { 玩家: 玩家id, 原因, ...字段 });
  }

  动物互动专注(基础: number, 有猫粮: boolean): number {
    const 值 = Number(基础);
    if (!Number.isFinite(值) || 值 < 0) return 0;
    return Math.round(值 * (有猫粮 ? 1 : 0.5));
  }
}