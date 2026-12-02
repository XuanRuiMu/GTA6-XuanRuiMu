export const 存档版本 = 1;
export const 存档槽位数量 = 3;
export const 自动存档槽位 = 'auto';

export type 存档位置 = { x: number; y: number; z: number };
export type 存档任务项 = { id: string; 状态: string; 步骤: number };
export type 存档物品项 = { 物品: string; 数量: number };

export type 存档内容 = {
  角色: string;
  位置: 存档位置;
  朝向: number;
  现金: number;
  银行: number;
  武器: Record<string, { magazine: number; reserve: number }>;
  当前武器: string;
  任务进度: 存档任务项[];
  原生任务存档: Record<string, unknown> | null;
  物品栏: 存档物品项[];
  收藏: string[];
  载具: string;
  游玩秒数: number;
  游戏时间分钟: number;
  进度: number;
  地名: string;
};

export type 存档文件 = { 版本: number; 保存时间: number; 校验: string; 内容: 存档内容 };

export type 存档错误 = '格式' | '缺版本' | '版本过新' | '版本过旧' | '校验不符' | '字段缺失';

export type 解析结果 = { 成功: true; 存档: 存档文件 } | { 成功: false; 原因: 存档错误 };

export const 槽位清单: readonly string[] = Object.freeze(['1', '2', '3', 自动存档槽位]);

const 有限 = (值: unknown, 回退 = 0): number => { const 数 = Number(值); return Number.isFinite(数) ? 数 : 回退; };
const 整数 = (值: unknown, 回退 = 0): number => Math.max(0, Math.floor(有限(值, 回退)));
const 文本 = (值: unknown, 上限 = 64): string => (typeof 值 === 'string' ? 值.slice(0, 上限) : '');

export function 是槽位(槽位: unknown): boolean {
  return typeof 槽位 === 'string' && (槽位清单 as readonly string[]).includes(槽位);
}

export function 槽位标题键(槽位: string): string {
  return 槽位 === 自动存档槽位 ? '存档.槽位.自动' : '存档.槽位.编号';
}

export function 校验和(内容文本: string): string {
  let 值 = 0x811c9dc5;
  for (let i = 0; i < 内容文本.length; i++) {
    值 ^= 内容文本.charCodeAt(i);
    值 = Math.imul(值, 0x01000193) >>> 0;
  }
  return 值.toString(16).padStart(8, '0');
}

export function 规范化内容(原始: unknown): 存档内容 | null {
  if (!原始 || typeof 原始 !== 'object') return null;
  const 源 = 原始 as Record<string, unknown>;
  const 位置源 = (源.位置 ?? {}) as Record<string, unknown>;
  const x = Number(位置源.x);
  const z = Number(位置源.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const 任务源 = Array.isArray(源.任务进度) ? 源.任务进度 : [];
  const 物品源 = Array.isArray(源.物品栏) ? 源.物品栏 : [];
  const 收藏源 = Array.isArray(源.收藏) ? 源.收藏 : [];
  const 武器源 = (源.武器 && typeof 源.武器 === 'object' ? 源.武器 : {}) as Record<string, unknown>;
  const 武器: Record<string, { magazine: number; reserve: number }> = {};
  for (const [编号, 值] of Object.entries(武器源).slice(0, 32)) {
    const 记录 = (值 ?? {}) as Record<string, unknown>;
    武器[文本(编号, 32)] = { magazine: 整数(记录.magazine), reserve: 整数(记录.reserve) };
  }
  return {
    角色: 文本(源.角色, 24) || 'lucia',
    位置: { x, y: 有限(位置源.y, 0), z },
    朝向: 有限(源.朝向, 0),
    现金: 整数(源.现金),
    银行: 整数(源.银行),
    武器,
    当前武器: 文本(源.当前武器, 32),
    原生任务存档: 源.原生任务存档 && typeof 源.原生任务存档 === 'object' ? JSON.parse(JSON.stringify(源.原生任务存档)) as Record<string, unknown> : null,
    任务进度: 任务源
      .map((项) => {
        const 记录 = (项 ?? {}) as Record<string, unknown>;
        const id = 文本(记录.id, 48);
        if (!id) return null;
        return { id, 状态: 文本(记录.状态, 16) || '未接取', 步骤: 整数(记录.步骤) };
      })
      .filter((项): 项 is 存档任务项 => 项 !== null)
      .slice(0, 200),
    物品栏: 物品源
      .map((项) => {
        const 记录 = (项 ?? {}) as Record<string, unknown>;
        const 物品 = 文本(记录.物品, 48);
        if (!物品) return null;
        return { 物品, 数量: 整数(记录.数量) };
      })
      .filter((项): 项 is 存档物品项 => 项 !== null)
      .slice(0, 100),
    收藏: 收藏源.map((项) => 文本(项, 64)).filter((项) => 项.length > 0).slice(0, 500),
    载具: 文本(源.载具, 48),
    游玩秒数: 整数(源.游玩秒数),
    游戏时间分钟: 整数(源.游戏时间分钟),
    进度: Math.max(0, Math.min(100, Math.round(有限(源.进度)))),
    地名: 文本(源.地名, 64)
  };
}

export function 序列化存档(内容: 存档内容, 保存时间 = Date.now()): string {
  const 内容文本 = JSON.stringify(内容);
  return JSON.stringify({ 版本: 存档版本, 保存时间: 整数(保存时间), 校验: 校验和(内容文本), 内容 });
}

export function 解析存档(文本值: unknown): 解析结果 {
  if (typeof 文本值 !== 'string' || 文本值.length === 0) return { 成功: false, 原因: '格式' };
  let 原始: unknown;
  try { 原始 = JSON.parse(文本值); } catch { return { 成功: false, 原因: '格式' }; }
  if (!原始 || typeof 原始 !== 'object') return { 成功: false, 原因: '格式' };
  const 记录 = 原始 as Record<string, unknown>;
  if (记录.版本 === undefined || 记录.版本 === null) return { 成功: false, 原因: '缺版本' };
  const 版本 = Number(记录.版本);
  if (!Number.isFinite(版本)) return { 成功: false, 原因: '缺版本' };
  if (版本 > 存档版本) return { 成功: false, 原因: '版本过新' };
  if (版本 < 1) return { 成功: false, 原因: '版本过旧' };
  const 内容 = 规范化内容(记录.内容);
  if (!内容) return { 成功: false, 原因: '字段缺失' };
  const 校验 = 文本(记录.校验, 16);
  if (!校验 || 校验 !== 校验和(JSON.stringify(记录.内容))) return { 成功: false, 原因: '校验不符' };
  return { 成功: true, 存档: { 版本, 保存时间: 整数(记录.保存时间), 校验, 内容 } };
}

export function 错误文案键(原因: 存档错误): string {
  if (原因 === '版本过新') return '存档.错误.版本过新';
  if (原因 === '版本过旧') return '存档.错误.版本过旧';
  if (原因 === '校验不符') return '存档.错误.校验不符';
  if (原因 === '字段缺失') return '存档.错误.字段缺失';
  if (原因 === '缺版本') return '存档.错误.缺版本';
  return '存档.错误.格式';
}

export function 格式化时长(秒: number): string {
  const 总 = Math.max(0, Math.floor(有限(秒)));
  const 时 = Math.floor(总 / 3600);
  const 分 = Math.floor((总 % 3600) / 60);
  if (时 > 0) return `${时}:${String(分).padStart(2, '0')}`;
  return `${分}:${String(总 % 60).padStart(2, '0')}`;
}

export function 格式化游戏时间(分钟: number): string {
  const 总 = Math.max(0, Math.floor(有限(分钟))) % (24 * 60);
  return `${String(Math.floor(总 / 60)).padStart(2, '0')}:${String(总 % 60).padStart(2, '0')}`;
}

export function 摘要(内容: 存档内容): { 角色: string; 游戏时间: string; 游玩时长: string; 进度: string; 地名: string } {
  return {
    角色: 内容.角色.toUpperCase(),
    游戏时间: 格式化游戏时间(内容.游戏时间分钟),
    游玩时长: 格式化时长(内容.游玩秒数),
    进度: `${内容.进度}%`,
    地名: 内容.地名 || '—'
  };
}

export type 差异项 = { 字段: string; 期望: string; 实际: string };

const 任务签名 = (列表: readonly 存档任务项[]): string =>
  [...列表].map((项) => `${项.id}:${项.状态}:${项.步骤}`).sort().join('|');

const 物品数量合计 = (列表: readonly 存档物品项[]): number =>
  列表.reduce((和, 项) => 和 + Math.max(0, 项.数量), 0);

export function 比较五项(期望: 存档内容, 实际: 存档内容): { 一致: boolean; 差异: 差异项[] } {
  const 差异: 差异项[] = [];
  const 位置差 = Math.hypot(期望.位置.x - 实际.位置.x, 期望.位置.y - 实际.位置.y, 期望.位置.z - 实际.位置.z);
  if (!(位置差 <= 0.05)) {
    差异.push({
      字段: '位置',
      期望: `${期望.位置.x.toFixed(1)}, ${期望.位置.z.toFixed(1)}`,
      实际: `${实际.位置.x.toFixed(1)}, ${实际.位置.z.toFixed(1)}`
    });
  }
  if (期望.现金 !== 实际.现金) 差异.push({ 字段: '现金', 期望: String(期望.现金), 实际: String(实际.现金) });
  if (任务签名(期望.任务进度) !== 任务签名(实际.任务进度)) {
    差异.push({ 字段: '任务进度', 期望: `${期望.任务进度.length} 项`, 实际: `${实际.任务进度.length} 项` });
  }
  const 期望数量 = 物品数量合计(期望.物品栏);
  const 实际数量 = 物品数量合计(实际.物品栏);
  if (期望数量 !== 实际数量) 差异.push({ 字段: '物品栏', 期望: String(期望数量), 实际: String(实际数量) });
  if (期望.收藏.length !== 实际.收藏.length) {
    差异.push({ 字段: '收藏', 期望: `${期望.收藏.length} 件`, 实际: `${实际.收藏.length} 件` });
  }
  return { 一致: 差异.length === 0, 差异 };
}

export type 恢复报告 = {
  成功: boolean;
  已恢复: string[];
  未恢复: Array<{ 字段: string; 原因: string }>;
};
