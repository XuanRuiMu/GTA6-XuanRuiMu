import { 城市边界 } from '../../shared/domain/罪恶都市世界.js';

export type 地图视图 = { 中心X: number; 中心Z: number; 缩放: number };

export type 屏幕点 = { x: number; y: number };

export type 地图标记 = {
  类别: string;
  编号: string;
  名称键: string;
  颜色: string;
  x: number;
  z: number;
};

export type 地图数据 = {
  岸线: readonly (readonly number[])[];
  公园: readonly (readonly number[])[];
  街区: readonly (readonly number[])[];
  道路: readonly (readonly number[])[];
  标记: readonly 地图标记[];
  室内入口: readonly { 编号: string; 名称键: string; x: number; z: number }[];
  玩家: { x: number; z: number; 朝向: number } | null;
  航点: { x: number; z: number } | null;
  选中: string;
  显示标记: boolean;
};

export const 最小缩放 = 0.05;
export const 最大缩放 = 3.2;

export function 钳制缩放(缩放: unknown): number {
  const 数值 = Number(缩放);
  if (!Number.isFinite(数值)) return 0.25;
  return Math.min(最大缩放, Math.max(最小缩放, 数值));
}

export function 钳制视图(视图: 地图视图): 地图视图 {
  return {
    中心X: Math.min(城市边界.最大X, Math.max(城市边界.最小X, Number.isFinite(视图.中心X) ? 视图.中心X : 0)),
    中心Z: Math.min(城市边界.最大Z, Math.max(城市边界.最小Z, Number.isFinite(视图.中心Z) ? 视图.中心Z : 0)),
    缩放: 钳制缩放(视图.缩放)
  };
}

export function 世界转屏幕(视图: 地图视图, 宽: number, 高: number, x: number, z: number): 屏幕点 {
  const 缩放 = 钳制缩放(视图.缩放);
  return { x: 宽 / 2 + (x - 视图.中心X) * 缩放, y: 高 / 2 + (z - 视图.中心Z) * 缩放 };
}

export function 屏幕转世界(视图: 地图视图, 宽: number, 高: number, px: number, py: number): { x: number; z: number } {
  const 缩放 = 钳制缩放(视图.缩放);
  return { x: 视图.中心X + (px - 宽 / 2) / 缩放, z: 视图.中心Z + (py - 高 / 2) / 缩放 };
}

export function 拖动视图(视图: 地图视图, 位移X: number, 位移Y: number): 地图视图 {
  const 缩放 = 钳制缩放(视图.缩放);
  return 钳制视图({ 中心X: 视图.中心X - 位移X / 缩放, 中心Z: 视图.中心Z - 位移Y / 缩放, 缩放 });
}

export function 缩放视图(视图: 地图视图, 倍率: number, 锚点: 屏幕点 | null, 宽: number, 高: number): 地图视图 {
  const 目标缩放 = 钳制缩放(钳制缩放(视图.缩放) * (Number.isFinite(倍率) && 倍率 > 0 ? 倍率 : 1));
  if (!锚点) return 钳制视图({ ...视图, 缩放: 目标缩放 });
  const 锚点世界 = 屏幕转世界(视图, 宽, 高, 锚点.x, 锚点.y);
  return 钳制视图({
    中心X: 锚点世界.x - (锚点.x - 宽 / 2) / 目标缩放,
    中心Z: 锚点世界.z - (锚点.y - 高 / 2) / 目标缩放,
    缩放: 目标缩放
  });
}

export function 命中标记(标记列表: readonly 地图标记[], 视图: 地图视图, 宽: number, 高: number, 指针: 屏幕点, 半径 = 16): 地图标记 | null {
  let 最近: 地图标记 | null = null;
  let 最近距离 = 半径;
  for (const 标记 of 标记列表) {
    const 屏幕 = 世界转屏幕(视图, 宽, 高, 标记.x, 标记.z);
    if (屏幕.x < -半径 || 屏幕.y < -半径 || 屏幕.x > 宽 + 半径 || 屏幕.y > 高 + 半径) continue;
    const 距离 = Math.hypot(屏幕.x - 指针.x, 屏幕.y - 指针.y);
    if (距离 <= 最近距离) { 最近 = 标记; 最近距离 = 距离; }
  }
  return 最近;
}

export function 屏幕外标记数量(标记列表: readonly 地图标记[], 视图: 地图视图, 宽: number, 高: number): number {
  let 数量 = 0;
  for (const 标记 of 标记列表) {
    const 屏幕 = 世界转屏幕(视图, 宽, 高, 标记.x, 标记.z);
    if (屏幕.x < 0 || 屏幕.y < 0 || 屏幕.x > 宽 || 屏幕.y > 高) 数量 += 1;
  }
  return 数量;
}

export function 世界距离(甲: { x: number; z: number }, 乙: { x: number; z: number }): number {
  return Math.hypot(甲.x - 乙.x, 甲.z - 乙.z);
}

function 绘制折线(ctx: CanvasRenderingContext2D, 视图: 地图视图, 宽: number, 高: number, 点列: readonly number[], 闭合: boolean): void {
  if (点列.length < 4) return;
  ctx.beginPath();
  for (let 序 = 0; 序 + 1 < 点列.length; 序 += 2) {
    const 屏幕 = 世界转屏幕(视图, 宽, 高, 点列[序], 点列[序 + 1]);
    if (序 === 0) ctx.moveTo(屏幕.x, 屏幕.y);
    else ctx.lineTo(屏幕.x, 屏幕.y);
  }
  if (闭合) ctx.closePath();
}

function 绘制矩形(ctx: CanvasRenderingContext2D, 视图: 地图视图, 宽: number, 高: number, 点列: readonly number[]): void {
  if (点列.length < 8) return;
  const 屏幕 = 世界转屏幕(视图, 宽, 高, 点列[0], 点列[1]);
  let 最小X = 屏幕.x;
  let 最小Y = 屏幕.y;
  let 最大X = 屏幕.x;
  let 最大Y = 屏幕.y;
  for (let 序 = 2; 序 + 1 < 点列.length; 序 += 2) {
    const 点 = 世界转屏幕(视图, 宽, 高, 点列[序], 点列[序 + 1]);
    最小X = Math.min(最小X, 点.x);
    最小Y = Math.min(最小Y, 点.y);
    最大X = Math.max(最大X, 点.x);
    最大Y = Math.max(最大Y, 点.y);
  }
  if (最大X < 0 || 最大Y < 0 || 最小X > 宽 || 最小Y > 高) return;
  ctx.rect(最小X, 最小Y, Math.max(1, 最大X - 最小X), Math.max(1, 最大Y - 最小Y));
}

export function 绘制手机地图(ctx: CanvasRenderingContext2D, 宽: number, 高: number, 视图: 地图视图, 数据: 地图数据): void {
  ctx.clearRect(0, 0, 宽, 高);
  ctx.fillStyle = '#08161f';
  ctx.fillRect(0, 0, 宽, 高);

  const 缩放 = 钳制缩放(视图.缩放);
  ctx.fillStyle = '#12222c';
  for (const 岸线 of 数据.岸线) {
    绘制折线(ctx, 视图, 宽, 高, 岸线, true);
    ctx.fill();
  }

  ctx.fillStyle = '#16302a';
  for (const 公园 of 数据.公园) {
    绘制折线(ctx, 视图, 宽, 高, 公园, true);
    ctx.fill();
  }

  if (缩放 >= 0.16) {
    ctx.fillStyle = '#1d2f3a';
    ctx.beginPath();
    for (const 街区 of 数据.街区) 绘制矩形(ctx, 视图, 宽, 高, 街区);
    ctx.fill();
  }

  if (缩放 >= 0.1) {
    ctx.strokeStyle = 'rgba(146, 214, 232, .34)';
    ctx.lineWidth = Math.min(3, Math.max(0.6, 缩放 * 2.2));
    for (const 道路 of 数据.道路) {
      绘制折线(ctx, 视图, 宽, 高, 道路, false);
      ctx.stroke();
    }
  }

  if (数据.显示标记) {
    for (const 入口 of 数据.室内入口) {
      const 屏幕 = 世界转屏幕(视图, 宽, 高, 入口.x, 入口.z);
      if (屏幕.x < -8 || 屏幕.y < -8 || 屏幕.x > 宽 + 8 || 屏幕.y > 高 + 8) continue;
      ctx.fillStyle = '#ffb45c';
      ctx.fillRect(屏幕.x - 3.5, 屏幕.y - 3.5, 7, 7);
      ctx.strokeStyle = 'rgba(6, 20, 28, .9)';
      ctx.lineWidth = 1;
      ctx.strokeRect(屏幕.x - 3.5, 屏幕.y - 3.5, 7, 7);
    }
    for (const 标记 of 数据.标记) {
      const 屏幕 = 世界转屏幕(视图, 宽, 高, 标记.x, 标记.z);
      if (屏幕.x < -10 || 屏幕.y < -10 || 屏幕.x > 宽 + 10 || 屏幕.y > 高 + 10) continue;
      const 选中 = 标记.编号 === 数据.选中;
      ctx.beginPath();
      ctx.arc(屏幕.x, 屏幕.y, 选中 ? 7 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = 标记.颜色;
      ctx.fill();
      if (选中) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  if (数据.航点) {
    const 屏幕 = 世界转屏幕(视图, 宽, 高, 数据.航点.x, 数据.航点.z);
    ctx.beginPath();
    ctx.moveTo(屏幕.x, 屏幕.y - 9);
    ctx.lineTo(屏幕.x + 7, 屏幕.y + 2);
    ctx.lineTo(屏幕.x, 屏幕.y + 8);
    ctx.lineTo(屏幕.x - 7, 屏幕.y + 2);
    ctx.closePath();
    ctx.fillStyle = '#ffd34e';
    ctx.fill();
    ctx.strokeStyle = '#0a1a22';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (数据.玩家) {
    const 屏幕 = 世界转屏幕(视图, 宽, 高, 数据.玩家.x, 数据.玩家.z);
    ctx.save();
    ctx.translate(屏幕.x, 屏幕.y);
    ctx.rotate((Number.isFinite(数据.玩家.朝向) ? 数据.玩家.朝向 : 0) * Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6.5, 7);
    ctx.lineTo(0, 3.4);
    ctx.lineTo(-6.5, 7);
    ctx.closePath();
    ctx.fillStyle = '#8fffd7';
    ctx.fill();
    ctx.strokeStyle = '#062028';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}
