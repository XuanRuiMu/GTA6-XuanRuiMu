import { 死区映射 } from '../ui/手柄参数.js';

export const 摇杆死区最小 = 0;
export const 摇杆死区最大 = 0.3;
export const 摇杆满推阈值 = 0.98;

export function 夹死区(值) {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 0.15;
  return Math.max(摇杆死区最小, Math.min(摇杆死区最大, 数));
}

export function 摇杆向量(偏移x, 偏移y, 半径, 死区) {
  const x = Number(偏移x);
  const y = Number(偏移y);
  const 直径 = Number(半径);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { x: 0, y: 0, 幅度: 0 };
  const 可用半径 = Number.isFinite(直径) && 直径 > 1 ? 直径 : 44;
  const 距离 = Math.hypot(x, y);
  if (距离 === 0) return { x: 0, y: 0, 幅度: 0 };
  const 归一 = Math.min(1, 距离 / 可用半径);
  const 幅度 = 死区映射(归一, 夹死区(死区));
  if (幅度 === 0) return { x: 0, y: 0, 幅度: 0 };
  const 单位x = x / 距离;
  const 单位y = y / 距离;
  return { x: 单位x * 幅度, y: -单位y * 幅度, 幅度 };
}

export function 摇杆意图(向量) {
  const x = Number(向量?.x) || 0;
  const y = Number(向量?.y) || 0;
  return {
    前进: Math.max(0, y),
    后退: Math.max(0, -y),
    右移: Math.max(0, x),
    左移: Math.max(0, -x)
  };
}

export function 摇杆位置(偏移x, 偏移y, 半径, 死区) {
  const x = Number(偏移x);
  const y = Number(偏移y);
  const 可用半径 = Number(半径) > 1 ? Number(半径) : 44;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { x: 0, y: 0, 角度: 0, 幅度: 0 };
  const 距离 = Math.min(可用半径, Math.hypot(x, y));
  const 角度 = Math.atan2(x, -y);
  return { x: 距离 === 0 ? 0 : (x / Math.hypot(x, y)) * 距离, y: 距离 === 0 ? 0 : (y / Math.hypot(x, y)) * 距离, 角度, 幅度: 死区映射(Math.min(1, 距离 / 可用半径), 夹死区(死区)) };
}

export function 是满推(向量) {
  return (Number(向量?.幅度) || 0) >= 摇杆满推阈值;
}
