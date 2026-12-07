export type 资产明细 = { cash?: unknown; bank?: unknown };

export type 资产快照 = { cash: number; bank: number };

export type 资产窗口 = { __leonidaSelfCash?: number; __leonidaSelfAssets?: 资产快照 };

const 取窗口 = (): 资产窗口 => globalThis as unknown as 资产窗口;

export function 解析资产明细(值: unknown): 资产明细 {
  return 值 !== null && typeof 值 === 'object' ? 值 as 资产明细 : {};
}

export function 读口袋现金(): number {
  return Math.max(0, Math.floor(Number(取窗口().__leonidaSelfCash) || 0));
}

export function 写口袋现金(值: number): void {
  const 现金 = Math.max(0, Math.floor(Number(值) || 0));
  const 银行 = Math.max(0, Math.floor(Number(取窗口().__leonidaSelfAssets?.bank) || 0));
  取窗口().__leonidaSelfCash = 现金;
  取窗口().__leonidaSelfAssets = { cash: 现金, bank: 银行 };
}
