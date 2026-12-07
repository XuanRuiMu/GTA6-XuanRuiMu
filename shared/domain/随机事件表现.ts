import type { 介入方式, 玩家选项, 扩充随机事件类别, 随机事件类别 } from './随机事件.js';

export type 随机事件标志 = '警车' | '斗殴' | '翻车' | '运钞车' | '故障车';

export interface 随机事件表现 {
  标志: 随机事件标志;
  名称键: string;
  观察键: string;
  图标: string;
  结果键: Readonly<Record<介入方式, string>>;
}

const 结果键 = Object.freeze({
  制止: '随机事件.结果.制止',
  参与: '随机事件.结果.参与',
  报警: '随机事件.结果.报警'
});

export const 随机事件场景表现表: Readonly<Record<随机事件类别, 随机事件表现>> = Object.freeze({
  街头抢劫: Object.freeze({ 标志: '斗殴', 名称键: '随机事件.街头抢劫', 观察键: '随机事件.街头抢劫观察', 图标: '◆', 结果键 }),
  街头斗殴: Object.freeze({ 标志: '斗殴', 名称键: '随机事件.街头斗殴', 观察键: '随机事件.街头斗殴观察', 图标: '◆', 结果键 }),
  运钞车被劫: Object.freeze({ 标志: '运钞车', 名称键: '随机事件.运钞车被劫', 观察键: '随机事件.运钞车被劫观察', 图标: '◆', 结果键 }),
  翻车事故: Object.freeze({ 标志: '翻车', 名称键: '随机事件.翻车事故', 观察键: '随机事件.翻车事故观察', 图标: '◆', 结果键 }),
  警车追逐: Object.freeze({ 标志: '警车', 名称键: '随机事件.警车追逐', 观察键: '随机事件.警车追逐观察', 图标: '★', 结果键 }),
  故障车求救: Object.freeze({ 标志: '故障车', 名称键: '随机事件.故障车求救', 观察键: '随机事件.故障车求救观察', 图标: '●', 结果键 }),
  抛锚面包车: Object.freeze({ 标志: '故障车', 名称键: '随机事件.抛锚面包车', 观察键: '随机事件.抛锚面包车观察', 图标: '●', 结果键 })
});

export const 随机事件场景表现数 = Object.keys(随机事件场景表现表).length;

export interface 扩充事件表现 {
  场景键: string;
  名称键: string;
  观察键: string;
  图标: string;
  结果键: Readonly<Record<玩家选项, string>>;
}

export function 选项结果键表(id: string): Readonly<Record<玩家选项, string>> {
  return Object.freeze({
    给钱: `随机事件.${id}.选项.给钱`,
    帮忙: `随机事件.${id}.选项.帮忙`,
    无视: `随机事件.${id}.选项.无视`,
    报警: `随机事件.${id}.选项.报警`
  });
}

export const 随机事件扩充表现表: Readonly<Record<扩充随机事件类别, 扩充事件表现>> = Object.freeze({
  街头艺人: Object.freeze({ 场景键: '街头艺人', 名称键: '随机事件.街头艺人', 观察键: '随机事件.街头艺人观察', 图标: '♪', 结果键: 选项结果键表('street-performer') }),
  卖假货摊贩: Object.freeze({ 场景键: '卖假货摊贩', 名称键: '随机事件.卖假货摊贩', 观察键: '随机事件.卖假货摊贩观察', 图标: '◇', 结果键: 选项结果键表('fake-vendor') }),
  追债: Object.freeze({ 场景键: '追债', 名称键: '随机事件.追债', 观察键: '随机事件.追债观察', 图标: '◆', 结果键: 选项结果键表('debt-collection') }),
  宠物走失: Object.freeze({ 场景键: '宠物走失', 名称键: '随机事件.宠物走失', 观察键: '随机事件.宠物走失观察', 图标: '♡', 结果键: 选项结果键表('lost-pet') }),
  游轮靠岸: Object.freeze({ 场景键: '游轮靠岸', 名称键: '随机事件.游轮靠岸', 观察键: '随机事件.游轮靠岸观察', 图标: '⚓', 结果键: 选项结果键表('cruise-arrival') }),
  施工封路: Object.freeze({ 场景键: '施工封路', 名称键: '随机事件.施工封路', 观察键: '随机事件.施工封路观察', 图标: '▲', 结果键: 选项结果键表('road-work') }),
  消防演练: Object.freeze({ 场景键: '消防演练', 名称键: '随机事件.消防演练', 观察键: '随机事件.消防演练观察', 图标: '▮', 结果键: 选项结果键表('fire-drill') }),
  车友聚会: Object.freeze({ 场景键: '车友聚会', 名称键: '随机事件.车友聚会', 观察键: '随机事件.车友聚会观察', 图标: '◎', 结果键: 选项结果键表('car-meet') })
});

export const 随机事件扩充表现数 = Object.keys(随机事件扩充表现表).length;

export function 取随机事件扩充表现(类别: unknown): 扩充事件表现 | null {
  if (typeof 类别 !== 'string') return null;
  if (!Object.hasOwn(随机事件扩充表现表, 类别)) return null;
  return 随机事件扩充表现表[类别 as 扩充随机事件类别];
}

const 扩充借用标志: Readonly<Record<扩充随机事件类别, 随机事件标志>> = Object.freeze({
  街头艺人: '斗殴',
  卖假货摊贩: '斗殴',
  追债: '斗殴',
  宠物走失: '斗殴',
  游轮靠岸: '故障车',
  施工封路: '翻车',
  消防演练: '故障车',
  车友聚会: '故障车'
});

const 扩充场景缓存 = new Map<string, 随机事件表现>();

export function 扩充场景表现(类别: 扩充随机事件类别): 随机事件表现 {
  const 缓存 = 扩充场景缓存.get(类别);
  if (缓存) return 缓存;
  const 扩充 = 随机事件扩充表现表[类别];
  const 键 = 扩充.结果键;
  const 表现: 随机事件表现 = Object.freeze({
    标志: 扩充借用标志[类别],
    名称键: 扩充.名称键,
    观察键: 扩充.观察键,
    图标: 扩充.图标,
    结果键: Object.freeze({ 制止: 键.帮忙, 参与: 键.帮忙, 报警: 键.报警 })
  });
  扩充场景缓存.set(类别, 表现);
  return 表现;
}

export function 取随机事件场景表现(类别: unknown): 随机事件表现 | null {
  if (typeof 类别 !== 'string') return null;
  if (Object.hasOwn(随机事件场景表现表, 类别)) return 随机事件场景表现表[类别 as 随机事件类别];
  if (Object.hasOwn(随机事件扩充表现表, 类别)) return 扩充场景表现(类别 as 扩充随机事件类别);
  return null;
}
