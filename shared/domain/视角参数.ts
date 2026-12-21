export const 视角俯仰下限 = -1.2;
export const 视角俯仰上限 = 1.2;
export const 视角指针灵敏度 = 0.0035;
export const 视角默认俯仰 = 0.09;
export const 视角键位偏航速率 = 1.9;
export const 视角注视前瞻 = 5.2;
export const 视角速度前瞻 = 0.22;
export const 视角转弯前瞻 = 0.75;
export const 视角前瞻上限 = 12;

export type 镜头设置 = Readonly<{
  相机高度: number;
  跟随延迟: number;
  跟随速度: number;
  抖动倍率: number;
}>;

export type 镜头设置项 = keyof 镜头设置;

export type 镜头设置范围项 = Readonly<{ 最小: number; 最大: number; 步长: number }>;

export const 镜头设置默认: 镜头设置 = Object.freeze({
  相机高度: 1,
  跟随延迟: 0.04,
  跟随速度: 1,
  抖动倍率: 1
});

export const 镜头设置范围: Readonly<Record<镜头设置项, 镜头设置范围项>> = Object.freeze({
  相机高度: Object.freeze({ 最小: 0.6, 最大: 1.6, 步长: 0.05 }),
  跟随延迟: Object.freeze({ 最小: 0, 最大: 0.25, 步长: 0.01 }),
  跟随速度: Object.freeze({ 最小: 0.5, 最大: 2, 步长: 0.05 }),
  抖动倍率: Object.freeze({ 最小: 0, 最大: 2, 步长: 0.05 })
});

export const 镜头设置项清单: readonly 镜头设置项[] = Object.freeze([
  '相机高度', '跟随延迟', '跟随速度', '抖动倍率'
] as const);

export function 夹镜头设置值(键: 镜头设置项, 值: number): number {
  const 范围 = 镜头设置范围[键] ?? 镜头设置范围.相机高度;
  const 回退 = 镜头设置默认[键] ?? 范围.最小;
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 回退;
  return Math.max(范围.最小, Math.min(范围.最大, 数));
}

export function 归一化镜头设置(源?: Partial<镜头设置> | null): 镜头设置 {
  const 表 = 源 && typeof 源 === 'object' ? 源 : {};
  return Object.freeze({
    相机高度: 夹镜头设置值('相机高度', 表.相机高度 ?? 镜头设置默认.相机高度),
    跟随延迟: 夹镜头设置值('跟随延迟', 表.跟随延迟 ?? 镜头设置默认.跟随延迟),
    跟随速度: 夹镜头设置值('跟随速度', 表.跟随速度 ?? 镜头设置默认.跟随速度),
    抖动倍率: 夹镜头设置值('抖动倍率', 表.抖动倍率 ?? 镜头设置默认.抖动倍率)
  });
}

export const 视角回中默认: Readonly<{
  启用: boolean;
  静止起算秒: number;
  过渡秒: number;
  回中速率: number;
  俯仰目标: number;
  偏航目标: number;
}> = Object.freeze({
  启用: false,
  静止起算秒: 2.4,
  过渡秒: 1.2,
  回中速率: 1.35,
  俯仰目标: 视角默认俯仰,
  偏航目标: 0
});

export function 夹视角俯仰(值: number): number {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 0;
  return Math.max(视角俯仰下限, Math.min(视角俯仰上限, 数));
}
