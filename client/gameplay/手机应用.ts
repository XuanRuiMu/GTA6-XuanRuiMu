import { 商店表 } from '../../shared/domain/商店实体.js';
import { 铃声表, 取铃声, 手机存储 } from './手机数据.js';
import { 目的地注册表 } from '../../shared/domain/罪恶都市世界.js';
import { 存取参数 } from '../../shared/domain/经济领域.js';

export type 手机应用编号 = 'home' | 'photos' | 'friends' | 'missions' | 'travel' | 'camera' | 'news' | 'ringtones' | 'bank' | 'stats' | 'shorts' | 'music' | 'map' | 'messages' | 'mail';
export type 手机应用 = { 编号: Exclude<手机应用编号, 'home'>; 标题键: string; 摘要键: string; 色相: number };
export type 手机页面 = { 应用: 手机应用编号; 参数?: string };

export const 带参数应用: ReadonlySet<string> = new Set(['photos', 'news', 'messages', 'mail']);

const 应用定义: readonly 手机应用[] = Object.freeze(([
  { 编号: 'photos', 标题键: '手机.木兰纪元', 摘要键: '手机.应用.相册', 色相: 158 },
  { 编号: 'friends', 标题键: '好友', 摘要键: '手机.应用.好友', 色相: 212 },
  { 编号: 'missions', 标题键: '手机.任务', 摘要键: '手机.应用.任务', 色相: 36 },
  { 编号: 'travel', 标题键: '手机.出行', 摘要键: '手机.应用.出行', 色相: 188 },
  { 编号: 'camera', 标题键: '手机.镜头', 摘要键: '手机.应用.镜头', 色相: 268 },
  { 编号: 'news', 标题键: '手机.新闻', 摘要键: '手机.应用.新闻', 色相: 352 },
  { 编号: 'ringtones', 标题键: '手机.铃声', 摘要键: '手机.应用.铃声', 色相: 82 },
  { 编号: 'bank', 标题键: '银行', 摘要键: '手机.应用.银行', 色相: 142 },
  { 编号: 'stats', 标题键: '统计.标题', 摘要键: '手机.应用.统计', 色相: 270 },
  { 编号: 'shorts', 标题键: '手机.短视频', 摘要键: '手机.应用.短视频', 色相: 318 },
  { 编号: 'music', 标题键: '手机.音乐', 摘要键: '手机.应用.音乐', 色相: 220 },
  { 编号: 'map', 标题键: '手机.地图', 摘要键: '手机.应用.地图', 色相: 195 },
  { 编号: 'messages', 标题键: '手机.短信', 摘要键: '手机.应用.短信', 色相: 132 },
  { 编号: 'mail', 标题键: '手机.邮件', 摘要键: '手机.应用.邮件', 色相: 42 },
] satisfies 手机应用[]).map(应用 => Object.freeze(应用)));

export class 手机应用注册表 {
  列表(): 手机应用[] { return 应用定义.map(应用 => ({ ...应用 })); }
  获取(编号: string): 手机应用 | undefined { return 应用定义.find(应用 => 应用.编号 === 编号); }
}

export class 手机页面栈 {
  private readonly 页面: 手机页面[] = [{ 应用: 'home' }];
  当前(): 手机页面 { return { ...this.页面[this.页面.length - 1] }; }
  历史(): 手机页面[] { return this.页面.map(页面 => ({ ...页面 })); }
 打开(应用: 手机应用编号, 参数?: string): void {
    const 当前 = this.当前();
    if (应用 === 'home') { this.重置(); return; }
    if (参数 && 带参数应用.has(应用)) {
      if (当前.应用 === 应用 && 当前.参数 === 参数) return;
      if (this.页面.some(页面 => 页面.应用 === 应用 && 页面.参数 === 参数)) {
        this.页面.splice(0, this.页面.length, { 应用: 'home' }, { 应用 }, { 应用, 参数 });
        return;
      }
      this.页面.push({ 应用, 参数 });
    } else if (当前.应用 !== 应用 || 当前.参数 !== 参数) {
      this.页面.push({ 应用, 参数 });
    }
    if (this.页面.length > 32) {
      const 当前页面 = this.当前();
      this.页面.splice(0, this.页面.length, { 应用: 'home' });
      if (带参数应用.has(当前页面.应用)) this.页面.push({ 应用: 当前页面.应用 });
      this.页面.push(当前页面);
    }
  }
  返回(): boolean {
    if (this.页面.length <= 1) return false;
    this.页面.pop();
    return true;
  }
  重置(): void { this.页面.splice(0, this.页面.length, { 应用: 'home' }); }
}

export class 手机焦点 {
  private 序号 = 0;
  private 数量: number;
  private readonly 确认回调: (序号: number) => void;
  constructor(数量: number, 确认回调: (序号: number) => void) {
    this.数量 = Math.max(0, 数量);
    this.确认回调 = 确认回调;
  }
  当前(): number { return this.数量 ? this.序号 : 0; }
  设置数量(数量: number): void {
    this.数量 = Math.max(0, 数量);
    this.序号 = this.数量 ? Math.min(this.序号, this.数量 - 1) : 0;
  }
  下(): void { if (this.数量) this.序号 = (this.序号 + 1) % this.数量; }
  上(): void { if (this.数量) this.序号 = (this.序号 + this.数量 - 1) % this.数量; }
  设置(序号: number): void { if (this.数量 && Number.isInteger(序号)) this.序号 = Math.max(0, Math.min(序号, this.数量 - 1)); }
  确认(): void { if (this.数量) this.确认回调(this.序号); }
}

export type 铃声存储 = { 读取(键: string): string | null; 保存(键: string, 值: string): void };
export type 手机手柄动作 = 'up' | 'down' | 'confirm' | 'back' | '标签左' | '标签右';

export class 手机手柄 {
  private 上帧 = [false, false, false, false, false, false];
  private readonly 待处理: 手机手柄动作[] = [];
  更新(按键: readonly boolean[]): 手机手柄动作 | null {
    const 当前 = [按键[12] === true, 按键[13] === true, 按键[0] === true, 按键[1] === true, 按键[4] === true, 按键[5] === true];
    for (const [序号, 动作] of (['up', 'down', 'confirm', 'back', '标签左', '标签右'] as const).entries()) if (当前[序号] && !this.上帧[序号]) this.待处理.push(动作);
    this.上帧 = 当前;
    return this.待处理.shift() ?? null;
  }
  重置(): void { this.上帧 = [false, false, false, false, false, false]; this.待处理.length = 0; }
}

export const 铃声列表: readonly string[] = Object.freeze(铃声表.map(项 => 项.编号));
export const 默认铃声 = 铃声列表[0];
export const 铃声存储键 = 手机存储.铃声;
export const 短信铃声存储键 = 手机存储.短信铃声;

export class 铃声设置 {
  private 铃声: string = 默认铃声;
  private readonly 存储: 铃声存储;
  private readonly 键: string;
  constructor(存储: 铃声存储, 键: string = 铃声存储键) {
    this.存储 = 存储;
    this.键 = 键;
    const 已保存 = 存储.读取(键);
    if (铃声列表.some(编号 => 编号 === 已保存)) this.铃声 = 已保存 || 默认铃声;
  }
  当前(): string { return this.铃声; }
  名称(): string { return this.当前定义().名称键; }
  当前定义() { return 取铃声(this.铃声); }
  设置(编号: string): boolean {
    if (!铃声列表.some(候选 => 候选 === 编号)) return false;
    this.铃声 = 编号;
    this.存储.保存(this.键, 编号);
    return true;
  }
}

export type 任务类型键 = '任务.类型.主线' | '任务.类型.陌生人' | '任务.类型.抢劫';
export function 任务类型键(类型: string): 任务类型键 {
  if (类型 === '陌生人') return '任务.类型.陌生人';
  if (类型 === '抢劫') return '任务.类型.抢劫';
  return '任务.类型.主线';
}

export type 任务进度 = { 当前: number; 总数: number };
export function 计算任务进度(状态: string, 步: number, 总步数: number): 任务进度 {
  const 总数 = Math.max(1, Number.isSafeInteger(总步数) && 总步数 > 0 ? 总步数 : 1);
  if (状态 === 'completed') return { 当前: 总数, 总数 };
  if (状态 !== 'active') return { 当前: 0, 总数 };
  const 已完成 = Number.isSafeInteger(步) && 步 > 0 ? 步 : 0;
  return { 当前: Math.min(总数, 已完成 + 1), 总数 };
}

export const 银行金额档位 = [100, 1000, 10000, '全部'] as const;
export type 银行金额档位 = typeof 银行金额档位[number];
export function 计算银行档位金额(档位: 银行金额档位, 可用: number, 单笔上限: number): number {
  const 上限 = Number.isSafeInteger(单笔上限) && 单笔上限 > 0 ? 单笔上限 : 0;
  const 余额 = Number.isSafeInteger(可用) && 可用 > 0 ? 可用 : 0;
  if (上限 <= 0) return 0;
  if (档位 === '全部') return Math.min(余额, 上限);
  if (!Number.isSafeInteger(档位) || 档位 <= 0) return 0;
  return Math.min(档位, 上限);
}
export function 银行档位可用(金额: number, 可用: number): boolean {
  const 余额 = Number.isSafeInteger(可用) && 可用 > 0 ? 可用 : 0;
  return Number.isSafeInteger(金额) && 金额 > 0 && 金额 <= 余额;
}

export type 银行状态 = 'offline' | 'ready' | 'error';
export class 银行资产状态 {
  private 现金: number | null = null;
  private 存款: number | null = null;
  private 当前状态: 银行状态 = 'offline';
  更新(数据: unknown): void {
    const 资产 = 数据 && typeof 数据 === 'object' ? 数据 as Record<string, unknown> : {};
    const 现金 = 资产.cash;
    const 存款 = 资产.bank;
    if (![现金, 存款].every(值 => typeof 值 === 'number' && Number.isSafeInteger(值) && 值 >= 0)) {
      this.离线();
      this.当前状态 = 'error';
      return;
    }
    this.现金 = 现金 as number;
    this.存款 = 存款 as number;
    this.当前状态 = 'ready';
  }
  离线(): void { this.现金 = null; this.存款 = null; this.当前状态 = 'offline'; }
  状态(): 银行状态 { return this.当前状态; }
  可见金额(): number | null { return this.当前状态 === 'ready' ? this.现金 : null; }
  可见存款(): number | null { return this.当前状态 === 'ready' ? this.存款 : null; }
}

export type 资讯条目 = { 编号: string; 任务编号: string; 标题键: string; 正文键: string };
export const 资讯条目: readonly 资讯条目[] = [
  { 编号: 'article-1', 任务编号: 'welcome-vice-city', 标题键: '手机.新闻.海滨标题', 正文键: '手机.新闻.海滨正文' },
  { 编号: 'article-2', 任务编号: 'ocean-drive-run', 标题键: '手机.新闻.速递标题', 正文键: '手机.新闻.速递正文' },
  { 编号: 'article-3', 任务编号: 'casino-opening', 标题键: '手机.新闻.赌场标题', 正文键: '手机.新闻.赌场正文' },
];

export type 图文条目 = { 编号: string; 标题键: string; 正文键: string; 图片: string; 来源键: string; 视频: null };
export const 图文条目: readonly 图文条目[] = [
  { 编号: 'city', 标题键: '手机.短视频.城市标题', 正文键: '手机.短视频.城市正文', 图片: 'textures/asphalt-diffuse.jpg', 来源键: '手机.短视频.城市来源', 视频: null },
  { 编号: 'character', 标题键: '手机.短视频.角色标题', 正文键: '手机.短视频.角色正文', 图片: 'models/source/lucia/textures/22_Bandana.Bandana_0.2_10_0_baseColor.jpeg', 来源键: '手机.短视频.角色来源', 视频: null },
  { 编号: 'environment', 标题键: '手机.短视频.环境标题', 正文键: '手机.短视频.环境正文', 图片: 'textures/bark-diffuse.jpg', 来源键: '手机.短视频.环境来源', 视频: null },
];

export type 统计项目键 = '主线' | '可选' | '收藏' | '发现' | '挑战' | '金牌';
export const 统计项目: readonly { 键: 统计项目键; 标签键: string }[] = [
  { 键: '主线', 标签键: '统计.主线' },
  { 键: '可选', 标签键: '统计.可选' },
  { 键: '收藏', 标签键: '统计.收藏' },
  { 键: '发现', 标签键: '统计.发现' },
  { 键: '挑战', 标签键: '统计.挑战' },
  { 键: '金牌', 标签键: '统计.金牌' },
];

export function 完成度百分比(value: unknown): number {
  const 数值 = Number(value);
  if (!Number.isFinite(数值)) return 0;
  return Math.round(Math.max(0, Math.min(1, 数值)) * 100);
}

export type 取款机点位 = {
  编号: string;
  名称键: string;
  商店id: string;
  商店名键: string;
  x: number;
  z: number;
  半径: number;
  来源: '当前街区块派生的可玩数据';
};

export const 取款机交互半径 = 4;

const 取款机定义 = [
  { 编号: 'atm-haibin', 名称键: '取款机.便利店', 商店id: 'BianLiDian', 目的地id: 'haibin', 对面: false },
  { 编号: 'atm-helipad', 名称键: '取款机.小银行', 商店id: 'XiaoYinHang', 目的地id: 'helipad', 对面: false },
  { 编号: 'atm-jiaowai', 名称键: '取款机.大金库', 商店id: 'DaJinKu', 目的地id: 'jiaowai', 对面: true }
] as const;

function 建取款机(定义: typeof 取款机定义[number]): 取款机点位 {
  const 商店 = 商店表[定义.商店id];
  const 目的地 = 目的地注册表.find(候选 => 候选.id === 定义.目的地id);
  let x = 商店.x;
  let z = 商店.z;
  if (目的地) {
    const 长度 = Math.hypot(商店.x - 目的地.x, 商店.z - 目的地.z);
    if (长度 > 0.001) {
      const 单位X = (商店.x - 目的地.x) / 长度;
      const 单位Z = (商店.z - 目的地.z) / 长度;
      const 偏移 = 定义.对面 ? 商店.radius + 2.5 : 1.5;
      const 起点 = 定义.对面 ? 商店 : 目的地;
      x = 起点.x + 单位X * 偏移;
      z = 起点.z + 单位Z * 偏移;
    }
  }
  return Object.freeze({ 编号: 定义.编号, 名称键: 定义.名称键, 商店id: 定义.商店id, 商店名键: 商店.titleKey, x, z, 半径: 取款机交互半径, 来源: '当前街区块派生的可玩数据' });
}

export const 取款机点位: readonly 取款机点位[] = Object.freeze(取款机定义.map(建取款机));

export function 最近取款机(位置: { x: number; z: number } | null | undefined): { 点位: 取款机点位; 距离: number } | null {
  if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return null;
  let 最近: { 点位: 取款机点位; 距离: number } | null = null;
  for (const 点位 of 取款机点位) {
    const 距离 = Math.hypot(位置.x - 点位.x, 位置.z - 点位.z);
    if (距离 > 点位.半径) continue;
    if (!最近 || 距离 < 最近.距离) 最近 = { 点位, 距离 };
  }
  return 最近;
}

export type 取款记录 = { 时间: number; 金额: number };
export type 取款问题 = '金额无效' | '单笔超限' | '余额不足' | '窗口超限';
export type 取款检查 = { ok: true; 金额: number } | { ok: false; 问题: 取款问题 };

export function 取款窗口合计(记录: readonly 取款记录[], 现在: number): number {
  if (!Number.isFinite(现在)) return 0;
  return 记录.filter(条目 => Number.isSafeInteger(条目.时间) && 条目.时间 > 0 && 现在 - 条目.时间 < 存取参数.窗口毫秒 && Number.isSafeInteger(条目.金额) && 条目.金额 > 0).reduce((合计, 条目) => 合计 + 条目.金额, 0);
}

export function 取款校验(金额: number, 可用存款: number, 记录: readonly 取款记录[], 现在: number): 取款检查 {
  if (!Number.isSafeInteger(金额) || 金额 <= 0) return { ok: false, 问题: '金额无效' };
  if (金额 > 存取参数.单笔上限) return { ok: false, 问题: '单笔超限' };
  const 存款 = Number.isSafeInteger(可用存款) && 可用存款 > 0 ? 可用存款 : 0;
  if (金额 > 存款) return { ok: false, 问题: '余额不足' };
  if (取款窗口合计(记录, 现在) + 金额 > 存取参数.窗口金额上限) return { ok: false, 问题: '窗口超限' };
  return { ok: true, 金额 };
}

export class 短视频播放器 {
  private readonly 帧数: number;
  private readonly 每帧毫秒: number;
  private 毫秒 = 0;
  private 播放 = true;
  constructor(帧数: number, 每帧毫秒 = 3500) {
    this.帧数 = Number.isSafeInteger(帧数) && 帧数 > 0 ? 帧数 : 1;
    this.每帧毫秒 = Number.isFinite(每帧毫秒) && 每帧毫秒 >= 250 ? Math.floor(每帧毫秒) : 3500;
  }
  推进(增量毫秒: number): boolean {
    if (!this.播放 || !Number.isFinite(增量毫秒) || 增量毫秒 <= 0) return false;
    const 前 = this.帧序号();
    this.毫秒 = (this.毫秒 + Math.min(增量毫秒, 60000)) % (this.每帧毫秒 * this.帧数);
    return this.帧序号() !== 前;
  }
  帧序号(): number { return Math.floor(this.毫秒 / this.每帧毫秒) % this.帧数; }
  进度(): number { return (this.毫秒 % this.每帧毫秒) / this.每帧毫秒; }
  总进度(): number { return this.毫秒 / (this.每帧毫秒 * this.帧数); }
  播放中(): boolean { return this.播放; }
  暂停(): void { this.播放 = false; }
  继续(): void { this.播放 = true; }
  切换(): boolean { this.播放 = !this.播放; return this.播放; }
  跳转(序号: number): void {
    if (!Number.isSafeInteger(序号)) return;
    const 目标 = ((序号 % this.帧数) + this.帧数) % this.帧数;
    this.毫秒 = 目标 * this.每帧毫秒;
  }
  下一帧(): void { this.跳转(this.帧序号() + 1); }
  上一帧(): void { this.跳转(this.帧序号() - 1); }
  重置(): void { this.毫秒 = 0; this.播放 = true; }
}

export type 手机数据状态 = '加载中' | '失败' | '空' | '就绪';

export type 数据状态输入 = { 已连接: boolean; 数量: number; 失败?: boolean };

export function 判定数据状态(输入: 数据状态输入): 手机数据状态 {
  if (输入.失败 === true) return '失败';
  if (!输入.已连接) return '加载中';
  return 输入.数量 > 0 ? '就绪' : '空';
}

export function 状态文案键(状态: 手机数据状态, 空文案键: string): string {
  if (状态 === '加载中') return '手机.加载中';
  if (状态 === '失败') return '手机.加载失败';
  if (状态 === '空') return 空文案键;
  return '';
}

export function 状态可重试(状态: 手机数据状态): boolean {
  return 状态 === '失败' || 状态 === '加载中';
}

export function 截断预览(文本: unknown, 最大字数 = 60): string {
  const 原文 = typeof 文本 === 'string' ? 文本.trim() : '';
  if (原文.length <= Math.max(1, 最大字数)) return 原文;
  return `${原文.slice(0, Math.max(1, 最大字数))}…`;
}

export function 应用网格列数(宽度: number, 最小格宽 = 120): number {
  const 可用 = Number.isFinite(宽度) ? Math.max(0, 宽度) : 0;
  if (可用 <= 0) return 1;
  return Math.max(1, Math.floor(可用 / Math.max(60, 最小格宽)));
}
