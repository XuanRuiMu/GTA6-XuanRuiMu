export type 座位标识 = 'driver' | 'passenger' | 'left' | 'rear';

export type 座位锚点 = Readonly<{
  侧移米: number;
  前后米: number;
  坐垫高米: number;
  骨盆高米: number;
  靠背后仰弧度: number;
  颈部前倾弧度: number;
  眼高偏移米: number;
  眼前后偏移米: number;
}>;

export const 座位清单 = Object.freeze(['driver', 'passenger', 'left', 'rear'] as const);

export function 规范化座位(值: unknown): 座位标识 {
  return 值 === 'passenger' || 值 === 'left' || 值 === 'rear' ? 值 : 'driver';
}

export function 座位序号(值: unknown): number {
  return 座位清单.indexOf(规范化座位(值));
}

export type 载具锚点 = Readonly<{
  车体半宽米: number;
  车顶内饰高米: number;
  车顶外沿高米: number;
  地板高米: number;
  门槛高米: number;
  仪表台z: number;
  车门内沿x: number;
  车长半米: number;
  门外: Readonly<{ 侧移米: number; 前后米: number }>;
  座位: Readonly<{
    侧移米: number;
    前后米: number;
    坐垫高米: number;
    骨盆高米: number;
    靠背后仰弧度: number;
    颈部前倾弧度: number;
  }>;
  副驾: Readonly<{
    侧移米: number;
    前后米: number;
    坐垫高米: number;
    骨盆高米: number;
    靠背后仰弧度: number;
  }>;
  左座: 座位锚点;
  后排中座: 座位锚点;
  座位表: Readonly<Record<座位标识, 座位锚点>>;
  方向盘: Readonly<{ x: number; y: number; z: number; 半径米: number }>;
  踏板: Readonly<{ 油门: readonly [number, number, number]; 刹车: readonly [number, number, number] }>;
  车门: Readonly<{ 开口前z: number; 开口后z: number; 最大开角弧度: number }>;
}>;

const 驾驶座位: 座位锚点 = Object.freeze({
  侧移米: 0,
  前后米: 0.32,
  坐垫高米: 0.32,
  骨盆高米: 0.42,
  靠背后仰弧度: 0.25,
  颈部前倾弧度: 0.25,
  眼高偏移米: 0.62,
  眼前后偏移米: 0.08
});

const 副驾驶座位 = Object.freeze({
  侧移米: 0.49,
  前后米: -0.41,
  坐垫高米: 0.33,
  骨盆高米: 0.43,
  靠背后仰弧度: 0.29
});

const 左座位: 座位锚点 = Object.freeze({
  侧移米: -0.51,
  前后米: -0.41,
  坐垫高米: 0.33,
  骨盆高米: 0.43,
  靠背后仰弧度: 0.29,
  颈部前倾弧度: 0.25,
  眼高偏移米: 0.62,
  眼前后偏移米: 0.08
});

const 后排中座位: 座位锚点 = Object.freeze({
  侧移米: 0,
  前后米: -1.21,
  坐垫高米: 0.31,
  骨盆高米: 0.41,
  靠背后仰弧度: 0.33,
  颈部前倾弧度: 0.25,
  眼高偏移米: 0.62,
  眼前后偏移米: 0.08
});

export const 概念车锚点: 载具锚点 = Object.freeze({
  车体半宽米: 1.403,
  车顶内饰高米: 1.315,
  车顶外沿高米: 1.351,
  地板高米: 0.297,
  门槛高米: 0.38,
  仪表台z: 1.076,
  车门内沿x: 0.82,
  车长半米: 2.25,
  门外: Object.freeze({ 侧移米: 1.78, 前后米: -0.55 }),
  座位: 驾驶座位,
  副驾: 副驾驶座位,
  左座: 左座位,
  后排中座: 后排中座位,
  座位表: Object.freeze({ driver: 驾驶座位, passenger: Object.freeze({ ...副驾驶座位, 颈部前倾弧度: 0.25, 眼高偏移米: 0.62, 眼前后偏移米: 0.08 }), left: 左座位, rear: 后排中座位 }),
  方向盘: Object.freeze({ x: 0.006, y: 0.838, z: 0.717, 半径米: 0.184 }),
  踏板: Object.freeze({
    油门: Object.freeze([-0.072, 0.389, 1.32] as const),
    刹车: Object.freeze([0.084, 0.402, 1.32] as const)
  }),
  车门: Object.freeze({ 开口前z: 0.78, 开口后z: -0.944, 最大开角弧度: 0.85 })
});

export const 默认站立髋高米 = 0.93;

export type 街车驾驶座 = Readonly<{ x: number; z: number; pelvisY: number }>;

export const 街车驾驶座表: Readonly<Record<string, 街车驾驶座>> = Object.freeze({
  sedan: Object.freeze({ x: 0.36, z: -0.52, pelvisY: 0.50 }),
  suv: Object.freeze({ x: 0.36, z: -0.55, pelvisY: 0.55 }),
  taxi: Object.freeze({ x: 0.36, z: -0.50, pelvisY: 0.50 }),
  pickup: Object.freeze({ x: 0.36, z: -0.06, pelvisY: 0.55 }),
  van: Object.freeze({ x: 0, z: 0.62, pelvisY: 0.55 }),
  minivan: Object.freeze({ x: 0.36, z: 0.14, pelvisY: 0.50 })
});

export const 默认驾驶座: 街车驾驶座 = 街车驾驶座表.sedan;

export function 取街车驾驶座(车型: unknown): 街车驾驶座 {
  return typeof 车型 === 'string' && Object.hasOwn(街车驾驶座表, 车型) ? 街车驾驶座表[车型] : 默认驾驶座;
}

export const 车种座位数: Readonly<Record<string, number>> = Object.freeze({
  轿车: 4,
  跑车: 4,
  卡车: 4,
  巴士: 4,
  摩托: 1,
  自行车: 1,
  快艇: 2,
  直升机: 2,
  飞机: 2
});

export const 车型座位数: Readonly<Record<string, number>> = Object.freeze({
  taxi: 4,
  sedan: 4,
  suv: 4,
  police: 4,
  coupe: 4,
  race: 4,
  pickup: 4,
  van: 4,
  minivan: 4,
  bus: 4,
  bicycle: 1,
  boat: 2,
  helicopter: 2,
  plane: 2
});

export const 默认载具座位数 = 4;

export function 取载具座位数(型号: unknown): number {
  if (typeof 型号 !== 'string') return 默认载具座位数;
  return 车型座位数[型号] ?? 车种座位数[型号] ?? 默认载具座位数;
}

export function 取座位锚点(锚点: 载具锚点, 座位: unknown): 座位锚点 {
  return 锚点.座位表[规范化座位(座位)];
}

export function 座位高度偏移米(锚点: 载具锚点, 站立髋高米?: number, 座位: unknown = 'driver'): number {
  const 髋 = Number.isFinite(站立髋高米) && (站立髋高米 as number) > 0 ? (站立髋高米 as number) : 默认站立髋高米;
  return 取座位锚点(锚点, 座位).骨盆高米 - 髋;
}

export function 门外净距米(锚点: 载具锚点, 人物半宽米 = 0.23, 余量米 = 0.1): number {
  return 锚点.车体半宽米 + 人物半宽米 + 余量米;
}
