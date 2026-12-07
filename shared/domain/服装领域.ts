import { 服装部位表, 服装默认编号, 默认拥有服装, 取服装物品, type 服装部位 } from './服装表.js';

export const 自定义套装槽数 = 4;
export const 服装存储键 = 'leonida.服装';

export type 服装装备 = Record<服装部位, string>;

export type 服装存档 = {
  版本: 1;
  当前: 服装装备;
  拥有: string[];
  套装: Array<服装装备 | null>;
};

export function 默认服装装备(): 服装装备 {
  return { ...服装默认编号 };
}

export function 默认服装存档(): 服装存档 {
  return {
    版本: 1,
    当前: 默认服装装备(),
    拥有: 默认拥有服装(),
    套装: Array.from({ length: 自定义套装槽数 }, () => null)
  };
}

function 归一部位值(部位: 服装部位, 值: unknown, 拥有: ReadonlySet<string>): string {
  const 物品 = 取服装物品(值);
  if (物品 && 物品.部位 === 部位 && 拥有.has(物品.编号)) return 物品.编号;
  return 服装默认编号[部位];
}

function 归一装备(值: unknown, 拥有: ReadonlySet<string>): 服装装备 {
  const 源 = 值 && typeof 值 === 'object' ? 值 as Record<string, unknown> : {};
  const 结果 = 默认服装装备();
  for (const 部位 of 服装部位表) 结果[部位] = 归一部位值(部位, 源[部位], 拥有);
  return 结果;
}

export function 规范化服装存档(值: unknown): 服装存档 {
  const 源 = 值 && typeof 值 === 'object' ? 值 as Record<string, unknown> : {};
  const 拥有源 = Array.isArray(源.拥有) ? 源.拥有 : [];
  const 拥有 = new Set<string>(默认拥有服装());
  for (const 编号 of 拥有源) {
    const 物品 = 取服装物品(编号);
    if (物品) 拥有.add(物品.编号);
  }
  const 当前 = 归一装备(源.当前, 拥有);
  for (const 编号 of Object.values(当前)) 拥有.add(编号);
  const 套装源 = Array.isArray(源.套装) ? 源.套装 : [];
  const 套装 = Array.from({ length: 自定义套装槽数 }, (_, 索引) => {
    const 项 = 套装源[索引];
    return 项 && typeof 项 === 'object' ? 归一装备(项, 拥有) : null;
  });
  return { 版本: 1, 当前, 拥有: [...拥有], 套装 };
}

export function 换装(存档: 服装存档, 部位: 服装部位, 编号: unknown): 服装存档 {
  const 物品 = 取服装物品(编号);
  if (!物品 || 物品.部位 !== 部位 || !存档.拥有.includes(物品.编号)) return 存档;
  if (存档.当前[部位] === 物品.编号) return 存档;
  return { ...存档, 当前: { ...存档.当前, [部位]: 物品.编号 } };
}

export function 保存套装(存档: 服装存档, 槽位: number): 服装存档 {
  const 序号 = Math.trunc(Number(槽位));
  if (!Number.isInteger(序号) || 序号 < 0 || 序号 >= 自定义套装槽数) return 存档;
  const 套装 = 存档.套装.map((项, 索引) => 索引 === 序号 ? { ...存档.当前 } : 项);
  return { ...存档, 套装 };
}

export function 应用套装(存档: 服装存档, 槽位: number): 服装存档 {
  const 序号 = Math.trunc(Number(槽位));
  if (!Number.isInteger(序号) || 序号 < 0 || 序号 >= 自定义套装槽数) return 存档;
  const 目标 = 存档.套装[序号];
  if (!目标) return 存档;
  return { ...存档, 当前: { ...目标 } };
}

export function 服装签名(存档: 服装存档): string {
  return 服装部位表.map(部位 => 存档.当前[部位]).join('|');
}
