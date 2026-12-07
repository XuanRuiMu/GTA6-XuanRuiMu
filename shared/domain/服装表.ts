export type 服装部位 = '上衣' | '裤子' | '鞋' | '外套' | '配饰';

export const 服装部位表: readonly 服装部位[] = Object.freeze(['上衣', '裤子', '鞋', '外套', '配饰']);

export type 服装物品 = Readonly<{ 编号: string; 部位: 服装部位; 名称键: string }>;

export const 服装物品表: readonly 服装物品[] = Object.freeze([
  Object.freeze({ 编号: '上衣.连帽衫', 部位: '上衣' as const, 名称键: '服装.上衣.连帽衫' }),
  Object.freeze({ 编号: '上衣.T恤', 部位: '上衣' as const, 名称键: '服装.上衣.T恤' }),
  Object.freeze({ 编号: '上衣.衬衫', 部位: '上衣' as const, 名称键: '服装.上衣.衬衫' }),
  Object.freeze({ 编号: '上衣.皮夹克', 部位: '上衣' as const, 名称键: '服装.上衣.皮夹克' }),
  Object.freeze({ 编号: '裤子.牛仔裤', 部位: '裤子' as const, 名称键: '服装.裤子.牛仔裤' }),
  Object.freeze({ 编号: '裤子.短裤', 部位: '裤子' as const, 名称键: '服装.裤子.短裤' }),
  Object.freeze({ 编号: '裤子.西裤', 部位: '裤子' as const, 名称键: '服装.裤子.西裤' }),
  Object.freeze({ 编号: '裤子.工装裤', 部位: '裤子' as const, 名称键: '服装.裤子.工装裤' }),
  Object.freeze({ 编号: '鞋.运动鞋', 部位: '鞋' as const, 名称键: '服装.鞋.运动鞋' }),
  Object.freeze({ 编号: '鞋.凉鞋', 部位: '鞋' as const, 名称键: '服装.鞋.凉鞋' }),
  Object.freeze({ 编号: '鞋.皮鞋', 部位: '鞋' as const, 名称键: '服装.鞋.皮鞋' }),
  Object.freeze({ 编号: '鞋.军靴', 部位: '鞋' as const, 名称键: '服装.鞋.军靴' }),
  Object.freeze({ 编号: '外套.无', 部位: '外套' as const, 名称键: '服装.外套.无' }),
  Object.freeze({ 编号: '外套.西装外套', 部位: '外套' as const, 名称键: '服装.外套.西装外套' }),
  Object.freeze({ 编号: '外套.风衣', 部位: '外套' as const, 名称键: '服装.外套.风衣' }),
  Object.freeze({ 编号: '外套.羽绒服', 部位: '外套' as const, 名称键: '服装.外套.羽绒服' }),
  Object.freeze({ 编号: '配饰.墨镜', 部位: '配饰' as const, 名称键: '服装.配饰.墨镜' }),
  Object.freeze({ 编号: '配饰.棒球帽', 部位: '配饰' as const, 名称键: '服装.配饰.棒球帽' }),
  Object.freeze({ 编号: '配饰.项链', 部位: '配饰' as const, 名称键: '服装.配饰.项链' }),
  Object.freeze({ 编号: '配饰.手表', 部位: '配饰' as const, 名称键: '服装.配饰.手表' })
]);

export const 服装默认编号: Readonly<Record<服装部位, string>> = Object.freeze({
  上衣: '上衣.连帽衫',
  裤子: '裤子.牛仔裤',
  鞋: '鞋.运动鞋',
  外套: '外套.无',
  配饰: '配饰.墨镜'
});

export function 取服装物品(编号: unknown): 服装物品 | null {
  return typeof 编号 === 'string' ? 服装物品表.find(项 => 项.编号 === 编号) ?? null : null;
}

export function 按部位列服装(部位: 服装部位): 服装物品[] {
  return 服装物品表.filter(项 => 项.部位 === 部位);
}

export function 默认拥有服装(): string[] {
  return 服装物品表.map(项 => 项.编号);
}
