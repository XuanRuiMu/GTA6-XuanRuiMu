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

export const 岛屿树冠色调 = Object.freeze([0.33, 0.45, 0.24] as const);
export const 岛屿树冠下限 = 0.2;
export const 岛屿树冠上限 = 0.9;
export const 岛屿实例色下限 = 0.05;

export function 岛屿树冠颜色(明暗: number, 实例色: readonly [number, number, number]): [number, number, number] {
  const 夹 = (值: number) => Math.min(岛屿树冠上限, Math.max(岛屿树冠下限, 值));
  const 通道 = (i: number) => 夹((Number(明暗) || 0) * Math.max(岛屿实例色下限, Number(实例色[i]) || 0));
  return [通道(0), 通道(1), 通道(2)];
}
