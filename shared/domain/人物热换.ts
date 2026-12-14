import { 解析外观切换, 是主角代号, type 主角代号 } from './主角切换领域.js';

export type 人物热换依赖 = Readonly<{
  取已装载: () => 主角代号 | null;
  装载: (类型: 主角代号) => Promise<unknown>;
  派发已应用: (类型: 主角代号, 成功: boolean) => void;
}>;

export type 人物热换器 = Readonly<{
  请求(类型: unknown): Promise<boolean>;
  处理切换事件(详情: unknown): Promise<boolean>;
  进行中(): 主角代号 | null;
}>;

export function 创建人物热换器(依赖: 人物热换依赖): 人物热换器 {
  let 进行中类型: 主角代号 | null = null;
  let 进行中承诺: Promise<boolean> | null = null;
  const 执行 = (类型: 主角代号): Promise<boolean> => {
    进行中类型 = 类型;
    进行中承诺 = Promise.resolve()
      .then(() => 依赖.装载(类型))
      .then((结果) => 结果 !== false && 结果 !== null, () => false)
      .then((成功) => {
        const 仍当前 = 进行中类型 === 类型;
        if (仍当前) {
          进行中类型 = null;
          进行中承诺 = null;
          依赖.派发已应用(类型, 成功);
        }
        return 成功 && 仍当前;
      });
    return 进行中承诺;
  };
  const 请求 = (类型: unknown): Promise<boolean> => {
    if (!是主角代号(类型)) return Promise.resolve(false);
    if (进行中类型 === 类型 && 进行中承诺) return 进行中承诺;
    if (!进行中类型 && 依赖.取已装载() === 类型) return Promise.resolve(false);
    return 执行(类型);
  };
  return Object.freeze({
    请求,
    处理切换事件(详情: unknown): Promise<boolean> {
      const 判定 = 解析外观切换(详情, 依赖.取已装载());
      if (!判定?.变化) return Promise.resolve(false);
      return 请求(判定.类型);
    },
    进行中: () => 进行中类型
  });
}
