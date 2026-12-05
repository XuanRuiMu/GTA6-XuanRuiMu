export const 任务交互提示半径 = 5;

export type 平面位置 = { x?: unknown; z?: unknown } | null | undefined;

export function 在任务交互提示范围内(玩家: 平面位置, 目标: 平面位置, 半径 = 任务交互提示半径): boolean {
  const 玩家X = Number(玩家?.x);
  const 玩家Z = Number(玩家?.z);
  const 目标X = Number(目标?.x);
  const 目标Z = Number(目标?.z);
  if (!Number.isFinite(玩家X) || !Number.isFinite(玩家Z) || !Number.isFinite(目标X) || !Number.isFinite(目标Z)) return false;
  const 界限 = Number.isFinite(半径) ? Math.max(0, 半径) : 任务交互提示半径;
  return Math.hypot(玩家X - 目标X, 玩家Z - 目标Z) <= 界限;
}
