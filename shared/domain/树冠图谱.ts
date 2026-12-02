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

export function 空格子列表(数据: ArrayLike<number>, 尺寸: number, 格数: number): number[] {
  const 空: number[] = [];
  for (let 格 = 0; 格 < 格数 * 格数; 格++) {
    if (格子中心透明度(数据, 尺寸, 格数, 格) <= 0) 空.push(格);
  }
  return 空;
}
