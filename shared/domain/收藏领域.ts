import { 约束世界坐标 } from './罪恶都市世界.js';
import { 收藏点坐标表 } from './世界锚点派生.js';
import { 日志实例 } from './日志.js';
import type { 向量 } from './玩家状态.js';

export type 收藏类型 = '收藏卡' | '杂志' | '书籍' | '漫画' | '冥想点' | '动物观察' | '违禁品';

export interface 收藏条目 {
  id: string;
  类型: 收藏类型;
  titleKey: string;
  x: number;
  z: number;
  focus: number;
  cash: number;
}

function 建条目(id: string, 类型: 收藏类型, titleKey: string, x: number, z: number, focus: number, cash = 0): 收藏条目 {
  const 点 = 约束世界坐标({ x, z });
  return Object.freeze({ id, 类型, titleKey, x: 点.x, z: 点.z, focus, cash });
}

export const 收藏注册表: readonly 收藏条目[] = Object.freeze([
  建条目('收藏卡-01', '收藏卡', '收藏.收藏卡01', 收藏点坐标表['收藏卡-01'].x, 收藏点坐标表['收藏卡-01'].z, 5),
  建条目('收藏卡-02', '收藏卡', '收藏.收藏卡02', 收藏点坐标表['收藏卡-02'].x, 收藏点坐标表['收藏卡-02'].z, 5),
  建条目('杂志-01', '杂志', '收藏.杂志01', 收藏点坐标表['杂志-01'].x, 收藏点坐标表['杂志-01'].z, 4),
  建条目('书籍-01', '书籍', '收藏.书籍01', 收藏点坐标表['书籍-01'].x, 收藏点坐标表['书籍-01'].z, 4),
  建条目('漫画-01', '漫画', '收藏.漫画01', 收藏点坐标表['漫画-01'].x, 收藏点坐标表['漫画-01'].z, 4),
  建条目('冥想-01', '冥想点', '收藏.冥想01', 收藏点坐标表['冥想-01'].x, 收藏点坐标表['冥想-01'].z, 6),
  建条目('冥想-02', '冥想点', '收藏.冥想02', 收藏点坐标表['冥想-02'].x, 收藏点坐标表['冥想-02'].z, 6),
  建条目('观察-01', '动物观察', '收藏.观察01', 收藏点坐标表['观察-01'].x, 收藏点坐标表['观察-01'].z, 3),
  建条目('观察-02', '动物观察', '收藏.观察02', 收藏点坐标表['观察-02'].x, 收藏点坐标表['观察-02'].z, 3),
  建条目('火烈鸟-01', '违禁品', '收藏.火烈鸟01', 收藏点坐标表['火烈鸟-01'].x, 收藏点坐标表['火烈鸟-01'].z, 8),
  建条目('火烈鸟-02', '违禁品', '收藏.火烈鸟02', 收藏点坐标表['火烈鸟-02'].x, 收藏点坐标表['火烈鸟-02'].z, 8),
  建条目('火烈鸟-03', '违禁品', '收藏.火烈鸟03', 收藏点坐标表['火烈鸟-03'].x, 收藏点坐标表['火烈鸟-03'].z, 8)
]);

export const 收藏总数 = 收藏注册表.length;

export type 收集结果 = '已收集' | '距离过远' | '条目不存在';

export class 收藏领域 {
  private readonly 已收 = new Set<string>();
  private readonly 已结算 = new Set<string>();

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
  }

  动物互动专注(基础: number, 有猫粮: boolean): number {
    const 值 = Number(基础);
    if (!Number.isFinite(值) || 值 < 0) return 0;
    return Math.round(值 * (有猫粮 ? 1 : 0.5));
  }
}