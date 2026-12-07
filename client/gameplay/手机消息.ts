export type 短信条目 = {
  编号: string;
  联系人键: string;
  正文键: string;
  参数: Record<string, string>;
  时间: number;
  已读: boolean;
};

export type 短信会话 = {
  联系人键: string;
  条目: 短信条目[];
  未读: number;
  最后时间: number;
};

export type 邮件条目 = {
  编号: string;
  标题键: string;
  正文键: string;
  参数: Record<string, string>;
  已读: boolean;
};

export const 推送间隔毫秒 = 5 * 60 * 1000;

export const 固定联系人键 = Object.freeze(['手机.短信.联系人.卡尔', '手机.短信.联系人.布莱恩', '手机.短信.联系人.曼迪']);

export function 归一化短信(原始: unknown): 短信条目[] {
  if (!Array.isArray(原始)) return [];
  const 结果: 短信条目[] = [];
  for (const 项 of 原始) {
    if (!项 || typeof 项 !== 'object') continue;
    const 记录 = 项 as Partial<短信条目>;
    if (typeof 记录.编号 !== 'string' || !记录.编号) continue;
    if (typeof 记录.联系人键 !== 'string' || !记录.联系人键) continue;
    if (typeof 记录.正文键 !== 'string' || !记录.正文键) continue;
    const 时间 = Number(记录.时间);
    if (!Number.isFinite(时间) || 时间 <= 0) continue;
    const 参数: Record<string, string> = {};
    if (记录.参数 && typeof 记录.参数 === 'object' && !Array.isArray(记录.参数)) {
      for (const [键, 值] of Object.entries(记录.参数)) if (typeof 值 === 'string') 参数[键] = 值;
    }
    结果.push({ 编号: 记录.编号, 联系人键: 记录.联系人键, 正文键: 记录.正文键, 参数, 时间, 已读: 记录.已读 === true });
  }
  return 结果.sort((甲, 乙) => 甲.时间 - 乙.时间);
}

export function 归并短信(条目列表: readonly 短信条目[]): 短信会话[] {
  const 索引 = new Map<string, 短信会话>();
  for (const 条目 of 条目列表) {
    const 会话 = 索引.get(条目.联系人键) ?? { 联系人键: 条目.联系人键, 条目: [], 未读: 0, 最后时间: 0 };
    会话.条目.push(条目);
    会话.最后时间 = Math.max(会话.最后时间, 条目.时间);
    if (!条目.已读) 会话.未读 += 1;
    索引.set(条目.联系人键, 会话);
  }
  return [...索引.values()].sort((甲, 乙) => 乙.最后时间 - 甲.最后时间);
}

export function 未读总数(条目列表: readonly 短信条目[]): number {
  return 条目列表.reduce((合计, 条目) => 合计 + (条目.已读 ? 0 : 1), 0);
}

export function 标记联系人已读(条目列表: readonly 短信条目[], 联系人键: string): 短信条目[] {
  return 条目列表.map(条目 => (条目.联系人键 === 联系人键 && !条目.已读 ? { ...条目, 已读: true } : { ...条目 }));
}

export function 应当推送(上次时间: number | undefined, 现在: number, 间隔: number = 推送间隔毫秒): boolean {
  if (!Number.isFinite(现在)) return false;
  if (!Number.isFinite(Number(上次时间))) return true;
  return 现在 - Number(上次时间) >= Math.max(0, 间隔);
}

export function 会话预览(条目: 短信条目 | undefined, 上限 = 26): string {
  if (!条目) return '';
  const 文本 = 条目.参数.预览 ?? 条目.参数.任务 ?? 条目.参数.金额 ?? '';
  return 文本.length > 上限 ? `${文本.slice(0, 上限)}…` : 文本;
}

export function 时间日期(时间: number): string {
  if (!Number.isFinite(时间) || 时间 <= 0) return '';
  const 日期 = new Date(时间);
  const 时分 = `${String(日期.getHours()).padStart(2, '0')}:${String(日期.getMinutes()).padStart(2, '0')}`;
  return `${日期.getMonth() + 1}/${日期.getDate()} ${时分}`;
}

export function 初始短信(现在: number): 短信条目[] {
  const 分钟 = 60 * 1000;
  return [
    { 编号: 'sms-seed-1', 联系人键: '手机.短信.联系人.卡尔', 正文键: '手机.短信.卡尔.开场', 参数: {}, 时间: 现在 - 96 * 分钟, 已读: true },
    { 编号: 'sms-seed-2', 联系人键: '手机.短信.联系人.卡尔', 正文键: '手机.短信.卡尔.要约', 参数: {}, 时间: 现在 - 88 * 分钟, 已读: false },
    { 编号: 'sms-seed-3', 联系人键: '手机.短信.联系人.布莱恩', 正文键: '手机.短信.布莱恩.收租', 参数: {}, 时间: 现在 - 52 * 分钟, 已读: false },
    { 编号: 'sms-seed-4', 联系人键: '手机.短信.联系人.曼迪', 正文键: '手机.短信.曼迪.家具', 参数: {}, 时间: 现在 - 21 * 分钟, 已读: false }
  ];
}

export function 计数值(值: unknown): string {
  const 数值 = Number(值);
  if (!Number.isFinite(数值)) return '0';
  return String(Math.max(0, Math.trunc(数值)));
}

export function 生成邮件(收藏总数: number, 收藏类型数: number, 竞速场地数: number, 竞速最低价: number, 玩法数: number): 邮件条目[] {
  return [
    { 编号: 'mail-collect', 标题键: '手机.邮件.收藏线索.标题', 正文键: '手机.邮件.收藏线索.正文', 参数: { 总数: 计数值(收藏总数), 类型: 计数值(收藏类型数) }, 已读: false },
    { 编号: 'mail-race', 标题键: '手机.邮件.竞速邀请.标题', 正文键: '手机.邮件.竞速邀请.正文', 参数: { 场地: 计数值(竞速场地数), 价格: 计数值(竞速最低价) }, 已读: false },
    { 编号: 'mail-activity', 标题键: '手机.邮件.支线情报.标题', 正文键: '手机.邮件.支线情报.正文', 参数: { 玩法: 计数值(玩法数) }, 已读: true },
    { 编号: 'mail-welcome', 标题键: '手机.邮件.欢迎.标题', 正文键: '手机.邮件.欢迎.正文', 参数: {}, 已读: true }
  ];
}

export function 未读邮件数(邮件: readonly 邮件条目[]): number {
  return 邮件.reduce((合计, 条目) => 合计 + (条目.已读 ? 0 : 1), 0);
}

export type 邮件状态 = { 已读: string[]; 归档: string[]; 已删: string[] };

export function 规整邮件状态(原始: unknown): 邮件状态 {
  const 取列 = (值: unknown): string[] => Array.isArray(值) ? 值.filter((项): 项 is string => typeof 项 === 'string' && 项.length > 0 && 项.length <= 64) : [];
  const 记录 = 原始 && typeof 原始 === 'object' ? 原始 as Record<string, unknown> : {};
  return { 已读: 取列(记录.已读), 归档: 取列(记录.归档), 已删: 取列(记录.已删) };
}

export function 切换集合(列表: readonly string[], 编号: string): string[] {
  return 列表.includes(编号) ? 列表.filter(项 => 项 !== 编号) : [...列表, 编号];
}

export function 未读信件数(信件编号列表: readonly string[], 状态: 邮件状态): number {
  return 信件编号列表.reduce((合计, 编号) => 合计 + (状态.已读.includes(编号) || 状态.已删.includes(编号) ? 0 : 1), 0);
}

export function 可见信件(信件编号列表: readonly string[], 状态: 邮件状态, 仅归档: boolean): string[] {
  return 信件编号列表.filter(编号 => !状态.已删.includes(编号) && 状态.归档.includes(编号) === 仅归档);
}

export function 规整信件状态(原始: unknown): string[] {
  if (!Array.isArray(原始)) return [];
  return [...new Set(原始.filter((项): 项 is string => typeof 项 === 'string' && 项.length > 0 && 项.length <= 64))];
}
