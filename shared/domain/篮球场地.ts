export const 篮球场地 = { 中心X: 0, 中心Z: 250, 半径: 12 } as const;
export const 篮球投篮上限 = 5;
export interface 篮筐点位 { id: string; x: number; z: number }
export const 篮筐注册表: 篮筐点位[] = [{ id: '篮筐-01', x: 篮球场地.中心X, z: 篮球场地.中心Z }];
export const 篮筐总数 = 100;
export const 篮筐达标数 = 90;
export const 专注单次增益 = 2;
export const 专注值上限 = 100;
export const 专注增益窗口毫秒 = 30 * 60 * 1000;
export const 专注增益窗口上限 = 5;
export function 最近篮筐(x: number, z: number, 范围: number = 篮球场地.半径): 篮筐点位 | null {
  let 最近: 篮筐点位 | null = null;
  let 最近距离 = 范围;
  for (const 篮筐 of 篮筐注册表) {
    const 距离 = Math.hypot(篮筐.x - x, 篮筐.z - z);
    if (距离 <= 最近距离) {
      最近距离 = 距离;
      最近 = 篮筐;
    }
  }
  return 最近;
}
