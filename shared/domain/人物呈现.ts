export type 主角模型状态 = {
  网格数?: number;
  贴图数?: number;
  失败?: boolean;
};

export function 主角模型是否可用(状态: 主角模型状态 | null | undefined): boolean {
  if (!状态 || 状态.失败 === true) return false;
  const 网格数 = Number(状态.网格数);
  const 贴图数 = Number(状态.贴图数);
  return Number.isFinite(网格数) && 网格数 > 0 && Number.isFinite(贴图数) && 贴图数 > 0;
}
