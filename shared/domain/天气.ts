export const 天气类型序 = ['晴', '少云', '多云', '阴', '小雨', '大雨', '雷雨', '雾', '夜雨'] as const;

export type 天气类型 = (typeof 天气类型序)[number];

export type 天气参数 = {
  云量: number;
  云高米: number;
  能见度米: number;
  雨量: number;
  风速: number;
  风向度: number;
  湿度: number;
  闪电频率: number;
  闪电强度: number;
  地面积水: number;
  天空浑浊度: number;
  光照压暗: number;
};

export type 后处理外观 = {
  曝光: number;
  对比度: number;
  饱和度: number;
  色偏: readonly [number, number, number];
  泛光: number;
  阈值: number;
};

export type 时段 = '黎明' | '白天' | '黄昏' | '夜晚' | '深夜';

export type 时段参数 = {
  太阳高度角: number;
  太阳方位角: number;
  月亮高度角: number;
  月亮方位角: number;
  月相: number;
  色温: number;
  曝光: number;
  天空曝光: number;
  太阳强度: number;
  月光强度: number;
  环境光强度: number;
  夜间系数: number;
  星空亮度: number;
  银河亮度: number;
  光污染: number;
  光色: number;
  天光色: number;
  地面色: number;
  天顶色: number;
  地平色: number;
  雾色: number;
  室内光: number;
  窗光: number;
  路面湿: number;
  环境强度: number;
  峡谷反弹: number;
  米氏系数: number;
  云量: number;
  云密度: number;
  后处理: 后处理外观;
};

export const 天气参数表: Readonly<Record<天气类型, 天气参数>> = Object.freeze({
  晴: Object.freeze({
    云量: 0.08, 云高米: 12000, 能见度米: 24000, 雨量: 0, 风速: 3.2, 风向度: 45,
    湿度: 0.42, 闪电频率: 0, 闪电强度: 0, 地面积水: 0.04, 天空浑浊度: 0.3, 光照压暗: 0
  }),
  少云: Object.freeze({
    云量: 0.22, 云高米: 10500, 能见度米: 20000, 雨量: 0, 风速: 3.8, 风向度: 60,
    湿度: 0.46, 闪电频率: 0, 闪电强度: 0, 地面积水: 0.04, 天空浑浊度: 0.38, 光照压暗: 0.03
  }),
  多云: Object.freeze({
    云量: 0.46, 云高米: 8500, 能见度米: 15000, 雨量: 0, 风速: 5, 风向度: 75,
    湿度: 0.54, 闪电频率: 0, 闪电强度: 0, 地面积水: 0.05, 天空浑浊度: 0.52, 光照压暗: 0.1
  }),
  阴: Object.freeze({
    云量: 0.78, 云高米: 6200, 能见度米: 9500, 雨量: 0, 风速: 6.2, 风向度: 90,
    湿度: 0.66, 闪电频率: 0, 闪电强度: 0, 地面积水: 0.1, 天空浑浊度: 0.72, 光照压暗: 0.24
  }),
  小雨: Object.freeze({
    云量: 0.86, 云高米: 4200, 能见度米: 6000, 雨量: 0.32, 风速: 5.6, 风向度: 110,
    湿度: 0.82, 闪电频率: 0, 闪电强度: 0, 地面积水: 0.44, 天空浑浊度: 0.78, 光照压暗: 0.34
  }),
  大雨: Object.freeze({
    云量: 0.96, 云高米: 3200, 能见度米: 2800, 雨量: 0.78, 风速: 9.2, 风向度: 130,
    湿度: 0.94, 闪电频率: 0.12, 闪电强度: 0.45, 地面积水: 0.84, 天空浑浊度: 0.86, 光照压暗: 0.48
  }),
  雷雨: Object.freeze({
    云量: 1, 云高米: 2600, 能见度米: 2200, 雨量: 0.92, 风速: 12.5, 风向度: 150,
    湿度: 0.97, 闪电频率: 2.5, 闪电强度: 1, 地面积水: 0.92, 天空浑浊度: 0.95, 光照压暗: 0.6
  }),
  雾: Object.freeze({
    云量: 0.52, 云高米: 700, 能见度米: 140, 雨量: 0.04, 风速: 0.8, 风向度: 20,
    湿度: 0.99, 闪电频率: 0, 闪电强度: 0, 地面积水: 0.24, 天空浑浊度: 1, 光照压暗: 0.4
  }),
  夜雨: Object.freeze({
    云量: 0.88, 云高米: 3800, 能见度米: 5200, 雨量: 0.45, 风速: 6.4, 风向度: 120,
    湿度: 0.9, 闪电频率: 0.35, 闪电强度: 0.55, 地面积水: 0.64, 天空浑浊度: 0.84, 光照压暗: 0.38
  })
});

export const 天气转移表: Readonly<Record<天气类型, readonly 天气类型[]>> = Object.freeze({
  晴: Object.freeze(['少云', '多云', '雾'] as const),
  少云: Object.freeze(['晴', '多云', '阴', '雾'] as const),
  多云: Object.freeze(['晴', '少云', '阴', '小雨', '雾'] as const),
  阴: Object.freeze(['多云', '小雨', '大雨'] as const),
  小雨: Object.freeze(['阴', '大雨', '多云', '夜雨'] as const),
  大雨: Object.freeze(['小雨', '雷雨', '阴', '夜雨'] as const),
  雷雨: Object.freeze(['大雨', '小雨', '阴'] as const),
  雾: Object.freeze(['晴', '少云', '多云'] as const),
  夜雨: Object.freeze(['小雨', '大雨', '阴', '多云'] as const)
});

export const 转移权重表: Readonly<Record<天气类型, Readonly<Record<string, number>>>> = Object.freeze({
  晴: Object.freeze({ 少云: 6, 多云: 3, 雾: 1 }),
  少云: Object.freeze({ 晴: 5, 多云: 4, 阴: 2, 雾: 1 }),
  多云: Object.freeze({ 晴: 2, 少云: 4, 阴: 4, 小雨: 3, 雾: 1 }),
  阴: Object.freeze({ 多云: 4, 小雨: 5, 大雨: 2 }),
  小雨: Object.freeze({ 阴: 5, 大雨: 3, 多云: 3, 夜雨: 2 }),
  大雨: Object.freeze({ 小雨: 4, 雷雨: 3, 阴: 4, 夜雨: 2 }),
  雷雨: Object.freeze({ 大雨: 6, 小雨: 3, 阴: 2 }),
  雾: Object.freeze({ 晴: 3, 少云: 5, 多云: 3 }),
  夜雨: Object.freeze({ 小雨: 5, 大雨: 4, 阴: 3, 多云: 2 })
});

export const 基础保持秒: Readonly<Record<天气类型, number>> = Object.freeze({
  晴: 480, 少云: 420, 多云: 360, 阴: 300, 小雨: 240, 大雨: 180, 雷雨: 200, 雾: 220, 夜雨: 200
});

export const 时段序: readonly 时段[] = Object.freeze(['黎明', '白天', '黄昏', '夜晚', '深夜'] as const);

export const 预设对应时段: Readonly<Record<'golden' | 'midday' | 'twilight' | 'midnight', 时段>> = Object.freeze({
  golden: '黄昏',
  midday: '白天',
  twilight: '夜晚',
  midnight: '深夜'
});

export const 网格方位基准 = 29.02;
export const 可见度常数 = 3.912;
export const 天气过渡最小时长秒 = 3;
export const 天气过渡最大时长秒 = 20;
export const 雷雨闪电强度上限 = 2.4;
export const 云影最大强度 = 0.34;
export const 天气雾色调 = 0x9aa3ab;
export const 天气雾色混合 = 0.5;
export const 天气太阳压暗系数 = 0.72;
export const 天气环境压暗系数 = 0.4;
export const 闪光太阳增益 = 2.2;
export const 闪光环境增益 = 1.4;

const 冻结外观 = (外观: 后处理外观): 后处理外观 => Object.freeze({
  ...外观,
  色偏: Object.freeze([...外观.色偏]) as unknown as readonly [number, number, number]
});

export const 时段参数表: Readonly<Record<时段, 时段参数>> = Object.freeze({
  黎明: Object.freeze({
    太阳高度角: 4, 太阳方位角: 62, 月亮高度角: 24, 月亮方位角: 210, 月相: 0.38,
    色温: 3300, 曝光: 0.46, 天空曝光: 0.34, 太阳强度: 5.2, 月光强度: 0, 环境光强度: 1.18,
    夜间系数: 0.22, 星空亮度: 0.12, 银河亮度: 0.05, 光污染: 0.34,
    光色: 0xffc49a, 天光色: 0x9fb6dc, 地面色: 0xb98a6c, 天顶色: 0x3d5f96, 地平色: 0xe6c3ad,
    雾色: 0xd3c0b2, 室内光: 0.62, 窗光: 0.34, 路面湿: 0.32, 环境强度: 0.66, 峡谷反弹: 0.48,
    米氏系数: 0.03, 云量: 0.34, 云密度: 0.36,
    后处理: 冻结外观({ 曝光: 0.46, 对比度: 1.17, 饱和度: 1.2, 色偏: [1.04, 1, 0.96], 泛光: 0.2, 阈值: 1.4 })
  }),
  白天: Object.freeze({
    太阳高度角: 58, 太阳方位角: 118, 月亮高度角: -18, 月亮方位角: 160, 月相: 0.38,
    色温: 6100, 曝光: 0.36, 天空曝光: 0.07, 太阳强度: 9, 月光强度: 0, 环境光强度: 1.05,
    夜间系数: 0, 星空亮度: 0, 银河亮度: 0, 光污染: 0,
    光色: 0xfff5e8, 天光色: 0xaad2ff, 地面色: 0xb89678, 天顶色: 0x225ea8, 地平色: 0xc8dff5,
    雾色: 0xc6dcf2, 室内光: 0.24, 窗光: 0, 路面湿: 0.08, 环境强度: 0.72, 峡谷反弹: 0.58,
    米氏系数: 0.02, 云量: 0.32, 云密度: 0.35,
    后处理: 冻结外观({ 曝光: 0.36, 对比度: 1.16, 饱和度: 1.2, 色偏: [1.015, 1, 0.985], 泛光: 0.18, 阈值: 1.35 })
  }),
  黄昏: Object.freeze({
    太阳高度角: 6, 太阳方位角: 299, 月亮高度角: 12, 月亮方位角: 128, 月相: 0.38,
    色温: 2700, 曝光: 0.58, 天空曝光: 0.25, 太阳强度: 6.4, 月光强度: 0, 环境光强度: 1.2,
    夜间系数: 0.08, 星空亮度: 0.05, 银河亮度: 0.02, 光污染: 0.28,
    光色: 0xffd2a6, 天光色: 0x9abbe6, 地面色: 0xc88a62, 天顶色: 0x2c568c, 地平色: 0xebd1b5,
    雾色: 0xdcc5ae, 室内光: 0.48, 窗光: 0.3, 路面湿: 0.28, 环境强度: 0.7, 峡谷反弹: 0.52,
    米氏系数: 0.03, 云量: 0.36, 云密度: 0.38,
    后处理: 冻结外观({ 曝光: 0.58, 对比度: 1.18, 饱和度: 1.24, 色偏: [1.045, 1, 0.955], 泛光: 0.2, 阈值: 1.55 })
  }),
  夜晚: Object.freeze({
    太阳高度角: -5, 太阳方位角: 305, 月亮高度角: 8, 月亮方位角: 125, 月相: 0.38,
    色温: 9000, 曝光: 0.32, 天空曝光: 6, 太阳强度: 0, 月光强度: 0, 环境光强度: 1.1,
    夜间系数: 0.72, 星空亮度: 0.46, 银河亮度: 0.2, 光污染: 0.62,
    光色: 0x8cb0e8, 天光色: 0x4c6ca8, 地面色: 0x6e5048, 天顶色: 0x102248, 地平色: 0xb86b6c,
    雾色: 0x353c58, 室内光: 1.25, 窗光: 0.72, 路面湿: 0.55, 环境强度: 0.5, 峡谷反弹: 0.32,
    米氏系数: 0.02, 云量: 0.4, 云密度: 0.42,
    后处理: 冻结外观({ 曝光: 0.32, 对比度: 1.14, 饱和度: 1.14, 色偏: [1.025, 0.995, 1.015], 泛光: 0.28, 阈值: 1.05 })
  }),
  深夜: Object.freeze({
    太阳高度角: -20, 太阳方位角: 335, 月亮高度角: 22, 月亮方位角: 165, 月相: 0.38,
    色温: 12000, 曝光: 0.3, 天空曝光: 0.022, 太阳强度: 0, 月光强度: 0.5, 环境光强度: 1.45,
    夜间系数: 1, 星空亮度: 1, 银河亮度: 0.46, 光污染: 0.86,
    光色: 0x8cb0e8, 天光色: 0x6e7286, 地面色: 0x55505c, 天顶色: 0x10131a, 地平色: 0x3a3029,
    雾色: 0x1a1816, 室内光: 1.62, 窗光: 1, 路面湿: 0.62, 环境强度: 0.72, 峡谷反弹: 0.18,
    米氏系数: 0.025, 云量: 0.22, 云密度: 0.25,
    后处理: 冻结外观({ 曝光: 0.3, 对比度: 1.12, 饱和度: 1.12, 色偏: [0.985, 1, 1.035], 泛光: 0.26, 阈值: 1.3 })
  })
});

export const 夜间时段: readonly 时段[] = Object.freeze(['夜晚', '深夜'] as const);

export function 是夜间时段(时段名: 时段): boolean {
  return 夜间时段.includes(时段名);
}

export function 取天气参数(名称: 天气类型): 天气参数 {
  return 天气参数表[名称];
}

export function 取时段参数(名称: 时段): 时段参数 {
  return 时段参数表[名称];
}

export function 取预设时段参数(预设: string): 时段参数 {
  const 映射 = 预设对应时段[预设 as keyof typeof 预设对应时段];
  return 时段参数表[映射 ?? '黄昏'];
}

export function 取预设时段(预设: string): 时段 {
  return 预设对应时段[预设 as keyof typeof 预设对应时段] ?? '黄昏';
}

export function 方向向量(高度角: number, 方位角: number): { x: number; y: number; z: number } {
  const 仰角 = 高度角 * Math.PI / 180;
  const 方位 = (方位角 - 网格方位基准) * Math.PI / 180;
  return {
    x: Math.cos(仰角) * Math.sin(方位),
    y: Math.sin(仰角),
    z: -Math.cos(仰角) * Math.cos(方位)
  };
}

export function 太阳方向(参数: 时段参数): { x: number; y: number; z: number } {
  return 方向向量(参数.太阳高度角, 参数.太阳方位角);
}

export function 月亮方向(参数: 时段参数): { x: number; y: number; z: number } {
  return 方向向量(参数.月亮高度角, 参数.月亮方位角);
}

export function 归一化风向(度: number): number {
  const 模 = ((度 % 360) + 360) % 360;
  return 模;
}

export function 插值风向(甲: number, 乙: number, t: number): number {
  const 差 = ((乙 - 甲 + 540) % 360) - 180;
  return 归一化风向(甲 + 差 * t);
}

export function 插值天气参数(甲: 天气参数, 乙: 天气参数, t: number): 天气参数 {
  const 比 = Math.max(0, Math.min(1, t));
  const 混合 = (键: keyof 天气参数): number => 甲[键] + (乙[键] - 甲[键]) * 比;
  return {
    云量: 混合('云量'),
    云高米: 混合('云高米'),
    能见度米: 混合('能见度米'),
    雨量: 混合('雨量'),
    风速: 混合('风速'),
    风向度: 插值风向(甲.风向度, 乙.风向度, 比),
    湿度: 混合('湿度'),
    闪电频率: 混合('闪电频率'),
    闪电强度: 混合('闪电强度'),
    地面积水: 混合('地面积水'),
    天空浑浊度: 混合('天空浑浊度'),
    光照压暗: 混合('光照压暗')
  };
}

export function 创建随机数(种子: number): () => number {
  let 状态 = (Math.floor(种子) ^ 0x9e3779b9) >>> 0;
  return () => {
    状态 = (状态 + 0x6d2b79f5) >>> 0;
    let 混 = 状态;
    混 = Math.imul(混 ^ (混 >>> 15), 混 | 1);
    混 ^= 混 + Math.imul(混 ^ (混 >>> 7), 混 | 61);
    return ((混 ^ (混 >>> 14)) >>> 0) / 4294967296;
  };
}

export function 可转移(从: 天气类型, 到: 天气类型, 时段名: 时段 = '白天'): boolean {
  if (从 === 到) return false;
  if (!天气转移表[从].includes(到)) return false;
  if (到 === '夜雨' && !是夜间时段(时段名)) return false;
  if (从 === '夜雨' && 是夜间时段(时段名) && 到 !== '小雨' && 到 !== '大雨') return false;
  return true;
}

export function 合法转移(从: 天气类型, 时段名: 时段 = '白天'): 天气类型[] {
  return 天气转移表[从].filter((到) => 可转移(从, 到, 时段名));
}

export function 选择下一天气(从: 天气类型, 种子: number, 时段名: 时段 = '白天'): 天气类型 {
  const 候选 = 合法转移(从, 时段名);
  const 随机 = 创建随机数(种子 + 天气类型序.indexOf(从) * 7919);
  const 权重 = 候选.map((到) => 转移权重表[从][到] ?? 1);
  const 总和 = 权重.reduce((累加, 值) => 累加 + 值, 0);
  let 落点 = 随机() * 总和;
  for (let i = 0; i < 候选.length; i++) {
    落点 -= 权重[i];
    if (落点 <= 0) return 候选[i];
  }
  return 候选[候选.length - 1];
}

export function 取保持秒数(名称: 天气类型, 种子: number): number {
  const 随机 = 创建随机数(种子 + 天气类型序.indexOf(名称) * 104729);
  return Math.round(基础保持秒[名称] * (0.75 + 随机() * 0.5));
}

export function 过渡时长秒(从: 天气类型, 到: 天气类型): number {
  const 甲 = 天气参数表[从];
  const 乙 = 天气参数表[到];
  const 差 = Math.abs(甲.云量 - 乙.云量) * 0.6 + Math.abs(甲.雨量 - 乙.雨量) * 0.8 + Math.abs(甲.能见度米 - 乙.能见度米) / 24000;
  return Math.min(天气过渡最大时长秒, Math.max(天气过渡最小时长秒, 天气过渡最小时长秒 + 差 * 14));
}

export function 雾密度(能见度米: number): number {
  return 可见度常数 / Math.max(1, 能见度米);
}

export function 取雾密度(名称: 天气类型, 倍率 = 1): number {
  return 雾密度(天气参数表[名称].能见度米) * Math.max(0.1, 倍率);
}

export function 取云层数(云层数上限: number): number {
  return Math.max(1, Math.min(3, Math.floor(云层数上限)));
}

export function 取雨粒子数(雨量: number, 粒子上限: number): number {
  const 比例 = Math.max(0, Math.min(1, 雨量));
  return Math.floor(Math.max(0, 粒子上限) * 比例);
}

export function 取雨滴下落速度(雨量: number): number {
  return 7 + Math.max(0, Math.min(1, 雨量)) * 9;
}

export function 取云影强度(云量: number, 光照压暗: number): number {
  return Math.max(0, Math.min(云影最大强度, 云量 * (1 - 光照压暗) * 云影最大强度));
}

export function 取闪电强度(闪电强度: number, 闪光包络: number): number {
  return Math.max(0, Math.min(雷雨闪电强度上限, 闪电强度 * 雷雨闪电强度上限 * Math.max(0, 闪光包络)));
}

export function 取地面积水(名称: 天气类型, 时段名: 时段): number {
  const 基础 = 天气参数表[名称].地面积水;
  const 夜光 = 1 + 时段参数表[时段名].夜间系数 * 0.25;
  return Math.max(0, Math.min(1, 基础 * 夜光));
}

export function 取天空浑浊度(名称: 天气类型): number {
  return 天气参数表[名称].天空浑浊度;
}

export function 取天气云覆盖(名称: 天气类型, 时段名: 时段 = '白天'): number {
  const 时段云量 = 时段参数表[时段名].云量;
  return Math.max(0, Math.min(1, 天气参数表[名称].云量 * 0.7 + 时段云量 * 0.3));
}

export function 取天气曝光倍率(名称: 天气类型): number {
  return 1 - 天气参数表[名称].光照压暗 * 0.45;
}

export function 取天气饱和度倍率(名称: 天气类型): number {
  return 1 - 天气参数表[名称].雨量 * 0.22 - 天气参数表[名称].天空浑浊度 * 0.12;
}

export function 取天气参数曝光倍率(参数: 天气参数): number {
  return 1 - 参数.光照压暗 * 0.45;
}

export function 取天气参数饱和倍率(参数: 天气参数): number {
  return 1 - 参数.雨量 * 0.22 - 参数.天空浑浊度 * 0.12;
}

export function 取时段曝光(名称: 时段): number {
  return 时段参数表[名称].曝光;
}

export function 取天空曝光(名称: 时段): number {
  return 时段参数表[名称].天空曝光;
}

export function 取光污染强度(名称: 时段): number {
  return 时段参数表[名称].光污染;
}

export function 取星空亮度(名称: 时段): number {
  return 时段参数表[名称].星空亮度;
}

export function 取银河亮度(名称: 时段): number {
  return 时段参数表[名称].银河亮度;
}

export function 取夜间系数(名称: 时段): number {
  return 时段参数表[名称].夜间系数;
}

export const 昼夜关键帧: readonly { 时刻: number; 时段名: 时段 }[] = Object.freeze([
  Object.freeze({ 时刻: 0, 时段名: '深夜' as const }),
  Object.freeze({ 时刻: 5, 时段名: '深夜' as const }),
  Object.freeze({ 时刻: 6.4, 时段名: '黎明' as const }),
  Object.freeze({ 时刻: 9, 时段名: '白天' as const }),
  Object.freeze({ 时刻: 16.5, 时段名: '白天' as const }),
  Object.freeze({ 时刻: 18.2, 时段名: '黄昏' as const }),
  Object.freeze({ 时刻: 20, 时段名: '夜晚' as const }),
  Object.freeze({ 时刻: 22.5, 时段名: '深夜' as const }),
  Object.freeze({ 时刻: 24, 时段名: '深夜' as const })
]);

export function 取时刻时段(小时: number): 时段 {
  const 时 = ((小时 % 24) + 24) % 24;
  for (let i = 1; i < 昼夜关键帧.length; i++) {
    if (时 <= 昼夜关键帧[i].时刻) return 昼夜关键帧[i].时段名;
  }
  return '深夜';
}

export function 取时刻参数(小时: number): 时段参数 {
  return 时段参数表[取时刻时段(小时)];
}

export function 太阳高度角单调序列(): number[] {
  return 时段序.map((名) => 时段参数表[名].太阳高度角);
}
