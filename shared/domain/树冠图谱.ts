export function 格子边长(尺寸: number, 格数: number): number {
  return Math.floor(尺寸 / Math.max(1, 格数));
}

export function 取像素透明度(数据: ArrayLike<number>, 尺寸: number, x: number, y: number): number {
  const 列 = Math.max(0, Math.min(尺寸 - 1, Math.round(x)));
  const 行 = Math.max(0, Math.min(尺寸 - 1, Math.round(y)));
  return 数据[(行 * 尺寸 + 列) * 4 + 3];
}

export function 格子中心透明度(数据: ArrayLike<number>, 尺寸: number, 格数: number, 格: number): number {
  const 边长 = 格子边长(尺寸, 格数);
  const 列 = Math.floor((格 % 2) * 边长 + 边长 / 2);
  const 行 = Math.floor(Math.floor(格 / 2) * 边长 + 边长 / 2);
  return 取像素透明度(数据, 尺寸, 列, 行);
}

export function 格子覆盖率(数据: ArrayLike<number>, 尺寸: number, 格数: number, 格: number, 阈值 = 0): number {
  const 边长 = 格子边长(尺寸, 格数);
  const 列起 = Math.floor((格 % 2) * 边长);
  const 行起 = Math.floor(Math.floor(格 / 2) * 边长);
  let 有 = 0, 总 = 0;
  for (let y = 行起; y < 行起 + 边长; y++) {
    for (let x = 列起; x < 列起 + 边长; x++) {
      总++;
      if (取像素透明度(数据, 尺寸, x, y) > 阈值) 有++;
    }
  }
  return 总 ? 有 / 总 : 0;
}

export const 格子最低覆盖率 = 0.03;

export function 空格子列表(数据: ArrayLike<number>, 尺寸: number, 格数: number, 最低覆盖率 = 格子最低覆盖率): number[] {
  const 空: number[] = [];
  for (let 格 = 0; 格 < 格数 * 格数; 格++) {
    if (格子覆盖率(数据, 尺寸, 格数, 格) < 最低覆盖率) 空.push(格);
  }
  return 空;
}

export function 膨胀颜色(数据: ArrayLike<number> & { [键: number]: number }, 尺寸: number, 最大轮数 = 96): number {
  const 总 = 尺寸 * 尺寸;
  const 已填 = new Uint8Array(总);
  for (let i = 0; i < 总; i++) if (数据[i * 4 + 3] > 0) 已填[i] = 1;
  const 本轮 = Uint8Array.from(已填);
  let 轮 = 0;
  for (; 轮 < 最大轮数; 轮++) {
    let 变 = false;
    for (let y = 0; y < 尺寸; y++) {
      for (let x = 0; x < 尺寸; x++) {
        const i = y * 尺寸 + x;
        if (已填[i]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        if (x > 0 && 已填[i - 1]) { const j = (i - 1) * 4; r += 数据[j]; g += 数据[j + 1]; b += 数据[j + 2]; n++; }
        if (x < 尺寸 - 1 && 已填[i + 1]) { const j = (i + 1) * 4; r += 数据[j]; g += 数据[j + 1]; b += 数据[j + 2]; n++; }
        if (y > 0 && 已填[i - 尺寸]) { const j = (i - 尺寸) * 4; r += 数据[j]; g += 数据[j + 1]; b += 数据[j + 2]; n++; }
        if (y < 尺寸 - 1 && 已填[i + 尺寸]) { const j = (i + 尺寸) * 4; r += 数据[j]; g += 数据[j + 1]; b += 数据[j + 2]; n++; }
        if (!n) continue;
        const 位 = i * 4;
        数据[位] = Math.round(r / n);
        数据[位 + 1] = Math.round(g / n);
        数据[位 + 2] = Math.round(b / n);
        本轮[i] = 1;
        变 = true;
      }
    }
    if (!变) break;
    已填.set(本轮);
  }
  return 轮;
}

export function 透明像素平均色(数据: ArrayLike<number>, 尺寸: number): [number, number, number] {
  let r = 0, g = 0, b = 0, n = 0;
  const 总 = 尺寸 * 尺寸;
  for (let i = 0; i < 总; i++) {
    if (数据[i * 4 + 3] > 0) continue;
    r += 数据[i * 4];
    g += 数据[i * 4 + 1];
    b += 数据[i * 4 + 2];
    n++;
  }
  return n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : [0, 0, 0];
}

export const 图集暖色红阈值 = 140;
export const 图集暖色绿阈值 = 100;

export type 叶簇图集处理结果 = {
  像素: Uint8Array;
  膨胀轮数: number;
  空格子: number[];
  空均色: [number, number, number];
  覆盖率: number[];
  暖色告警: boolean;
};

export function 处理叶簇图集像素(像素: Uint8Array, 尺寸: number, 格数: number): 叶簇图集处理结果 {
  const 膨胀轮数 = 膨胀颜色(像素, 尺寸);
  const 空格子 = 空格子列表(像素, 尺寸, 格数);
  const 空均色 = 透明像素平均色(像素, 尺寸);
  const 覆盖率: number[] = [];
  for (let 格 = 0; 格 < 格数 * 格数; 格++) 覆盖率.push(+格子覆盖率(像素, 尺寸, 格数, 格).toFixed(4));
  return {
    像素,
    膨胀轮数,
    空格子,
    空均色,
    覆盖率,
    暖色告警: 空均色[0] > 图集暖色红阈值 && 空均色[1] > 图集暖色绿阈值
  };
}

export const 岛屿树冠色调 = Object.freeze([0.33, 0.45, 0.24] as const);export const 岛屿树冠增益 = 4.6;

export const 树冠基色 = Object.freeze([0.33, 0.45, 0.24] as const);
export const 树冠色相抬升 = 0.65;
export const 树冠色相跨度 = 0.35;
export const 树冠最低饱和度 = 0.25;
export const 树冠最低亮度 = 0.02;
export const 树冠最高亮度 = 0.55;
export const 树冠参考亮度 = 0.13;
export const 树冠亮度下限 = 0.85;
export const 树冠亮度上限 = 1.3;

const 抬正 = (值: number): number => (Number.isFinite(值) && 值 > 0 ? 值 : 0);

export function 树冠色相系数(实例色: ArrayLike<number>): [number, number, number] {
  const 原 = [抬正(实例色[0] ?? 0), 抬正(实例色[1] ?? 0), 抬正(实例色[2] ?? 0)];
  const 峰 = Math.max(原[0], 原[1], 原[2]);
  const 归一 = 峰 > 0 ? 原.map((值) => 值 / 峰) : [1, 1, 1];
  const 相 = 归一[1] >= 归一[0] && 归一[1] >= 归一[2] ? 归一 : [1, 1, 1];
  const 夹 = (值: number) => 值 * 树冠色相跨度 + 树冠色相抬升;
  return [夹(相[0]), 夹(相[1]), 夹(相[2])];
}

export function 树冠亮度系数(实例色: ArrayLike<number>): number {
  const 权 = [0.2126, 0.7152, 0.0722];
  let 亮 = 0;
  for (let 下标 = 0; 下标 < 3; 下标++) 亮 += 抬正(实例色[下标] ?? 0) * 权[下标];
  const 比 = 亮 / 树冠参考亮度;
  return Math.min(树冠亮度上限, Math.max(树冠亮度下限, Number.isFinite(比) ? 比 : 树冠亮度下限));
}

export function 树冠叶片基色(实例色: ArrayLike<number>, 叶面: ArrayLike<number>): [number, number, number] {
  const 系数 = 树冠色相系数(实例色);
  const 亮 = 树冠亮度系数(实例色);
  const 取叶 = (下标: number) => Math.min(1, Math.max(0, Number.isFinite(叶面[下标]) ? 叶面[下标] : 0));
  return [
    取叶(0) * 树冠基色[0] * 系数[0] * 亮,
    取叶(1) * 树冠基色[1] * 系数[1] * 亮,
    取叶(2) * 树冠基色[2] * 系数[2] * 亮
  ];
}

export function 树冠基色合规(色: ArrayLike<number>): boolean {
  const 值 = [色[0], 色[1], 色[2]];
  if (!值.every((通道) => Number.isFinite(通道) && 通道 >= 0)) return false;
  const [红, 绿, 蓝] = 值;
  if (!(绿 > 红) || !(绿 > 蓝)) return false;
  const 峰 = Math.max(红, 绿, 蓝);
  const 谷 = Math.min(红, 绿, 蓝);
  const 亮 = (红 + 绿 + 蓝) / 3;
  if (峰 <= 0) return false;
  if ((峰 - 谷) / 峰 < 树冠最低饱和度) return false;
  return 亮 >= 树冠最低亮度 && 亮 <= 树冠最高亮度;
}

export function 岛屿树冠色相(): [number, number, number] {
  const 基 = 岛屿树冠色调[1];
  return [岛屿树冠色调[0] / 基, 1, 岛屿树冠色调[2] / 基];
}

export function 岛屿树冠颜色(明暗: number): [number, number, number] {
  const 亮 = Math.min(1.2, Math.max(0, Number.isFinite(明暗) ? 明暗 : 0));
  const 相 = 岛屿树冠色相();
  return [相[0] * 岛屿树冠增益 * 亮, 相[1] * 岛屿树冠增益 * 亮, 相[2] * 岛屿树冠增益 * 亮];
}
