export const 材质节点字段 = [
  'outputNode',
  'fragmentNode',
  'vertexNode',
  'colorNode',
  'emissiveNode',
  'alphaNode',
  'opacityNode',
  'roughnessNode',
  'metalnessNode',
  'normalNode',
  'positionNode',
  'translucencyNode'
] as const;

export function 是节点值(值: unknown): boolean {
  return Boolean(值 && typeof 值 === 'object' && (值 as { isNode?: boolean }).isNode === true);
}

export function 坏节点字段(材质: Record<string, unknown> | null | undefined, 字段: readonly string[] = 材质节点字段): string[] {
  if (!材质) return [];
  const 坏: string[] = [];
  for (const 键 of 字段) {
    const 值 = 材质[键];
    if (值 === undefined || 值 === null) continue;
    if (!是节点值(值)) 坏.push(键);
  }
  return 坏;
}

export function 品红色(像素 = 0.62): number {
  return 像素;
}

export interface 材质外观 {
  类型: string;
  颜色: string;
  顶点色?: boolean;
  实例色?: boolean;
  有色节点?: boolean;
  有贴图?: boolean;
  有法线贴图?: boolean;
  金属度?: number;
  透明?: boolean;
  自发光?: string;
}

export const 受光材质类型 = Object.freeze([
  'MeshStandardNodeMaterial',
  'MeshPhysicalNodeMaterial',
  'MeshLambertNodeMaterial',
  'MeshPhongNodeMaterial',
  'MeshStandardMaterial',
  'MeshPhysicalMaterial',
  'MeshLambertMaterial',
  'MeshPhongMaterial'
]);

export const 纯白十六进制 = '#ffffff';

export function 是受光材质(类型: string): boolean {
  return 受光材质类型.includes(类型);
}

export function 是基础材质(类型: string): boolean {
  return 类型 === 'MeshBasicNodeMaterial' || 类型 === 'MeshBasicMaterial';
}

export function 材质缺外观(材质: 材质外观): boolean {
  if (!是受光材质(材质.类型)) return false;
  if (材质.颜色.toLowerCase() !== 纯白十六进制) return false;
  if (材质.透明) return false;
  if ((材质.金属度 ?? 0) >= 0.9) return false;
  if (材质.自发光 && 材质.自发光.toLowerCase() !== '#000000') return false;
  return !材质.顶点色 && !材质.实例色 && !材质.有色节点 && !材质.有贴图 && !材质.有法线贴图;
}

export const 白模白名单: Readonly<Record<string, string>> = Object.freeze({
  '22_Lips_1_30_30': '主角模型 GLB 自带的独立唇部网格材质，白色底、无贴图无节点，面积仅覆盖嘴唇，用户已列为已知项，不做替换'
});

export function 白模放行(材质名: string): string | null {
  return Object.prototype.hasOwnProperty.call(白模白名单, 材质名) ? 白模白名单[材质名] : null;
}

export function 审计受光材质(材质列表: readonly 材质外观[], 对象名?: (索引: number) => string): string[] {
  const 问题: string[] = [];
  材质列表.forEach((材质, 索引) => {
    if (!材质缺外观(材质)) return;
    const 名 = 对象名 ? 对象名(索引) : `材质${索引}`;
    问题.push(`${名}｜${材质.类型}｜${材质.颜色}`);
  });
  return 问题;
}

export interface 画面区域 {
  左: number;
  右: number;
  上: number;
  下: number;
}

export interface 画面细节指标 {
  局部标准差中位数: number;
  纹理能量: number;
  区域均值: number;
}

export const 画面细节下限 = Object.freeze({
  局部标准差中位数: 0.02,
  纹理能量: 0.06,
  投影像素占比: 0.1,
  局部窗口: 5,
  投影暗差: 0.01
});

export function 像素亮度(像素: ArrayLike<number>, 通道: number): Float32Array {
  const 数量 = Math.floor(像素.length / 通道);
  const 亮度 = new Float32Array(数量);
  for (let i = 0; i < 数量; i++) {
    const o = i * 通道;
    亮度[i] = (0.2126 * 像素[o] + 0.7152 * 像素[o + 1] + 0.0722 * 像素[o + 2]) / 255;
  }
  return 亮度;
}

export function 取画面窗口(宽: number, 高: number, 区域: 画面区域) {
  return {
    x0: Math.max(0, Math.min(宽 - 1, Math.round(区域.左 * 宽))),
    x1: Math.max(1, Math.min(宽, Math.round(区域.右 * 宽))),
    y0: Math.max(0, Math.min(高 - 1, Math.round(区域.上 * 高))),
    y1: Math.max(1, Math.min(高, Math.round(区域.下 * 高)))
  };
}

export function 画面细节指标(亮度: Float32Array, 宽: number, 高: number, 区域: 画面区域, 掩膜?: Uint8Array): 画面细节指标 {
  const { x0, x1, y0, y1 } = 取画面窗口(宽, 高, 区域);
  const 窗口 = 画面细节下限.局部窗口;
  const 半径 = (窗口 - 1) / 2;
  const 标准差表: number[] = [];
  let 高频 = 0;
  let 低频 = 0;
  let 计数 = 0;
  let 和 = 0;
  let 像素计数 = 0;
  const 采纳 = (x: number, y: number) => !掩膜 || 掩膜[y * 宽 + x] === 1;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!采纳(x, y)) continue;
      和 += 亮度[y * 宽 + x];
      像素计数++;
    }
  }
  const 均值 = 像素计数 > 0 ? 和 / 像素计数 : 0;
  for (let y = y0 + 半径; y < y1 - 半径; y++) {
    for (let x = x0 + 半径; x < x1 - 半径; x++) {
      if (!采纳(x, y)) continue;
      let 局和 = 0;
      let 局平方 = 0;
      let 局数 = 0;
      for (let dy = -半径; dy <= 半径; dy++) {
        for (let dx = -半径; dx <= 半径; dx++) {
          if (!采纳(x + dx, y + dy)) continue;
          const v = 亮度[(y + dy) * 宽 + (x + dx)];
          局和 += v;
          局平方 += v * v;
          局数++;
        }
      }
      if (局数 < 窗口 * 窗口 * 0.6) continue;
      const 局均 = 局和 / 局数;
      标准差表.push(Math.sqrt(Math.max(0, 局平方 / 局数 - 局均 * 局均)));
      let 邻和 = 0;
      let 邻数 = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!采纳(x + dx, y + dy)) continue;
          邻和 += 亮度[(y + dy) * 宽 + (x + dx)];
          邻数++;
        }
      }
      const 邻均 = 邻和 / 邻数;
      高频 += Math.abs(亮度[y * 宽 + x] - 邻均);
      低频 += 邻均;
      计数++;
    }
  }
  标准差表.sort((a, b) => a - b);
  return {
    局部标准差中位数: 标准差表.length ? 标准差表[Math.floor(标准差表.length / 2)] : 0,
    纹理能量: 计数 > 0 ? 高频 / Math.max(低频, 1e-6) : 0,
    区域均值: 均值
  };
}

export function 阴影覆盖占比(开: Float32Array, 关: Float32Array, 宽: number, 高: number, 区域: 画面区域, 掩膜?: Uint8Array): number {
  const { x0, x1, y0, y1 } = 取画面窗口(宽, 高, 区域);
  let 影 = 0;
  let 总 = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (掩膜 && 掩膜[y * 宽 + x] !== 1) continue;
      if (开[y * 宽 + x] - 关[y * 宽 + x] < -画面细节下限.投影暗差) 影++;
      总++;
    }
  }
  return 总 > 0 ? 影 / 总 : 0;
}

export function 画面细节达标(指标: 画面细节指标, 投影占比: number): string[] {
  const 未达: string[] = [];
  if (!(指标.局部标准差中位数 >= 画面细节下限.局部标准差中位数)) 未达.push('路面局部对比度');
  if (!(指标.纹理能量 >= 画面细节下限.纹理能量)) 未达.push('路面纹理能量');
  if (!(投影占比 >= 画面细节下限.投影像素占比)) 未达.push('路面投影像素占比');
  return 未达;
}
