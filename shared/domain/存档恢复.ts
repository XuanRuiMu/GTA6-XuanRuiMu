import { 最大现金 } from './玩家状态.js';
import { 校验和, 存档版本, 自动存档槽位, 是槽位, 越权字段上限, type 存档任务项 } from './存档.js';
import { 城市边界 } from './罪恶都市世界.js';
import { 武器表, 是武器编号, type 武器编号 } from './武器定义.js';
import { 物品栏参数, type 物品栏 as 物品栏容器 } from './物品栏.js';
import { 取物品定义, 物品可入包 } from './物品定义.js';
import { 收藏注册表 } from './收藏领域.js';
import { 原生任务表 } from './任务数据.js';
import { 自拟任务定义表 } from './任务领域.js';

export type 恢复位置 = { x: number; y: number; z: number };
export type 恢复武器 = { 武器id: 武器编号; magazine: number; reserve: number };

export type 存档恢复请求 = {
  位置: 恢复位置;
  朝向: number;
  现金: number;
  银行: number | null;
  武器: 恢复武器[];
  当前武器: 武器编号 | null;
  收藏: string[];
  载具: string | null;
  任务进度: 存档任务项[];
  原生任务存档: Record<string, unknown>;
  物品栏: 物品栏容器 | null;
};

export type 存档恢复原因 =
  | '格式'
  | '缺少槽位'
  | '缺少版本'
  | '版本过新'
  | '版本过旧'
  | '缺少内容'
  | '校验不符'
  | '缺少位置'
  | '位置越界'
  | '缺少朝向'
  | '缺少现金'
  | '现金越界'
  | '银行越界'
  | '缺少武器'
  | '武器越界'
  | '缺少收藏'
  | '收藏越界'
  | '任务进度越界'
  | '缺少任务存档'
  | '任务存档越界'
  | '物品栏越界'
  | '载具越界';

export type 存档恢复结果 =
  | { 成功: true; 请求: 存档恢复请求 }
  | { 成功: false; 原因: 存档恢复原因 };

export type 恢复回执 = {
  恢复: string[];
  降级: string[];
  现金: number;
  银行: number;
  武器: number;
  收藏: number;
  位置: 恢复位置;
  载具: string | null;
  任务: { 进行中: string | null; 已完成: number };
  物品栏: number;
  越权?: string[];
};

export type 存档加载请求 = {
  槽位: string;
  位置: 恢复位置 | null;
  朝向: number | null;
  当前武器: 武器编号 | null;
  任务进度: 存档任务项[];
  原生任务存档: Record<string, unknown> | null;
  游玩秒数: number;
  地名: string;
  任务存档无效: boolean;
  越权字段: string[];
};

export type 存档加载结果 =
  | { 成功: true; 请求: 存档加载请求 }
  | { 成功: false; 原因: 存档恢复原因 };

export const 权威存档槽位默认 = 自动存档槽位;
export const 位置权威偏差米 = 30;
export const 恢复越权明细上限 = 越权字段上限;
export const 加载地名长度 = 64;
export const 加载游玩秒数上限 = 1e12;

export const 权威经济字段: readonly string[] = Object.freeze(['现金', '银行', '武器', '物品栏', '背包', '收藏', '载具']);

export type 任务过滤结果 = { 通过: 存档任务项[]; 剔除: string[] };

const 任务步数表 = new Map<string, number>();
for (const 任务 of 原生任务表) 任务步数表.set(任务.id, 任务.步骤.length);
for (const [任务id, 定义] of Object.entries(自拟任务定义表)) 任务步数表.set(任务id, 定义.steps.length);


export const 恢复武器备弹上限 = 100000;
export const 恢复收藏上限 = 500;
export const 恢复任务进度上限 = 200;
export const 恢复任务步骤上限 = 500;

const 已收编号 = new Set(收藏注册表.map(条目 => 条目.id));

function 有限数(值: unknown): 值 is number {
  return typeof 值 === 'number' && Number.isFinite(值);
}

function 整数在(值: unknown, 最小: number, 最大: number): boolean {
  return typeof 值 === 'number' && Number.isSafeInteger(值) && 值 >= 最小 && 值 <= 最大;
}

function 是对象(值: unknown): 值 is Record<string, unknown> {
  return Boolean(值) && typeof 值 === 'object' && !Array.isArray(值);
}

export function 归一朝向(值: number): number {
  if (值 >= -Math.PI && 值 <= Math.PI) return 值;
  const 圆周 = Math.PI * 2;
  const 余数 = ((值 % 圆周) + 圆周) % 圆周;
  return 余数 > Math.PI ? 余数 - 圆周 : 余数;
}

export function 恢复说明(原因: 存档恢复原因): string {
  if (原因 === '缺少槽位') return '存档缺少有效的槽位编号';
  if (原因 === '缺少版本') return '存档缺少版本号';
  if (原因 === '版本过新') return '存档来自更新的版本，无法读取';
  if (原因 === '版本过旧') return '存档版本过旧，无法迁移';
  if (原因 === '缺少内容') return '存档缺少内容';
  if (原因 === '校验不符') return '存档校验不通过';
  if (原因 === '缺少位置') return '存档缺少有效的角色位置';
  if (原因 === '位置越界') return '存档位置超出世界范围';
  if (原因 === '缺少朝向') return '存档缺少有效的角色朝向';
  if (原因 === '缺少现金') return '存档缺少有效的现金数量';
  if (原因 === '现金越界') return '存档现金超出允许范围';
  if (原因 === '银行越界') return '存档银行存款超出允许范围';
  if (原因 === '缺少武器') return '存档缺少武器数据';
  if (原因 === '武器越界') return '存档武器数据不合法';
  if (原因 === '缺少收藏') return '存档缺少收藏列表';
  if (原因 === '收藏越界') return '存档收藏列表不合法';
  if (原因 === '任务进度越界') return '存档任务进度列表不合法';
  if (原因 === '缺少任务存档') return '存档缺少任务进度';
  if (原因 === '任务存档越界') return '存档任务进度不合法';
  if (原因 === '物品栏越界') return '存档背包数据不合法';
  if (原因 === '载具越界') return '存档载具编号不合法';
  return '存档格式不正确';
}

function 解析武器映射(源: unknown): 恢复武器[] | null {
  if (!是对象(源)) return null;
  const 列表: 恢复武器[] = [];
  for (const [编号, 值] of Object.entries(源)) {
    if (!是武器编号(编号) || !是对象(值)) return null;
    const 定义 = 武器表[编号];
    const magazine = 值.magazine ?? 0;
    const reserve = 值.reserve ?? 0;
    if (!整数在(magazine, 0, Math.max(1, 定义.magazine))) return null;
    if (!整数在(reserve, 0, 恢复武器备弹上限)) return null;
    列表.push({ 武器id: 编号, magazine: magazine as number, reserve: reserve as number });
  }
  return 列表;
}

function 解析武器列表(源: unknown): 恢复武器[] | null {
  if (!Array.isArray(源) || 源.length > 32) return null;
  const 列表: 恢复武器[] = [];
  for (const 项 of 源) {
    if (!是对象(项)) return null;
    const 编号 = 项.物品;
    const 数量 = 项.数量;
    if (!是武器编号(编号)) return null;
    if (!整数在(数量, 0, 恢复武器备弹上限)) return null;
    const 已有 = 列表.find(武器 => 武器.武器id === 编号);
    if (已有) 已有.reserve = Math.min(恢复武器备弹上限, 已有.reserve + (数量 as number));
    else 列表.push({ 武器id: 编号, magazine: 0, reserve: 数量 as number });
  }
  return 列表;
}

function 解析背包(源: unknown): 物品栏容器 | null {
  if (!Array.isArray(源)) return null;
  const 槽: Array<{ 物品id: string; 数量: number }> = [];
  let 合计 = 0;
  for (const 项 of 源) {
    if (!是对象(项)) return null;
    const id = 项.物品;
    if (typeof id !== 'string' || id.length === 0 || id.length > 48) return null;
    if (!整数在(项.数量, 1, 物品栏参数.单格件数上限)) return null;
    const 定义 = 取物品定义(id);
    if (!定义) return null;
    if (!物品可入包(定义)) continue;
    槽.push({ 物品id: id, 数量: 项.数量 as number });
    合计 += 项.数量 as number;
    if (槽.length > 物品栏参数.格子上限 || 合计 > 物品栏参数.件数上限) return null;
  }
  return { 槽, 修订: 0 };
}

export function 解析存档恢复(消息: unknown): 存档恢复结果 {
  if (!是对象(消息)) return { 成功: false, 原因: '格式' };
  if (!有限数(消息.版本)) return { 成功: false, 原因: '缺少版本' };
  if (消息.版本 > 存档版本) return { 成功: false, 原因: '版本过新' };
  if (消息.版本 < 存档版本) return { 成功: false, 原因: '版本过旧' };
  const 内容 = 消息.内容;
  if (!是对象(内容)) return { 成功: false, 原因: '缺少内容' };
  if (typeof 消息.校验 !== 'string' || 消息.校验 !== 校验和(JSON.stringify(内容))) return { 成功: false, 原因: '校验不符' };

  const 位置源 = 内容.位置;
  if (!是对象(位置源)) return { 成功: false, 原因: '缺少位置' };
  const { x, y, z } = 位置源;
  if (!有限数(x) || !有限数(y) || !有限数(z)) return { 成功: false, 原因: '缺少位置' };
  if (x < 城市边界.最小X || x > 城市边界.最大X || z < 城市边界.最小Z || z > 城市边界.最大Z || y < 城市边界.最低高度 || y > 城市边界.最高高度) return { 成功: false, 原因: '位置越界' };

  if (!有限数(内容.朝向)) return { 成功: false, 原因: '缺少朝向' };

  const 现金 = 内容.现金;
  if (!有限数(现金)) return { 成功: false, 原因: '缺少现金' };
  if (!整数在(现金, 0, 最大现金)) return { 成功: false, 原因: '现金越界' };

  const 银行源 = 内容.银行;
  let 银行: number | null = null;
  if (银行源 !== undefined && 银行源 !== null) {
    if (!整数在(银行源, 0, 最大现金)) return { 成功: false, 原因: '银行越界' };
    银行 = 银行源 as number;
  }

  const 武器 = 内容.武器 !== undefined ? 解析武器映射(内容.武器) : 解析武器列表(内容.物品栏);
  if (!武器) return { 成功: false, 原因: 内容.武器 !== undefined || Array.isArray(内容.物品栏) ? '武器越界' : '缺少武器' };

  let 恢复物品栏: 物品栏容器 | null = null;
  if (内容.背包 !== undefined) {
    恢复物品栏 = 解析背包(内容.背包);
    if (!恢复物品栏) return { 成功: false, 原因: '物品栏越界' };
  }

  let 当前武器: 武器编号 | null = null;
  if (内容.当前武器 !== undefined && 内容.当前武器 !== null) {
    if (!是武器编号(内容.当前武器) || !武器.some(项 => 项.武器id === 内容.当前武器)) return { 成功: false, 原因: '武器越界' };
    当前武器 = 内容.当前武器;
  }

  if (!Array.isArray(内容.收藏)) return { 成功: false, 原因: '缺少收藏' };
  if (内容.收藏.length > 恢复收藏上限) return { 成功: false, 原因: '收藏越界' };
  const 收藏: string[] = [];
  for (const 条目 of 内容.收藏) {
    if (typeof 条目 !== 'string' || 条目.length === 0 || 条目.length > 64) return { 成功: false, 原因: '收藏越界' };
    if (!已收编号.has(条目)) return { 成功: false, 原因: '收藏越界' };
    if (!收藏.includes(条目)) 收藏.push(条目);
  }

  const 任务进度: 存档任务项[] = [];
  const 任务进度源 = 内容.任务进度;
  if (任务进度源 !== undefined && 任务进度源 !== null) {
    if (!Array.isArray(任务进度源) || 任务进度源.length > 恢复任务进度上限) return { 成功: false, 原因: '任务进度越界' };
    for (const 项 of 任务进度源) {
      if (!是对象(项)) return { 成功: false, 原因: '任务进度越界' };
      const id = 项.id;
      const 状态 = 项.状态;
      if (typeof id !== 'string' || id.length === 0 || id.length > 48) return { 成功: false, 原因: '任务进度越界' };
      if (typeof 状态 !== 'string' || 状态.length === 0 || 状态.length > 16) return { 成功: false, 原因: '任务进度越界' };
      if (!整数在(项.步骤, 0, 恢复任务步骤上限)) return { 成功: false, 原因: '任务进度越界' };
      if (任务进度.some(已有 => 已有.id === id)) continue;
      任务进度.push({ id, 状态, 步骤: 项.步骤 as number });
    }
  }

  const 任务存档 = 内容.原生任务存档;
  if (!是对象(任务存档)) return { 成功: false, 原因: '缺少任务存档' };
  if (任务存档.版本 !== 1) return { 成功: false, 原因: '任务存档越界' };
  if (!是对象(任务存档.任务)) return { 成功: false, 原因: '任务存档越界' };
  if (!Array.isArray(任务存档.已错过)) return { 成功: false, 原因: '任务存档越界' };
  const 活动任务 = 任务存档.活动任务;
  if (活动任务 !== null && 活动任务 !== undefined && typeof 活动任务 !== 'string') return { 成功: false, 原因: '任务存档越界' };

  let 载具: string | null = null;
  if (内容.载具 !== undefined && 内容.载具 !== null) {
    if (typeof 内容.载具 !== 'string' || 内容.载具.length > 64) return { 成功: false, 原因: '载具越界' };
    if (内容.载具.length > 0) 载具 = 内容.载具;
  }

  return {
    成功: true,
    请求: {
      位置: { x, y, z },
      朝向: 归一朝向(内容.朝向),
      现金: 现金 as number,
      银行,
      武器,
      当前武器,
      收藏,
      载具,
      任务进度,
      原生任务存档: JSON.parse(JSON.stringify(任务存档)) as Record<string, unknown>,
      物品栏: 恢复物品栏
    }
  };
}

function 取加载内容(消息: Record<string, unknown>): Record<string, unknown> {
  const 内容 = 消息.内容;
  return 是对象(内容) ? 内容 : 消息;
}

function 取加载槽位(消息: Record<string, unknown>, 内容: Record<string, unknown>): string | null {
  if (typeof 消息.槽位 === 'string' && 是槽位(消息.槽位)) return 消息.槽位;
  if (是对象(消息.内容)) return 权威存档槽位默认;
  if (typeof 内容.槽位 === 'string' && 是槽位(内容.槽位)) return 内容.槽位;
  return null;
}

function 取加载位置(源: unknown): 恢复位置 | null {
  if (!是对象(源)) return null;
  const x = 源.x;
  const y = 源.y;
  const z = 源.z;
  if (!有限数(x) || !有限数(y) || !有限数(z)) return null;
  return { x, y, z };
}

export function 越权字段明细(消息: unknown): string[] {
  if (!是对象(消息)) return [];
  const 内容 = 取加载内容(消息);
  const 字段: string[] = [];
  for (const 键 of 权威经济字段) if (内容[键] !== undefined && 内容[键] !== null) 字段.push(键);
  const 上报 = 消息.越权字段;
  if (Array.isArray(上报)) {
    for (const 项 of 上报) {
      if (typeof 项 !== 'string' || 字段.includes(项)) continue;
      字段.push(项);
    }
  }
  return 字段.slice(0, 恢复越权明细上限);
}

export function 解析存档加载(消息: unknown): 存档加载结果 {
  if (!是对象(消息)) return { 成功: false, 原因: '格式' };
  const 内容 = 取加载内容(消息);
  const 槽位 = 取加载槽位(消息, 内容);
  if (!槽位) return { 成功: false, 原因: '缺少槽位' };

  const 任务源 = 内容.任务进度;
  const 任务进度: 存档任务项[] = [];
  if (Array.isArray(任务源)) {
    for (const 项 of 任务源.slice(0, 恢复任务进度上限)) {
      if (!是对象(项)) continue;
      const id = 项.id;
      const 状态 = 项.状态;
      if (typeof id !== 'string' || id.length === 0 || id.length > 48) continue;
      if (typeof 状态 !== 'string' || 状态.length === 0 || 状态.length > 16) continue;
      if (!整数在(项.步骤, 0, 恢复任务步骤上限)) continue;
      if (任务进度.some(已有 => 已有.id === id)) continue;
      任务进度.push({ id, 状态, 步骤: 项.步骤 as number });
    }
  }

  const 任务存档 = 内容.原生任务存档;
  let 原生任务存档: Record<string, unknown> | null = null;
  if (是对象(任务存档) && 任务存档.版本 === 1 && 是对象(任务存档.任务) && Array.isArray(任务存档.已错过)) {
    原生任务存档 = JSON.parse(JSON.stringify(任务存档)) as Record<string, unknown>;
  }

  const 朝向源 = 内容.朝向;
  const 武器源 = 内容.当前武器;
  const 秒数源 = 内容.游玩秒数;
  const 地名源 = 内容.地名;

  return {
    成功: true,
    请求: {
      槽位,
      位置: 取加载位置(内容.位置),
      朝向: 有限数(朝向源) ? 归一朝向(朝向源) : null,
      当前武器: 是武器编号(武器源) ? 武器源 : null,
      任务进度,
      原生任务存档,
      游玩秒数: 整数在(秒数源, 0, 加载游玩秒数上限) ? 秒数源 as number : 0,
      地名: typeof 地名源 === 'string' ? 地名源.slice(0, 加载地名长度) : '',
      任务存档无效: 任务存档 !== undefined && 任务存档 !== null && 原生任务存档 === null,
      越权字段: 越权字段明细(消息)
    }
  };
}

export function 过滤任务进度(项们: readonly 存档任务项[]): 任务过滤结果 {
  const 通过: 存档任务项[] = [];
  const 剔除: string[] = [];
  for (const 项 of 项们) {
    const 总步数 = 任务步数表.get(项.id);
    if (总步数 === undefined) {
      剔除.push(`任务进度: ${项.id} 不在任务表里，已剔除`);
      continue;
    }
    const 步骤 = Math.floor(项.步骤);
    if (!Number.isSafeInteger(步骤) || 步骤 < 0 || 步骤 > 总步数) {
      剔除.push(`任务进度: ${项.id} 步骤 ${项.步骤} 超出 0-${总步数}，已剔除`);
      continue;
    }
    if (通过.some(已有 => 已有.id === 项.id)) {
      剔除.push(`任务进度: ${项.id} 重复提交，已剔除`);
      continue;
    }
    通过.push({ id: 项.id, 状态: 项.状态.trim(), 步骤 });
  }
  return { 通过, 剔除 };
}

export function 位置在边界外(位置: 恢复位置): boolean {
  return 位置.x < 城市边界.最小X || 位置.x > 城市边界.最大X || 位置.z < 城市边界.最小Z || 位置.z > 城市边界.最大Z || 位置.y < 城市边界.最低高度 || 位置.y > 城市边界.最高高度;
}

export function 水平距离(甲: 恢复位置, 乙: 恢复位置): number {
  return Math.hypot(甲.x - 乙.x, 甲.z - 乙.z);
}
