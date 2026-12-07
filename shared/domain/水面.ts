import { 画质档序, type 画质档位 as 档位类型 } from './画质档.js';

export const 重力加速度 = 9.80665;
export const 圆周率 = Math.PI * 2;

export type 波浪参数 = {
  方向度: number;
  波长米: number;
  振幅米: number;
  陡度: number;
  相位: number;
};

export const 水面波表: readonly 波浪参数[] = Object.freeze([
  Object.freeze({ 方向度: 28, 波长米: 96, 振幅米: 0.34, 陡度: 0.72, 相位: 0.0 }),
  Object.freeze({ 方向度: 74, 波长米: 57, 振幅米: 0.19, 陡度: 0.6, 相位: 1.7 }),
  Object.freeze({ 方向度: 118, 波长米: 31, 振幅米: 0.09, 陡度: 0.52, 相位: 4.1 }),
  Object.freeze({ 方向度: 196, 波长米: 18, 振幅米: 0.045, 陡度: 0.42, 相位: 2.6 }),
  Object.freeze({ 方向度: 252, 波长米: 9.7, 振幅米: 0.02, 陡度: 0.34, 相位: 5.3 })
]);

export const 水面常量 = Object.freeze({
  海面基准高度: -2.2,
  最大水深米: 64,
  近岸坡度: 0.13,
  浅水衰减深度米: 9,
  浅水色: 0x2fa8a2,
  深水色: 0x062a4a,
  浪尖散光色: 0x9ff2e2,
  泡沫色: 0xf2fbff,
  菲涅尔反射率: 0.02,
  泡沫波高阈值米: 0.18,
  泡沫浅水深度米: 5.5,
  泡沫消退秒: 3.2,
  潮位振幅米: 0.32,
  潮位周期秒: 28800,
  湿沙带宽米: 2.2,
  浪线带基准宽米: 1.4,
  沙滩岸顶高米: 0.28,
  沙滩坡度: 0.15,
  沙滩最低米: -12,
  干沙色: 0xd9c39a,
  湿沙色: 0x9c8763,
  水下沙色: 0x6d7a6a,
  最远浪高米: 0.69,
  尾迹最快米每秒: 26,
  尾迹基础宽米: 2.4,
  尾迹最长米: 34,
  涟漪雨量增益: 1.6,
  水花最大强度: 1
});

export type 浅水采样 = {
  位移x: number;
  位移y: number;
  位移z: number;
  法线x: number;
  法线y: number;
  法线z: number;
  高度: number;
};

export function 取波数(波长米: number): number {
  const 波长 = Number.isFinite(波长米) && 波长米 > 0 ? 波长米 : 1;
  return 圆周率 / 波长;
}

export function 取波角频率(波长米: number): number {
  return Math.sqrt(重力加速度 * 取波数(波长米));
}

export function 取波速(波长米: number): number {
  return 取波角频率(波长米) / 取波数(波长米);
}

export function 取波浪总振幅(层数?: number): number {
  const 层 = Number.isFinite(层数) ? Math.max(1, Math.min(水面波表.length, Math.floor(层数 as number))) : 水面波表.length;
  let 合计 = 0;
  for (let 索引 = 0; 索引 < 层; 索引++) 合计 += 水面波表[索引].振幅米;
  return 合计;
}

export function 取浅水衰减(水深米: number): number {
  if (!Number.isFinite(水深米)) return 0;
  const 比例 = Math.max(0, Math.min(1, 水深米 / 水面常量.浅水衰减深度米));
  return 比例 * 比例 * (3 - 2 * 比例);
}

export function 由离岸距离取水深(离岸距离米: number): number {
  if (!Number.isFinite(离岸距离米) || 离岸距离米 <= 0) return 0;
  return Math.min(水面常量.最大水深米, 离岸距离米 * 水面常量.近岸坡度);
}

export function 取波相位(波: 波浪参数, x: number, z: number, 时: number): number {
  const 弧度 = (波.方向度 * Math.PI) / 180;
  const 波数 = 取波数(波.波长米);
  return 波数 * (Math.cos(弧度) * x + Math.sin(弧度) * z) - 取波角频率(波.波长米) * 时 + 波.相位;
}

export function 取波浪采样(x: number, z: number, 时: number, 浅水系数 = 1): 浅水采样 {
  const 系数 = Number.isFinite(浅水系数) ? Math.max(0, Math.min(1, 浅水系数)) : 0;
  const 位置X = Number.isFinite(x) ? x : 0;
  const 位置Z = Number.isFinite(z) ? z : 0;
  const 时间 = Number.isFinite(时) ? 时 : 0;
  let 位移x = 0;
  let 位移y = 0;
  let 位移z = 0;
  let 高度 = 0;
  let 导XX = 1;
  let 导XZ = 0;
  let 导YX = 0;
  let 导YZ = 0;
  let 导ZZ = 1;
  for (const 波 of 水面波表) {
    const 弧度 = (波.方向度 * Math.PI) / 180;
    const 余弦 = Math.cos(弧度);
    const 正弦 = Math.sin(弧度);
    const 波数 = 取波数(波.波长米);
    const 相位 = 取波相位(波, 位置X, 位置Z, 时间);
    const 振幅 = 波.振幅米 * 系数;
    const 余相 = Math.cos(相位);
    const 正相 = Math.sin(相位);
    位移x += 波.陡度 * 振幅 * 余弦 * 余相;
    位移z += 波.陡度 * 振幅 * 正弦 * 余相;
    位移y += 振幅 * 正相;
    高度 += 振幅 * 正相;
    const 陡乘 = 波.陡度 * 振幅 * 波数;
    导XX -= 陡乘 * 余弦 * 余弦 * 正相;
    导XZ -= 陡乘 * 余弦 * 正弦 * 正相;
    导YX += 振幅 * 波数 * 余弦 * 余相;
    导YZ += 振幅 * 波数 * 正弦 * 余相;
    导ZZ -= 陡乘 * 正弦 * 正弦 * 正相;
  }
  const 叉x = 导YZ * 导XZ - 导ZZ * 导YX;
  const 叉y = 导ZZ * 导XX - 导XZ * 导XZ;
  const 叉z = 导XZ * 导YX - 导YZ * 导XX;
  const 长度 = Math.sqrt(叉x * 叉x + 叉y * 叉y + 叉z * 叉z) || 1;
  return {
    位移x,
    位移y,
    位移z,
    法线x: 叉x / 长度,
    法线y: 叉y / 长度,
    法线z: 叉z / 长度,
    高度
  };
}

export function 取波浪法线(x: number, z: number, 时: number, 浅水系数 = 1): readonly [number, number, number] {
  const 采样 = 取波浪采样(x, z, 时, 浅水系数);
  return [采样.法线x, 采样.法线y, 采样.法线z];
}

const 取通道 = (色: number, 位移: number) => ((色 >> 位移) & 0xff) / 255;

export function 取水体颜色(深度米: number): readonly [number, number, number] {
  const 深度 = Number.isFinite(深度米) ? 深度米 : 0;
  const 比例 = Math.max(0, Math.min(1, 深度 / 水面常量.最大水深米));
  const 浅 = [取通道(水面常量.浅水色, 16), 取通道(水面常量.浅水色, 8), 取通道(水面常量.浅水色, 0)];
  const 深 = [取通道(水面常量.深水色, 16), 取通道(水面常量.深水色, 8), 取通道(水面常量.深水色, 0)];
  return [浅[0] + (深[0] - 浅[0]) * 比例, 浅[1] + (深[1] - 浅[1]) * 比例, 浅[2] + (深[2] - 浅[2]) * 比例];
}

export function 取菲涅尔(入射余弦: number): number {
  const 余弦 = Number.isFinite(入射余弦) ? Math.max(0, Math.min(1, 入射余弦)) : 0;
  const 反射率 = 水面常量.菲涅尔反射率;
  const 缺口 = 1 - 余弦;
  return 反射率 + (1 - 反射率) * 缺口 * 缺口 * 缺口 * 缺口 * 缺口;
}

export function 取次表面散射(波高米: number, 太阳高度余弦: number): number {
  const 波高 = Number.isFinite(波高米) ? 波高米 : 0;
  const 高度 = Number.isFinite(太阳高度余弦) ? Math.max(0, Math.min(1, 太阳高度余弦)) : 0;
  const 比例 = Math.max(0, Math.min(1, 波高 / 水面常量.最远浪高米));
  return 比例 * 比例 * (0.35 + 0.65 * 高度);
}

export function 取泡沫强度(波高米: number, 水深米: number, 噪声 = 0.5): number {
  const 波高 = Number.isFinite(波高米) ? 波高米 : 0;
  const 水深 = Number.isFinite(水深米) ? 水深米 : 0;
  const 抖动 = Number.isFinite(噪声) ? Math.max(0, Math.min(1, 噪声)) : 0.5;
  const 阈值 = 水面常量.泡沫波高阈值米;
  const 波高增益 = Math.max(0, Math.min(1, (波高 - 阈值) / (阈值 * 0.75)));
  const 浅水增益 = Math.max(0, Math.min(1, 1 - 水深 / 水面常量.泡沫浅水深度米));
  const 碎浪 = Math.max(0, Math.min(1, 波高增益 * 浅水增益 * 2.4));
  return Math.max(0, Math.min(1, 碎浪 * (0.55 + 0.45 * 抖动)));
}

export type 水面预算 = {
  每帧毫秒: number;
  顶点上限: number;
  纹理采样: number;
  绘制调用: number;
  尾迹数量: number;
  水花数量: number;
  雨涟漪层: number;
};

export type 水面档参数 = {
  档位: 档位类型;
  波浪层数: number;
  反射: '环境' | '屏幕空间';
  折射: boolean;
  泡沫: boolean;
  次表面: boolean;
  水下焦散: boolean;
  网格: { 角段: number; 径段: number; 内半径米: number; 外半径米: number };
  预算: 水面预算;
};

export const 水面画质表: Readonly<Record<档位类型, 水面档参数>> = Object.freeze({
  low: Object.freeze({
    档位: 'low',
    波浪层数: 3,
    反射: '环境',
    折射: false,
    泡沫: false,
    次表面: false,
    水下焦散: false,
    网格: Object.freeze({ 角段: 192, 径段: 80, 内半径米: 4, 外半径米: 32000 }),
    预算: Object.freeze({ 每帧毫秒: 0.35, 顶点上限: 40000, 纹理采样: 4, 绘制调用: 4, 尾迹数量: 16, 水花数量: 8, 雨涟漪层: 1 })
  }),
  medium: Object.freeze({
    档位: 'medium',
    波浪层数: 4,
    反射: '环境',
    折射: true,
    泡沫: true,
    次表面: true,
    水下焦散: false,
    网格: Object.freeze({ 角段: 288, 径段: 112, 内半径米: 3, 外半径米: 32000 }),
    预算: Object.freeze({ 每帧毫秒: 0.7, 顶点上限: 90000, 纹理采样: 8, 绘制调用: 5, 尾迹数量: 48, 水花数量: 24, 雨涟漪层: 2 })
  }),
  high: Object.freeze({
    档位: 'high',
    波浪层数: 5,
    反射: '屏幕空间',
    折射: true,
    泡沫: true,
    次表面: true,
    水下焦散: true,
    网格: Object.freeze({ 角段: 384, 径段: 160, 内半径米: 2, 外半径米: 32000 }),
    预算: Object.freeze({ 每帧毫秒: 1.2, 顶点上限: 160000, 纹理采样: 12, 绘制调用: 6, 尾迹数量: 96, 水花数量: 48, 雨涟漪层: 3 })
  })
});

export function 解析水面档位(值: unknown): 档位类型 {
  return 画质档序.includes(值 as 档位类型) ? (值 as 档位类型) : 'medium';
}

export function 取水面画质(档位: unknown): 水面档参数 {
  return 水面画质表[解析水面档位(档位)];
}

export function 取波浪层数(档位: unknown): number {
  return Math.min(水面波表.length, 取水面画质(档位).波浪层数);
}

export function 取水面网格顶点数(档位: unknown): number {
  const 网格 = 取水面画质(档位).网格;
  return 1 + 网格.角段 * (网格.径段 + 1);
}

export function 取尾迹强度(速度米每秒: number): number {
  const 速度 = Number.isFinite(速度米每秒) ? Math.max(0, 速度米每秒) : 0;
  const 比例 = Math.max(0, Math.min(1, 速度 / 水面常量.尾迹最快米每秒));
  return 比例 * 比例 * (3 - 2 * 比例);
}

export function 取尾迹长度(速度米每秒: number): number {
  return 水面常量.尾迹基础宽米 + 取尾迹强度(速度米每秒) * (水面常量.尾迹最长米 - 水面常量.尾迹基础宽米);
}

export function 取涟漪密度(雨量: number): number {
  const 雨 = Number.isFinite(雨量) ? Math.max(0, Math.min(1, 雨量)) : 0;
  return 雨 * 水面常量.涟漪雨量增益;
}

export function 取潮位(时秒: number): number {
  const 时间 = Number.isFinite(时秒) ? 时秒 : 0;
  return Math.sin((时间 / 水面常量.潮位周期秒) * Math.PI * 2) * 水面常量.潮位振幅米;
}

export function 取湿沙带宽度(潮位米: number): number {
  const 潮位 = Number.isFinite(潮位米) ? Math.max(-水面常量.潮位振幅米, Math.min(水面常量.潮位振幅米, 潮位米)) : 0;
  return 水面常量.湿沙带宽米 + ((潮位 + 水面常量.潮位振幅米) / 水面常量.沙滩坡度) * 0.5;
}

export function 取水线离岸距离(潮位米: number): number {
  const 潮位 = Number.isFinite(潮位米) ? 潮位米 : 0;
  return (水面常量.沙滩岸顶高米 - (水面常量.海面基准高度 + 潮位)) / 水面常量.沙滩坡度;
}

export function 取沙滩高度(离岸距离米: number): number {
  const 距离 = Number.isFinite(离岸距离米) ? Math.max(0, 离岸距离米) : 0;
  const 高度 = 水面常量.沙滩岸顶高米 - 水面常量.沙滩坡度 * 距离;
  return Math.max(水面常量.沙滩最低米, 高度);
}

export function 取沙滩颜色(离岸距离米: number, 潮位米: number): readonly [number, number, number] {
  const 距离 = Number.isFinite(离岸距离米) ? Math.max(0, 离岸距离米) : 0;
  const 潮位 = Number.isFinite(潮位米) ? 潮位米 : 0;
  const 水线 = 取水线离岸距离(潮位);
  const 湿界 = 水线 - 取湿沙带宽度(潮位);
  const 干 = [取通道(水面常量.干沙色, 16), 取通道(水面常量.干沙色, 8), 取通道(水面常量.干沙色, 0)];
  const 湿 = [取通道(水面常量.湿沙色, 16), 取通道(水面常量.湿沙色, 8), 取通道(水面常量.湿沙色, 0)];
  const 水下 = [取通道(水面常量.水下沙色, 16), 取通道(水面常量.水下沙色, 8), 取通道(水面常量.水下沙色, 0)];
  if (距离 <= 湿界) return [干[0], 干[1], 干[2]];
  if (距离 >= 水线) {
    const 衰减 = Math.max(0, Math.min(1, (距离 - 水线) / 18));
    return [湿[0] + (水下[0] - 湿[0]) * 衰减, 湿[1] + (水下[1] - 湿[1]) * 衰减, 湿[2] + (水下[2] - 湿[2]) * 衰减];
  }
  const 浸润 = (距离 - 湿界) / Math.max(0.001, 水线 - 湿界);
  return [干[0] + (湿[0] - 干[0]) * 浸润, 干[1] + (湿[1] - 干[1]) * 浸润, 干[2] + (湿[2] - 干[2]) * 浸润];
}

export function 取浪线高度(x: number, z: number, 时秒: number, 浅水系数 = 1): number {
  return 水面常量.海面基准高度 + 取潮位(时秒) + 取波浪采样(x, z, 时秒, 浅水系数).高度;
}

export type 水花记录 = {
  x: number;
  y: number;
  z: number;
  强度: number;
  年龄: number;
};

export class 水花池 {
  私有池: 水花记录[] = [];
  私有容量: number;
  私有游标 = 0;

  constructor(容量: number) {
    this.私有容量 = Math.max(1, Math.floor(Number.isFinite(容量) ? 容量 : 1));
  }

  get 容量(): number {
    return this.私有容量;
  }

  get 数量(): number {
    return this.私有池.length;
  }

  压入(记录: Omit<水花记录, '年龄'>): 水花记录 {
    const 强度 = Number.isFinite(记录.强度) ? Math.max(0, Math.min(水面常量.水花最大强度, 记录.强度)) : 0;
    const 新记录: 水花记录 = {
      x: Number.isFinite(记录.x) ? 记录.x : 0,
      y: Number.isFinite(记录.y) ? 记录.y : 水面常量.海面基准高度,
      z: Number.isFinite(记录.z) ? 记录.z : 0,
      强度,
      年龄: 0
    };
    if (this.私有池.length < this.私有容量) {
      this.私有池.push(新记录);
    } else {
      this.私有池[this.私有游标] = 新记录;
      this.私有游标 = (this.私有游标 + 1) % this.私有容量;
    }
    return 新记录;
  }

  推进(增量秒: number): void {
    const 增量 = Number.isFinite(增量秒) ? Math.max(0, 增量秒) : 0;
    this.私有池 = this.私有池.filter((记录) => 记录.年龄 + 增量 < 水面常量.泡沫消退秒);
    for (const 记录 of this.私有池) 记录.年龄 += 增量;
  }

  快照(): readonly 水花记录[] {
    return this.私有池;
  }

  清空(): void {
    this.私有池 = [];
    this.私有游标 = 0;
  }
}

export function 创建水花池(容量: number): 水花池 {
  return new 水花池(容量);
}
