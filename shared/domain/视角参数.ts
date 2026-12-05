export const 视角俯仰下限 = -1.2;
export const 视角俯仰上限 = 1.2;
export const 视角指针灵敏度 = 0.0035;
export const 视角默认俯仰 = 0.09;
export const 视角键位偏航速率 = 1.9;
export const 视角注视前瞻 = 5.2;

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
