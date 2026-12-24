import { 引导步骤列表 } from '../../设置数据.js';

export const 引导状态 = { 可见: false, 步骤: 0 };

const 订阅者 = new Set<() => void>();

export function 订阅引导状态(回调: () => void): () => void {
  订阅者.add(回调);
  return () => { 订阅者.delete(回调); };
}

function 通知(): void {
  for (const 回调 of 订阅者) 回调();
}

type 引导动作 = {
  下一步: () => void;
  关闭: () => void;
};

let 已注册动作: 引导动作 | null = null;

export function 显示引导状态(): void {
  引导状态.可见 = true;
  通知();
}

export function 隐藏引导状态(): void {
  引导状态.可见 = false;
  通知();
}

export function 设置引导步骤(步骤: number): void {
  引导状态.步骤 = 步骤;
  通知();
}

export function 注册引导动作(动作: 引导动作 | null): void {
  已注册动作 = 动作;
}

export function 执行引导下一步(): void {
  if (已注册动作) {
    已注册动作.下一步();
    return;
  }
  if (引导状态.步骤 < 引导步骤列表.length - 1) {
    引导状态.步骤 += 1;
    通知();
    return;
  }
  引导状态.可见 = false;
  通知();
}

export function 执行引导关闭(): void {
  if (已注册动作) {
    已注册动作.关闭();
    return;
  }
  引导状态.可见 = false;
  通知();
}
