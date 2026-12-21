import type { 陈设块, 陈设种类, 室内场所定义, 阻挡矩形 } from './室内场所.js';
import { 场所陈设, 场所碰撞, 房间内净半宽, 房间内净半深, 人物半径 } from './室内场所.js';

export type 室内交互种类 = '座位' | '衣柜' | '电视' | '收音机' | '厕所' | '柜台' | '货架' | '床' | '机器' | '冰箱' | '购买';

export interface 室内交互选项 {
  id: string;
  标签键: string;
  提示键: string;
}

export interface 室内交互点 {
  种类: 室内交互种类;
  标签键: string;
  提示键: string;
  x: number;
  z: number;
  朝: number;
  坐高: number;
  选项: readonly 室内交互选项[];
  需键: readonly string[];
}

export const 冰箱选项表: readonly 室内交互选项[] = Object.freeze([
  Object.freeze({ id: '取饮料', 标签键: '交互点.冰箱.取饮料', 提示键: '交互点.冰箱.取饮料' }),
  Object.freeze({ id: '拿食物', 标签键: '交互点.冰箱.拿食物', 提示键: '交互点.冰箱.拿食物' }),
  Object.freeze({ id: '查看存货', 标签键: '交互点.冰箱.查看存货', 提示键: '交互点.冰箱.查看存货' })
]);

export const 购买选项表: readonly 室内交互选项[] = Object.freeze([
  Object.freeze({ id: '购买', 标签键: '交互点.购买.买入', 提示键: '交互点.购买.买入' }),
  Object.freeze({ id: '议价', 标签键: '交互点.购买.议价', 提示键: '交互点.购买.议价' })
]);

export const 交互选项表: Readonly<Record<string, readonly 室内交互选项[]>> = Object.freeze({
  冰箱: 冰箱选项表,
  购买: 购买选项表
});

export function 交互选项(种类: 室内交互种类): readonly 室内交互选项[] {
  return 交互选项表[种类] ?? Object.freeze([]);
}

export const 待落地交互键: readonly string[] = Object.freeze([
  '交互点.冰箱',
  '交互点.冰箱.取饮料',
  '交互点.冰箱.拿食物',
  '交互点.冰箱.查看存货',
  '交互点.购买',
  '交互点.购买.买入',
  '交互点.购买.议价'
]);

let 已落地交互键集: ReadonlySet<string> | null = null;

export function 设置已落地交互键(键集: ReadonlySet<string>): void {
  已落地交互键集 = new Set(键集);
}

export function 交互键已落地(键: string): boolean {
  if (已落地交互键集) return 已落地交互键集.has(键);
  return !待落地交互键.includes(键);
}

export function 交互点文案(点: 室内交互点, 取文本: (键: string) => string): string | null {
  const 文案 = 取文本(点.标签键);
  return 文案 === 点.标签键 ? null : 文案;
}

export function 交互选项文案(选项: 室内交互选项, 取文本: (键: string) => string): string | null {
  const 文案 = 取文本(选项.标签键);
  return 文案 === 选项.标签键 ? null : 文案;
}

const 落点余量 = 0.02;
const 同类横移 = 0.8;
const 可坐: readonly 陈设种类[] = Object.freeze(['椅子', '吧椅', '沙发', '长椅', '候诊椅', '琴凳', '轮椅']);
const 卧具: readonly 陈设种类[] = Object.freeze(['床', '病床']);
const 洁具: readonly 陈设种类[] = Object.freeze(['马桶', '洗手台', '淋浴', '浴缸']);
const 货类: readonly 陈设种类[] = Object.freeze(['货架', '书架', '储物柜', '展示柜', '药柜', '衣架']);
const 柜台类: readonly 陈设种类[] = Object.freeze(['柜台', '吧台', '服务台', '岛台', '厨房台']);
const 交易台类: readonly 陈设种类[] = Object.freeze(['柜台', '吧台', '服务台', '岛台']);
const 机器类: readonly 陈设种类[] = Object.freeze(['机器', '售票机', '提款机', '老虎机', '收银机', '洗衣机', '烘干机', '转盘']);

const 标签键表: Readonly<Record<室内交互种类, string>> = Object.freeze({
  座位: '交互点.座位',
  床: '交互点.躺下',
  衣柜: '交互点.衣柜',
  电视: '交互点.电视',
  收音机: '交互点.收音机',
  厕所: '交互点.厕所',
  柜台: '交互点.柜台',
  货架: '交互点.货架',
  机器: '交互点.机器',
  冰箱: '交互点.冰箱',
  购买: '交互点.购买'
});

const 提示键表: Readonly<Record<室内交互种类, string>> = Object.freeze({
  座位: '室内.坐下',
  床: '室内.躺下',
  衣柜: '室内.衣物',
  电视: '室内.电视',
  收音机: '室内.收音机',
  厕所: '室内.水声',
  柜台: '交互点.柜台',
  货架: '交互点.货架',
  机器: '交互点.机器',
  冰箱: '交互点.冰箱',
  购买: '交互点.购买'
});

const 坐高表: Readonly<Record<室内交互种类, number>> = Object.freeze({
  座位: 0.72,
  床: 0.62,
  衣柜: 1.62,
  电视: 1.62,
  收音机: 1.62,
  厕所: 1.62,
  柜台: 1.62,
  货架: 1.62,
  机器: 1.62,
  冰箱: 1.62,
  购买: 1.62
});

function 判定种类列表(种: 陈设种类 | undefined): readonly 室内交互种类[] {
  if (!种) return [];
  const 列表: 室内交互种类[] = [];
  if (卧具.includes(种)) 列表.push('床');
  if (可坐.includes(种)) 列表.push('座位');
  if (种 === '衣柜') 列表.push('衣柜');
  if (种 === '电视') 列表.push('电视');
  if (种 === '音箱') 列表.push('收音机');
  if (洁具.includes(种)) 列表.push('厕所');
  if (种 === '冰箱') 列表.push('冰箱');
  if (柜台类.includes(种)) 列表.push('柜台');
  if (交易台类.includes(种)) 列表.push('购买');
  if (货类.includes(种)) 列表.push('货架');
  if (机器类.includes(种)) 列表.push('机器');
  return 列表;
}

function 前向(项: 陈设块): { x: number; z: number } {
  if (Number.isFinite(项.朝向)) return { x: Math.sin(项.朝向 as number), z: Math.cos(项.朝向 as number) };
  if (项.宽 <= 项.深) return { x: Math.sign(-项.x) || 1, z: 0 };
  return { x: 0, z: Math.sign(-项.z) || -1 };
}

function 占位(阻: readonly 阻挡矩形[], x: number, z: number, 半径: number): boolean {
  return 阻.some((矩形) => x > 矩形.x0 - 半径 && x < 矩形.x1 + 半径 && z > 矩形.z0 - 半径 && z < 矩形.z1 + 半径);
}

function 找落点(
  阻: readonly 阻挡矩形[],
  项: 陈设块,
  前: { x: number; z: number },
  横轴: { x: number; z: number },
  横距: number,
  基础: number,
  半宽: number,
  半深: number,
  横移: number
): { x: number; z: number } | null {
  for (const 朝向 of [1, -1]) {
    const 向 = { x: 前.x * 朝向, z: 前.z * 朝向 };
    for (const 距离 of [基础, 0.55, 0.7, 0.9, 基础 + 0.3, 1.25, 1.6]) {
      for (const 横偏 of [0, 0.5, -0.5, 横距, -横距]) {
        const x = Math.max(-半宽, Math.min(半宽, 项.x + 向.x * 距离 + 横轴.x * (横偏 + 横移)));
        const z = Math.max(-半深, Math.min(半深, 项.z + 向.z * 距离 + 横轴.z * (横偏 + 横移)));
        if (占位(阻, x, z, 人物半径 + 落点余量)) continue;
        return { x, z };
      }
    }
  }
  return null;
}

export function 全部交互点(场所: 室内场所定义): readonly 室内交互点[] {
  const 陈设 = 场所陈设(场所);
  const 阻 = 场所碰撞(场所);
  const 半宽 = 房间内净半宽(场所.房间) - 人物半径 - 0.06;
  const 半深 = 房间内净半深(场所.房间) - 人物半径 - 0.06;
  const 结果: 室内交互点[] = [];
  for (const 项 of 陈设) {
    const 种类列表 = 判定种类列表(项.种类);
    if (!种类列表.length) continue;
    const 前 = 前向(项);
    const 厚 = 项.宽 <= 项.深 && !Number.isFinite(项.朝向) ? 项.宽 : 项.深;
    const 基础 = 厚 / 2 + 人物半径 + 0.12;
    const 横轴 = { x: -前.z, z: 前.x };
    const 横距 = Math.max(0.45, (项.宽 <= 项.深 ? 项.深 : 项.宽) * 0.5 + 0.25);
    for (let 序 = 0; 序 < 种类列表.length; 序++) {
      const 种类 = 种类列表[序];
      const 落点 = 找落点(阻, 项, 前, 横轴, 横距, 基础, 半宽, 半深, 序 * 同类横移);
      if (!落点) continue;
      const 已有 = 结果.some((点) => Math.hypot(点.x - 落点.x, 点.z - 落点.z) < 0.5 && 点.种类 === 种类);
      if (已有) continue;
      const 选项 = 交互选项(种类);
      const 需键: string[] = [标签键表[种类]];
      for (const 项选 of 选项) {
        if (!需键.includes(项选.标签键)) 需键.push(项选.标签键);
        if (!需键.includes(项选.提示键)) 需键.push(项选.提示键);
      }
      结果.push(Object.freeze({
        种类,
        标签键: 标签键表[种类],
        提示键: 提示键表[种类],
        x: +落点.x.toFixed(3),
        z: +落点.z.toFixed(3),
        朝: Math.atan2(-前.x, -前.z),
        坐高: 坐高表[种类],
        选项,
        需键: Object.freeze(需键)
      }));
    }
  }
  return Object.freeze(结果);
}

export function 陈设交互点(场所: 室内场所定义): readonly 室内交互点[] {
  return Object.freeze(全部交互点(场所).filter((点) => 交互键已落地(点.标签键)));
}

export function 室内出生点(场所: 室内场所定义): { x: number; z: number } {
  return { x: 0, z: -房间内净半深(场所.房间) + 1.2 };
}

export function 交互可达(场所: 室内场所定义, 起点: { x: number; z: number }, 目标: { x: number; z: number }, 步 = 0.25): boolean {
  const 阻 = 场所碰撞(场所);
  const 半宽 = 房间内净半宽(场所.房间);
  const 半深 = 房间内净半深(场所.房间);
  const 格宽 = Math.floor((半宽 * 2) / 步) + 1;
  const 格深 = Math.floor((半深 * 2) / 步) + 1;
  const 格到点 = (i: number, j: number) => ({ x: -半宽 + i * 步, z: -半深 + j * 步 });
  const 可走 = (x: number, z: number) => {
    if (Math.abs(x) > 半宽 - 人物半径 + 0.02 || Math.abs(z) > 半深 - 人物半径 + 0.02) return false;
    return !占位(阻, x, z, 人物半径);
  };
  const 起i = Math.round((起点.x + 半宽) / 步);
  const 起j = Math.round((起点.z + 半深) / 步);
  const 访 = new Uint8Array(格宽 * 格深);
  const 起 = 格到点(起i, 起j);
  if (!可走(起.x, 起.z)) return false;
  const 队 = [[起i, 起j]];
  访[起j * 格宽 + 起i] = 1;
  let 命中 = false;
  while (队.length) {
    const [i, j] = 队.pop() as [number, number];
    const 当前 = 格到点(i, j);
    if (Math.hypot(当前.x - 目标.x, 当前.z - 目标.z) < 1.0) { 命中 = true; break; }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= 格宽 || nj >= 格深) continue;
      const 序 = nj * 格宽 + ni;
      if (访[序]) continue;
      const 点 = 格到点(ni, nj);
      if (!可走(点.x, 点.z)) continue;
      访[序] = 1;
      队.push([ni, nj]);
    }
  }
  return 命中;
}
