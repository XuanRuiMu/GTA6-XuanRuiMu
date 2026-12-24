import { 原生任务表 } from './任务数据.js';
import type { 设施类型, 原型标识 } from './任务数据.js';
import { 全部设施类型, 按编号取锚点, 按类型取锚点 } from './地点注册表.js';
import { 商店表 } from './商店实体.js';
import { 目的地注册表 } from './罪恶都市世界.js';
import { 发现注册表 } from './潜水领域.js';
import { 玩法定义表 } from './玩法领域.js';
import { 固化绑定表 } from './任务绑定表.js';
import { 解析任务区域 } from './任务区域词表.js';
import { 取区域, type 区域id } from './区域表.js';

export const 单锚点任务上限 = 10;

export type 步骤绑定 = {
  任务id: string;
  步骤序号: number;
  原型: 原型标识;
  设施类型: 设施类型;
  锚点id: string;
};

export type 锚点占用项 = { 锚点id: string; 任务数: number; 来源: string };

export type 绑定统计结果 = {
  总绑定数: number;
  任务数: number;
  候选锚点数: number;
  占用锚点数: number;
  最热: readonly 锚点占用项[];
  空锚点: readonly string[];
  每锚点任务数: readonly 锚点占用项[];
};

const 现有编号池: Readonly<Partial<Record<设施类型, readonly string[]>>> = Object.freeze({
  便利店: ['BianLiDian'],
  古董店: ['DangPu'],
  咖啡店: ['BianLiDian'],
  折扣店: ['BianLiDian'],
  停机坪: ['helipad'],
  机场: ['jichang'],
  珠宝店: ['ZhuBaoDian'],
  码头: ['matou'],
  银行: ['XiaoYinHang', 'DaJinKu'],
  市区道路: ['haibin', 'shizhongxin', 'helipad', 'gongyuan', 'matou', 'jiaowai', 'jichang'],
  街区: ['haibin', 'shizhongxin', 'helipad', 'gongyuan', 'matou', 'jiaowai', 'jichang'],
  街道: ['haibin', 'shizhongxin', 'helipad', 'gongyuan', 'matou', 'jiaowai', 'jichang'],
  水域: 发现注册表.map((点) => 点.id),
  活动场地: Object.values(玩法定义表).flatMap((定义) => 定义.场地.map((场地) => 场地.id)),
  钓点: 玩法定义表.钓鱼.场地.map((场地) => 场地.id),
  西桥: ['gwb']
});

const 编号来源: Record<string, string> = {};
const 候选池 = new Map<设施类型, readonly string[]>();

for (const 类型 of 全部设施类型) {
  const 现有 = 现有编号池[类型] ?? [];
  for (const 编号 of 现有) 编号来源[编号] = 编号 === 'gwb' ? 'city-config:外围桥梁' : 现有来源标记(编号);
  const 锚点 = 按类型取锚点(类型).map((点) => 点.id);
  for (const 编号 of 锚点) if (!编号来源[编号]) 编号来源[编号] = 编号 === 'gwb' ? 'city-config:外围桥梁' : '地点注册表';
  const 合并 = [...new Set([...现有, ...锚点])];
  if (!合并.length) throw new Error(`设施类型 ${类型} 没有候选锚点`);
  候选池.set(类型, Object.freeze(合并));
}

function 现有来源标记(编号: string): string {
  if (Object.hasOwn(商店表, 编号)) return '商店表';
  if (目的地注册表.some((点) => 点.id === 编号)) return '目的地注册表';
  if (发现注册表.some((点) => 点.id === 编号)) return '发现注册表';
  return '玩法定义表';
}

function 散列(文本: string): number {
  let 值 = 2166136261;
  for (let 位置 = 0; 位置 < 文本.length; 位置++) {
    值 ^= 文本.charCodeAt(位置);
    值 = Math.imul(值, 16777619);
  }
  return 值 >>> 0;
}

function 取池(类型: 设施类型): readonly string[] {
  const 池 = 候选池.get(类型);
  if (!池) throw new Error(`设施类型 ${类型} 没有候选池`);
  return 池;
}

function 锚点区域(编号: string): 区域id | null {
  const 锚点 = 按编号取锚点(编号);
  if (!锚点) return null;
  return 取区域(锚点.x, 锚点.z)?.id ?? null;
}

function 排序候选(池: readonly string[], 任务id: string, 章节: number, 步骤序号: number, 类型: 设施类型, 参考点?: { x: number; z: number } | null): string[] {
  if (!池.length) return [];
  const 起点 = 散列(`${任务id}#${章节}#${步骤序号}#${类型}`) % 池.length;
  const 顺序: string[] = [];
  for (let 位置 = 0; 位置 < 池.length; 位置++) 顺序.push(池[(起点 + 位置) % 池.length]);
  if (参考点) {
    const 距参考 = (编号: string): number => {
      const 点 = 按编号取锚点(编号);
      return 点 ? Math.hypot(点.x - 参考点.x, 点.z - 参考点.z) : Number.POSITIVE_INFINITY;
    };
    顺序.sort((甲, 乙) => 距参考(甲) - 距参考(乙));
  }
  return 顺序;
}

function 选锚点(类型: 设施类型, 任务id: string, 章节: number, 步骤序号: number, 已用: ReadonlySet<string>, 占用: ReadonlyMap<string, ReadonlySet<string>>, 参考点?: { x: number; z: number } | null, 区域描述?: string | null): string {
  const 全池 = 取池(类型);
  const 词条 = 解析任务区域(区域描述);
  const 区域池 = 词条 ? 全池.filter((编号) => 锚点区域(编号) === 词条.区域) : [];
  const 主池 = 区域池.length ? 区域池 : 全池;
  const 主顺序 = 排序候选(主池, 任务id, 章节, 步骤序号, 类型, 参考点);
  const 语义命中 = 词条 ? 主顺序.filter((编号) => 按编号取锚点(编号)?.派生依据.includes(词条.语义地标)) : [];
  const 优先顺序 = 语义命中.length ? [...语义命中, ...主顺序.filter((编号) => !语义命中.includes(编号))] : 主顺序;
  const 其余 = 主池 === 全池 ? [] : 排序候选(全池.filter((编号) => !主池.includes(编号)), 任务id, 章节, 步骤序号, 类型, 参考点);
  const 顺序 = [...优先顺序, ...其余];
  for (const 编号 of 顺序) {
    if (已用.has(编号)) continue;
    if ((占用.get(编号)?.size ?? 0) < 单锚点任务上限) return 编号;
  }
  for (const 编号 of 顺序) if (!已用.has(编号)) return 编号;
  let 最闲 = 顺序[0];
  let 最闲负载 = 占用.get(最闲)?.size ?? 0;
  for (const 编号 of 顺序) {
    const 负载 = 占用.get(编号)?.size ?? 0;
    if (负载 < 最闲负载) {
      最闲 = 编号;
      最闲负载 = 负载;
    }
  }
  return 最闲;
}

function 占用登记(占用: Map<string, Set<string>>, 编号: string, 任务id: string): void {
  const 集合 = 占用.get(编号);
  if (集合) 集合.add(任务id);
  else 占用.set(编号, new Set([任务id]));
}

export function 生成全部绑定(): readonly 步骤绑定[] {
  const 占用 = new Map<string, Set<string>>();
  const 绑定: 步骤绑定[] = [];
  for (const 任务 of 原生任务表) {
    const 已用 = new Set<string>();
    const 首锚点 = new Map<设施类型, string>();
    let 基础: string | null = null;
    const 取基础 = (): string => {
      if (基础 !== null) return 基础;
      基础 = 选锚点(任务.接取地点.设施, 任务.id, 任务.章节, 0, 已用, 占用, null, 任务.接取地点.区域);
      已用.add(基础);
      占用登记(占用, 基础, 任务.id);
      return 基础;
    };
    let 本任务上一步: string | null = null;
    const 上一步点 = (): { x: number; z: number } | null => (本任务上一步 ? 按编号取锚点(本任务上一步) : null);
    任务.步骤.forEach((步骤, index) => {
      const 序号 = index + 1;
      const 参数 = 步骤.参数 ?? {};
      const 位置 = 参数.地点 ?? 参数.目的地;
      const 上一步锚点 = 本任务上一步 ? 按编号取锚点(本任务上一步) : null;
      const 类型 = 位置?.设施 ?? (上一步锚点 ? 上一步锚点.设施类型 : 任务.接取地点.设施);
      const 已有 = 首锚点.get(类型);
      let 编号: string;
      if (!位置?.设施) 编号 = 本任务上一步 ?? 取基础();
      else if (步骤.原型 === '送达' && 已有 !== undefined) 编号 = 已有;
      else {
        编号 = 选锚点(类型, 任务.id, 任务.章节, 序号, 已用, 占用, 上一步点(), 位置.区域);
        已用.add(编号);
        占用登记(占用, 编号, 任务.id);
      }
      if (已有 === undefined) 首锚点.set(类型, 编号);
      本任务上一步 = 编号;
      const 锚点 = 按编号取锚点(编号);
      if (!锚点) throw new Error(`任务绑定锚点不可解析：${任务.id}#${序号} ${编号}`);
      if (锚点.设施类型 !== 类型 && !锚点.兼用类型.includes(类型)) throw new Error(`任务绑定锚点类型不符：${任务.id}#${序号} 要求 ${类型} 实得 ${锚点.设施类型} ${编号}`);
      绑定.push({ 任务id: 任务.id, 步骤序号: 序号, 原型: 步骤.原型, 设施类型: 类型, 锚点id: 编号 });
    });
  }
  return Object.freeze(绑定);
}

const 任务表索引 = new Map(原生任务表.map((任务) => [任务.id, 任务]));

export const 绑定表: readonly 步骤绑定[] = Object.freeze(固化绑定表.map(([任务id, 步骤序号, 设施类型, 锚点id]) => {
  const 锚点 = 按编号取锚点(锚点id);
  if (!锚点) throw new Error(`任务绑定锚点不可解析：${任务id}#${步骤序号} ${锚点id}`);
  if (锚点.设施类型 !== 设施类型 && !锚点.兼用类型.includes(设施类型)) throw new Error(`任务绑定锚点类型不符：${任务id}#${步骤序号} 要求 ${设施类型} 实得 ${锚点.设施类型} ${锚点id}`);
  return {
    任务id,
    步骤序号,
    原型: 任务表索引.get(任务id)!.步骤[步骤序号 - 1]!.原型,
    设施类型,
    锚点id
  };
}));

const 任务索引 = new Map<string, Map<number, string>>();
const 反查索引 = new Map<string, string[]>();
for (const 绑定 of 绑定表) {
  let 映射 = 任务索引.get(绑定.任务id);
  if (!映射) {
    映射 = new Map<number, string>();
    任务索引.set(绑定.任务id, 映射);
  }
  映射.set(绑定.步骤序号, 绑定.锚点id);
  const 任务们 = 反查索引.get(绑定.锚点id);
  if (任务们) {
    if (!任务们.includes(绑定.任务id)) 任务们.push(绑定.任务id);
  } else 反查索引.set(绑定.锚点id, [绑定.任务id]);
}

export function 按任务取绑定(任务id: unknown): ReadonlyMap<number, string> | null {
  return typeof 任务id === 'string' ? 任务索引.get(任务id) ?? null : null;
}

export function 按锚点反查任务(锚点id: unknown): readonly string[] {
  return typeof 锚点id === 'string' ? 反查索引.get(锚点id) ?? [] : [];
}

export function 取候选池(类型: 设施类型): readonly string[] {
  return 取池(类型);
}

export function 取编号来源(锚点id: unknown): string | null {
  return typeof 锚点id === 'string' ? 编号来源[锚点id] ?? null : null;
}

export function 全部候选编号(): readonly string[] {
  const 合集 = new Set<string>();
  for (const 类型 of 全部设施类型) for (const 编号 of 取池(类型)) 合集.add(编号);
  return Object.freeze([...合集]);
}

export function 绑定统计(): 绑定统计结果 {
  const 每锚点 = new Map<string, Set<string>>();
  for (const 绑定 of 绑定表) {
    const 集合 = 每锚点.get(绑定.锚点id);
    if (集合) 集合.add(绑定.任务id);
    else 每锚点.set(绑定.锚点id, new Set([绑定.任务id]));
  }
  const 全部 = 全部候选编号();
  const 占用项: 锚点占用项[] = 全部
    .map((编号) => ({ 锚点id: 编号, 任务数: 每锚点.get(编号)?.size ?? 0, 来源: 编号来源[编号] ?? '地点注册表' }))
    .sort((甲, 乙) => (乙.任务数 - 甲.任务数) || (甲.锚点id < 乙.锚点id ? -1 : 甲.锚点id > 乙.锚点id ? 1 : 0));
  return {
    总绑定数: 绑定表.length,
    任务数: new Set(绑定表.map((绑定) => 绑定.任务id)).size,
    候选锚点数: 全部.length,
    占用锚点数: 占用项.filter((项) => 项.任务数 > 0).length,
    最热: Object.freeze(占用项.slice(0, 10)),
    空锚点: Object.freeze(占用项.filter((项) => 项.任务数 === 0).map((项) => 项.锚点id)),
    每锚点任务数: Object.freeze(占用项)
  };
}
