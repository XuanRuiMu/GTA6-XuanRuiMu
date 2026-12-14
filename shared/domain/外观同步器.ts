import { 是主角代号, type 主角代号 } from './主角切换领域.js';

export type 外观同步依赖 = Readonly<{
  派发: (类型: 主角代号) => void;
  确认帧数?: number;
  重试间隔毫秒?: number;
  重试上限?: number;
}>;

export type 外观同步器 = Readonly<{
  收到权威(类型: unknown, 现在: number): boolean;
  收到已应用(类型: unknown, 成功?: boolean): void;
  立即(类型: unknown, 现在: number): boolean;
  重试(现在: number): boolean;
  目标(): 主角代号 | null;
  已应用(): 主角代号 | null;
}>;

export function 创建外观同步器(依赖: 外观同步依赖): 外观同步器 {
  const 确认帧数 = Math.max(1, Math.round(依赖.确认帧数 ?? 2));
  const 重试间隔 = Math.max(0, 依赖.重试间隔毫秒 ?? 800);
  const 重试上限 = Math.max(1, Math.round(依赖.重试上限 ?? 8));
  let 目标: 主角代号 | null = null;
  let 已应用: 主角代号 | null = null;
  let 候选: 主角代号 | null = null;
  let 次数 = 0;
  let 已试 = 0;
  let 上次派发 = Number.NEGATIVE_INFINITY;
  const 派发若需 = (现在: number): boolean => {
    if (!目标 || 目标 === 已应用 || 已试 >= 重试上限) return false;
    if (现在 - 上次派发 < 重试间隔) return false;
    上次派发 = 现在;
    已试 += 1;
    依赖.派发(目标);
    return true;
  };
  return Object.freeze({
    收到权威(类型: unknown, 现在: number): boolean {
      if (!是主角代号(类型)) return false;
      if (候选 === 类型) 次数 += 1;
      else {
        候选 = 类型;
        次数 = 1;
      }
      if (次数 < 确认帧数) return false;
      if (目标 !== 类型) {
        目标 = 类型;
        已试 = 0;
        上次派发 = Number.NEGATIVE_INFINITY;
      }
      return 派发若需(现在);
    },
    收到已应用(类型: unknown, 成功 = true): void {
      if (!是主角代号(类型)) return;
      if (成功 === false) return;
      已应用 = 类型;
      if (目标 === 类型) 已试 = 0;
    },
    立即(类型: unknown, 现在: number): boolean {
      if (!是主角代号(类型)) return false;
      目标 = 类型;
      候选 = 类型;
      次数 = 0;
      已试 = 1;
      上次派发 = 现在;
      依赖.派发(类型);
      return true;
    },
    重试(现在: number): boolean {
      return 派发若需(现在);
    },
    目标: () => 目标,
    已应用: () => 已应用
  });
}
