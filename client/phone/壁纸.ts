import type { 壁纸编号, 手机色调 } from './壳逻辑.js';

type 色带 = readonly [number, number, number, string, string, number, number];
type 壁纸调色 = { 底: readonly [string, string, string]; 光斑: readonly (readonly [number, number, number, string])[]; 带?: readonly 色带[]; 阴影?: number; 浅版?: 壁纸调色 };

const 调色表: Record<壁纸编号, 壁纸调色> = {
  liquid: {
    底: ['#060c2a', '#0a1c52', '#02040e'],
    光斑: [[0.85, 0.12, 0.65, 'rgba(70,120,255,0.38)'], [0.05, 0.92, 0.75, 'rgba(20,184,166,0.28)']],
    带: [
      [0.66, 0.30, 0.15, '#1d4ed8', '#22d3ee', 0.85, 0.10],
      [0.82, 0.47, 0.13, '#4f46e5', '#a78bfa', 0.80, -0.08],
      [0.97, 0.64, 0.17, '#0369a1', '#38bdf8', 0.85, 0.12],
      [1.10, 0.83, 0.19, '#ea580c', '#fb7185', 0.78, -0.06]
    ],
    浅版: {
      阴影: 0.45,
      底: ['#dce9ff', '#c4d8ff', '#eef4ff'],
      光斑: [[0.85, 0.12, 0.65, 'rgba(255,255,255,0.55)'], [0.05, 0.92, 0.75, 'rgba(125,211,252,0.45)']],
      带: [
        [0.66, 0.30, 0.15, '#3b82f6', '#7dd3fc', 0.75, 0.10],
        [0.82, 0.47, 0.13, '#6366f1', '#c4b5fd', 0.70, -0.08],
        [0.97, 0.64, 0.17, '#0ea5e9', '#a5f3fc', 0.75, 0.12],
        [1.10, 0.83, 0.19, '#fb923c', '#fda4af', 0.72, -0.06]
      ]
    }
  },
  pearl: {
    底: ['#fff7fb', '#f6f1ff', '#fff6ec'],
    光斑: [[0.2, 0.15, 0.6, 'rgba(255,255,255,0.8)'], [0.9, 0.8, 0.6, 'rgba(254,215,170,0.5)']],
    带: [
      [0.70, 0.40, 0.15, '#fbcfe8', '#fde68a', 0.85, 0.08],
      [0.86, 0.55, 0.13, '#ddd6fe', '#bfdbfe', 0.85, -0.07],
      [1.00, 0.70, 0.16, '#fecaca', '#fed7aa', 0.85, 0.10],
      [1.12, 0.86, 0.18, '#e9d5ff', '#fbcfe8', 0.85, -0.05]
    ]
  },
  aurora: {
    底: ['#1a0033', '#140a3c', '#0d0d2b'],
    光斑: [[0.3, 0.2, 0.6, 'rgba(255,126,179,0.30)'], [0.7, 0.6, 0.6, 'rgba(120,115,245,0.35)']],
    带: [
      [0.64, 0.32, 0.15, '#ff7eb3', '#7873f5', 0.85, 0.10],
      [0.80, 0.50, 0.13, '#7873f5', '#4ac1ff', 0.80, -0.08],
      [0.96, 0.66, 0.16, '#4ac1ff', '#a5f3fc', 0.80, 0.12],
      [1.10, 0.84, 0.19, '#ff9a8b', '#ff6b9d', 0.78, -0.06]
    ],
    浅版: {
      阴影: 0.45,
      底: ['#fde7f3', '#e6e4ff', '#e0f4ff'],
      光斑: [[0.3, 0.2, 0.6, 'rgba(255,150,200,0.45)'], [0.7, 0.6, 0.6, 'rgba(150,145,255,0.4)']],
      带: [
        [0.64, 0.32, 0.15, '#ff9ec9', '#a9a4ff', 0.72, 0.10],
        [0.80, 0.50, 0.13, '#a9a4ff', '#7dd3fc', 0.68, -0.08],
        [0.96, 0.66, 0.16, '#7dd3fc', '#bae6fd', 0.68, 0.12],
        [1.10, 0.84, 0.19, '#ffb3a7', '#ff9ec9', 0.66, -0.06]
      ]
    }
  },
  ocean: {
    底: ['#0c4a6e', '#075985', '#082f49'],
    光斑: [[0.5, 0.3, 0.6, 'rgba(103,232,249,0.30)']],
    带: [
      [0.64, 0.32, 0.15, '#22d3ee', '#67e8f9', 0.80, 0.10],
      [0.80, 0.50, 0.13, '#0ea5e9', '#38bdf8', 0.80, -0.08],
      [0.96, 0.66, 0.16, '#155e75', '#22d3ee', 0.85, 0.12],
      [1.10, 0.84, 0.19, '#0369a1', '#7dd3fc', 0.80, -0.06]
    ],
    浅版: {
      阴影: 0.45,
      底: ['#dcf5ff', '#bae6fd', '#e0f2fe'],
      光斑: [[0.5, 0.3, 0.6, 'rgba(103,232,249,0.5)']],
      带: [
        [0.64, 0.32, 0.15, '#22d3ee', '#a5f3fc', 0.68, 0.10],
        [0.80, 0.50, 0.13, '#0ea5e9', '#7dd3fc', 0.68, -0.08],
        [0.96, 0.66, 0.16, '#0891b2', '#67e8f9', 0.70, 0.12],
        [1.10, 0.84, 0.19, '#0ea5e9', '#bae6fd', 0.68, -0.06]
      ]
    }
  },
  sunset: {
    底: ['#312e81', '#be185d', '#fb923c'],
    光斑: [[0.5, 0.95, 0.6, 'rgba(253,230,138,0.45)']],
    带: [
      [0.64, 0.32, 0.15, '#f97316', '#fde68a', 0.80, 0.10],
      [0.80, 0.50, 0.13, '#be185d', '#fb7185', 0.80, -0.08],
      [0.96, 0.66, 0.16, '#7c3aed', '#f472b6', 0.80, 0.12],
      [1.10, 0.84, 0.19, '#fb923c', '#fef3c7', 0.80, -0.06]
    ],
    浅版: {
      阴影: 0.45,
      底: ['#ffe4e6', '#fecdd3', '#ffedd5'],
      光斑: [[0.5, 0.95, 0.6, 'rgba(253,230,138,0.6)']],
      带: [
        [0.64, 0.32, 0.15, '#fb923c', '#fde68a', 0.68, 0.10],
        [0.80, 0.50, 0.13, '#f472b6', '#fda4af', 0.68, -0.08],
        [0.96, 0.66, 0.16, '#a78bfa', '#f9a8d4', 0.68, 0.12],
        [1.10, 0.84, 0.19, '#fb923c', '#fef3c7', 0.68, -0.06]
      ]
    }
  },
  forest: {
    底: ['#064e3b', '#14532d', '#052e16'],
    光斑: [[0.7, 0.3, 0.55, 'rgba(134,239,172,0.30)']],
    带: [
      [0.64, 0.32, 0.15, '#16a34a', '#86efac', 0.80, 0.10],
      [0.80, 0.50, 0.13, '#15803d', '#4ade80', 0.80, -0.08],
      [0.96, 0.66, 0.16, '#065f46', '#34d399', 0.85, 0.12],
      [1.10, 0.84, 0.19, '#365314', '#a3e635', 0.80, -0.06]
    ],
    浅版: {
      阴影: 0.45,
      底: ['#dcfce7', '#d1fae5', '#ecfccb'],
      光斑: [[0.7, 0.3, 0.55, 'rgba(134,239,172,0.5)']],
      带: [
        [0.64, 0.32, 0.15, '#4ade80', '#bbf7d0', 0.68, 0.10],
        [0.80, 0.50, 0.13, '#22c55e', '#86efac', 0.68, -0.08],
        [0.96, 0.66, 0.16, '#10b981', '#6ee7b7', 0.70, 0.12],
        [1.10, 0.84, 0.19, '#65a30d', '#bef264', 0.68, -0.06]
      ]
    }
  }
};

export function 取壁纸调色(编号: 壁纸编号, 色调: 手机色调): 壁纸调色 {
  const 基 = 调色表[编号] ?? 调色表.liquid;
  return 色调 === 'light' && 基.浅版 ? 基.浅版 : 基;
}

export function 壁纸亮底(编号: 壁纸编号, 色调: 手机色调): boolean {
  if (编号 === 'pearl') return true;
  const 基 = 调色表[编号] ?? 调色表.liquid;
  return 色调 === 'light' && Boolean(基.浅版);
}

function 画色带(上下文: CanvasRenderingContext2D, 宽: number, 高: number, 色带项: 色带, 画质: number, 阴影强度 = 1): void {
  const [左, 右, 厚, 色甲, 色乙, 透明, 弯] = 色带项;
  const 上边 = (t: number): [number, number] => [宽 * (-0.15 + 1.3 * t), 高 * (左 + (右 - 左) * t + 弯 * Math.sin(t * Math.PI))];
  const 下边 = (t: number): [number, number] => {
    const [px, py] = 上边(t);
    return [px, py + 高 * 厚 * (0.75 + 0.5 * Math.sin(t * Math.PI * 0.9 + 0.4))];
  };
  const 路径 = (): void => {
    上下文.beginPath();
    for (let i = 0; i <= 24; i++) {
      const [px, py] = 上边(i / 24);
      if (i) 上下文.lineTo(px, py); else 上下文.moveTo(px, py);
    }
    for (let i = 24; i >= 0; i--) {
      const [px, py] = 下边(i / 24);
      上下文.lineTo(px, py);
    }
    上下文.closePath();
  };
  const [, 甲] = 上边(0.5);
  const [, 乙] = 下边(0.5);
  const 渐变 = 上下文.createLinearGradient(0, 甲 - 高 * 0.05, 宽, 乙 + 高 * 0.08);
  渐变.addColorStop(0, 色甲);
  渐变.addColorStop(1, 色乙);
  上下文.save();
  上下文.globalAlpha = 透明;
  上下文.shadowColor = `rgba(0,0,0,${0.35 * 阴影强度})`;
  上下文.shadowBlur = 30 * 画质 * 阴影强度;
  上下文.shadowOffsetY = 10 * 画质 * 阴影强度;
  路径();
  上下文.fillStyle = 渐变;
  上下文.fill();
  上下文.restore();
  上下文.save();
  路径();
  上下文.clip();
  const 体积 = 上下文.createLinearGradient(0, 甲, 0, 乙 + 高 * 0.06);
  体积.addColorStop(0, 'rgba(255,255,255,0.18)');
  体积.addColorStop(0.45, 'rgba(255,255,255,0)');
  体积.addColorStop(1, `rgba(0,0,20,${0.28 * 阴影强度})`);
  上下文.fillStyle = 体积;
  上下文.fillRect(0, 0, 宽, 高);
  上下文.restore();
  const 描边 = (线宽: number, 颜色: string, 模糊: number): void => {
    上下文.save();
    上下文.filter = 模糊 ? `blur(${模糊}px)` : 'none';
    上下文.beginPath();
    for (let i = 0; i <= 24; i++) {
      const [px, py] = 上边(i / 24);
      if (i) 上下文.lineTo(px, py); else 上下文.moveTo(px, py);
    }
    上下文.strokeStyle = 颜色;
    上下文.lineWidth = 线宽;
    上下文.stroke();
    上下文.restore();
  };
  描边(10 * 画质, 'rgba(255,255,255,0.16)', 6 * 画质);
  描边(1.4 * 画质, 'rgba(255,255,255,0.65)', 0);
}

export function 绘制壁纸(画布: HTMLCanvasElement, 编号: 壁纸编号, 色调: 手机色调, 宽: number, 高: number, 像素比: number): boolean {
  if (!画布 || 宽 <= 0 || 高 <= 0) return false;
  let 上下文: CanvasRenderingContext2D | null = null;
  try { 上下文 = 画布.getContext('2d'); } catch { return false; }
  if (!上下文 || typeof 上下文.createLinearGradient !== 'function' || typeof 上下文.createRadialGradient !== 'function' || typeof 上下文.clip !== 'function') return false;
  const 画质 = Math.min(2, Math.max(1, 像素比 || 1));
  画布.width = Math.round(宽 * 画质);
  画布.height = Math.round(高 * 画质);
  const w = 画布.width;
  const h = 画布.height;
  const 调色 = 取壁纸调色(编号, 色调);
  const 底 = 上下文.createLinearGradient(0, 0, 0, h);
  底.addColorStop(0, 调色.底[0]);
  底.addColorStop(0.55, 调色.底[1]);
  底.addColorStop(1, 调色.底[2]);
  上下文.fillStyle = 底;
  上下文.fillRect(0, 0, w, h);
  for (const [gx, gy, gr, 色] of 调色.光斑) {
    const 光 = 上下文.createRadialGradient(w * gx, h * gy, 0, w * gx, h * gy, Math.max(w, h) * gr);
    光.addColorStop(0, 色);
    光.addColorStop(1, 'rgba(0,0,0,0)');
    上下文.fillStyle = 光;
    上下文.fillRect(0, 0, w, h);
  }
  (调色.带 || []).forEach((项, 序号) => 画色带(上下文 as CanvasRenderingContext2D, w, h, [0.74 + 序号 * 0.12, 0.57 + 序号 * 0.12, ...项.slice(2)] as unknown as 色带, 画质, 调色.阴影 ?? 1));
  return true;
}
