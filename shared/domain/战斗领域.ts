import type { 向量 } from './玩家状态.js';
import { 血腥度上限 } from './血腥参数.js';

export type 掩体高度 = '高' | '低';
export type 掩体定义 = { id: string; x: number; z: number; 朝向: number; 长度: number; 厚度: number; 高度: 掩体高度 };
export type 掩体裁剪 = { 掩体: 掩体定义; 姿态: '贴' | '蹲' };

export const 掩体表: readonly 掩体定义[] = Object.freeze([
  { id: 'cover-park-a', x: -588, z: -1196, 朝向: 0, 长度: 6, 厚度: 0.6, 高度: '高' },
  { id: 'cover-park-b', x: -579, z: -1212, 朝向: Math.PI / 2, 长度: 3, 厚度: 0.5, 高度: '低' },
  { id: 'cover-beach-a', x: -1862, z: -2976, 朝向: 0.4, 长度: 5, 厚度: 0.6, 高度: '高' },
  { id: 'cover-downtown-a', x: 6, z: 492, 朝向: Math.PI, 长度: 4, 厚度: 0.5, 高度: '低' },
  { id: 'cover-downtown-b', x: -2, z: 478, 朝向: 0.9, 长度: 5, 厚度: 0.7, 高度: '高' },
  { id: 'cover-shop-a', x: -1844, z: -2986, 朝向: 1.2, 长度: 4, 厚度: 0.6, 高度: '高' },
  { id: 'cover-helipad-a', x: -305, z: 470, 朝向: 0, 长度: 5, 厚度: 0.6, 高度: '高' },
  { id: 'cover-park-c', x: -584.8, z: -1210.5, 朝向: 0, 长度: 4, 厚度: 0.6, 高度: '低' }
]);

export const 掩体高度阈值 = Object.freeze({ 低掩体上限: 1.4, 高掩体下限: 2 });
export const 掩体高度值: Readonly<Record<掩体高度, number>> = Object.freeze({ 高: 2.1, 低: 1.4 });
export const 直立身高 = 1.8;
export const 蹲伏身高 = 1.0;
export const 掩体站位距离 = 1.6;
export const 掩体触发距离 = 0.9;

function 局部坐标(坐标: 向量, 掩体: 掩体定义): { 横: number; 纵: number } {
  const dx = 坐标.x - 掩体.x;
  const dz = 坐标.z - 掩体.z;
  const 横轴 = { x: Math.cos(掩体.朝向), z: Math.sin(掩体.朝向) };
  const 纵轴 = { x: -Math.sin(掩体.朝向), z: Math.cos(掩体.朝向) };
  return { 横: dx * 横轴.x + dz * 横轴.z, 纵: dx * 纵轴.x + dz * 纵轴.z };
}

export function 取掩体(坐标: 向量, 掩体集: readonly 掩体定义[] = 掩体表): 掩体裁剪 | null {
  let 最近: 掩体裁剪 | null = null;
  let 最近距离 = Infinity;
  for (const 掩体 of 掩体集) {
    const { 横, 纵 } = 局部坐标(坐标, 掩体);
    if (Math.abs(横) > 掩体.长度 / 2 + 掩体触发距离) continue;
    if (Math.abs(纵) > 掩体.厚度 / 2 + 掩体站位距离) continue;
    const 距离 = Math.max(0, Math.abs(纵) - 掩体.厚度 / 2);
    if (距离 >= 最近距离) continue;
    最近距离 = 距离;
    最近 = { 掩体, 姿态: 掩体.高度 === '高' ? '贴' : '蹲' };
  }
  return 最近;
}

function 线段与掩体交点(起点: 向量, 终点: 向量, 掩体: 掩体定义): number | null {
  const 段 = { x: 终点.x - 起点.x, z: 终点.z - 起点.z };
  const 起 = 局部坐标(起点, 掩体);
  const 横向 = 段.x * Math.cos(掩体.朝向) + 段.z * Math.sin(掩体.朝向);
  const 纵向 = 段.x * -Math.sin(掩体.朝向) + 段.z * Math.cos(掩体.朝向);
  const 半长 = 掩体.长度 / 2;
  const 半厚 = 掩体.厚度 / 2;
  let 近端 = 0;
  let 远端 = 1;
  for (const [起点值, 方向值, 下限, 上限] of [[起.横, 横向, -半长, 半长], [起.纵, 纵向, -半厚, 半厚]] as const) {
    if (Math.abs(方向值) < 1e-9) {
      if (起点值 < 下限 || 起点值 > 上限) return null;
      continue;
    }
    const t1 = (下限 - 起点值) / 方向值;
    const t2 = (上限 - 起点值) / 方向值;
    const 低 = Math.min(t1, t2);
    const 高 = Math.max(t1, t2);
    近端 = Math.max(近端, 低);
    远端 = Math.min(远端, 高);
    if (近端 > 远端) return null;
  }
  return 近端;
}

export type 命中上下文 = { 开火者: 向量; 目标: 向量; 目标蹲伏: boolean; 开火者蹲伏: boolean; 掩体集?: readonly 掩体定义[] };

export function 掩体挡枪(上下文: 命中上下文): 掩体定义 | null {
  const 掩体集 = 上下文.掩体集 ?? 掩体表;
  const 开火高度 = 上下文.开火者蹲伏 ? 蹲伏身高 * 0.75 : 直立身高 * 0.78;
  const 目标高度 = 上下文.目标蹲伏 ? 蹲伏身高 * 0.6 : 直立身高 * 0.85;
  for (const 掩体 of 掩体集) {
    const t = 线段与掩体交点(上下文.开火者, 上下文.目标, 掩体);
    if (t === null || t <= 0 || t >= 1) continue;
    const 弹道高度 = 开火高度 + (目标高度 - 开火高度) * t;
    if (掩体高度值[掩体.高度] > 弹道高度) return 掩体;
  }
  return null;
}

export function 按高度分档(米: number): 掩体高度 | null {
  if (!Number.isFinite(米) || 米 < 0.6) return null;
  return 米 < 掩体高度阈值.低掩体上限 ? '低' : '高';
}

export function 暴露面积比(蹲伏: boolean): number {
  return 蹲伏 ? 蹲伏身高 / 直立身高 : 1;
}

export type 命中部位 = '头' | '躯干' | '手' | '腿' | '脚';
export type 命中档位 = '白' | '黄' | '红';

export const 命中部位分界_待校准 = Object.freeze({ 头下限: 0.88, 躯干下限: 0.35, 腿下限: 0.12, 手横向下限: 0.6 });
export const 命中部位伤害倍率_待补充: Readonly<Record<命中部位, number>> = Object.freeze({ 头: 4, 手: 0.6, 躯干: 1, 腿: 0.7, 脚: 0.55 });
export const 求饶血量比例_待校准 = 0.2;
export const 断肢霰弹距离米_待补充 = 6;

export function 判定命中部位(相对高度比: number, 横向偏移比 = 0): 命中部位 {
  const 比 = Number.isFinite(相对高度比) ? Math.max(0, Math.min(1, 相对高度比)) : 0.55;
  const 横 = Number.isFinite(横向偏移比) ? Math.max(0, Math.min(1, 横向偏移比)) : 0;
  if (比 >= 命中部位分界_待校准.头下限) return '头';
  if (比 >= 命中部位分界_待校准.躯干下限) return 横 >= 命中部位分界_待校准.手横向下限 ? '手' : '躯干';
  if (比 >= 命中部位分界_待校准.腿下限) return '腿';
  return '脚';
}

export function 命中部位伤害(基础伤害: number, 部位: 命中部位): number {
  const 基 = Number.isFinite(基础伤害) && 基础伤害 > 0 ? 基础伤害 : 0;
  return Math.max(0, Math.round(基 * (命中部位伤害倍率_待补充[部位] ?? 1)));
}

export function 判定命中档位(部位: 命中部位, 命中后血量: number, 最大血量 = 100): 命中档位 {
  const 血 = Number.isFinite(命中后血量) ? 命中后血量 : 0;
  const 上限 = Number.isFinite(最大血量) && 最大血量 > 0 ? 最大血量 : 100;
  if (血 <= 0) return '红';
  const 四肢 = 部位 === '手' || 部位 === '腿' || 部位 === '脚';
  return 四肢 && 血 <= 上限 * 求饶血量比例_待校准 ? '黄' : '白';
}

export function 允许断肢(武器: string, 部位: 命中部位, 距离米: number): boolean {
  if (部位 !== '头' || 武器 !== 'shotgun') return false;
  return Number.isFinite(距离米) && 距离米 <= 断肢霰弹距离米_待补充;
}

export type 断肢部位 = '头' | '左臂' | '右臂' | '左腿' | '右腿';

export const 断肢肢体码 = Object.freeze({ 无: 0, 左臂: 1, 右臂: 2, 头: 3, 左腿: 4, 右腿: 5 });

export const 断肢四肢规则_待补充 = Object.freeze({
  武器: 'shotgun',
  霰弹距离米: 断肢霰弹距离米_待补充,
  允许部位: Object.freeze(['手', '腿'] as const)
});

export const 断肢等级下限 = 血腥度上限;

export function 判定断肢部位(武器: string, 部位: 命中部位, 距离米: number, 侧 = 1): 断肢部位 | null {
  if (部位 === '头') return 允许断肢(武器, 部位, 距离米) ? '头' : null;
  if (部位 !== '手' && 部位 !== '腿') return null;
  if (武器 !== 断肢四肢规则_待补充.武器) return null;
  if (!(Number.isFinite(距离米) && 距离米 <= 断肢四肢规则_待补充.霰弹距离米)) return null;
  const 右 = Number(侧) < 0;
  return 部位 === '手' ? (右 ? '右臂' : '左臂') : (右 ? '右腿' : '左腿');
}

export function 可见断肢(选项: { 血腥度: unknown; 断肢开关: unknown; 武器: string; 部位: 命中部位; 距离米: number; 侧?: number }): 断肢部位 | null {
  if (选项.断肢开关 === false) return null;
  const 档 = Math.round(Number(选项.血腥度));
  if (!Number.isFinite(档) || 档 < 断肢等级下限) return null;
  return 判定断肢部位(选项.武器, 选项.部位, 选项.距离米, 选项.侧);
}

export type 警力配置 = { 步行警员: number; 巡逻车: number; 空中单位: number; 拦截点: number };

export function 警力配置(星级: number): 警力配置 {
  const 级 = Math.max(0, Math.min(6, Math.floor(Number.isFinite(星级) ? 星级 : 0)));
  const 表: readonly 警力配置[] = [
    { 步行警员: 0, 巡逻车: 0, 空中单位: 0, 拦截点: 0 },
    { 步行警员: 2, 巡逻车: 2, 空中单位: 0, 拦截点: 0 },
    { 步行警员: 3, 巡逻车: 3, 空中单位: 0, 拦截点: 0 },
    { 步行警员: 4, 巡逻车: 4, 空中单位: 1, 拦截点: 1 },
    { 步行警员: 5, 巡逻车: 5, 空中单位: 2, 拦截点: 2 },
    { 步行警员: 8, 巡逻车: 8, 空中单位: 3, 拦截点: 3 },
    { 步行警员: 10, 巡逻车: 10, 空中单位: 3, 拦截点: 4 }
  ];
  return { ...表[级] };
}
