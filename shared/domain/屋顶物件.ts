export interface 屋顶广告块 {
  序号: number;
  横向中心: number;
  宽: number;
  高: number;
  底距: number;
  内缩: number;
}

export const 广告离顶高 = 0.12;
export const 广告内缩 = 0.72;
export const 广告最大高 = 10;
export const 广告最小高 = 4.5;
export const 广告最大宽 = 14;
export const 广告最小宽 = 6;
export const 水塔底偏移 = 0.075;

export function 规划屋顶广告块数(墙长: number, 屋顶y: number, 随机: number): 屋顶广告块[] {
  const 长 = Math.max(0, Number(墙长) || 0);
  const 顶 = Math.max(0, Number(屋顶y) || 0);
  if (长 < 8 || 顶 < 9) return [];
  const 高 = Math.min(广告最大高, Math.max(广告最小高, 顶 * 0.22));
  const 可用长 = 长 - 2;
  const 单块宽 = Math.min(广告最大宽, Math.max(广告最小宽, 可用长 * 0.55));
  const 块数 = Math.min(3, Math.max(1, Math.floor(可用长 / (单块宽 + 2))));
  const 随机值 = Number.isFinite(随机) ? 随机 : 0.5;
  const 结果: 屋顶广告块[] = [];
  for (let i = 0; i < 块数; i++) {
    if (i > 0 && 随机值 < 0.35) continue;
    const 宽 = Math.min(单块宽, 可用长 / 块数 - 1.2);
    if (宽 < 广告最小宽 * 0.6) continue;
    结果.push({
      序号: i,
      横向中心: (i + 0.5) / 块数,
      宽,
      高,
      底距: 广告离顶高,
      内缩: 广告内缩
    });
  }
  return 结果;
}

export function 水塔底部高度(水塔中心y: number): number {
  return 水塔中心y + 1.3 - 1.375;
}

export function 屋顶物件落地(物件底y: number, 屋顶y: number, 容差 = 0.3): boolean {
  if (!Number.isFinite(物件底y) || !Number.isFinite(屋顶y)) return false;
  return Math.abs(物件底y - 屋顶y) <= 容差;
}
