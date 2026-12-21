import { 写本地, 记录静默异常 } from '../../shared/domain/静默异常.js';
export type 手柄参数 = {
  摇杆死区: number;
  扳机死区: number;
  视角灵敏度: number;
  瞄准灵敏度: number;
  响应指数: number;
};

export const 手柄参数存储键 = 'leonida.gamepad.tuning';

export const 默认手柄参数: 手柄参数 = Object.freeze({
  摇杆死区: 0.16,
  扳机死区: 0.12,
  视角灵敏度: 1,
  瞄准灵敏度: 0.45,
  响应指数: 1.8
});

export const 手柄参数范围 = Object.freeze({
  摇杆死区: { 最小: 0.02, 最大: 0.4, 步长: 0.01 },
  扳机死区: { 最小: 0.02, 最大: 0.4, 步长: 0.01 },
  视角灵敏度: { 最小: 0.2, 最大: 3, 步长: 0.05 },
  瞄准灵敏度: { 最小: 0.1, 最大: 2, 步长: 0.05 },
  响应指数: { 最小: 1, 最大: 3, 步长: 0.1 }
});

function 夹(值: unknown, 键: keyof 手柄参数): number {
  const 范围 = 手柄参数范围[键];
  if (值 === null || 值 === undefined || 值 === '') return 默认手柄参数[键];
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 默认手柄参数[键];
  return Math.max(范围.最小, Math.min(范围.最大, 数));
}

export function 归一化手柄参数(原: unknown): 手柄参数 {
  const 源 = (原 && typeof 原 === 'object' ? 原 : {}) as Partial<Record<keyof 手柄参数, unknown>>;
  return {
    摇杆死区: 夹(源.摇杆死区, '摇杆死区'),
    扳机死区: 夹(源.扳机死区, '扳机死区'),
    视角灵敏度: 夹(源.视角灵敏度, '视角灵敏度'),
    瞄准灵敏度: 夹(源.瞄准灵敏度, '瞄准灵敏度'),
    响应指数: 夹(源.响应指数, '响应指数')
  };
}

export function 读取手柄参数(存储?: { 读取(键: string): string | null } | null): 手柄参数 {
  try {
    const 文本 = 存储 ? 存储.读取(手柄参数存储键) : globalThis.localStorage?.getItem(手柄参数存储键) ?? null;
    if (!文本) return { ...默认手柄参数 };
    return 归一化手柄参数(JSON.parse(文本));
  } catch {
    return { ...默认手柄参数 };
  }
}

export function 保存手柄参数(参数: unknown, 存储?: { 保存(键: string, 值: string): void } | null): void {
  try {
    const 文本 = JSON.stringify(归一化手柄参数(参数));
    if (存储) 存储.保存(手柄参数存储键, 文本);
    else 写本地(手柄参数存储键, 文本);
  } catch (错误) {
    记录静默异常('手柄', '参数保存失败', 错误);
  }
}

export function 死区映射(值: unknown, 死区: number): number {
  const 原 = Number(值);
  if (!Number.isFinite(原)) return 0;
  const 夹后 = Math.max(-1, Math.min(1, 原));
  const 强度 = Math.abs(夹后);
  const 门限 = Math.max(0, Math.min(0.95, Number(死区) || 0));
  if (强度 <= 门限) return 0;
  return Math.sign(夹后) * (强度 - 门限) / (1 - 门限);
}

export function 响应曲线(值: unknown, 指数: number): number {
  const 原 = Number(值);
  if (!Number.isFinite(原)) return 0;
  const 幂 = Math.max(1, Math.min(3, Number(指数) || 1));
  return Math.sign(原) * Math.pow(Math.abs(Math.min(1, Math.abs(原))), 幂);
}

export function 扳机值(值: unknown, 死区: number): number {
  const 原 = Number(值);
  if (!Number.isFinite(原)) return 0;
  return Math.max(0, 死区映射(Math.max(0, Math.min(1, 原)), 死区));
}

export function 摇杆向量(x: unknown, y: unknown, 参数: 手柄参数): { x: number; y: number; 幅度: number } {
  const 死区 = 参数.摇杆死区;
  const 半径 = Math.hypot(Number(x) || 0, Number(y) || 0);
  if (半径 <= 死区 || 半径 === 0) return { x: 0, y: 0, 幅度: 0 };
  const 单位x = (Number(x) || 0) / 半径;
  const 单位y = (Number(y) || 0) / 半径;
  const 幅度 = 响应曲线(死区映射(半径, 死区), 参数.响应指数);
  return { x: 单位x * 幅度, y: 单位y * 幅度, 幅度 };
}

export function 视角灵敏度(参数: 手柄参数, 瞄准中: boolean): number {
  return 瞄准中 ? 参数.瞄准灵敏度 : 参数.视角灵敏度;
}

export function 视角增量(x: unknown, y: unknown, 参数: 手柄参数, 瞄准中: boolean): { x: number; y: number } {
  const 向量 = 摇杆向量(x, y, 参数);
  const 倍率 = 视角灵敏度(参数, 瞄准中);
  return { x: 向量.x * 倍率, y: 向量.y * 倍率 };
}
