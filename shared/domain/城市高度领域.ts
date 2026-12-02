export type 城市高度网格 = {
  格大小: number;
  最小x: number;
  最小z: number;
  列: number;
  行: number;
  高度单位: number;
  高度: Uint16Array;
};

export const 城市高度标记 = 0x31485947;
export const 城市高度单位 = 0.5;
export const 城市高度头部字节 = 24;

function 读变长(数据: Uint8Array, 起点: number): { 值: number; 下一: number } {
  let 值 = 0;
  let 移 = 0;
  let 游标 = 起点;
  while (游标 < 数据.length) {
    const 字节 = 数据[游标++];
    值 |= (字节 & 127) << 移;
    移 += 7;
    if (!(字节 & 128)) return { 值, 下一: 游标 };
  }
  throw new Error('城市高度数据被截断');
}

export function 解码城市高度(数据: Uint8Array, 高度单位 = 城市高度单位): 城市高度网格 {
  if (数据.length < 城市高度头部字节) throw new Error('城市高度数据太短');
  const 头 = new DataView(数据.buffer, 数据.byteOffset, 数据.byteLength);
  if (头.getUint32(0, true) !== 城市高度标记) throw new Error('城市高度数据标记不匹配');
  const 列 = 头.getUint32(4, true);
  const 行 = 头.getUint32(8, true);
  const 格大小 = 头.getFloat32(12, true);
  if (!(列 > 0) || !(行 > 0) || !(格大小 > 0) || 列 * 行 > 4_000_000) throw new Error('城市高度数据头部非法');
  const 高度 = new Uint16Array(列 * 行);
  let 游标 = 城市高度头部字节;
  for (let j = 0; j < 行; j++) {
    let i = 0;
    while (i < 列) {
      const 空 = 读变长(数据, 游标);
      游标 = 空.下一;
      i += 空.值;
      if (i > 列) throw new Error('城市高度数据行列越界');
      const 实 = 读变长(数据, 游标);
      游标 = 实.下一;
      for (let k = 0; k < 实.值; k++) {
        const 项 = 读变长(数据, 游标);
        游标 = 项.下一;
        if (i >= 列) throw new Error('城市高度数据行列越界');
        高度[j * 列 + i] = 项.值;
        i++;
      }
    }
  }
  return { 格大小, 最小x: 头.getFloat32(16, true), 最小z: 头.getFloat32(20, true), 列, 行, 高度单位, 高度 };
}

export function 取格高度(网格: 城市高度网格, 列号: number, 行号: number): number {
  if (列号 < 0 || 列号 >= 网格.列 || 行号 < 0 || 行号 >= 网格.行) return 0;
  const 值 = 网格.高度[行号 * 网格.列 + 列号];
  return 值 === 0 ? 0 : 值 * 网格.高度单位;
}

export function 楼顶高度(网格: 城市高度网格, x: number, z: number, 半径 = 0): number {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
  const 半 = Math.max(0, Number.isFinite(半径) ? 半径 : 0);
  const 列号 = Math.floor((x - 网格.最小x) / 网格.格大小);
  const 行号 = Math.floor((z - 网格.最小z) / 网格.格大小);
  let 最高 = 0;
  for (let j = 行号 - 1; j <= 行号 + 1; j++) {
    for (let i = 列号 - 1; i <= 列号 + 1; i++) {
      const 值 = 取格高度(网格, i, j);
      if (值 === 0 || 值 <= 最高) continue;
      const 左 = 网格.最小x + i * 网格.格大小;
      const 上 = 网格.最小z + j * 网格.格大小;
      const dx = Math.max(左 - x, 0, x - (左 + 网格.格大小));
      const dz = Math.max(上 - z, 0, z - (上 + 网格.格大小));
      if (Math.hypot(dx, dz) > 半) continue;
      最高 = 值;
    }
  }
  return 最高;
}

export function 网格统计(网格: 城市高度网格): { 非空格: number; 最高米: number } {
  let 非空格 = 0;
  let 最高 = 0;
  for (const 值 of 网格.高度) {
    if (值 === 0) continue;
    非空格++;
    if (值 > 最高) 最高 = 值;
  }
  return { 非空格, 最高米: 最高 * 网格.高度单位 };
}
