import { 材质族表, type 材质族名 } from './材质族.js';
import type { 车族 } from './载具涂装.js';
import { 画质预设表, type 画质档位 } from './画质档.js';
import type { 时段 } from './天气.js';

export type 车型 = 车族 | 'taxi' | 'police';

export const 车型表: readonly 车型[] = Object.freeze(['sedan', 'suv', 'van', 'pickup', 'minivan', 'taxi', 'police'] as const);

export type 零件族 =
  | '门线'
  | '窗框'
  | '密封条'
  | '后视镜'
  | '门把手'
  | '天线'
  | '排气管'
  | '牌照'
  | '轮辐'
  | '胎壁'
  | '胎纹'
  | '制动卡钳'
  | '氙气灯透镜'
  | '尾灯'
  | '雨刷'
  | '车顶架'
  | '顶灯'
  | '警灯条';

export type 载具LOD档 = '近景' | '中景' | '远景';

export const 载具LOD档序: readonly 载具LOD档[] = Object.freeze(['近景', '中景', '远景'] as const);

export type 零件规格 = {
  零件: 零件族;
  材质族: 材质族名;
  尺寸: readonly [number, number, number];
  偏移: readonly [number, number, number];
  镜像: boolean;
  保留档位: readonly 载具LOD档[];
};

export type 辐条型 = '五辐' | '多辐' | '密辐';

export const 辐条型表: Readonly<Record<辐条型, { 辐条数: number; 轮毂半径比例: number }>> = Object.freeze({
  五辐: Object.freeze({ 辐条数: 5, 轮毂半径比例: 0.62 }),
  多辐: Object.freeze({ 辐条数: 10, 轮毂半径比例: 0.7 }),
  密辐: Object.freeze({ 辐条数: 20, 轮毂半径比例: 0.76 })
});

export const 车型辐条型: Readonly<Record<车型, 辐条型>> = Object.freeze({
  sedan: '五辐',
  suv: '多辐',
  van: '密辐',
  pickup: '多辐',
  minivan: '五辐',
  taxi: '五辐',
  police: '多辐'
});

export const 载具LOD距离阈值米 = Object.freeze({ 近景: 55, 中景: 130 });

export function 取载具LOD档(距离米: number): 载具LOD档 {
  const 距 = Number.isFinite(距离米) ? 距离米 : 载具LOD距离阈值米.中景 + 1;
  if (距 <= 载具LOD距离阈值米.近景) return '近景';
  if (距 <= 载具LOD距离阈值米.中景) return '中景';
  return '远景';
}

export const 每车材质组数 = 4;
export const 载具drawCall预算 = 16;

export function 估算载具drawCall(车辆数: number, 实例化: boolean): number {
  const 数 = Number.isFinite(车辆数) ? Math.max(0, Math.floor(车辆数)) : 0;
  if (实例化) return 每车材质组数 * 载具LOD档序.length;
  return 数 * 每车材质组数;
}

export function 载具drawCall越界(车辆数: number, 实例化: boolean): boolean {
  return 估算载具drawCall(车辆数, 实例化) > 载具drawCall预算;
}

const 全部档: readonly 载具LOD档[] = 载具LOD档序;
const 近中档: readonly 载具LOD档[] = Object.freeze(['近景', '中景']);
const 仅近景: readonly 载具LOD档[] = Object.freeze(['近景']);

function 件(
  零件: 零件族,
  材质族: 材质族名,
  尺寸: readonly [number, number, number],
  偏移: readonly [number, number, number],
  镜像: boolean,
  保留档位: readonly 载具LOD档[]
): 零件规格 {
  return Object.freeze({ 零件, 材质族, 尺寸, 偏移, 镜像, 保留档位 });
}

const 基础零件模板: readonly 零件规格[] = Object.freeze([
  件('门线', '车漆', [0.012, 0.42, 0.006], [0.9, 0.62, 0.0], true, 近中档),
  件('窗框', '金属', [0.02, 0.05, 1.3], [0.86, 1.24, -0.2], true, 近中档),
  件('密封条', '橡胶', [0.016, 0.028, 1.24], [0.87, 1.16, -0.2], true, 近中档),
  件('后视镜', '塑料', [0.1, 0.08, 0.16], [0.94, 1.02, 0.72], true, 近中档),
  件('门把手', '塑料', [0.03, 0.04, 0.14], [0.92, 0.86, -0.2], true, 仅近景),
  件('天线', '金属', [0.01, 0.42, 0.01], [-0.6, 1.5, -1.3], false, 仅近景),
  件('排气管', '金属', [0.07, 0.07, 0.16], [0.5, 0.36, -2.26], true, 近中档),
  件('牌照', '塑料', [0.36, 0.12, 0.008], [0.0, 0.66, -2.3], false, 近中档),
  件('轮辐', '金属', [0.62, 0.62, 0.18], [0.8, 0.35, 1.4], true, 全部档),
  件('胎壁', '橡胶', [0.7, 0.7, 0.24], [0.8, 0.35, 1.4], true, 全部档),
  件('胎纹', '橡胶', [0.7, 0.7, 0.26], [0.8, 0.35, 1.4], true, 全部档),
  件('制动卡钳', '金属', [0.08, 0.14, 0.05], [0.84, 0.35, 1.4], true, 仅近景),
  件('氙气灯透镜', '车玻璃', [0.16, 0.1, 0.03], [0.6, 0.68, 2.22], true, 近中档),
  件('尾灯', '车玻璃', [0.24, 0.12, 0.03], [0.72, 0.8, -2.28], true, 近中档),
  件('雨刷', '金属', [0.02, 0.02, 0.55], [0.4, 0.92, 1.12], true, 仅近景)
]);

const 车型附加零件: Readonly<Record<车型, readonly 零件规格[]>> = Object.freeze({
  sedan: Object.freeze([]),
  suv: Object.freeze([件('车顶架', '金属', [0.05, 0.05, 1.9], [0.6, 1.72, -0.9], true, 近中档)]),
  van: Object.freeze([件('车顶架', '金属', [0.05, 0.05, 3.2], [0.6, 1.86, -0.8], true, 近中档)]),
  pickup: Object.freeze([件('车顶架', '金属', [0.05, 0.05, 1.4], [0.6, 1.7, -0.4], true, 近中档)]),
  minivan: Object.freeze([件('车顶架', '金属', [0.05, 0.05, 2.4], [0.6, 1.78, -0.9], true, 近中档)]),
  taxi: Object.freeze([件('顶灯', '车漆', [0.3, 0.3, 1.0], [0.0, 1.58, -0.4], false, 近中档)]),
  police: Object.freeze([件('警灯条', '金属', [0.26, 0.09, 1.12], [0.0, 1.5, -0.4], false, 近中档)])
});

export const 车型必备零件: readonly 零件族[] = Object.freeze([
  '门线', '窗框', '密封条', '后视镜', '门把手', '天线', '排气管', '牌照',
  '轮辐', '胎壁', '胎纹', '制动卡钳', '氙气灯透镜', '尾灯', '雨刷'
]);

export const 车型零件表: Readonly<Record<车型, readonly 零件规格[]>> = Object.freeze(
  Object.fromEntries(
    车型表.map((型) => [型, Object.freeze([...基础零件模板, ...车型附加零件[型]])])
  ) as Record<车型, readonly 零件规格[]>
);

export function 取车型零件(车型: 车型): readonly 零件规格[] {
  return 车型零件表[车型] ?? 车型零件表.sedan;
}

export function 档位保留零件(车型: 车型, 档: 载具LOD档): readonly 零件族[] {
  return 取车型零件(车型).filter((项) => 项.保留档位.includes(档)).map((项) => 项.零件);
}

export function 缺件表(): readonly { 车型: 车型; 零件: 零件族 }[] {
  const 缺: { 车型: 车型; 零件: 零件族 }[] = [];
  for (const 型 of 车型表) {
    const 有 = new Set(取车型零件(型).map((项) => 项.零件));
    for (const 零件 of 车型必备零件) if (!有.has(零件)) 缺.push({ 车型: 型, 零件 });
  }
  return 缺;
}

export function 零件表违规(): readonly string[] {
  const 违规: string[] = [];
  for (const 型 of 车型表) {
    for (const 项 of 取车型零件(型)) {
      if (!(项.尺寸[0] > 0 && 项.尺寸[1] > 0 && 项.尺寸[2] > 0)) 违规.push(`${型}｜${项.零件}｜尺寸非正 ${项.尺寸.join(',')}`);
      if (!材质族表[项.材质族]) 违规.push(`${型}｜${项.零件}｜未知材质族 ${项.材质族}`);
      if (项.保留档位.length === 0) 违规.push(`${型}｜${项.零件}｜未保留任何LOD档`);
    }
  }
  return 违规;
}

export const 材质缺口: readonly 材质族名[] = Object.freeze([]);

const 已声明材质族 = new Set<string>(Object.keys(材质族表));

export function 材质族已声明(族: string): boolean {
  return 已声明材质族.has(族);
}

export const 车灯阈值 = Object.freeze({
  刹车触发减速度: 0.8,
  闪烁周期秒: 0.8,
  转向占空比: 0.5,
  警灯周期秒: 0.6,
  雨天开灯雨量: 0.2
});

export const 车灯亮度 = Object.freeze({
  近光: 0.55,
  远光: 0.95,
  刹车: 0.86,
  倒车: 0.5,
  转向: 0.78,
  双闪: 0.78,
  警灯红: 0.9,
  警灯蓝: 0.9
});

export type 车灯输入 = {
  夜间或雨天: boolean;
  远光请求?: boolean;
  转向?: -1 | 0 | 1;
  减速度?: number;
  倒车?: boolean;
  双闪?: boolean;
  警灯?: boolean;
  时刻秒: number;
  总开关?: boolean;
};

export type 车灯输出 = {
  近光: boolean;
  远光: boolean;
  左转灯: boolean;
  右转灯: boolean;
  刹车灯: boolean;
  倒车灯: boolean;
  双闪: boolean;
  警灯红: boolean;
  警灯蓝: boolean;
  发光强度: number;
};

const 全灭: 车灯输出 = Object.freeze({
  近光: false, 远光: false, 左转灯: false, 右转灯: false, 刹车灯: false,
  倒车灯: false, 双闪: false, 警灯红: false, 警灯蓝: false, 发光强度: 0
});

function 闪烁相位(时刻秒: number, 周期秒: number): boolean {
  const t = Number.isFinite(时刻秒) ? 时刻秒 : 0;
  const 周期 = 周期秒 > 0 ? 周期秒 : 1;
  const 归一 = ((t / 周期) % 1 + 1) % 1;
  return 归一 < 车灯阈值.转向占空比;
}

export function 自动开灯(时段: 时段, 雨量: number): boolean {
  if (时段 === '夜晚' || 时段 === '深夜' || 时段 === '黄昏' || 时段 === '黎明') return true;
  return Number.isFinite(雨量) && 雨量 >= 车灯阈值.雨天开灯雨量;
}

export function 计算车灯状态(输入: 车灯输入): 车灯输出 {
  if (输入.总开关 === false) return 全灭;
  const 转向亮 = 闪烁相位(输入.时刻秒, 车灯阈值.闪烁周期秒);
  const 双闪 = 输入.双闪 === true;
  const 闪 = 双闪 && 转向亮;
  const 左 = 双闪 ? 闪 : (输入.转向 === -1 && 转向亮);
  const 右 = 双闪 ? 闪 : (输入.转向 === 1 && 转向亮);
  const 刹车灯 = Number.isFinite(输入.减速度) && (输入.减速度 as number) >= 车灯阈值.刹车触发减速度;
  const 自动 = 输入.夜间或雨天 === true;
  const 远光 = 自动 && 输入.远光请求 === true;
  const 近光 = 自动 && !远光;
  const 倒车灯 = 输入.倒车 === true;
  const 警灯相位 = 闪烁相位(输入.时刻秒, 车灯阈值.警灯周期秒);
  const 警灯红 = 输入.警灯 === true && 警灯相位;
  const 警灯蓝 = 输入.警灯 === true && !警灯相位;
  let 强度 = 0;
  if (近光) 强度 = Math.max(强度, 车灯亮度.近光);
  if (远光) 强度 = Math.max(强度, 车灯亮度.远光);
  if (刹车灯) 强度 = Math.max(强度, 车灯亮度.刹车);
  if (倒车灯) 强度 = Math.max(强度, 车灯亮度.倒车);
  if (左 || 右) 强度 = Math.max(强度, 双闪 ? 车灯亮度.双闪 : 车灯亮度.转向);
  if (警灯红 || 警灯蓝) 强度 = Math.max(强度, 车灯亮度.警灯红);
  return { 近光, 远光, 左转灯: 左, 右转灯: 右, 刹车灯, 倒车灯, 双闪: 闪, 警灯红, 警灯蓝, 发光强度: 强度 };
}

export function 取光晕强度(档位: 画质档位): number {
  return 画质预设表[档位].后处理.泛光强度;
}
