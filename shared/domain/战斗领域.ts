import type { 向量 } from './玩家状态.js';
import { 血腥度上限, 夹血腥度 } from './血腥参数.js';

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
export type 命中效果 = '致命' | '重伤' | '失能' | '轻创';

export const 命中部位顺序: readonly 命中部位[] = Object.freeze(['头', '躯干', '手', '腿', '脚'] as const);

export const 命中部位分界 = Object.freeze({ 头下限: 0.88, 躯干下限: 0.35, 腿下限: 0.12, 手横向下限: 0.6 });
export const 命中部位分界_待校准 = 命中部位分界;

export type 命中部位参数 = Readonly<{ 伤害倍率: number; 喷溅强度: number; 效果: 命中效果; 可断肢: boolean }>;

export const 命中部位效果表: Readonly<Record<命中部位, 命中部位参数>> = Object.freeze({
  头: Object.freeze({ 伤害倍率: 4, 喷溅强度: 1.6, 效果: '致命', 可断肢: true }),
  躯干: Object.freeze({ 伤害倍率: 1, 喷溅强度: 1, 效果: '重伤', 可断肢: false }),
  手: Object.freeze({ 伤害倍率: 0.6, 喷溅强度: 0.6, 效果: '失能', 可断肢: true }),
  腿: Object.freeze({ 伤害倍率: 0.7, 喷溅强度: 0.8, 效果: '失能', 可断肢: true }),
  脚: Object.freeze({ 伤害倍率: 0.55, 喷溅强度: 0.5, 效果: '轻创', 可断肢: false })
});

export const 命中部位伤害倍率: Readonly<Record<命中部位, number>> = Object.freeze(
  Object.fromEntries(命中部位顺序.map(部位 => [部位, 命中部位效果表[部位].伤害倍率])) as Record<命中部位, number>
) as Readonly<Record<命中部位, number>>;
export const 命中部位伤害倍率_待补充 = 命中部位伤害倍率;
export const 求饶血量比例_待校准 = 0.2;

export function 判定命中部位(相对高度比: number, 横向偏移比 = 0): 命中部位 {
  const 比 = Number.isFinite(相对高度比) ? Math.max(0, Math.min(1, 相对高度比)) : 0.55;
  const 横 = Number.isFinite(横向偏移比) ? Math.max(0, Math.min(1, 横向偏移比)) : 0;
  if (比 >= 命中部位分界.头下限) return '头';
  if (比 >= 命中部位分界.躯干下限) return 横 >= 命中部位分界.手横向下限 ? '手' : '躯干';
  if (比 >= 命中部位分界.腿下限) return '腿';
  return '脚';
}

export function 命中部位效果(部位: 命中部位): 命中部位参数 {
  return 命中部位效果表[部位] ?? 命中部位效果表.躯干;
}

export const 单发伤害上限 = 9999;

export function 夹伤害(值: unknown): number {
  const 数 = Number(值);
  if (!Number.isFinite(数) || 数 <= 0) return 0;
  return Math.min(单发伤害上限, Math.round(数));
}

export function 命中部位伤害(基础伤害: number, 部位: 命中部位): number {
  const 基 = 夹伤害(基础伤害);
  if (基 <= 0) return 0;
  return 夹伤害(基 * (命中部位效果表[部位]?.伤害倍率 ?? 1));
}

export function 判定命中档位(部位: 命中部位, 命中后血量: number, 最大血量 = 100): 命中档位 {
  const 血 = Number.isFinite(命中后血量) ? 命中后血量 : 0;
  const 上限 = Number.isFinite(最大血量) && 最大血量 > 0 ? 最大血量 : 100;
  if (血 <= 0) return '红';
  const 四肢 = 部位 === '手' || 部位 === '腿' || 部位 === '脚';
  return 四肢 && 血 <= 上限 * 求饶血量比例_待校准 ? '黄' : '白';
}

export type 断肢部位 = '头' | '左臂' | '右臂' | '左腿' | '右腿';
export type 武器重量 = '轻' | '中' | '重';
export type 断肢武器参数 = Readonly<{ 重量: 武器重量; 头米: number; 四肢米: number }>;

export const 断肢肢体码 = Object.freeze({ 无: 0, 左臂: 1, 右臂: 2, 头: 3, 左腿: 4, 右腿: 5 });

export const 断肢武器表: Readonly<Record<string, 断肢武器参数>> = Object.freeze({
  shotgun: Object.freeze({ 重量: '重', 头米: 6, 四肢米: 6 }),
  sniper: Object.freeze({ 重量: '中', 头米: 5, 四肢米: 0 })
});

export const 断肢霰弹距离米_待补充 = 断肢武器表.shotgun.头米;

export const 断肢四肢规则_待补充 = Object.freeze({
  武器: 'shotgun',
  霰弹距离米: 断肢武器表.shotgun.四肢米,
  允许部位: Object.freeze(['手', '腿'] as const)
});

export const 断肢等级下限 = 血腥度上限;

export function 归类武器重量(武器: string): 武器重量 {
  return 断肢武器表[武器]?.重量 ?? '轻';
}

export function 判定断肢部位(武器: string, 部位: 命中部位, 距离米: number, 侧 = 1): 断肢部位 | null {
  const 规 = 断肢武器表[武器];
  if (!规) return null;
  const 距离 = Number(距离米);
  if (!Number.isFinite(距离) || 距离 < 0) return null;
  if (部位 === '头') return 规.头米 > 0 && 距离 <= 规.头米 ? '头' : null;
  if (部位 !== '手' && 部位 !== '腿') return null;
  if (!(规.四肢米 > 0) || 距离 > 规.四肢米) return null;
  const 右 = Number(侧) < 0;
  return 部位 === '手' ? (右 ? '右臂' : '左臂') : (右 ? '右腿' : '左腿');
}

export function 允许断肢(武器: string, 部位: 命中部位, 距离米: number): boolean {
  return 判定断肢部位(武器, 部位, 距离米) !== null;
}

export function 可见断肢(选项: { 血腥度: unknown; 断肢开关: unknown; 武器: string; 部位: 命中部位; 距离米: number; 侧?: number }): 断肢部位 | null {
  if (选项?.断肢开关 !== true) return null;
  const 档 = Math.round(Number(选项.血腥度));
  if (!Number.isFinite(档)) return null;
  if (Math.min(血腥度上限, Math.max(0, 档)) < 断肢等级下限) return null;
  return 判定断肢部位(选项.武器, 选项.部位, 选项.距离米, 选项.侧);
}

export type 射击档位 = '点射' | '连发' | '精准';
export type 武器类别 = '手枪' | '微冲' | '霰弹' | '步枪' | '狙击';

export const 武器类别清单: readonly 武器类别[] = Object.freeze(['手枪', '微冲', '霰弹', '步枪', '狙击'] as const);
export const 射击档位清单: readonly 射击档位[] = Object.freeze(['点射', '连发', '精准'] as const);

export const 武器类别表: Readonly<Record<string, 武器类别>> = Object.freeze({
  pistol: '手枪',
  smg: '微冲',
  shotgun: '霰弹',
  rifle: '步枪',
  sniper: '狙击'
});

export type 射击档位参数 = Readonly<{
  射速倍率: number;
  扩散倍率: number;
  固定扩散度: number;
  后坐峰值: number;
  后坐秒: number;
  伤害倍率: number;
  后坐爬升每发: number;
  后坐爬升上限发: number;
}>;

export const 射击档位表: Readonly<Record<武器类别, Readonly<Record<射击档位, 射击档位参数>>>> = Object.freeze({
  手枪: Object.freeze({
    点射: Object.freeze({ 射速倍率: 0.55, 扩散倍率: 0.7, 固定扩散度: 0.15, 后坐峰值: 0.038, 后坐秒: 0.2, 伤害倍率: 1, 后坐爬升每发: 0, 后坐爬升上限发: 0 }),
    连发: Object.freeze({ 射速倍率: 1, 扩散倍率: 1.45, 固定扩散度: 0.35, 后坐峰值: 0.052, 后坐秒: 0.22, 伤害倍率: 0.9, 后坐爬升每发: 0.04, 后坐爬升上限发: 6 }),
    精准: Object.freeze({ 射速倍率: 0.4, 扩散倍率: 0.35, 固定扩散度: 0.02, 后坐峰值: 0.03, 后坐秒: 0.3, 伤害倍率: 1.2, 后坐爬升每发: 0, 后坐爬升上限发: 0 })
  }),
  微冲: Object.freeze({
    点射: Object.freeze({ 射速倍率: 0.35, 扩散倍率: 0.65, 固定扩散度: 0.18, 后坐峰值: 0.03, 后坐秒: 0.16, 伤害倍率: 1, 后坐爬升每发: 0, 后坐爬升上限发: 0 }),
    连发: Object.freeze({ 射速倍率: 1, 扩散倍率: 1.7, 固定扩散度: 0.45, 后坐峰值: 0.044, 后坐秒: 0.18, 伤害倍率: 0.85, 后坐爬升每发: 0.07, 后坐爬升上限发: 10 }),
    精准: Object.freeze({ 射速倍率: 0.22, 扩散倍率: 0.3, 固定扩散度: 0.03, 后坐峰值: 0.026, 后坐秒: 0.26, 伤害倍率: 1.15, 后坐爬升每发: 0, 后坐爬升上限发: 0 })
  }),
  霰弹: Object.freeze({
    点射: Object.freeze({ 射速倍率: 0.6, 扩散倍率: 0.75, 固定扩散度: 0.4, 后坐峰值: 0.085, 后坐秒: 0.28, 伤害倍率: 1.05, 后坐爬升每发: 0, 后坐爬升上限发: 0 }),
    连发: Object.freeze({ 射速倍率: 1, 扩散倍率: 1.6, 固定扩散度: 0.9, 后坐峰值: 0.105, 后坐秒: 0.3, 伤害倍率: 0.92, 后坐爬升每发: 0.05, 后坐爬升上限发: 4 }),
    精准: Object.freeze({ 射速倍率: 0.45, 扩散倍率: 0.4, 固定扩散度: 0.12, 后坐峰值: 0.075, 后坐秒: 0.34, 伤害倍率: 1.25, 后坐爬升每发: 0, 后坐爬升上限发: 0 })
  }),
  步枪: Object.freeze({
    点射: Object.freeze({ 射速倍率: 0.3, 扩散倍率: 0.55, 固定扩散度: 0.12, 后坐峰值: 0.048, 后坐秒: 0.22, 伤害倍率: 1, 后坐爬升每发: 0, 后坐爬升上限发: 0 }),
    连发: Object.freeze({ 射速倍率: 1, 扩散倍率: 1.55, 固定扩散度: 0.38, 后坐峰值: 0.07, 后坐秒: 0.24, 伤害倍率: 0.88, 后坐爬升每发: 0.06, 后坐爬升上限发: 8 }),
    精准: Object.freeze({ 射速倍率: 0.15, 扩散倍率: 0.22, 固定扩散度: 0.02, 后坐峰值: 0.038, 后坐秒: 0.32, 伤害倍率: 1.3, 后坐爬升每发: 0, 后坐爬升上限发: 0 })
  }),
  狙击: Object.freeze({
    点射: Object.freeze({ 射速倍率: 0.5, 扩散倍率: 0.8, 固定扩散度: 0.08, 后坐峰值: 0.12, 后坐秒: 0.34, 伤害倍率: 1.05, 后坐爬升每发: 0, 后坐爬升上限发: 0 }),
    连发: Object.freeze({ 射速倍率: 1, 扩散倍率: 1.6, 固定扩散度: 0.28, 后坐峰值: 0.15, 后坐秒: 0.36, 伤害倍率: 0.95, 后坐爬升每发: 0.08, 后坐爬升上限发: 3 }),
    精准: Object.freeze({ 射速倍率: 0.35, 扩散倍率: 0.1, 固定扩散度: 0.005, 后坐峰值: 0.1, 后坐秒: 0.42, 伤害倍率: 1.25, 后坐爬升每发: 0, 后坐爬升上限发: 0 })
  })
});

function 有限数(值: unknown, 兜底: number): number {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 兜底;
}

export function 是射击档位(值: unknown): 值 is 射击档位 {
  return 值 === '点射' || 值 === '连发' || 值 === '精准';
}

export function 归类武器类别(武器: unknown): 武器类别 | null {
  if (typeof 武器 !== 'string' || !Object.hasOwn(武器类别表, 武器)) return null;
  return 武器类别表[武器];
}

export function 射击档位参数(武器: unknown, 档位: unknown): 射击档位参数 | null {
  const 类 = 归类武器类别(武器);
  if (!类 || !是射击档位(档位)) return null;
  return 射击档位表[类][档位];
}

export const 射击节奏参数 = Object.freeze({ 连发判定秒: 0.42, 连发序号上限: 12 });

export function 推断射击档位(输入: { 瞄准?: unknown; 按住?: unknown }): 射击档位 {
  if (输入?.瞄准 === true) return '精准';
  if (输入?.按住 === true) return '连发';
  return '点射';
}

export function 后坐冲量(武器: unknown, 档位: unknown, 连发序号 = 0): { 峰值: number; 秒: number } {
  const 参 = 射击档位参数(武器, 档位);
  if (!参) return { 峰值: 0, 秒: 0 };
  const 序 = Math.max(0, Math.floor(有限数(连发序号, 0)));
  const 倍 = 1 + 参.后坐爬升每发 * Math.min(序, 参.后坐爬升上限发);
  return { 峰值: Math.min(0.35, 参.后坐峰值 * 倍), 秒: 参.后坐秒 };
}

export type 连发记录 = Readonly<{ 武器: string; 序号: number; 毫秒: number }>;

export const 连发记录空: 连发记录 = Object.freeze({ 武器: '', 序号: 0, 毫秒: Number.NEGATIVE_INFINITY });

export function 推进连发记录(
  记录: 连发记录 | null | undefined,
  输入: { 武器: unknown; 现在毫秒: unknown; 间隔毫秒?: unknown; 计入?: unknown }
): Readonly<{ 记录: 连发记录; 序号: number; 重置: boolean }> {
  const 武器 = typeof 输入?.武器 === 'string' ? 输入.武器 : '';
  const 现在 = Number(输入?.现在毫秒);
  const 间隔 = Math.max(0, 有限数(输入?.间隔毫秒, 0));
  const 上限 = 射击节奏参数.连发序号上限;
  if (!武器 || !Number.isFinite(现在) || 输入?.计入 === false) return { 记录: { 武器, 序号: 0, 毫秒: 现在 }, 序号: 0, 重置: true };
  const 前 = 记录 && typeof 记录 === 'object' ? 记录 : null;
  const 同枪 = 前?.武器 === 武器 && Number.isFinite(前?.毫秒);
  const 连击 = 同枪 && 现在 - (前 as 连发记录).毫秒 <= Math.max(120, 间隔 * 2);
  if (!连击) return { 记录: { 武器, 序号: 0, 毫秒: 现在 }, 序号: 0, 重置: true };
  const 序号 = Math.min(上限, Math.max(0, Math.floor(前!.序号)) + 1);
  return { 记录: { 武器, 序号, 毫秒: 现在 }, 序号, 重置: false };
}

export type 射击档位解 = Readonly<{
  类别: 武器类别;
  档位: 射击档位;
  每秒发数: number;
  射击间隔秒: number;
  扩散度: number;
  后坐峰值: number;
  后坐秒: number;
  单发伤害: number;
  伤害倍率: number;
}>;

export function 解算射击档位(输入: {
  武器: unknown;
  档位: unknown;
  基础射速发每秒?: unknown;
  基础扩散度?: unknown;
  基础伤害?: unknown;
  连发序号?: unknown;
}): 射击档位解 | null {
  const 类 = 归类武器类别(输入?.武器);
  const 参 = 射击档位参数(输入?.武器, 输入?.档位);
  if (!类 || !参) return null;
  const 射速 = Math.max(0, 有限数(输入.基础射速发每秒, 0)) * 参.射速倍率;
  const 扩散 = Math.max(0, 有限数(输入.基础扩散度, 0)) * 参.扩散倍率 + 参.固定扩散度;
  const 后坐 = 后坐冲量(输入.武器, 输入.档位, 有限数(输入.连发序号, 0));
  const 伤害 = 夹伤害(Math.max(0, 有限数(输入.基础伤害, 0)) * 参.伤害倍率);
  return {
    类别: 类,
    档位: 输入.档位 as 射击档位,
    每秒发数: 射速,
    射击间隔秒: 射速 > 0 ? 1 / 射速 : 0,
    扩散度: 扩散,
    后坐峰值: 后坐.峰值,
    后坐秒: 后坐.秒,
    单发伤害: 伤害,
    伤害倍率: 参.伤害倍率
  };
}

export function 射击命中伤害(输入: {
  基础伤害: unknown;
  部位: 命中部位;
  武器: unknown;
  档位: unknown;
  连发序号?: unknown;
}): number {
  const 解 = 解算射击档位(输入);
  const 基 = 解 ? 解.单发伤害 : 夹伤害(输入?.基础伤害);
  return 命中部位伤害(基, 输入?.部位);
}

export type 血迹类别 = '地面' | '墙面';

export const 血迹参数 = Object.freeze({
  地面上限: 64,
  墙面上限: 32,
  地面存留秒: 150,
  墙面存留秒: 90,
  投放冷却毫秒: 90,
  墙面最低高度米: 0.9,
  落地高差米: 1.6,
  地面容差米: 1.2,
  最大槽数: 4096,
  血腥度寿命倍率: Object.freeze([0.45, 0.7, 1, 1.25] as const)
});

export type 血迹池 = {
  地面: number[];
  墙面: number[];
  地面游标: number;
  墙面游标: number;
  地面投放秒: number;
  墙面投放秒: number;
};

export function 新建血迹池(地面上限: number = 血迹参数.地面上限, 墙面上限: number = 血迹参数.墙面上限): 血迹池 {
  const 上限 = 血迹参数.最大槽数;
  const 地 = Math.max(0, Math.min(上限, Math.floor(有限数(地面上限, 血迹参数.地面上限))));
  const 墙 = Math.max(0, Math.min(上限, Math.floor(有限数(墙面上限, 血迹参数.墙面上限))));
  return { 地面: new Array<number>(地).fill(-1), 墙面: new Array<number>(墙).fill(-1), 地面游标: 0, 墙面游标: 0, 地面投放秒: Number.NEGATIVE_INFINITY, 墙面投放秒: Number.NEGATIVE_INFINITY };
}

export function 血迹寿命倍率(血腥度: unknown): number {
  const 档 = 夹血腥度(血腥度);
  return 血迹参数.血腥度寿命倍率[档] ?? 1;
}

export function 血迹寿命秒(类别: 血迹类别, 血腥度: unknown): number {
  const 基 = 类别 === '墙面' ? 血迹参数.墙面存留秒 : 血迹参数.地面存留秒;
  return 基 * 血迹寿命倍率(血腥度);
}

export function 投放血迹(池: 血迹池, 类别: 血迹类别, 现在秒: number, 最少间隔毫秒: number = 血迹参数.投放冷却毫秒): { 投放: boolean; 槽位: number; 覆盖: number } {
  const 时 = Number(现在秒);
  if (!池 || !Number.isFinite(时)) return { 投放: false, 槽位: -1, 覆盖: -1 };
  const 列 = 类别 === '墙面' ? 池.墙面 : 池.地面;
  if (!Array.isArray(列) || 列.length === 0) return { 投放: false, 槽位: -1, 覆盖: -1 };
  const 间隔 = Math.max(0, 有限数(最少间隔毫秒, 血迹参数.投放冷却毫秒));
  const 上次 = 类别 === '墙面' ? 池.墙面投放秒 : 池.地面投放秒;
  if (Number.isFinite(上次) && (时 - 上次) * 1000 < 间隔) return { 投放: false, 槽位: -1, 覆盖: -1 };
  const 游标 = Math.max(0, Math.floor(有限数(类别 === '墙面' ? 池.墙面游标 : 池.地面游标, 0))) % 列.length;
  const 位 = 游标 % 列.length;
  const 覆盖 = 列[位];
  列[位] = 时;
  if (类别 === '墙面') {
    池.墙面游标 = (游标 + 1) % 列.length;
    池.墙面投放秒 = 时;
  } else {
    池.地面游标 = (游标 + 1) % 列.length;
    池.地面投放秒 = 时;
  }
  return { 投放: true, 槽位: 位, 覆盖 };
}

export function 血迹落点高度(输入: { 命中Y: unknown; 地面高度: unknown; 容差米?: unknown }): number | null {
  const 命中 = Number(输入?.命中Y);
  const 地面 = Number(输入?.地面高度);
  if (!Number.isFinite(命中) || !Number.isFinite(地面)) return null;
  const 容差 = Math.max(0.1, 有限数(输入?.容差米, 血迹参数.地面容差米));
  const 脚高 = 命中 - 血迹参数.落地高差米;
  if (Math.abs(脚高 - 地面) > 容差) return null;
  return 地面;
}

export function 清扫血迹(池: 血迹池, 现在秒: number, 血腥度: unknown): number {
  const 时 = Number(现在秒);
  if (!池 || !Number.isFinite(时)) return 0;
  let 清 = 0;
  for (const [列, 类别] of [[池.地面, '地面'], [池.墙面, '墙面']] as const) {
    if (!Array.isArray(列)) continue;
    const 寿命 = 血迹寿命秒(类别, 血腥度);
    for (let 序 = 0; 序 < 列.length; 序++) {
      const 起始 = 列[序];
      if (起始 >= 0 && 时 - 起始 >= 寿命) {
        列[序] = -1;
        清++;
      }
    }
  }
  return 清;
}

export function 活跃血迹数(池: 血迹池): { 地面: number; 墙面: number; 总: number } {
  const 地 = Array.isArray(池?.地面) ? 池.地面.filter(时 => 时 >= 0).length : 0;
  const 墙 = Array.isArray(池?.墙面) ? 池.墙面.filter(时 => 时 >= 0).length : 0;
  return { 地面: 地, 墙面: 墙, 总: 地 + 墙 };
}

export function 清空血迹(池: 血迹池): 血迹池 {
  if (Array.isArray(池?.地面)) 池.地面.fill(-1);
  if (Array.isArray(池?.墙面)) 池.墙面.fill(-1);
  池.地面游标 = 0;
  池.墙面游标 = 0;
  池.地面投放秒 = Number.NEGATIVE_INFINITY;
  池.墙面投放秒 = Number.NEGATIVE_INFINITY;
  return 池;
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
