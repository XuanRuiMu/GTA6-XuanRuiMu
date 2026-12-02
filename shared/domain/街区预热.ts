export type 预热项 = {
  键: string;
  字节: number;
};

export function 规划预热批次(项表: readonly 预热项[], 单批字节: number, 总预算字节: number): 预热项[][] {
  const 批上限 = Math.max(1, 单批字节);
  const 预算 = Math.max(0, 总预算字节);
  const 批次: 预热项[][] = [];
  const 已见 = new Set<string>();
  let 当前批次: 预热项[] = [];
  let 当前字节 = 0;
  let 累计字节 = 0;
  for (const 项 of 项表) {
    if (已见.has(项.键)) continue;
    已见.add(项.键);
    const 字节 = Math.max(0, 项.字节);
    if (累计字节 + 字节 > 预算) continue;
    if (当前批次.length > 0 && 当前字节 + 字节 > 批上限) {
      批次.push(当前批次);
      当前批次 = [];
      当前字节 = 0;
    }
    当前批次.push({ 键: 项.键, 字节 });
    当前字节 += 字节;
    累计字节 += 字节;
  }
  if (当前批次.length > 0) 批次.push(当前批次);
  return 批次;
}

export function 预热总字节(批次表: readonly 预热项[][]): number {
  let 和 = 0;
  for (const 批次 of 批次表) for (const 项 of 批次) 和 += 项.字节;
  return 和;
}
