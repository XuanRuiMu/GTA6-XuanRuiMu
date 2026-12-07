import type { 陈设块, 陈设种类, 室内场所定义 } from './室内场所.js';
import { 陈设列表, 房间内净半宽, 房间内净半深, 人物半径 } from './室内场所.js';

export type 室内交互种类 = '座位' | '衣柜' | '电视' | '收音机' | '厕所' | '柜台' | '货架' | '床' | '机器';

export interface 室内交互点 {
  种类: 室内交互种类;
  标签键: string;
  提示键: string;
  x: number;
  z: number;
  朝: number;
  坐高: number;
}

const 可坐: readonly 陈设种类[] = Object.freeze(['椅子', '吧椅', '沙发', '长椅', '候诊椅', '琴凳', '轮椅']);
const 卧具: readonly 陈设种类[] = Object.freeze(['床', '病床']);
const 洁具: readonly 陈设种类[] = Object.freeze(['马桶', '洗手台', '淋浴', '浴缸']);
const 货类: readonly 陈设种类[] = Object.freeze(['货架', '书架', '储物柜', '展示柜', '药柜', '衣架']);

const 标签键表: Readonly<Record<室内交互种类, string>> = Object.freeze({
  座位: '交互点.座位',
  床: '交互点.躺下',
  衣柜: '交互点.衣柜',
  电视: '交互点.电视',
  收音机: '交互点.收音机',
  厕所: '交互点.厕所',
  柜台: '交互点.柜台',
  货架: '交互点.货架',
  机器: '交互点.机器'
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
  机器: '交互点.机器'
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
  机器: 1.62
});

function 判定种类(种: 陈设种类 | undefined): 室内交互种类 | null {
  if (!种) return null;
  if (卧具.includes(种)) return '床';
  if (可坐.includes(种)) return '座位';
  if (种 === '衣柜') return '衣柜';
  if (种 === '电视') return '电视';
  if (种 === '音箱') return '收音机';
  if (洁具.includes(种)) return '厕所';
  if (种 === '柜台' || 种 === '吧台' || 种 === '服务台' || 种 === '岛台' || 种 === '厨房台') return '柜台';
  if (货类.includes(种)) return '货架';
  if (种 === '机器' || 种 === '售票机' || 种 === '提款机' || 种 === '老虎机' || 种 === '收银机' || 种 === '洗衣机' || 种 === '烘干机' || 种 === '转盘') return '机器';
  return null;
}

function 前向(项: 陈设块): { x: number; z: number } {
  if (Number.isFinite(项.朝向)) return { x: Math.sin(项.朝向 as number), z: Math.cos(项.朝向 as number) };
  if (项.宽 <= 项.深) return { x: Math.sign(-项.x) || 1, z: 0 };
  return { x: 0, z: Math.sign(-项.z) || -1 };
}

function 足迹(项: 陈设块): { 横: number; 纵: number } {
  const 旋转 = Number.isFinite(项.朝向) ? 项.朝向 as number : 项.旋转;
  return Math.abs(Math.cos(旋转)) > 0.5 ? { 横: 项.宽, 纵: 项.深 } : { 横: 项.深, 纵: 项.宽 };
}

function 占位(阻: readonly 陈设块[], x: number, z: number, 半径: number): boolean {
  for (const 项 of 阻) {
    const { 横, 纵 } = 足迹(项);
    if (x > 项.x - 横 / 2 - 半径 && x < 项.x + 横 / 2 + 半径 && z > 项.z - 纵 / 2 - 半径 && z < 项.z + 纵 / 2 + 半径) return true;
  }
  return false;
}

export function 陈设交互点(场所: 室内场所定义): readonly 室内交互点[] {
  const 陈设 = 陈设列表(场所.布局);
  const 阻 = 陈设.filter((项) => 项.阻挡 && 项.底 <= 0.35);
  const 半宽 = 房间内净半宽(场所.房间) - 人物半径 - 0.06;
  const 半深 = 房间内净半深(场所.房间) - 人物半径 - 0.06;
  const 结果: 室内交互点[] = [];
  for (const 项 of 陈设) {
    const 种类 = 判定种类(项.种类);
    if (!种类) continue;
    const 前 = 前向(项);
    const 厚 = 项.宽 <= 项.深 && !Number.isFinite(项.朝向) ? 项.宽 : 项.深;
    const 基础 = 厚 / 2 + 人物半径 + 0.12;
    const 横轴 = { x: -前.z, z: 前.x };
    const 横距 = Math.max(0.45, (项.宽 <= 项.深 ? 项.深 : 项.宽) * 0.5 + 0.25);
    let 落点: { x: number; z: number } | null = null;
    for (const 距离 of [基础, 0.55, 0.7, 0.9, 基础 + 0.3, 1.25, 1.6]) {
      for (const 横偏 of [0, 0.5, -0.5, 横距, -横距]) {
        const x = Math.max(-半宽, Math.min(半宽, 项.x + 前.x * 距离 + 横轴.x * 横偏));
        const z = Math.max(-半深, Math.min(半深, 项.z + 前.z * 距离 + 横轴.z * 横偏));
        if (占位(阻, x, z, 人物半径)) continue;
        落点 = { x, z };
        break;
      }
      if (落点) break;
    }
    if (!落点) continue;
    const 已有 = 结果.some((点) => Math.hypot(点.x - 落点!.x, 点.z - 落点!.z) < 0.5 && 点.种类 === 种类);
    if (已有) continue;
    结果.push(Object.freeze({
      种类,
      标签键: 标签键表[种类],
      提示键: 提示键表[种类],
      x: +落点.x.toFixed(3),
      z: +落点.z.toFixed(3),
      朝: Math.atan2(-前.x, -前.z),
      坐高: 坐高表[种类]
    }));
  }
  return Object.freeze(结果);
}

export function 室内出生点(场所: 室内场所定义): { x: number; z: number } {
  return { x: 0, z: -房间内净半深(场所.房间) + 1.2 };
}

export function 交互可达(场所: 室内场所定义, 起点: { x: number; z: number }, 目标: { x: number; z: number }, 步 = 0.25): boolean {
  const 阻 = 陈设列表(场所.布局).filter((项) => 项.阻挡 && 项.底 <= 0.35);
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
