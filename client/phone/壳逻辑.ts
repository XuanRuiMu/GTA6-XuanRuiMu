import { 格式化游戏时钟 } from '../../shared/domain/世界时钟.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

export type 壁纸编号 = 'liquid' | 'pearl' | 'aurora' | 'ocean' | 'sunset' | 'forest';
export type 手机主题模式 = '自动' | '浅色' | '深色';
export type 手机色调 = 'light' | 'dark';
export type 玻璃模式 = 'full' | 'lite';
export type 壳浮层 = '无' | '控制中心' | '通知中心' | '切换器' | '搜索' | '设置';
export type 手势动作 = '解锁' | '回主屏' | '打开通知中心' | '打开控制中心' | '关闭浮层' | '切换器' | '返回' | '无';
export type 灵动岛种类 = '来电' | '电台' | '通知' | '音量' | '空闲';
export type 画质档位 = 'low' | 'medium' | 'high';

export type 手机壳设置 = {
  锁屏: boolean;
  壁纸: 壁纸编号;
  主题: 手机主题模式;
  少玻璃: boolean;
  亮度: number;
  音量: number;
  手电筒: boolean;
};

export type 灵动岛状态 = { 种类: 灵动岛种类; 主文本: string; 副文本: string };

export const 手机壳存储键 = 'leonida.phone.shell';

export const 壁纸列表: readonly { 编号: 壁纸编号; 名称键: string }[] = Object.freeze([
  Object.freeze({ 编号: 'liquid' as const, 名称键: '手机.壳.壁纸.liquid' }),
  Object.freeze({ 编号: 'pearl' as const, 名称键: '手机.壳.壁纸.pearl' }),
  Object.freeze({ 编号: 'aurora' as const, 名称键: '手机.壳.壁纸.aurora' }),
  Object.freeze({ 编号: 'ocean' as const, 名称键: '手机.壳.壁纸.ocean' }),
  Object.freeze({ 编号: 'sunset' as const, 名称键: '手机.壳.壁纸.sunset' }),
  Object.freeze({ 编号: 'forest' as const, 名称键: '手机.壳.壁纸.forest' })
]);

export const 默认手机壳设置: 手机壳设置 = Object.freeze({
  锁屏: true,
  壁纸: 'liquid',
  主题: '自动',
  少玻璃: false,
  亮度: 100,
  音量: 0.5,
  手电筒: false
});

const 主题模式表: readonly 手机主题模式[] = ['自动', '浅色', '深色'];

function 夹(值: number, 下限: number, 上限: number): number {
  return Math.min(上限, Math.max(下限, 值));
}

export function 计算亮度值(原始: unknown): number {
  if (原始 === null || 原始 === undefined || 原始 === '') return 100;
  const 数 = Number(原始);
  if (!Number.isFinite(数)) return 100;
  return Math.round(夹(数, 30, 100));
}

export function 计算音量值(原始: unknown): number {
  if (原始 === null || 原始 === undefined || 原始 === '') return 0.5;
  const 数 = Number(原始);
  if (!Number.isFinite(数)) return 0.5;
  return 夹(数, 0, 1);
}

export function 亮度遮罩透明度(亮度: number): number {
  return (100 - 计算亮度值(亮度)) / 100 * 0.7;
}

export function 规整手机壳设置(原始: unknown): 手机壳设置 {
  if (!原始 || typeof 原始 !== 'object') return { ...默认手机壳设置 };
  const 记录 = 原始 as Record<string, unknown>;
  const 壁纸 = 壁纸列表.some(项 => 项.编号 === 记录.壁纸) ? 记录.壁纸 as 壁纸编号 : 默认手机壳设置.壁纸;
  const 主题 = 主题模式表.includes(记录.主题 as 手机主题模式) ? 记录.主题 as 手机主题模式 : 默认手机壳设置.主题;
  const 亮度 = typeof 记录.亮度 === 'number' && Number.isFinite(记录.亮度) ? 计算亮度值(记录.亮度) : 默认手机壳设置.亮度;
  const 音量 = typeof 记录.音量 === 'number' && Number.isFinite(记录.音量) && 记录.音量 >= 0 && 记录.音量 <= 1 ? 记录.音量 : 默认手机壳设置.音量;
  return {
    锁屏: typeof 记录.锁屏 === 'boolean' ? 记录.锁屏 : 默认手机壳设置.锁屏,
    壁纸,
    主题,
    少玻璃: typeof 记录.少玻璃 === 'boolean' ? 记录.少玻璃 : 默认手机壳设置.少玻璃,
    亮度,
    音量,
    手电筒: typeof 记录.手电筒 === 'boolean' ? 记录.手电筒 : 默认手机壳设置.手电筒
  };
}

export function 判定玻璃模式(输入: { 画质?: string | null; 减少动效?: boolean; 少玻璃?: boolean; 支持滤镜?: boolean }): 玻璃模式 {
  const 全量 = 输入.画质 === 'high' && 输入.减少动效 !== true && 输入.少玻璃 !== true && 输入.支持滤镜 === true;
  return 全量 ? 'full' : 'lite';
}

export function 判定手势(输入: {
  dx: number;
  dy: number;
  起点X: number;
  起点Y: number;
  宽: number;
  高: number;
  锁屏: boolean;
  浮层: 壳浮层;
  在应用: boolean;
}): 手势动作 {
  const { dx, dy, 起点X, 起点Y, 宽, 高, 锁屏, 浮层, 在应用 } = 输入;
  if (锁屏) return dy < -30 ? '解锁' : '无';
  if (浮层 !== '无') return dy > 40 ? '关闭浮层' : '无';
  if (起点Y < 70 && dy > 50) return 起点X < 宽 * 0.45 ? '打开通知中心' : '打开控制中心';
  if (在应用 && 起点X < 28 && dx > 60) return '返回';
  if (起点Y > 高 - 90 && dy < -70) return 在应用 ? '回主屏' : '切换器';
  return '无';
}

export function 最近应用更新(列表: readonly string[], 编号: string, 上限 = 8): string[] {
  const 限 = Math.max(1, Math.floor(上限));
  return [编号, ...列表.filter(项 => 项 !== 编号)].slice(0, 限);
}

export function 最近应用移除(列表: readonly string[], 编号: string): string[] {
  return 列表.filter(项 => 项 !== 编号);
}

export function 判定灵动岛(输入: {
  来电?: { 名称: string; 状态: '来电' | '接听' | '挂断' } | null;
  电台?: { 台标: string; 曲目: string } | null;
  通知数?: number;
  音量调节?: number | null;
}): 灵动岛状态 {
  const 来电 = 输入.来电;
  if (来电 && 来电.状态 !== '挂断') return { 种类: '来电', 主文本: 来电.名称, 副文本: 来电.状态 };
  if (typeof 输入.音量调节 === 'number' && Number.isFinite(输入.音量调节)) {
    return { 种类: '音量', 主文本: String(Math.round(夹(输入.音量调节, 0, 1) * 100)), 副文本: '音量' };
  }
  const 电台 = 输入.电台;
  if (电台) return { 种类: '电台', 主文本: 电台.台标, 副文本: 电台.曲目 };
  const 通知数 = Math.max(0, Math.floor(Number(输入.通知数) || 0));
  if (通知数 > 0) return { 种类: '通知', 主文本: String(通知数), 副文本: '通知' };
  return { 种类: '空闲', 主文本: '', 副文本: '' };
}

export function 锁屏时间文本(游戏分钟: unknown): string {
  const 数 = Number(游戏分钟);
  return 格式化游戏时钟(Number.isFinite(数) ? 数 : 0);
}

export function 锁屏日期文本(日期: Date, 语言: string): string {
  const 有效 = 日期 instanceof Date && Number.isFinite(日期.getTime()) ? 日期 : new Date(2026, 11, 22, 10, 0);
  const 区域 = 语言 || 'zh-CN';
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      return new Intl.DateTimeFormat(区域, { month: 'long', day: 'numeric', weekday: 'long' }).format(有效);
    }
  } catch (错误) { 记录静默异常('手机', '锁屏日期本地化失败', 错误, { 频控: 60 }); }
  const 月 = 有效.getMonth() + 1;
  const 日 = 有效.getDate();
  if (区域.toLowerCase().startsWith('zh')) return `${月}月${日}日`;
  const 英文月 = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${英文月[有效.getMonth()]} ${日}`;
}

export function 主题解析(模式: 手机主题模式, 游戏主题: string | undefined, 系统深色?: boolean): 手机色调 {
  if (模式 === '深色') return 'dark';
  if (模式 === '浅色') return 'light';
  if (游戏主题 === 'light') return 'light';
  if (游戏主题 === 'dark') return 'dark';
  return 系统深色 === false ? 'light' : 'dark';
}

export function 解析画质档位(原始: unknown): 画质档位 {
  const 值 = typeof 原始 === 'string' ? 原始.trim().toLowerCase() : '';
  if (值 === 'low' || 值 === 'medium' || 值 === 'high') return 值;
  return 'high';
}
