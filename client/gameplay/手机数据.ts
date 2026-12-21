import { 目的地注册表 } from '../../shared/domain/罪恶都市世界.js';
import { 电台表 } from '../audio/合成参数.js';
import { 成就注册表, type 成就定义, type 成就状态 } from '../../shared/domain/成就领域.js';
import { 分层账户上限 } from '../../shared/domain/经济领域.js';
import { 区域表, type 区域id } from '../../shared/domain/区域表.js';
import { 天气参数表, 选择下一天气, 取时刻时段, type 天气类型 } from '../../shared/domain/天气.js';
import { 取季节日程, 按游戏分钟取季节 } from '../../shared/domain/区域天气.js';
import { 取载具规格, 取售价, 取登记费 } from '../../shared/domain/车库领域.js';
import { 一天游戏分钟 } from '../../shared/domain/世界时钟.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

export const 手机存储 = Object.freeze({
  相册: 'leonida.mulanjiyuan',
  短信: 'leonida.phone.sms',
  邮件: 'leonida.phone.mailRead',
  邮件归档: 'leonida.phone.mailArchive',
  邮件删除: 'leonida.phone.mailDeleted',
  邮件状态存储: 'leonida.phone.mailState',
  铃声: 'leonida.phone.ringtone',
  短信铃声: 'leonida.phone.smsRingtone',
  应用顺序: 'leonida.phone.appOrder',
  银行流水: 'leonida.phone.ledger',
  银行目标: 'leonida.bank.goal',
  地图标记: 'leonida.phone.mapMarkers',
  地图筛选: 'leonida.phone.mapFilter',
  短视频: 'leonida.phone.shorts',
  短信线程: 'leonida.phone.threads',
  通知已读: 'leonida.phone.notifRead',
  行程历史: 'leonida.phone.rides',
  镜头: 'leonida.phone.lens',
  主题: 'leonida.phone.theme',
  同玩: 'leonida.phone.coPlay',
  屏蔽: 'leonida.phone.blocked',
  音乐收藏: 'leonida.phone.radioFav',
  成就结算: 'leonida.phone.achievementClaims',
  音量: 'leonida.phone.volume',
  社交联系人: 'leonida.phone.socialContacts',
  公告已读: 'leonida.phone.bulletinRead',
  杂志已读: 'leonida.phone.magazineRead',
  海报扫描: 'leonida.phone.posterScans',
  出行服务: 'leonida.phone.rideService',
  拉黑: 'leonida.phone.rideBan'
});

export function 夹(值: number, 最小: number, 最大: number): number {
  return Math.max(最小, Math.min(最大, 值));
}

export function 有限整数(值: unknown, 回退 = 0): number {
  const 数 = Number(值);
  return Number.isSafeInteger(数) && 数 >= 0 ? 数 : 回退;
}

export function 建随机种子(种子: number): () => number {
  let 状态 = (Number.isSafeInteger(种子) ? 种子 : 1) >>> 0 || 1;
  return () => {
    状态 = (状态 * 1664525 + 1013904223) >>> 0;
    return 状态 / 4294967296;
  };
}

export function 哈希文本(文本: string): number {
  let 哈希 = 2166136261;
  for (let 序号 = 0; 序号 < 文本.length; 序号++) {
    哈希 ^= 文本.charCodeAt(序号);
    哈希 = Math.imul(哈希, 16777619) >>> 0;
  }
  return 哈希 >>> 0;
}

export function 最近地点(x: number, z: number): { 键: string; 距离: number } {
  let 最近 = { 键: '地点.罪恶都市', 距离: Number.POSITIVE_INFINITY };
  if (!Number.isFinite(x) || !Number.isFinite(z)) return { ...最近, 距离: 0 };
  for (const 目的地 of 目的地注册表) {
    const 距离 = Math.hypot(x - 目的地.x, z - 目的地.z);
    if (距离 < 最近.距离) 最近 = { 键: 目的地.titleKey, 距离 };
  }
  return { 键: 最近.键, 距离: Math.round(最近.距离) };
}

export type 相册条目 = {
  id: string;
  image: string;
  createdAt: number;
  title: string;
  地点键: string;
  x?: number;
  z?: number;
  滤镜?: string;
  变焦?: number;
  姿势?: string;
  前置?: boolean;
};

export function 相册分组(条目: readonly 相册条目[]): Array<{ 地点键: string; 条目: 相册条目[] }> {
  const 索引 = new Map<string, 相册条目[]>();
  for (const 项 of [...条目].sort((甲, 乙) => 乙.createdAt - 甲.createdAt)) {
    const 键 = 项.地点键 || '地点.罪恶都市';
    const 列表 = 索引.get(键) ?? [];
    列表.push(项);
    索引.set(键, 列表);
  }
  return [...索引.entries()].map(([地点键, 条目列表]) => ({ 地点键, 条目: 条目列表 }));
}

export function 日期标签(时间: number): string {
  if (!Number.isFinite(时间) || 时间 <= 0) return '';
  const 日期 = new Date(时间);
  return `${日期.getFullYear()}/${日期.getMonth() + 1}/${日期.getDate()}`;
}

export function 相册按日分组(条目: readonly 相册条目[]): Array<{ 地点键: string; 条目: 相册条目[] }> {
  const 索引 = new Map<string, 相册条目[]>();
  for (const 项 of [...条目].sort((甲, 乙) => 乙.createdAt - 甲.createdAt)) {
    const 键 = 日期标签(项.createdAt);
    索引.set(键, [...(索引.get(键) ?? []), 项]);
  }
  return [...索引.entries()].map(([键, 列表]) => ({ 地点键: 键, 条目: 列表 }));
}

export function 时间长度(毫秒: number): string {
  const 总秒 = Math.max(0, Math.floor(有限整数(毫秒, 0) / 1000));
  const 小时 = Math.floor(总秒 / 3600);
  const 分钟 = Math.floor((总秒 % 3600) / 60);
  return `${小时}:${String(分钟).padStart(2, '0')}`;
}

export type 新闻类别 = '抢劫' | '车祸' | '通缉' | '随机';

export const 新闻类别列表: readonly { 类别: 新闻类别; 标题键: string; 图标: string }[] = Object.freeze([
  Object.freeze({ 类别: '抢劫' as const, 标题键: '手机.新闻.分类.抢劫', 图标: '▲' }),
  Object.freeze({ 类别: '车祸' as const, 标题键: '手机.新闻.分类.车祸', 图标: '✚' }),
  Object.freeze({ 类别: '通缉' as const, 标题键: '手机.新闻.分类.通缉', 图标: '★' }),
  Object.freeze({ 类别: '随机' as const, 标题键: '手机.新闻.分类.随机', 图标: '◈' })
]);

export type 新闻模板 = { 标题键: string; 正文键: string; 图片: string };

export const 新闻模板表: Readonly<Record<新闻类别, readonly 新闻模板[]>> = Object.freeze({
  抢劫: Object.freeze([
    Object.freeze({ 标题键: '手机.新闻.抢劫.1.标题', 正文键: '手机.新闻.抢劫.1.正文', 图片: 'textures/asphalt-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.抢劫.2.标题', 正文键: '手机.新闻.抢劫.2.正文', 图片: 'textures/bark-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.抢劫.3.标题', 正文键: '手机.新闻.抢劫.3.正文', 图片: 'textures/asphalt-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.抢劫.4.标题', 正文键: '手机.新闻.抢劫.4.正文', 图片: 'textures/bark-diffuse.jpg' })
  ]),
  车祸: Object.freeze([
    Object.freeze({ 标题键: '手机.新闻.车祸.1.标题', 正文键: '手机.新闻.车祸.1.正文', 图片: 'textures/asphalt-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.车祸.2.标题', 正文键: '手机.新闻.车祸.2.正文', 图片: 'textures/asphalt-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.车祸.3.标题', 正文键: '手机.新闻.车祸.3.正文', 图片: 'textures/bark-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.车祸.4.标题', 正文键: '手机.新闻.车祸.4.正文', 图片: 'textures/asphalt-diffuse.jpg' })
  ]),
  通缉: Object.freeze([
    Object.freeze({ 标题键: '手机.新闻.通缉.1.标题', 正文键: '手机.新闻.通缉.1.正文', 图片: 'textures/bark-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.通缉.2.标题', 正文键: '手机.新闻.通缉.2.正文', 图片: 'textures/asphalt-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.通缉.3.标题', 正文键: '手机.新闻.通缉.3.正文', 图片: 'textures/bark-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.通缉.4.标题', 正文键: '手机.新闻.通缉.4.正文', 图片: 'textures/asphalt-diffuse.jpg' })
  ]),
  随机: Object.freeze([
    Object.freeze({ 标题键: '手机.新闻.随机.1.标题', 正文键: '手机.新闻.随机.1.正文', 图片: 'textures/bark-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.随机.2.标题', 正文键: '手机.新闻.随机.2.正文', 图片: 'textures/asphalt-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.随机.3.标题', 正文键: '手机.新闻.随机.3.正文', 图片: 'textures/bark-diffuse.jpg' }),
    Object.freeze({ 标题键: '手机.新闻.随机.4.标题', 正文键: '手机.新闻.随机.4.正文', 图片: 'textures/asphalt-diffuse.jpg' })
  ])
});

export type 新闻条目 = {
  编号: string;
  类别: 新闻类别;
  标题键: string;
  正文键: string;
  参数: Record<string, string>;
  时间: number;
  地点键: string;
  图片: string;
};

export type 新闻事件输入 = { type: string; 时间?: number; 地点键?: string; 参数?: Record<string, string> };

const 新闻类别映射: Readonly<Record<string, 新闻类别>> = Object.freeze({
  'rob:started': '抢劫',
  'rob:escaped': '抢劫',
  'rob:failed': '抢劫',
  'rob:control_lost': '抢劫',
  'rob:guard_hit': '抢劫',
  'vehicle:hit': '车祸',
  'vehicle:impact': '车祸',
  'vehicle:exploded': '车祸',
  'traffic:explosion': '车祸',
  'wanted:changed': '通缉',
  'wanted:statewide': '通缉',
  'wanted:inevitable': '通缉',
  'police:arrest': '通缉',
  'police:roadblock': '通缉',
  'police:tier': '通缉',
  'random:scene': '随机',
  'random:scene:resolved': '随机',
  'collection:found': '随机',
  'dive:discovered': '随机',
  'player:died': '随机'
});

export function 事件转新闻类别(type: string): 新闻类别 | null {
  return 新闻类别映射[type] ?? null;
}

export const 新闻上限 = 30;

export function 生成新闻(种子: number, 事件列表: readonly 新闻事件输入[], 现在: number): 新闻条目[] {
  const 随机 = 建随机种子(种子);
  const 结果: 新闻条目[] = [];
  const 序号表 = new Map<string, number>();
  for (const 事件 of 事件列表) {
    const 类别 = 事件转新闻类别(事件.type);
    if (!类别) continue;
    const 模板列表 = 新闻模板表[类别];
    const 模板 = 模板列表[Math.floor(随机() * 模板列表.length) % 模板列表.length];
    const 序号 = (序号表.get(类别) ?? 0) + 1;
    序号表.set(类别, 序号);
    结果.push({
      编号: `news-${类别}-${序号}-${事件.type}`,
      类别,
      标题键: 模板.标题键,
      正文键: 模板.正文键,
      参数: { 地点: 事件.地点键 || '地点.罪恶都市', ...(事件.参数 ?? {}) },
      时间: Number.isFinite(事件.时间) ? Number(事件.时间) : 现在,
      地点键: 事件.地点键 || '地点.罪恶都市',
      图片: 模板.图片
    });
  }
  return 结果.sort((甲, 乙) => 乙.时间 - 甲.时间).slice(0, 新闻上限);
}

export function 关键词命中(文本: string, 关键词: string): boolean {
  const 词 = 关键词.trim().toLowerCase();
  if (!词) return true;
  return 文本.toLowerCase().includes(词);
}

export function 筛选新闻(条目: readonly 新闻条目[], 类别: 新闻类别 | '全部', 关键词: string, 取词: (键: string) => string, 取地点: (键: string) => string): 新闻条目[] {
  return 条目.filter(项 => {
    if (类别 !== '全部' && 项.类别 !== 类别) return false;
    if (!关键词.trim()) return true;
    return 关键词命中(取词(项.标题键), 关键词) || 关键词命中(取词(项.正文键), 关键词) || 关键词命中(取地点(项.地点键), 关键词) || 关键词命中(项.类别, 关键词);
  });
}

export const 出行参数 = Object.freeze({
  起步价: 15,
  每公里: 7,
  每分钟: 1.2,
  平均时速: 42,
  最短分钟: 3,
  取整: 5
});

export type 出行方式 = { 编号: 'taxi' | 'ride'; 名称键: string; 加价: number; 叫车事件: string };

export const 出行方式表: readonly 出行方式[] = Object.freeze([
  Object.freeze({ 编号: 'taxi' as const, 名称键: '手机.出行.出租车', 加价: 1, 叫车事件: '出租车' }),
  Object.freeze({ 编号: 'ride' as const, 名称键: '手机.出行.网约车', 加价: 1.15, 叫车事件: '网约车' })
]);

export type 行程估算 = { 距离米: number; 分钟: number; 车费: number };

export function 估算行程(起点: { x: number; z: number }, 终点: { x: number; z: number }, 加价 = 1): 行程估算 {
  const 距离米 = Math.round(Math.hypot(Number(终点.x) - Number(起点.x), Number(终点.z) - Number(起点.z)));
  if (!Number.isFinite(距离米)) return { 距离米: 0, 分钟: 出行参数.最短分钟, 车费: 出行参数.起步价 };
  const 公里 = 距离米 / 1000;
  const 分钟 = Math.max(出行参数.最短分钟, Math.round((公里 / 出行参数.平均时速) * 60));
  const 车费 = Math.round((出行参数.起步价 + 公里 * 出行参数.每公里 + 分钟 * 出行参数.每分钟) * Math.max(0.5, 加价) / 出行参数.取整) * 出行参数.取整;
  return { 距离米, 分钟, 车费 };
}

export type 行程记录 = { 时间: number; 目的地键: string; 方式: string; 车费: number; 分钟: number };

export const 行程历史上限 = 12;

export function 规整行程(原始: unknown): 行程记录[] {
  if (!Array.isArray(原始)) return [];
  return 原始.flatMap(项 => {
    if (!项 || typeof 项 !== 'object') return [];
    const 记录 = 项 as Partial<行程记录>;
    if (typeof 记录.目的地键 !== 'string' || !记录.目的地键) return [];
    return [{
      时间: 有限整数(记录.时间, 0),
      目的地键: 记录.目的地键,
      方式: typeof 记录.方式 === 'string' ? 记录.方式 : 'taxi',
      车费: 有限整数(记录.车费, 0),
      分钟: 有限整数(记录.分钟, 0)
    }];
  }).sort((甲, 乙) => 乙.时间 - 甲.时间).slice(0, 行程历史上限);
}

export type 铃声定义 = { 编号: string; 名称键: string; 波形: OscillatorType; 音符: readonly number[]; 每音毫秒: number; 间隙毫秒: number };

export const 铃声表: readonly 铃声定义[] = Object.freeze([
  Object.freeze({ 编号: 'dawn' as const, 名称键: '手机.铃声.黎明', 波形: 'sine' as OscillatorType, 音符: Object.freeze([523.25, 659.25, 783.99, 1046.5]), 每音毫秒: 180, 间隙毫秒: 120 }),
  Object.freeze({ 编号: 'pulse' as const, 名称键: '手机.铃声.脉冲', 波形: 'square' as OscillatorType, 音符: Object.freeze([440, 440, 587.33, 440]), 每音毫秒: 120, 间隙毫秒: 90 }),
  Object.freeze({ 编号: 'static' as const, 名称键: '手机.铃声.静电', 波形: 'sawtooth' as OscillatorType, 音符: Object.freeze([783.99, 739.99, 698.46, 659.25]), 每音毫秒: 140, 间隙毫秒: 60 }),
  Object.freeze({ 编号: 'chime' as const, 名称键: '手机.铃声.风铃', 波形: 'triangle' as OscillatorType, 音符: Object.freeze([1046.5, 1318.51, 1567.98, 1318.51, 1046.5]), 每音毫秒: 150, 间隙毫秒: 80 }),
  Object.freeze({ 编号: 'harbor' as const, 名称键: '手机.铃声.港湾', 波形: 'sine' as OscillatorType, 音符: Object.freeze([392, 523.25, 392, 293.66]), 每音毫秒: 220, 间隙毫秒: 140 }),
  Object.freeze({ 编号: 'neon' as const, 名称键: '手机.铃声.霓虹', 波形: 'square' as OscillatorType, 音符: Object.freeze([659.25, 880, 659.25, 987.77, 880]), 每音毫秒: 100, 间隙毫秒: 70 }),
  Object.freeze({ 编号: 'vinyl' as const, 名称键: '手机.铃声.黑胶', 波形: 'triangle' as OscillatorType, 音符: Object.freeze([349.23, 392, 466.16, 523.25, 466.16]), 每音毫秒: 200, 间隙毫秒: 120 }),
  Object.freeze({ 编号: 'alarm' as const, 名称键: '手机.铃声.警笛', 波形: 'sawtooth' as OscillatorType, 音符: Object.freeze([880, 622.25, 880, 622.25, 880]), 每音毫秒: 160, 间隙毫秒: 40 })
]);

export const 铃声存储键 = 手机存储.铃声;

export type 铃声标识 = typeof 铃声表[number]['编号'];

export function 取铃声(编号: string): 铃声定义 {
  return 铃声表.find(项 => 项.编号 === 编号) ?? 铃声表[0];
}

export type 振荡器接口 = {
  type: string;
  frequency: { value: number };
  connect: (目标: unknown) => unknown;
  start: () => void;
  stop: (时刻?: number) => void;
  disconnect: () => void;
  onended: (() => void) | null;
};

export type 增益接口 = {
  gain: { setValueAtTime: (值: number, 时刻: number) => void; exponentialRampToValueAtTime: (值: number, 时刻: number) => void };
  connect: (目标: unknown) => unknown;
  disconnect: () => void;
};

export type 音频上下文接口 = {
  currentTime: number;
  destination: unknown;
  createOscillator: () => 振荡器接口;
  createGain: () => 增益接口;
};

export function 播放合成铃声(上下文: 音频上下文接口, 定义: 铃声定义, 音量 = 0.12): () => void {
  const 节点: Array<{ 振荡器: 振荡器接口; 增益: 增益接口 }> = [];
  const 基准 = 上下文.currentTime;
  const 单音秒 = 定义.每音毫秒 / 1000;
  const 间隙秒 = 定义.间隙毫秒 / 1000;
  try {
    for (const [序号, 频率] of 定义.音符.entries()) {
      const 振荡器 = 上下文.createOscillator();
      const 增益 = 上下文.createGain();
      const 起 = 基准 + 序号 * (单音秒 + 间隙秒);
      振荡器.type = 定义.波形;
      振荡器.frequency.value = 频率;
      增益.gain.setValueAtTime(0.0001, 起);
      增益.gain.exponentialRampToValueAtTime(Math.max(0.0002, 音量), 起 + 0.02);
      增益.gain.exponentialRampToValueAtTime(0.0001, 起 + 单音秒);
      振荡器.connect(增益);
      增益.connect(上下文.destination);
      振荡器.start();
      振荡器.stop(起 + 单音秒 + 0.01);
      节点.push({ 振荡器, 增益 });
    }
    return () => {
      for (const { 振荡器, 增益 } of 节点) {
        try { 振荡器.stop(); } catch (错误) { 记录静默异常('手机', '提示音清理失败', 错误, { 频控: 200 }); }
        try { 振荡器.disconnect(); } catch (错误) { 记录静默异常('手机', '提示音清理失败', 错误, { 频控: 200 }); }
        try { 增益.disconnect(); } catch (错误) { 记录静默异常('手机', '提示音清理失败', 错误, { 频控: 200 }); }
      }
    };
  } catch (错误) {
    记录静默异常('手机', '提示音初始化失败', 错误, { 频控: 200 });
    return () => {};
  }
}

export type 短信来自 = '对方' | '我';
export type 短信线程动作 = { 种类: '任务'; 任务id: string } | { 种类: '导航'; 目的地id: string } | { 种类: '无' };
export type 短信选项 = { 文本键: string; 回复键: string; 动作?: 短信线程动作 };
export type 短信步骤 = { 正文键: string; 参数?: Record<string, string>; 选项: readonly 短信选项[] };
export type 短信线程类别 = '任务邀约' | '威胁' | '闲聊';

export type 短信线程定义 = { 编号: string; 联系人键: string; 类别: 短信线程类别; 步骤: readonly 短信步骤[] };

const 接受选项: 短信选项 = Object.freeze({ 文本键: '手机.短信.回复.接受', 回复键: '手机.短信.回复.接受.我', 动作: Object.freeze({ 种类: '无' as const }) });
const 拒绝选项: 短信选项 = Object.freeze({ 文本键: '手机.短信.回复.拒绝', 回复键: '手机.短信.回复.拒绝.我', 动作: Object.freeze({ 种类: '无' as const }) });
const 追问选项: 短信选项 = Object.freeze({ 文本键: '手机.短信.回复.追问', 回复键: '手机.短信.回复.追问.我', 动作: Object.freeze({ 种类: '无' as const }) });
const 结束选项: 短信选项 = Object.freeze({ 文本键: '手机.短信.回复.结束', 回复键: '手机.短信.回复.结束.我', 动作: Object.freeze({ 种类: '无' as const }) });
const 感谢选项: 短信选项 = Object.freeze({ 文本键: '手机.短信.回复.感谢', 回复键: '手机.短信.回复.感谢.我', 动作: Object.freeze({ 种类: '无' as const }) });

function 建步骤(正文键: string, 选项: readonly 短信选项[] = [接受选项, 拒绝选项], 参数?: Record<string, string>): 短信步骤 {
  return Object.freeze({ 正文键, ...(参数 ? { 参数: Object.freeze(参数) } : {}), 选项: Object.freeze([...选项]) });
}

export const 短信线程表: readonly 短信线程定义[] = Object.freeze([
  Object.freeze({
    编号: 'thread-carl-heist', 联系人键: '手机.短信.联系人.卡尔', 类别: '任务邀约' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.卡尔.1'),
      建步骤('手机.短信.线程.卡尔.2'),
      建步骤('手机.短信.线程.卡尔.3'),
      建步骤('手机.短信.线程.卡尔.4'),
      建步骤('手机.短信.线程.卡尔.5'),
      建步骤('手机.短信.线程.卡尔.6', [Object.freeze({ 文本键: '手机.短信.回复.接活', 回复键: '手机.短信.回复.接活.我', 动作: Object.freeze({ 种类: '任务' as const, 任务id: 'heist-shop' }) }), 结束选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-brian-rent', 联系人键: '手机.短信.联系人.布莱恩', 类别: '威胁' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.布莱恩.1'),
      建步骤('手机.短信.线程.布莱恩.2'),
      建步骤('手机.短信.线程.布莱恩.3'),
      建步骤('手机.短信.线程.布莱恩.4'),
      建步骤('手机.短信.线程.布莱恩.5'),
      建步骤('手机.短信.线程.布莱恩.6', [Object.freeze({ 文本键: '手机.短信.回复.交钱', 回复键: '手机.短信.回复.接受.我' }), 拒绝选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-mandy-furniture', 联系人键: '手机.短信.联系人.曼迪', 类别: '闲聊' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.曼迪.1'),
      建步骤('手机.短信.线程.曼迪.2'),
      建步骤('手机.短信.线程.曼迪.3'),
      建步骤('手机.短信.线程.曼迪.4'),
      建步骤('手机.短信.线程.曼迪.5'),
      建步骤('手机.短信.线程.曼迪.6', [感谢选项, 追问选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-lucia-intro', 联系人键: '手机.短信.联系人.露西亚', 类别: '任务邀约' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.露西亚.1'),
      建步骤('手机.短信.线程.露西亚.2'),
      建步骤('手机.短信.线程.露西亚.3'),
      建步骤('手机.短信.线程.露西亚.4'),
      建步骤('手机.短信.线程.露西亚.5'),
      建步骤('手机.短信.线程.露西亚.6', [Object.freeze({ 文本键: '手机.短信.回复.去海滨', 回复键: '手机.短信.回复.接受.我', 动作: Object.freeze({ 种类: '任务' as const, 任务id: 'welcome-vice-city' }) }), 拒绝选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-jason-race', 联系人键: '手机.短信.联系人.杰森', 类别: '任务邀约' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.杰森.1'),
      建步骤('手机.短信.线程.杰森.2'),
      建步骤('手机.短信.线程.杰森.3'),
      建步骤('手机.短信.线程.杰森.4'),
      建步骤('手机.短信.线程.杰森.5'),
      建步骤('手机.短信.线程.杰森.6', [Object.freeze({ 文本键: '手机.短信.回复.去看', 回复键: '手机.短信.回复.接受.我', 动作: Object.freeze({ 种类: '导航' as const, 目的地id: 'shizhongxin' }) }), 拒绝选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-zhou-garage', 联系人键: '手机.短信.联系人.老周', 类别: '闲聊' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.老周.1'),
      建步骤('手机.短信.线程.老周.2'),
      建步骤('手机.短信.线程.老周.3'),
      建步骤('手机.短信.线程.老周.4'),
      建步骤('手机.短信.线程.老周.5'),
      建步骤('手机.短信.线程.老周.6', [感谢选项, 结束选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-kai-police', 联系人键: '手机.短信.联系人.阿凯', 类别: '威胁' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.阿凯.1'),
      建步骤('手机.短信.线程.阿凯.2'),
      建步骤('手机.短信.线程.阿凯.3'),
      建步骤('手机.短信.线程.阿凯.4'),
      建步骤('手机.短信.线程.阿凯.5'),
      建步骤('手机.短信.线程.阿凯.6', [拒绝选项, 追问选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-payphone', 联系人键: '手机.短信.联系人.中介', 类别: '闲聊' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.中介.1'),
      建步骤('手机.短信.线程.中介.2'),
      建步骤('手机.短信.线程.中介.3'),
      建步骤('手机.短信.线程.中介.4'),
      建步骤('手机.短信.线程.中介.5'),
      建步骤('手机.短信.线程.中介.6', [结束选项, 感谢选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-dealer-cars', 联系人键: '手机.短信.联系人.车行', 类别: '任务邀约' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.车行.1'),
      建步骤('手机.短信.线程.车行.2'),
      建步骤('手机.短信.线程.车行.3'),
      建步骤('手机.短信.线程.车行.4'),
      建步骤('手机.短信.线程.车行.5'),
      建步骤('手机.短信.线程.车行.6', [Object.freeze({ 文本键: '手机.短信.回复.去码头', 回复键: '手机.短信.回复.接受.我', 动作: Object.freeze({ 种类: '导航' as const, 目的地id: 'matou' }) }), 拒绝选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-landlord', 联系人键: '手机.短信.联系人.房东', 类别: '威胁' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.房东.1'),
      建步骤('手机.短信.线程.房东.2'),
      建步骤('手机.短信.线程.房东.3'),
      建步骤('手机.短信.线程.房东.4'),
      建步骤('手机.短信.线程.房东.5'),
      建步骤('手机.短信.线程.房东.6', [接受选项, 拒绝选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-newsroom', 联系人键: '手机.短信.联系人.报社', 类别: '闲聊' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.报社.1'),
      建步骤('手机.短信.线程.报社.2'),
      建步骤('手机.短信.线程.报社.3'),
      建步骤('手机.短信.线程.报社.4'),
      建步骤('手机.短信.线程.报社.5'),
      建步骤('手机.短信.线程.报社.6', [感谢选项, 结束选项])
    ])
  }),
  Object.freeze({
    编号: 'thread-casino', 联系人键: '手机.短信.联系人.赌场', 类别: '任务邀约' as const,
    步骤: Object.freeze([
      建步骤('手机.短信.线程.赌场.1'),
      建步骤('手机.短信.线程.赌场.2'),
      建步骤('手机.短信.线程.赌场.3'),
      建步骤('手机.短信.线程.赌场.4'),
      建步骤('手机.短信.线程.赌场.5'),
      建步骤('手机.短信.线程.赌场.6', [Object.freeze({ 文本键: '手机.短信.回复.去市中心', 回复键: '手机.短信.回复.接受.我', 动作: Object.freeze({ 种类: '任务' as const, 任务id: 'casino-opening' }) }), 拒绝选项])
    ])
  })
]);

export type 短信线程存档 = { 阶段: number; 已读阶段: number; 已回复: number[] };

export function 规范化线程存档(原始: unknown): Record<string, 短信线程存档> {
  if (!原始 || typeof 原始 !== 'object' || Array.isArray(原始)) return {};
  const 结果: Record<string, 短信线程存档> = {};
  for (const [编号, 值] of Object.entries(原始 as Record<string, unknown>)) {
    if (!值 || typeof 值 !== 'object') continue;
    const 记录 = 值 as Partial<短信线程存档>;
    const 阶段 = Math.max(0, Math.min(5, 有限整数(记录.阶段, 0)));
    const 已读阶段 = Math.max(0, Math.min(阶段 + 1, 有限整数(记录.已读阶段, 0)));
    结果[编号] = { 阶段, 已读阶段, 已回复: Array.isArray(记录.已回复) ? 记录.已回复.filter(项 => Number.isSafeInteger(项)).slice(-32) as number[] : [] };
  }
  return 结果;
}

export function 取线程存档(存档: Record<string, 短信线程存档>, 编号: string): 短信线程存档 {
  return 存档[编号] ?? { 阶段: 0, 已读阶段: 0, 已回复: [] };
}

export function 线程未读数(定义: 短信线程定义, 存档: Record<string, 短信线程存档>): number {
  const 状态 = 取线程存档(存档, 定义.编号);
  return Math.max(0, 状态.阶段 + 1 - Math.min(状态.已读阶段, 状态.阶段 + 1));
}

export function 推进线程(定义: 短信线程定义, 存档: Record<string, 短信线程存档>, 选项序号: number, 现在 = Date.now()): { 表: Record<string, 短信线程存档>; 选项: 短信选项 | null; 追加: Array<{ 正文键: string; 来自: 短信来自; 参数: Record<string, string>; 时间: number }> } {
  const 状态 = 取线程存档(存档, 定义.编号);
  const 步骤 = 定义.步骤[状态.阶段];
  const 选项 = 步骤?.选项[选项序号] ?? null;
  const 追加: Array<{ 正文键: string; 来自: 短信来自; 参数: Record<string, string>; 时间: number }> = [];
  if (!选项) return { 表: 存档, 选项: null, 追加 };
  追加.push({ 正文键: 选项.回复键, 来自: '我', 参数: {}, 时间: 现在 });
  const 下一阶段 = Math.min(定义.步骤.length - 1, 状态.阶段 + 1);
  const 表 = {
    ...存档,
    [定义.编号]: { 阶段: 下一阶段, 已读阶段: 下一阶段 + 1, 已回复: [...状态.已回复, 选项序号].slice(-32) }
  };
  return { 表, 选项, 追加 };
}

export function 线程消息列表(定义: 短信线程定义, 存档: Record<string, 短信线程存档>): Array<{ 正文键: string; 来自: 短信来自; 参数: Record<string, string> }> {
  const 状态 = 取线程存档(存档, 定义.编号);
  const 结果: Array<{ 正文键: string; 来自: 短信来自; 参数: Record<string, string> }> = [];
  for (let 序号 = 0; 序号 <= 状态.阶段 && 序号 < 定义.步骤.length; 序号++) {
    const 步骤 = 定义.步骤[序号];
    结果.push({ 正文键: 步骤.正文键, 来自: '对方', 参数: 步骤.参数 ?? {} });
    const 回复序号 = 状态.已回复[序号];
    const 选项 = typeof 回复序号 === 'number' ? 步骤.选项[回复序号] : undefined;
    if (选项) 结果.push({ 正文键: 选项.回复键, 来自: '我', 参数: {} });
  }
  return 结果;
}

export function 当前线程选项(定义: 短信线程定义, 存档: Record<string, 短信线程存档>): readonly 短信选项[] {
  const 状态 = 取线程存档(存档, 定义.编号);
  if (状态.已回复[状态.阶段] !== undefined) return [];
  return 定义.步骤[状态.阶段]?.选项 ?? [];
}

export type 短信线程视图 = { 定义: 短信线程定义; 最后正文键: string; 未读: number; 已读: boolean; 完成: boolean };

export function 短信线程视图(存档: Record<string, 短信线程存档>): 短信线程视图[] {
  return 短信线程表.map(定义 => {
    const 状态 = 取线程存档(存档, 定义.编号);
    const 消息 = 线程消息列表(定义, 存档);
    return {
      定义,
      最后正文键: 消息[消息.length - 1]?.正文键 ?? 定义.步骤[0].正文键,
      未读: 线程未读数(定义, 存档),
      已读: 状态.已读阶段 >= 状态.阶段 + 1,
      完成: 状态.已回复[状态.阶段] !== undefined
    };
  });
}

export type 邮件类别 = '广告' | '通知' | '剧情';
export type 邮件附件 = { 种类: '照片' | '优惠券'; 名称键: string; 数值?: number };
export type 信件 = { 编号: string; 类别: 邮件类别; 标题键: string; 正文键: string; 发件人键: string; 附件?: 邮件附件; 参数?: Record<string, string>; 时间偏移分钟: number };

export const 信件表: readonly 信件[] = Object.freeze([
  Object.freeze({ 编号: 'letter-welcome', 类别: '剧情' as const, 标题键: '手机.邮件.信件.欢迎.标题', 正文键: '手机.邮件.信件.欢迎.正文', 发件人键: '手机.邮件.发件人.露西亚', 时间偏移分钟: 2880 }),
  Object.freeze({ 编号: 'letter-bank', 类别: '通知' as const, 标题键: '手机.邮件.信件.开户.标题', 正文键: '手机.邮件.信件.开户.正文', 发件人键: '手机.邮件.发件人.银行', 时间偏移分钟: 2700 }),
  Object.freeze({ 编号: 'letter-shop', 类别: '广告' as const, 标题键: '手机.邮件.信件.促销.标题', 正文键: '手机.邮件.信件.促销.正文', 发件人键: '手机.邮件.发件人.便利店', 附件: Object.freeze({ 种类: '优惠券' as const, 名称键: '手机.邮件.附件.优惠券', 数值: 15 }), 时间偏移分钟: 2400 }),
  Object.freeze({ 编号: 'letter-garage', 类别: '广告' as const, 标题键: '手机.邮件.信件.车行.标题', 正文键: '手机.邮件.信件.车行.正文', 发件人键: '手机.邮件.发件人.车行', 附件: Object.freeze({ 种类: '照片' as const, 名称键: '手机.邮件.附件.车图' }), 时间偏移分钟: 2100 }),
  Object.freeze({ 编号: 'letter-race', 类别: '通知' as const, 标题键: '手机.邮件.信件.竞速.标题', 正文键: '手机.邮件.信件.竞速.正文', 发件人键: '手机.邮件.发件人.赛会', 时间偏移分钟: 1800 }),
  Object.freeze({ 编号: 'letter-collect', 类别: '剧情' as const, 标题键: '手机.邮件.信件.收藏.标题', 正文键: '手机.邮件.信件.收藏.正文', 发件人键: '手机.邮件.发件人.收藏家', 附件: Object.freeze({ 种类: '照片' as const, 名称键: '手机.邮件.附件.藏品图' }), 时间偏移分钟: 1500 }),
  Object.freeze({ 编号: 'letter-police', 类别: '通知' as const, 标题键: '手机.邮件.信件.通缉.标题', 正文键: '手机.邮件.信件.通缉.正文', 发件人键: '手机.邮件.发件人.警局', 时间偏移分钟: 1200 }),
  Object.freeze({ 编号: 'letter-casino', 类别: '广告' as const, 标题键: '手机.邮件.信件.赌场.标题', 正文键: '手机.邮件.信件.赌场.正文', 发件人键: '手机.邮件.发件人.赌场', 附件: Object.freeze({ 种类: '优惠券' as const, 名称键: '手机.邮件.附件.筹码券', 数值: 500 }), 时间偏移分钟: 900 }),
  Object.freeze({ 编号: 'letter-news', 类别: '通知' as const, 标题键: '手机.邮件.信件.订阅.标题', 正文键: '手机.邮件.信件.订阅.正文', 发件人键: '手机.邮件.发件人.报社', 时间偏移分钟: 600 }),
  Object.freeze({ 编号: 'letter-dock', 类别: '剧情' as const, 标题键: '手机.邮件.信件.码头.标题', 正文键: '手机.邮件.信件.码头.正文', 发件人键: '手机.邮件.发件人.老周', 时间偏移分钟: 300 }),
  Object.freeze({ 编号: 'letter-rent', 类别: '通知' as const, 标题键: '手机.邮件.信件.房租.标题', 正文键: '手机.邮件.信件.房租.正文', 发件人键: '手机.邮件.发件人.房东', 时间偏移分钟: 120 })
]);

export function 规整信件状态(原始: unknown): string[] {
  if (!Array.isArray(原始)) return [];
  return [...new Set(原始.filter(项 => typeof 项 === 'string' && 项.length > 0 && 项.length <= 64))] as string[];
}

export type 银行流水种类 = '存入' | '取出' | '收入' | '支出' | '转账';

export type 流水条目 = { 时间: number; 种类: 银行流水种类; 金额: number; 余额: number };

export const 流水上限 = 50;

const 流水种类集合: ReadonlySet<string> = new Set(['存入', '取出', '收入', '支出', '转账']);

export function 规整流水(原始: unknown): 流水条目[] {
  if (!Array.isArray(原始)) return [];
  return 原始.flatMap(项 => {
    if (!项 || typeof 项 !== 'object') return [];
    const 记录 = 项 as Partial<流水条目>;
    if (typeof 记录.种类 !== 'string' || !流水种类集合.has(记录.种类)) return [];
    return [{
      时间: 有限整数(记录.时间, 0),
      种类: 记录.种类 as 银行流水种类,
      金额: 有限整数(记录.金额, 0),
      余额: 有限整数(记录.余额, 0)
    }];
  }).sort((甲, 乙) => 乙.时间 - 甲.时间).slice(0, 流水上限);
}

export function 追加流水(列表: readonly 流水条目[], 条目: 流水条目): 流水条目[] {
  return [条目, ...列表].slice(0, 流水上限);
}

export function 推断流水种类(现金变化: number, 存款变化: number): 银行流水种类 | null {
  if (现金变化 === 0 && 存款变化 === 0) return null;
  if (现金变化 < 0 && 存款变化 > 0) return '存入';
  if (现金变化 > 0 && 存款变化 < 0) return '取出';
  if (现金变化 > 0 && 存款变化 === 0) return '收入';
  if (现金变化 < 0 && 存款变化 === 0) return '支出';
  return '转账';
}

export type 地图标记类别 = '自定义' | '任务' | '好友';

export type 自定义标记 = { 编号: string; 名称: string; x: number; z: number; 时间: number };

export const 自定义标记上限 = 40;

export function 规整自定义标记(原始: unknown): 自定义标记[] {
  if (!Array.isArray(原始)) return [];
  return 原始.flatMap(项 => {
    if (!项 || typeof 项 !== 'object') return [];
    const 记录 = 项 as Partial<自定义标记>;
    const x = Number(记录.x);
    const z = Number(记录.z);
    if (typeof 记录.编号 !== 'string' || !记录.编号 || !Number.isFinite(x) || !Number.isFinite(z)) return [];
    return [{ 编号: 记录.编号, 名称: typeof 记录.名称 === 'string' ? 记录.名称.slice(0, 24) : '', x, z, 时间: 有限整数(记录.时间, 0) }];
  }).slice(0, 自定义标记上限);
}

export function 新增标记(列表: readonly 自定义标记[], 标记: 自定义标记): 自定义标记[] {
  return [标记, ...列表].slice(0, 自定义标记上限);
}

export function 删除标记(列表: readonly 自定义标记[], 编号: string): 自定义标记[] {
  return 列表.filter(项 => 项.编号 !== 编号);
}

export type 好友来源 = { id: string; 名称: string; 在线: boolean };

export function 规范化好友列表(原始: unknown): 好友来源[] {
  const 数据 = 原始 && typeof 原始 === 'object' ? 原始 as Record<string, unknown> : {};
  const 内层 = 数据.shu_ju && typeof 数据.shu_ju === 'object' ? 数据.shu_ju as Record<string, unknown> : 数据;
  const 列表 = ['lie_biao', '列表', 'items', 'friends', 'data'].map(键 => 内层[键]).find(Array.isArray);
  if (!Array.isArray(列表)) return [];
  const 文本 = (值: unknown, 回退 = ''): string => typeof 值 === 'string' ? 值 : 回退;
  return 列表.flatMap(项 => {
    if (!项 || typeof 项 !== 'object') return [];
    const 记录 = 项 as Record<string, unknown>;
    const 用户 = 记录.yong_hu && typeof 记录.yong_hu === 'object' ? 记录.yong_hu as Record<string, unknown> : 记录;
    const 资料 = 记录.profile && typeof 记录.profile === 'object' ? 记录.profile as Record<string, unknown> : 用户;
    const id = 文本(用户.id) || 文本(用户.yong_hu_id) || 文本(记录.friendId);
    if (!id) return [];
    return [{
      id,
      名称: 文本(资料.yong_hu_ming) || 文本(资料.name) || 文本(用户.yong_hu_ming) || 文本(用户.name),
      在线: 记录.online === true || 用户.online === true
    }];
  });
}
export type 在线玩家 = { id: string; x: number; z: number };

export type 好友行 = { id: string; 名称: string; 在线: boolean; 区域键: string; 距离米: number; 最近同玩分钟: number | null; 已屏蔽: boolean };

export function 建好友行(好友: readonly 好友来源[], 在线: readonly 在线玩家[], 自己: { x: number; z: number } | null, 屏蔽: readonly string[], 同玩记录: Readonly<Record<string, number>>, 现在: number): 好友行[] {
  const 在线索引 = new Map(在线.map(玩家 => [玩家.id, 玩家]));
  return 好友.map(项 => {
    const 位置 = 在线索引.get(项.id);
    const 地点 = 位置 ? 最近地点(位置.x, 位置.z) : null;
    const 距离米 = 位置 && 自己 ? Math.round(Math.hypot(位置.x - 自己.x, 位置.z - 自己.z)) : -1;
    const 同玩 = 位置 ? Math.max(0, Math.floor((现在 - (同玩记录[项.id] ?? 现在)) / 60000)) : null;
    return {
      id: 项.id,
      名称: 项.名称,
      在线: 项.在线 || Boolean(位置),
      区域键: 地点?.键 ?? '手机.好友.未知区域',
      距离米,
      最近同玩分钟: 同玩,
      已屏蔽: 屏蔽.includes(项.id)
    };
  }).sort((甲, 乙) => Number(乙.在线) - Number(甲.在线) || 甲.名称.localeCompare(乙.名称));
}

export function 规整应用顺序(顺序: unknown, 全部: readonly string[]): string[] {
  const 已存 = Array.isArray(顺序) ? 顺序.filter((项): 项 is string => typeof 项 === 'string' && 全部.includes(项)) : [];
  const 唯一 = [...new Set(已存)];
  return [...唯一, ...全部.filter(项 => !唯一.includes(项))];
}

export function 移动应用(顺序: readonly string[], 编号: string, 方向: -1 | 1): string[] {
  const 列表 = [...顺序];
  const 位置 = 列表.indexOf(编号);
  if (位置 < 0) return 列表;
  const 目标 = 位置 + 方向;
  if (目标 < 0 || 目标 >= 列表.length) return 列表;
  [列表[位置], 列表[目标]] = [列表[目标], 列表[位置]];
  return 列表;
}

export function 移动应用到(顺序: readonly string[], 编号: string, 目标序号: number): string[] {
  const 列表 = [...顺序];
  const 位置 = 列表.indexOf(编号);
  if (位置 < 0) return 列表;
  const 目标 = Math.max(0, Math.min(列表.length - 1, Math.floor(目标序号)));
  if (目标 === 位置) return 列表;
  列表.splice(位置, 1);
  列表.splice(目标, 0, 编号);
  return 列表;
}

export const 每页应用数 = 8;

export function 分页应用(列表: readonly string[], 每页: number): string[][] {
  const 尺寸 = Math.max(1, Math.floor(每页));
  const 页: string[][] = [];
  for (let 序号 = 0; 序号 < 列表.length; 序号 += 尺寸) 页.push([...列表].slice(序号, 序号 + 尺寸));
  return 页.length ? 页 : [[]];
}

export type 应用搜索结果 = { 编号: string; 标题: string; 摘要: string };

export function 搜索应用(列表: readonly { 编号: string; 标题: string; 摘要: string }[], 关键词: string): 应用搜索结果[] {
  const 词 = 关键词.trim().toLowerCase();
  if (!词) return [...列表];
  return 列表.filter(项 => 关键词命中(项.标题, 词) || 关键词命中(项.摘要, 词) || 关键词命中(项.编号, 词));
}

export type 通知类别 = '短信' | '任务' | '好友' | '新闻';

export type 通知条目 = { 编号: string; 类别: 通知类别; 标题: string; 正文: string; 应用: string; 参数?: string; 已读: boolean };

export function 聚合通知(输入: {
  短信: readonly { 编号: string; 标题: string; 预览: string }[];
  任务: readonly { id: string; 标题: string }[];
  好友: readonly { id: string; 名称: string }[];
  新闻: readonly { 编号: string; 标题: string }[];
  已读: readonly string[];
}): 通知条目[] {
  const 已读集合 = new Set(输入.已读);
  const 结果: 通知条目[] = [];
  for (const 项 of 输入.短信) 结果.push({ 编号: `短信:${项.编号}`, 类别: '短信', 标题: 项.标题, 正文: 项.预览, 应用: 'messages', 参数: 项.编号, 已读: 已读集合.has(`短信:${项.编号}`) });
  for (const 项 of 输入.任务) 结果.push({ 编号: `任务:${项.id}`, 类别: '任务', 标题: 项.标题, 正文: '', 应用: 'missions', 已读: 已读集合.has(`任务:${项.id}`) });
  for (const 项 of 输入.好友) 结果.push({ 编号: `好友:${项.id}`, 类别: '好友', 标题: 项.名称, 正文: '', 应用: 'friends', 已读: 已读集合.has(`好友:${项.id}`) });
  for (const 项 of 输入.新闻) 结果.push({ 编号: `新闻:${项.编号}`, 类别: '新闻', 标题: 项.标题, 正文: '', 应用: 'news', 参数: 项.编号, 已读: 已读集合.has(`新闻:${项.编号}`) });
  return 结果;
}

export function 未读通知数(通知: readonly 通知条目[]): number {
  return 通知.reduce((合计, 项) => 合计 + (项.已读 ? 0 : 1), 0);
}

export type 短视频条目 = { 编号: string; 类别: 新闻类别; 标题键: string; 正文键: string; 时长毫秒: number; 地点键: string; 图片: string; 点赞基数: number };

export function 生成短视频(种子: number, 事件列表: readonly 新闻事件输入[], 现在: number): 短视频条目[] {
  const 新闻 = 生成新闻(种子, 事件列表, 现在);
  const 随机 = 建随机种子(种子 ^ 0x9e3779b9);
  return 新闻.map(项 => ({
    编号: `short-${项.编号}`,
    类别: 项.类别,
    标题键: 项.标题键,
    正文键: 项.正文键,
    时长毫秒: 4000 + Math.floor(随机() * 6000),
    地点键: 项.地点键,
    图片: 项.图片,
    点赞基数: 40 + Math.floor(随机() * 900)
  }));
}

export type 电台视图 = { 编号: number; 台标键: string; 流派: string; 曲目键: string; 收藏: boolean };

export function 电台视图列表(收藏: readonly number[]): 电台视图[] {
  return 电台表.map((定义, 编号) => ({ 编号, 台标键: 定义.台标键, 流派: 定义.流派, 曲目键: 定义.曲目键[0], 收藏: 收藏.includes(编号) }));
}

export type 滤镜通道 = '无' | '红蓝' | '绿红';
export type 滤镜色调 = '无' | '青橙' | '粉紫' | '金色' | '荧光绿';

export type 滤镜参数 = Readonly<{
  亮度: number;
  对比度: number;
  饱和度: number;
  色相: number;
  色温: number;
  暗角: number;
  颗粒: number;
  通道: 滤镜通道;
  反转: boolean;
  色调: 滤镜色调;
}>;

export type 镜头滤镜 = Readonly<{ 编号: string; 名称键: string; 参数: 滤镜参数 }>;

export const 镜头滤镜表: readonly 镜头滤镜[] = Object.freeze([
  Object.freeze({ 编号: '原色', 名称键: '手机.镜头.原色', 参数: Object.freeze({ 亮度: 1, 对比度: 1, 饱和度: 1, 色相: 0, 色温: 0, 暗角: 0, 颗粒: 0, 通道: '无' as const, 反转: false, 色调: '无' as const }) }),
  Object.freeze({ 编号: '霓虹', 名称键: '手机.镜头.霓虹', 参数: Object.freeze({ 亮度: 1.05, 对比度: 1.18, 饱和度: 1.55, 色相: -14, 色温: 0.05, 暗角: 0.18, 颗粒: 0.06, 通道: '无' as const, 反转: false, 色调: '粉紫' as const }) }),
  Object.freeze({ 编号: '胶片', 名称键: '手机.镜头.胶片', 参数: Object.freeze({ 亮度: 0.97, 对比度: 1.12, 饱和度: 0.88, 色相: 4, 色温: 0.08, 暗角: 0.22, 颗粒: 0.15, 通道: '无' as const, 反转: false, 色调: '金色' as const }) }),
  Object.freeze({ 编号: '冷调', 名称键: '手机.镜头.冷调', 参数: Object.freeze({ 亮度: 1.02, 对比度: 1.06, 饱和度: 0.8, 色相: 16, 色温: -0.18, 暗角: 0.02, 颗粒: 0, 通道: '无' as const, 反转: false, 色调: '青橙' as const }) }),
  Object.freeze({ 编号: '夜视', 名称键: '手机.镜头.夜视', 参数: Object.freeze({ 亮度: 1.3, 对比度: 1.32, 饱和度: 0, 色相: 0, 色温: 0.1, 暗角: 0.1, 颗粒: 0.08, 通道: '无' as const, 反转: false, 色调: '荧光绿' as const }) }),
  Object.freeze({ 编号: '褪色', 名称键: '手机.镜头.褪色', 参数: Object.freeze({ 亮度: 1.08, 对比度: 0.85, 饱和度: 0.45, 色相: 0, 色温: 0.12, 暗角: 0.32, 颗粒: 0.05, 通道: '无' as const, 反转: false, 色调: '无' as const }) }),
  Object.freeze({ 编号: '黑金', 名称键: '手机.镜头.黑金', 参数: Object.freeze({ 亮度: 0.92, 对比度: 1.3, 饱和度: 0.7, 色相: -10, 色温: 0.22, 暗角: 0.28, 颗粒: 0.04, 通道: '无' as const, 反转: false, 色调: '金色' as const }) }),
  Object.freeze({ 编号: '蓝调', 名称键: '手机.镜头.蓝调', 参数: Object.freeze({ 亮度: 0.95, 对比度: 1.12, 饱和度: 0.72, 色相: 10, 色温: -0.3, 暗角: 0.12, 颗粒: 0, 通道: '无' as const, 反转: false, 色调: '青橙' as const }) }),
  Object.freeze({ 编号: '落日', 名称键: '手机.镜头.落日', 参数: Object.freeze({ 亮度: 1.06, 对比度: 1.1, 饱和度: 1.2, 色相: -8, 色温: 0.3, 暗角: 0.24, 颗粒: 0.03, 通道: '无' as const, 反转: false, 色调: '金色' as const }) }),
  Object.freeze({ 编号: '电光', 名称键: '手机.镜头.电光', 参数: Object.freeze({ 亮度: 1.1, 对比度: 1.4, 饱和度: 1.7, 色相: -32, 色温: 0, 暗角: 0.3, 颗粒: 0.1, 通道: '无' as const, 反转: false, 色调: '粉紫' as const }) }),
  Object.freeze({ 编号: '旧照', 名称键: '手机.镜头.旧照', 参数: Object.freeze({ 亮度: 1, 对比度: 1.08, 饱和度: 0.35, 色相: 6, 色温: 0.16, 暗角: 0.36, 颗粒: 0.2, 通道: '无' as const, 反转: false, 色调: '金色' as const }) }),
  Object.freeze({ 编号: '黑白', 名称键: '手机.镜头.黑白', 参数: Object.freeze({ 亮度: 1.04, 对比度: 1.2, 饱和度: 0, 色相: 0, 色温: 0, 暗角: 0.18, 颗粒: 0.08, 通道: '无' as const, 反转: false, 色调: '无' as const }) }),
  Object.freeze({ 编号: '反相', 名称键: '手机.镜头.反相', 参数: Object.freeze({ 亮度: 1, 对比度: 1.15, 饱和度: 1.1, 色相: 0, 色温: 0, 暗角: 0.12, 颗粒: 0.05, 通道: '无' as const, 反转: true, 色调: '无' as const }) }),
  Object.freeze({ 编号: '红蓝', 名称键: '手机.镜头.红蓝', 参数: Object.freeze({ 亮度: 1.02, 对比度: 1.16, 饱和度: 1.05, 色相: 0, 色温: 0.1, 暗角: 0.16, 颗粒: 0.06, 通道: '红蓝' as const, 反转: false, 色调: '无' as const }) }),
  Object.freeze({ 编号: '绿红', 名称键: '手机.镜头.绿红', 参数: Object.freeze({ 亮度: 1.03, 对比度: 1.1, 饱和度: 1, 色相: 0, 色温: -0.06, 暗角: 0.2, 颗粒: 0.05, 通道: '绿红' as const, 反转: false, 色调: '无' as const }) }),
  Object.freeze({ 编号: '雾光', 名称键: '手机.镜头.雾光', 参数: Object.freeze({ 亮度: 1.18, 对比度: 0.78, 饱和度: 0.9, 色相: 0, 色温: 0.04, 暗角: 0.05, 颗粒: 0.22, 通道: '无' as const, 反转: false, 色调: '青橙' as const }) }),
  Object.freeze({ 编号: '晶蓝', 名称键: '手机.镜头.晶蓝', 参数: Object.freeze({ 亮度: 0.98, 对比度: 1.24, 饱和度: 1.25, 色相: 22, 色温: -0.24, 暗角: 0.2, 颗粒: 0.03, 通道: '无' as const, 反转: false, 色调: '青橙' as const }) })
]);

export function 取滤镜(编号: string): 镜头滤镜 {
  return 镜头滤镜表.find(项 => 项.编号 === 编号) ?? 镜头滤镜表[0];
}

export function 滤镜样式(编号: string): string {
  const 参数 = 取滤镜(编号).参数;
  if (编号 === '原色') return 'none';
  const 部分: string[] = [];
  if (参数.亮度 !== 1) 部分.push(`brightness(${参数.亮度})`);
  if (参数.对比度 !== 1) 部分.push(`contrast(${参数.对比度})`);
  if (参数.饱和度 === 0) 部分.push('grayscale(1)');
  else if (参数.饱和度 !== 1) 部分.push(`saturate(${参数.饱和度})`);
  if (参数.色相 !== 0) 部分.push(`hue-rotate(${参数.色相}deg)`);
  if (参数.反转) 部分.push('invert(1)');
  return 部分.length ? 部分.join(' ') : 'none';
}

function 夹颜色(值: number): number {
  return Math.max(0, Math.min(255, Math.round(值)));
}

export function 滤镜像素(参数: 滤镜参数, 颜色: readonly [number, number, number], 位置: { x: number; y: number } = { x: 0, y: 0 }): [number, number, number] {
  let 红 = 颜色[0] / 255;
  let 绿 = 颜色[1] / 255;
  let 蓝 = 颜色[2] / 255;
  if (参数.通道 === '红蓝') [红, 蓝] = [蓝, 红];
  if (参数.通道 === '绿红') [绿, 红] = [红, 绿];
  if (参数.色温 !== 0) {
    红 *= 1 + 参数.色温 * 0.18;
    蓝 *= 1 - 参数.色温 * 0.18;
  }
  if (参数.色相 !== 0) {
    const 弧度 = (参数.色相 * Math.PI) / 180;
    const 余弦 = Math.cos(弧度);
    const 正弦 = Math.sin(弧度);
    const 红新 = 红 * (0.213 + 余弦 * 0.787 - 正弦 * 0.213) + 绿 * (0.715 - 余弦 * 0.715 - 正弦 * 0.715) + 蓝 * (0.072 - 余弦 * 0.072 + 正弦 * 0.928);
    const 绿新 = 红 * (0.213 - 余弦 * 0.213 + 正弦 * 0.143) + 绿 * (0.715 + 余弦 * 0.285 + 正弦 * 0.14) + 蓝 * (0.072 - 余弦 * 0.072 - 正弦 * 0.283);
    const 蓝新 = 红 * (0.213 - 余弦 * 0.213 - 正弦 * 0.787) + 绿 * (0.715 - 余弦 * 0.715 + 正弦 * 0.715) + 蓝 * (0.072 + 余弦 * 0.928 + 正弦 * 0.072);
    红 = 红新;
    绿 = 绿新;
    蓝 = 蓝新;
  }
  if (参数.饱和度 !== 1) {
    const 灰 = 红 * 0.213 + 绿 * 0.715 + 蓝 * 0.072;
    红 = 灰 + (红 - 灰) * 参数.饱和度;
    绿 = 灰 + (绿 - 灰) * 参数.饱和度;
    蓝 = 灰 + (蓝 - 灰) * 参数.饱和度;
  }
  if (参数.对比度 !== 1) {
    红 = (红 - 0.5) * 参数.对比度 + 0.5;
    绿 = (绿 - 0.5) * 参数.对比度 + 0.5;
    蓝 = (蓝 - 0.5) * 参数.对比度 + 0.5;
  }
  if (参数.亮度 !== 1) {
    红 *= 参数.亮度;
    绿 *= 参数.亮度;
    蓝 *= 参数.亮度;
  }
  if (参数.色调 !== '无') {
    const 亮度值 = Math.max(0, Math.min(1, 红 * 0.213 + 绿 * 0.715 + 蓝 * 0.072));
    const 暗部 = Math.max(0, 1 - 亮度值 * 2);
    const 亮部 = Math.max(0, 亮度值 * 2 - 1);
    if (参数.色调 === '青橙') {
      红 += (亮部 * 0.09 - 暗部 * 0.05) * 0.7;
      绿 += (亮部 * 0.04 + 暗部 * 0.03) * 0.7;
      蓝 += (暗部 * 0.08 - 亮部 * 0.06) * 0.7;
    } else if (参数.色调 === '粉紫') {
      红 += (亮部 * 0.08 + 暗部 * 0.02) * 0.7;
      蓝 += (亮部 * 0.07 + 暗部 * 0.06) * 0.7;
    } else if (参数.色调 === '金色') {
      红 += (亮部 * 0.08 + 暗部 * 0.03) * 0.7;
      绿 += 亮部 * 0.04 * 0.7;
      蓝 -= (亮部 * 0.06 + 暗部 * 0.02) * 0.7;
    } else if (参数.色调 === '荧光绿') {
      绿 += (亮部 * 0.12 + 暗部 * 0.05) * 0.7;
      蓝 -= 亮部 * 0.04 * 0.7;
    }
  }
  if (参数.反转) {
    红 = 1 - 红;
    绿 = 1 - 绿;
    蓝 = 1 - 蓝;
  }
  if (参数.暗角 !== 0) {
    const 半径 = Math.min(1, Math.hypot(位置.x, 位置.y) / Math.SQRT2);
    红 *= 1 - 参数.暗角 * 半径 * 半径;
    绿 *= 1 - 参数.暗角 * 半径 * 半径;
    蓝 *= 1 - 参数.暗角 * 半径 * 半径;
  }
  if (参数.颗粒 !== 0) {
    const 噪声 = Math.abs(Math.sin((位置.x * 12.9898 + 位置.y * 78.233) * 43758.5453));
    const 偏移 = (噪声 - 0.5) * 参数.颗粒 * 0.16;
    红 += 偏移;
    绿 += 偏移;
    蓝 += 偏移;
  }
  return [夹颜色(红 * 255), 夹颜色(绿 * 255), 夹颜色(蓝 * 255)];
}

export const 相册容量 = 32;
export const 相册单张上限 = 3_000_000;
export const 相册总量上限 = 4_500_000;

function 有效相册条目(项: unknown): 相册条目 | null {
  if (!项 || typeof 项 !== 'object') return null;
  const 记录 = 项 as Partial<相册条目>;
  if (typeof 记录.id !== 'string' || 记录.id.length === 0 || 记录.id.length > 64) return null;
  if (typeof 记录.createdAt !== 'number' || !Number.isSafeInteger(记录.createdAt) || 记录.createdAt <= 0) return null;
  if (typeof 记录.title !== 'string' || 记录.title.length > 80 || /[\u0000-\u001f\u007f]/.test(记录.title)) return null;
  if (typeof 记录.image !== 'string' || 记录.image.length > 相册单张上限 || !/^data:image\/(?:jpeg|png|webp);base64,/.test(记录.image)) return null;
  const 滤镜 = typeof 记录.滤镜 === 'string' && 镜头滤镜表.some(候选 => 候选.编号 === 记录.滤镜) ? 记录.滤镜 : undefined;
  const 变焦 = 镜头变焦档位.includes(Number(记录.变焦)) ? Number(记录.变焦) : undefined;
  const 姿势 = typeof 记录.姿势 === 'string' && 自拍姿势表.some(候选 => 候选.编号 === 记录.姿势) ? 记录.姿势 : undefined;
  const 地点键 = typeof 记录.地点键 === 'string' && 记录.地点键.length > 0 && 记录.地点键.length <= 96 ? 记录.地点键 : '地点.罪恶都市';
  const x = Number(记录.x);
  const z = Number(记录.z);
  return {
    id: 记录.id,
    image: 记录.image,
    createdAt: 记录.createdAt,
    title: 记录.title,
    地点键,
    ...(Number.isFinite(x) ? { x } : {}),
    ...(Number.isFinite(z) ? { z } : {}),
    ...(滤镜 ? { 滤镜 } : {}),
    ...(变焦 ? { 变焦 } : {}),
    ...(姿势 ? { 姿势 } : {}),
    ...(记录.前置 === true ? { 前置: true } : {})
  };
}

export function 图片数据可用(图片: unknown): boolean {
  if (typeof 图片 !== 'string') return false;
  if (图片.startsWith('data:image/jpeg;base64,/9j/')) return true;
  if (图片.startsWith('data:image/png;base64,iVBORw0KGgo')) return true;
  if (图片.startsWith('data:image/webp;base64,UklGR')) return true;
  return false;
}

export function 规整相册(原始: unknown): 相册条目[] {
  if (!Array.isArray(原始)) return [];
  const 全部 = 原始.flatMap(项 => {
    const 记录 = 有效相册条目(项);
    return 记录 ? [记录] : [];
  }).sort((甲, 乙) => 乙.createdAt - 甲.createdAt);
  if (全部.length > 相册容量) console.warn('手机相册超出容量', { 保留: 相册容量, 丢弃: 全部.length - 相册容量 });
  const 结果: 相册条目[] = [];
  let 占用 = 0;
  for (const 记录 of 全部) {
    if (结果.length >= 相册容量) break;
    if (占用 + 记录.image.length > 相册总量上限) {
      console.warn('手机相册超出存储上限', { 保留: 结果.length, 丢弃: 全部.length - 结果.length });
      break;
    }
    结果.push(记录);
    占用 += 记录.image.length;
  }
  return 结果;
}

export type 相册新增检查 = { ok: true } | { ok: false; 原因: '已满' | '单张过大' | '空间不足' };

export function 相册占用(列表: readonly 相册条目[]): number {
  return 列表.reduce((合计, 项) => 合计 + 项.image.length, 0);
}

export function 相册可新增(列表: readonly 相册条目[], 图片字符数: number): 相册新增检查 {
  const 字符数 = Number.isSafeInteger(图片字符数) && 图片字符数 > 0 ? 图片字符数 : 0;
  if (列表.length >= 相册容量) return { ok: false, 原因: '已满' };
  if (字符数 > 相册单张上限) return { ok: false, 原因: '单张过大' };
  if (相册占用(列表) + 字符数 > 相册总量上限) return { ok: false, 原因: '空间不足' };
  return { ok: true };
}

export const 镜头变焦档位: readonly number[] = Object.freeze([1, 2, 5]);

export type 自拍姿势编号 = '微笑' | '比心' | '远眺' | '耍酷';

export type 自拍姿势 = Readonly<{ 编号: 自拍姿势编号; 名称键: string; 动作键: string }>;

export const 自拍姿势表: readonly 自拍姿势[] = Object.freeze([
  Object.freeze({ 编号: '微笑' as const, 名称键: '手机.镜头.姿势.微笑', 动作键: '自拍.微笑' }),
  Object.freeze({ 编号: '比心' as const, 名称键: '手机.镜头.姿势.比心', 动作键: '自拍.比心' }),
  Object.freeze({ 编号: '远眺' as const, 名称键: '手机.镜头.姿势.远眺', 动作键: '自拍.远眺' }),
  Object.freeze({ 编号: '耍酷' as const, 名称键: '手机.镜头.姿势.耍酷', 动作键: '自拍.耍酷' })
]);

export type 镜头设置 = { 滤镜: string; 网格: boolean; 定时秒: number; 前置: boolean; 变焦: number; 姿势: 自拍姿势编号 };

export const 默认镜头设置: 镜头设置 = Object.freeze({ 滤镜: '原色', 网格: false, 定时秒: 0, 前置: false, 变焦: 1, 姿势: '微笑' });

export function 规整镜头设置(原始: unknown): 镜头设置 {
  if (!原始 || typeof 原始 !== 'object') return { ...默认镜头设置 };
  const 记录 = 原始 as Partial<镜头设置>;
  const 滤镜 = 镜头滤镜表.some(项 => 项.编号 === 记录.滤镜) ? 记录.滤镜 as string : 默认镜头设置.滤镜;
  const 定时 = [0, 3, 10].includes(Number(记录.定时秒)) ? Number(记录.定时秒) : 0;
  const 变焦 = 镜头变焦档位.includes(Number(记录.变焦)) ? Number(记录.变焦) : 默认镜头设置.变焦;
  const 姿势 = 自拍姿势表.some(项 => 项.编号 === 记录.姿势) ? 记录.姿势 as 自拍姿势编号 : 默认镜头设置.姿势;
  return { 滤镜, 网格: 记录.网格 === true, 定时秒: 定时, 前置: 记录.前置 === true, 变焦, 姿势 };
}

export type 应用图标形态 = '剪影' | '线框';

export type 应用图标 = Readonly<{
  形态: 应用图标形态;
  路径: readonly string[];
  圆: readonly Readonly<{ x: number; y: number; r: number }>[];
}>;

export type 应用品牌 = Readonly<{
  编号: string;
  品牌键: string;
  说明键: string;
  图标: 应用图标;
}>;

function 建图标(形态: 应用图标形态, 路径: readonly string[], 圆: readonly { x: number; y: number; r: number }[] = []): 应用图标 {
  return Object.freeze({ 形态, 路径: Object.freeze([...路径]), 圆: Object.freeze(圆.map(项 => Object.freeze(项))) });
}

export const 应用品牌表: readonly 应用品牌[] = Object.freeze([
  Object.freeze({ 编号: 'messages', 品牌键: '手机.应用.品牌.WhatUp', 说明键: '手机.应用.说明.WhatUp', 图标: 建图标('剪影', ['M3 4h18v11h-11l-4 4v-4H3z']) }),
  Object.freeze({ 编号: 'friends', 品牌键: '手机.应用.品牌.Contacts', 说明键: '手机.应用.说明.Contacts', 图标: 建图标('线框', ['M4 21v-2c0-3.3 3.6-6 8-6s8 2.7 8 6v2z'], [{ x: 12, y: 7.5, r: 4 }]) }),
  Object.freeze({ 编号: 'camera', 品牌键: '手机.应用.品牌.Camera', 说明键: '手机.应用.说明.Camera', 图标: 建图标('线框', ['M3 7h18v13H3z', 'M6 3h5l3 4H6z'], [{ x: 12, y: 13.5, r: 4.4 }]) }),
  Object.freeze({ 编号: 'photos', 品牌键: '手机.应用.品牌.Gallery', 说明键: '手机.应用.说明.Gallery', 图标: 建图标('线框', ['M3 4h18v16H3z', 'M6 16l4-6 3 3 5-7']) }),
  Object.freeze({ 编号: 'shorts', 品牌键: '手机.应用.品牌.Snapmatic', 说明键: '手机.应用.说明.Snapmatic', 图标: 建图标('剪影', ['M9 5v14l10-7z']) }),
  Object.freeze({ 编号: 'news', 品牌键: '手机.应用.品牌.News', 说明键: '手机.应用.说明.News', 图标: 建图标('线框', ['M4 6h16v13H4z', 'M7 9h10', 'M7 12h10', 'M7 15h7']) }),
  Object.freeze({ 编号: 'ringtones', 品牌键: '手机.应用.品牌.Settings', 说明键: '手机.应用.说明.Settings', 图标: 建图标('线框', ['M5 7h14', 'M5 12h14', 'M5 17h14'], [{ x: 16, y: 7, r: 2 }, { x: 9, y: 12, r: 2 }, { x: 13, y: 17, r: 2 }]) }),
  Object.freeze({ 编号: 'bank', 品牌键: '手机.应用.品牌.BuckMe', 说明键: '手机.应用.说明.BuckMe', 图标: 建图标('线框', ['M3 6h18v12H3z', 'M3 10h18'], [{ x: 7, y: 15, r: 1.7 }]) }),
  Object.freeze({ 编号: 'music', 品牌键: '手机.应用.品牌.电台', 说明键: '手机.应用.说明.电台', 图标: 建图标('线框', ['M9 17V6l9-2v9'], [{ x: 6.5, y: 17, r: 2.5 }, { x: 15.5, y: 15, r: 2.5 }]) }),
  Object.freeze({ 编号: 'travel', 品牌键: '手机.应用.品牌.ScooterBros', 说明键: '手机.应用.说明.ScooterBros', 图标: 建图标('线框', ['M6 16h5l3.5-6.5H19', 'M15 9.5v3'], [{ x: 6, y: 18, r: 2.2 }, { x: 19, y: 18, r: 2.2 }]) }),
  Object.freeze({ 编号: 'missions', 品牌键: '手机.应用.品牌.Gigs', 说明键: '手机.应用.说明.Gigs', 图标: 建图标('线框', ['M4 9h16v11H4z', 'M9 9V5h6v4']) }),
  Object.freeze({ 编号: 'map', 品牌键: '手机.应用.品牌.ViceAtlas', 说明键: '手机.应用.说明.ViceAtlas', 图标: 建图标('线框', ['M3 4h18v16H3z', 'M8 4v16', 'M15 4v16', 'M3 9h18', 'M3 15h18']) }),
  Object.freeze({ 编号: 'mail', 品牌键: '手机.应用.品牌.Postmark', 说明键: '手机.应用.说明.Postmark', 图标: 建图标('线框', ['M3 6h18v13H3z', 'M3 6l9 7 9-7']) }),
  Object.freeze({ 编号: 'weather', 品牌键: '手机.应用.品牌.Weather', 说明键: '手机.应用.说明.Weather', 图标: 建图标('剪影', ['M6 16a4 4 0 010-8 5.5 5.5 0 0110.4 1.6A3.6 3.6 0 0116 16z'], [{ x: 18.5, y: 5.5, r: 2.4 }]) }),
  Object.freeze({ 编号: 'bulletin', 品牌键: '手机.应用.品牌.公告栏', 说明键: '手机.应用.说明.公告栏', 图标: 建图标('线框', ['M4 4h16v12H4z', 'M8 20v-4', 'M16 20v-4', 'M7 8h10', 'M7 11h6']) }),
  Object.freeze({ 编号: 'magazine', 品牌键: '手机.应用.品牌.杂志', 说明键: '手机.应用.说明.杂志', 图标: 建图标('线框', ['M5 4h11l3 3v13H5z', 'M16 4v3h3', 'M8 9h8', 'M8 12h8', 'M8 15h5']) }),
  Object.freeze({ 编号: 'waink', 品牌键: '手机.应用.品牌.WAiNK', 说明键: '手机.应用.说明.WAiNK', 图标: 建图标('线框', ['M4 8V4h4', 'M16 4h4v4', 'M20 16v4h-4', 'M8 20H4v-4', 'M8 12h8']) })
]);

export function 取应用品牌(编号: string): 应用品牌 | undefined {
  return 应用品牌表.find(项 => 项.编号 === 编号);
}

export const 默认应用顺序 = Object.freeze(应用品牌表.map(项 => 项.编号));

export type 钱包分层 = Readonly<{ 现金: number; 银行: number; 待领取: number; 总资产: number }>;

export function 钱包分层(现金: unknown, 银行: unknown, 待领取: unknown): 钱包分层 {
  const 归一 = (值: unknown): number => {
    const 数 = Number(值);
    if (!Number.isFinite(数) || 数 <= 0) return 0;
    return Math.min(分层账户上限, Math.floor(数));
  };
  const 现金值 = 归一(现金);
  const 银行值 = 归一(银行);
  const 待领值 = 归一(待领取);
  return { 现金: 现金值, 银行: 银行值, 待领取: 待领值, 总资产: 现金值 + 银行值 + 待领值 };
}

export function 待领成就现金(状态: Pick<成就状态, '已解锁' | '已领取'> | null, 注册表: readonly 成就定义[] = 成就注册表): Readonly<{ 现金: number; 编号: readonly string[] }> {
  const 已解锁 = new Set(状态?.已解锁 ?? []);
  const 已领取 = new Set(状态?.已领取 ?? []);
  const 编号: string[] = [];
  let 现金 = 0;
  for (const 定义 of 注册表) {
    if (!已解锁.has(定义.id) || 已领取.has(定义.id)) continue;
    const 奖励 = Math.max(0, Math.floor(Number(定义.奖励.现金) || 0));
    if (奖励 <= 0) continue;
    编号.push(定义.id);
    现金 += 奖励;
  }
  return Object.freeze({ 现金: Math.min(分层账户上限, 现金), 编号: Object.freeze([...编号]) });
}

export function 应用未读通知数(通知: readonly 通知条目[], 应用: string): number {
  return 通知.reduce((合计, 项) => 合计 + (项.应用 === 应用 && !项.已读 ? 1 : 0), 0);
}

export function 相册容量文案键(已用: number): string {
  const 数量 = Math.max(0, Math.min(相册容量, Math.floor(Number(已用) || 0)));
  return 数量 >= 相册容量 ? '手机.相册.已满' : '手机.相册.容量';
}


export const 天气文案键表: Readonly<Record<天气类型, string>> = Object.freeze({
  晴: '手机.天气.类型.晴',
  少云: '手机.天气.类型.少云',
  多云: '手机.天气.类型.多云',
  阴: '手机.天气.类型.阴',
  小雨: '手机.天气.类型.小雨',
  大雨: '手机.天气.类型.大雨',
  雷雨: '手机.天气.类型.雷雨',
  雾: '手机.天气.类型.雾',
  夜雨: '手机.天气.类型.夜雨'
});

export function 天气文案键(天气: string): string {
  return 天气文案键表[天气 as 天气类型] ?? 天气文案键表.晴;
}

export function 天气降水概率(天气: string): number {
  const 参数 = 天气参数表[天气 as 天气类型] ?? 天气参数表.晴;
  if (参数.雨量 > 0) return Math.min(95, Math.round(40 + 参数.雨量 * 55));
  if (参数.云量 >= 0.7) return 30;
  if (参数.云量 >= 0.4) return 15;
  return 5;
}

export type 天气区域快照 = Readonly<{ 区域id: string; 天气: 天气类型; 已持续秒: number; 保持秒: number; 飓风: boolean }>;

export type 天气快照视图 = Readonly<{
  种子: number;
  游戏分钟: number;
  季节: string;
  季节日程: string;
  区域表: readonly 天气区域快照[];
}>;

function 天气类型合法(值: unknown): 值 is 天气类型 {
  return typeof 值 === 'string' && Object.hasOwn(天气文案键表, 值);
}

export function 解析天气快照(原值: unknown): 天气快照视图 | null {
  if (!原值 || typeof 原值 !== 'object' || Array.isArray(原值)) return null;
  const 记录 = 原值 as Record<string, unknown>;
  if (!Array.isArray(记录.区域表) || 记录.区域表.length === 0) return null;
  const 区域表值 = 记录.区域表.flatMap(项 => {
    if (!项 || typeof 项 !== 'object') return [];
    const 区域 = 项 as Record<string, unknown>;
    if (typeof 区域.区域id !== 'string' || !区域.区域id || !天气类型合法(区域.天气)) return [];
    return [{
      区域id: 区域.区域id,
      天气: 区域.天气,
      已持续秒: 有限整数(区域.已持续秒, 0),
      保持秒: 有限整数(区域.保持秒, 0),
      飓风: 区域.飓风 === true
    }];
  });
  if (!区域表值.length) return null;
  return Object.freeze({
    种子: 有限整数(记录.种子, 0),
    游戏分钟: 有限整数(记录.游戏分钟, 0),
    季节: typeof 记录.季节 === 'string' ? 记录.季节 : '',
    季节日程: typeof 记录.季节日程 === 'string' ? 记录.季节日程 : '',
    区域表: Object.freeze(区域表值)
  });
}

export function 玩家区域id(位置: { x: number; z: number } | null | undefined): 区域id {
  const x = Number(位置?.x);
  const z = Number(位置?.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return '罪恶都市';
  const 命中 = 区域表.find(区域 => x >= 区域.bounds.minX && x <= 区域.bounds.maxX && z >= 区域.bounds.minZ && z <= 区域.bounds.maxZ);
  return 命中?.id ?? '罪恶都市';
}

export function 次日天气(当前: 天气类型, 种子: number, 区域序: number, 游戏日: number): 天气类型 {
  const 日 = Math.max(0, Math.floor(Number.isFinite(游戏日) ? 游戏日 : 0));
  const 日种子 = 有限整数(种子, 0) + Math.max(0, 区域序) * 7919 + (日 + 1) * 104729;
  return 选择下一天气(当前, 日种子, 取时刻时段(12));
}

export type 天气展示 = Readonly<{
  区域键: string;
  当前天气: 天气类型;
  次日天气: 天气类型;
  最高温: number;
  最低温: number;
  湿度: number;
  风速: number;
  风向度: number;
  降水概率: number;
  次日降水概率: number;
  飓风: boolean;
  游戏分钟: number;
}>;

export function 天气展示(快照: 天气快照视图 | null, 位置: { x: number; z: number } | null | undefined, 指定区域?: string): 天气展示 | null {
  if (!快照) return null;
  const 指定 = typeof 指定区域 === 'string' && 快照.区域表.some(项 => 项.区域id === 指定区域) ? 指定区域 : '';
  const 区域id = 指定 || 玩家区域id(位置);
  const 区域序 = Math.max(0, 区域表.findIndex(区域 => 区域.id === 区域id));
  const 记录 = 快照.区域表.find(项 => 项.区域id === 区域id) ?? 快照.区域表[0];
  if (!记录) return null;
  const 当前 = 记录.天气;
  const 参数 = 天气参数表[当前] ?? 天气参数表.晴;
  const 季节 = 按游戏分钟取季节(取季节日程(快照.季节日程), 快照.游戏分钟);
  const 游戏日 = Math.floor(快照.游戏分钟 / 一天游戏分钟);
  const 次日 = 次日天气(当前, 快照.种子, 区域序, 游戏日);
  const 最高温 = Math.round(季节.气温 + 2 - 参数.云量 * 3);
  const 最低温 = Math.round(最高温 - 5 - 参数.云量 * 2);
  const 区域定义 = 区域表.find(区域 => 区域.id === 区域id);
  return Object.freeze({
    区域键: 区域定义?.地名键 ?? '区域.罪恶都市',
    当前天气: 当前,
    次日天气: 次日,
    最高温,
    最低温,
    湿度: Math.round(参数.湿度 * 100),
    风速: Math.round(参数.风速 * 10) / 10,
    风向度: Math.round(参数.风向度),
    降水概率: 天气降水概率(当前),
    次日降水概率: 天气降水概率(次日),
    飓风: 记录.飓风,
    游戏分钟: 快照.游戏分钟
  });
}


export type 社交联系人 = Readonly<{ 编号: string; 名称键: string; 句柄: string; 时间: number }>;

export function 规整社交联系人(原始: unknown): 社交联系人[] {
  if (!Array.isArray(原始)) return [];
  return 原始.flatMap(项 => {
    if (!项 || typeof 项 !== 'object') return [];
    const 记录 = 项 as Record<string, unknown>;
    if (typeof 记录.编号 !== 'string' || !记录.编号 || typeof 记录.名称键 !== 'string' || !记录.名称键) return [];
    return [{
      编号: 记录.编号.slice(0, 64),
      名称键: 记录.名称键.slice(0, 96),
      句柄: typeof 记录.句柄 === 'string' ? 记录.句柄.slice(0, 64) : '',
      时间: 有限整数(记录.时间, 0)
    }];
  }).slice(0, 50);
}

export function 追加社交联系人(列表: readonly 社交联系人[], 联系人: 社交联系人): 社交联系人[] {
  if (列表.some(项 => 项.编号 === 联系人.编号)) return [...列表];
  return [联系人, ...列表].slice(0, 50);
}

export type 社交动态 = Readonly<{
  编号: string;
  作者键: string;
  句柄: string;
  正文键: string;
  话题: readonly string[];
  地点键: string;
  点赞基数: number;
  评论键: readonly string[];
  联系人?: Readonly<{ 编号: string; 名称键: string }>;
  活动?: string;
  时间偏移分钟: number;
}>;

export const 社交动态表: readonly 社交动态[] = Object.freeze([
  Object.freeze({
    编号: 'snap-fire-crew', 作者键: '手机.社交.作者.市井观察', 句柄: '@have.a.vice.day',
    正文键: '手机.社交.正文.套蛋', 话题: Object.freeze(['#套蛋', '#皮彻酒廊']), 地点键: '地点.海滨',
    点赞基数: 11000, 评论键: Object.freeze(['手机.社交.评论.套蛋.1', '手机.社交.评论.套蛋.2']), 时间偏移分钟: 24
  }),
  Object.freeze({
    编号: 'snap-farm-country', 作者键: '手机.社交.作者.手柄党', 句柄: '@leonie_plays',
    正文键: '手机.社交.正文.农场辖区', 话题: Object.freeze(['#竞速与追逐7', '#农场辖区']), 地点键: '地点.市中心',
    点赞基数: 8400, 评论键: Object.freeze(['手机.社交.评论.农场.1']),
    联系人: Object.freeze({ 编号: 'social-leonie', 名称键: '手机.社交.联系人.手柄党' }), 时间偏移分钟: 96
  }),
  Object.freeze({
    编号: 'snap-poster-radio', 作者键: '手机.社交.作者.深夜电台', 句柄: '@afterhours.radio',
    正文键: '手机.社交.正文.海报电台', 话题: Object.freeze(['#隐藏电台', '#扫码']), 地点键: '地点.市中心',
    点赞基数: 2300, 评论键: Object.freeze(['手机.社交.评论.电台.1']), 时间偏移分钟: 180
  }),
  Object.freeze({
    编号: 'snap-beach-party', 作者键: '手机.社交.作者.海滩活动', 句柄: '@vice.events',
    正文键: '手机.社交.正文.海滩派对', 话题: Object.freeze(['#海滨', '#今晚']), 地点键: '地点.海滨',
    点赞基数: 15600, 评论键: Object.freeze(['手机.社交.评论.派对.1']),
    联系人: Object.freeze({ 编号: 'social-tammy', 名称键: '手机.社交.联系人.海滩活动' }),
    活动: 'haibin', 时间偏移分钟: 300
  }),
  Object.freeze({
    编号: 'snap-pitcher-lounge', 作者键: '手机.社交.作者.皮彻酒廊', 句柄: '@pitcher.lounge',
    正文键: '手机.社交.正文.皮彻酒廊', 话题: Object.freeze(['#体育酒吧', '#全场畅饮']), 地点键: '地点.市中心',
    点赞基数: 1900, 评论键: Object.freeze(['手机.社交.评论.酒廊.1']), 时间偏移分钟: 420
  }),
  Object.freeze({
    编号: 'snap-hurricane-watch', 作者键: '手机.社交.作者.气象台', 句柄: '@leonida.weather',
    正文键: '手机.社交.正文.飓风观察', 话题: Object.freeze(['#天气', '#飓风季']), 地点键: '区域.罪恶都市海滩',
    点赞基数: 4200, 评论键: Object.freeze(['手机.社交.评论.飓风.1']), 时间偏移分钟: 600
  })
]);

export function 社交动态列表(现在 = Date.now()): Array<社交动态 & { 时间: number }> {
  return 社交动态表.map(动态 => ({ ...动态, 时间: 现在 - 动态.时间偏移分钟 * 60000 }))
    .sort((甲, 乙) => 乙.时间 - 甲.时间);
}


export type 公告类别 = '交通' | '商业' | '文化' | '治安';

export const 公告类别表: readonly { 类别: 公告类别; 标题键: string }[] = Object.freeze([
  Object.freeze({ 类别: '交通' as const, 标题键: '手机.公告.类别.交通' }),
  Object.freeze({ 类别: '商业' as const, 标题键: '手机.公告.类别.商业' }),
  Object.freeze({ 类别: '文化' as const, 标题键: '手机.公告.类别.文化' }),
  Object.freeze({ 类别: '治安' as const, 标题键: '手机.公告.类别.治安' })
]);

export type 公告条目 = Readonly<{
  编号: string;
  类别: 公告类别;
  标题键: string;
  正文键: string;
  来源键: string;
  地点id?: string;
}>;

export const 公告表: readonly 公告条目[] = Object.freeze([
  Object.freeze({ 编号: 'poster-traffic', 类别: '交通' as const, 标题键: '手机.公告.路况.标题', 正文键: '手机.公告.路况.正文', 来源键: '手机.公告.来源.交通台', 地点id: 'shizhongxin' }),
  Object.freeze({ 编号: 'poster-crossing', 类别: '交通' as const, 标题键: '手机.公告.路口.标题', 正文键: '手机.公告.路口.正文', 来源键: '手机.公告.来源.市政', 地点id: 'shizhongxin' }),
  Object.freeze({ 编号: 'poster-cola', 类别: '商业' as const, 标题键: '手机.公告.可乐.标题', 正文键: '手机.公告.可乐.正文', 来源键: '手机.公告.来源.光明可乐', 地点id: 'shizhongxin' }),
  Object.freeze({ 编号: 'poster-watch', 类别: '商业' as const, 标题键: '手机.公告.腕表.标题', 正文键: '手机.公告.腕表.正文', 来源键: '手机.公告.来源.日内瓦时计', 地点id: 'haibin' }),
  Object.freeze({ 编号: 'poster-exchange', 类别: '商业' as const, 标题键: '手机.公告.交易所.标题', 正文键: '手机.公告.交易所.正文', 来源键: '手机.公告.来源.光明交易所', 地点id: 'shizhongxin' }),
  Object.freeze({ 编号: 'poster-theatre', 类别: '文化' as const, 标题键: '手机.公告.剧院.标题', 正文键: '手机.公告.剧院.正文', 来源键: '手机.公告.来源.卢米娜剧院', 地点id: 'shizhongxin' }),
  Object.freeze({ 编号: 'poster-skyline', 类别: '文化' as const, 标题键: '手机.公告.观光.标题', 正文键: '手机.公告.观光.正文', 来源键: '手机.公告.来源.天际线观光', 地点id: 'matou' }),
  Object.freeze({ 编号: 'poster-wanted', 类别: '治安' as const, 标题键: '手机.公告.通缉.标题', 正文键: '手机.公告.通缉.正文', 来源键: '手机.公告.来源.罪城警局', 地点id: 'jiaowai' }),
  Object.freeze({ 编号: 'poster-impound', 类别: '治安' as const, 标题键: '手机.公告.扣押.标题', 正文键: '手机.公告.扣押.正文', 来源键: '手机.公告.来源.扣押场', 地点id: 'jiaowai' })
]);

export function 筛选公告(列表: readonly 公告条目[], 类别: 公告类别 | '全部'): 公告条目[] {
  if (类别 === '全部') return [...列表];
  return 列表.filter(条目 => 条目.类别 === 类别);
}


export type 杂志情报 = Readonly<{ 标题键: string; 地点id?: string; 电台id?: string }>;

export type 杂志文章 = Readonly<{ 编号: string; 标题键: string; 正文键: string; 情报?: 杂志情报 }>;

export type 杂志期号 = Readonly<{ 编号: string; 名称键: string; 期号: string; 封面色相: number; 目录: readonly 杂志文章[] }>;

export const 杂志期号表: readonly 杂志期号[] = Object.freeze([
  Object.freeze({
    编号: 'issue-city', 名称键: '手机.杂志.期号.罪城生活', 期号: '第 12 期', 封面色相: 22,
    目录: Object.freeze([
      Object.freeze({ 编号: 'issue-city-dining', 标题键: '手机.杂志.文章.小馆.标题', 正文键: '手机.杂志.文章.小馆.正文', 情报: Object.freeze({ 标题键: '手机.杂志.情报.小馆', 地点id: 'haibin' }) }),
      Object.freeze({ 编号: 'issue-city-lounge', 标题键: '手机.杂志.文章.酒廊.标题', 正文键: '手机.杂志.文章.酒廊.正文', 情报: Object.freeze({ 标题键: '手机.杂志.情报.酒廊', 地点id: 'shizhongxin' }) }),
      Object.freeze({ 编号: 'issue-city-watch', 标题键: '手机.杂志.文章.腕表.标题', 正文键: '手机.杂志.文章.腕表.正文' })
    ])
  }),
  Object.freeze({
    编号: 'issue-radio', 名称键: '手机.杂志.期号.调频', 期号: '第 03 期', 封面色相: 200,
    目录: Object.freeze([
      Object.freeze({ 编号: 'issue-radio-hidden', 标题键: '手机.杂志.文章.隐藏电台.标题', 正文键: '手机.杂志.文章.隐藏电台.正文', 情报: Object.freeze({ 标题键: '手机.杂志.情报.隐藏电台', 电台id: 'langchao' }) }),
      Object.freeze({ 编号: 'issue-radio-games', 标题键: '手机.杂志.文章.游戏.标题', 正文键: '手机.杂志.文章.游戏.正文' })
    ])
  })
]);

export function 取杂志期号(编号: string): 杂志期号 | undefined {
  return 杂志期号表.find(期号 => 期号.编号 === 编号);
}

export function 规整编号列表(原始: unknown, 上限 = 256): string[] {
  if (!Array.isArray(原始)) return [];
  return [...new Set(原始.filter(项 => typeof 项 === 'string' && 项.length > 0 && 项.length <= 64))].slice(-上限) as string[];
}


export type 扫车候选 = Readonly<{ id: string; x: number; z: number; 有司机: boolean; 行驶中: boolean; 型号: string; 距离?: number }>;

export type 扫车结果 = Readonly<{
  编号: string;
  型号: string;
  车种键: string;
  车价: number;
  售价: number;
  登记费: number;
  锁: '已锁' | '未锁';
  追踪器: boolean;
  距离米: number;
}>;

export function 扫车结果表(候选: readonly 扫车候选[], 已登记: ReadonlySet<string> = new Set()): 扫车结果[] {
  return 候选.flatMap(项 => {
    if (!项 || typeof 项 !== 'object') return [];
    const 型号 = typeof 项.型号 === 'string' && 项.型号 ? 项.型号 : 'sedan';
    const 规格 = 取载具规格(型号);
    return [{
      编号: 项.id,
      型号,
      车种键: 规格.名称键,
      车价: 规格.车价,
      售价: 取售价(规格),
      登记费: 取登记费(规格),
      锁: 项.有司机 ? '已锁' as const : '未锁' as const,
      追踪器: 已登记.has(项.id),
      距离米: Math.max(0, Math.round(Number(项.距离) || 0))
    }];
  }).sort((甲, 乙) => 甲.距离米 - 乙.距离米).slice(0, 4);
}

export type 海报扫描点 = Readonly<{ 编号: string; 名称键: string; 区域键: string; 地点id: string; 电台id: string }>;

export const 海报扫描点表: readonly 海报扫描点[] = Object.freeze([
  Object.freeze({ 编号: 'waink-poster-downtown', 名称键: '手机.WAiNK.海报.市中心', 区域键: '区域.罪恶都市', 地点id: 'shizhongxin', 电台id: 'langchao' }),
  Object.freeze({ 编号: 'waink-poster-beach', 名称键: '手机.WAiNK.海报.海景大道', 区域键: '区域.罪恶都市', 地点id: 'haibin', 电台id: 'muse' }),
  Object.freeze({ 编号: 'waink-poster-port', 名称键: '手机.WAiNK.海报.码头', 区域键: '区域.罪恶都市', 地点id: 'matou', 电台id: 'huohua' })
]);

export type 海报扫描结果 = Readonly<{ ok: boolean; 已扫描: readonly string[]; 电台id?: string }>;

export function 扫描海报(已扫描: readonly string[], 编号: string): 海报扫描结果 {
  const 点 = 海报扫描点表.find(项 => 项.编号 === 编号);
  if (!点) return { ok: false, 已扫描 };
  const 列表 = 规整编号列表([...已扫描, 点.编号]);
  return { ok: true, 已扫描: 列表, 电台id: 点.电台id };
}


export type 出行渠道 = '现金' | 'BuckMe';

export type 出行服务 = Readonly<{
  编号: 'zhaowo' | 'rydeme' | 'taxi' | 'bus';
  名称键: string;
  说明键: string;
  渠道: 出行渠道;
  计价: '距离' | '固定';
  固定车费: number;
  跳过费: number;
  加价: number;
  车型: 'taxi' | 'bus';
  可拉黑: boolean;
}>;

export const 出行服务表: readonly 出行服务[] = Object.freeze([
  Object.freeze({ 编号: 'taxi' as const, 名称键: '手机.出行.服务.出租', 说明键: '手机.出行.服务.出租说明', 渠道: '现金' as const, 计价: '距离' as const, 固定车费: 0, 跳过费: 100, 加价: 1, 车型: 'taxi' as const, 可拉黑: false }),
  Object.freeze({ 编号: 'zhaowo' as const, 名称键: '手机.出行.服务.坐我行', 说明键: '手机.出行.服务.坐我行说明', 渠道: '现金' as const, 计价: '距离' as const, 固定车费: 0, 跳过费: 0, 加价: 1.15, 车型: 'taxi' as const, 可拉黑: true }),
  Object.freeze({ 编号: 'rydeme' as const, 名称键: '手机.出行.服务.RydeMe', 说明键: '手机.出行.服务.RydeMe说明', 渠道: 'BuckMe' as const, 计价: '距离' as const, 固定车费: 0, 跳过费: 100, 加价: 1.3, 车型: 'taxi' as const, 可拉黑: false }),
  Object.freeze({ 编号: 'bus' as const, 名称键: '手机.出行.服务.公交', 说明键: '手机.出行.服务.公交说明', 渠道: '现金' as const, 计价: '固定' as const, 固定车费: 15, 跳过费: 0, 加价: 0.4, 车型: 'bus' as const, 可拉黑: false })
]);

export function 取出行服务(编号: string): 出行服务 {
  return 出行服务表.find(项 => 项.编号 === 编号) ?? 出行服务表[0];
}

export function 计算服务车费(服务: 出行服务, 估算: 行程估算): number {
  if (服务.计价 === '固定') return Math.max(0, Math.floor(服务.固定车费));
  return Math.max(0, Math.floor(估算行程({ x: 0, z: 0 }, { x: 估算.距离米, z: 0 }, 服务.加价).车费));
}

export type 拉黑记录 = Readonly<{ 到: number; 原因键: string }>;

export function 规整拉黑(原始: unknown): 拉黑记录 | null {
  if (!原始 || typeof 原始 !== 'object') return null;
  const 记录 = 原始 as Record<string, unknown>;
  const 到 = Number(记录.到);
  if (!Number.isFinite(到) || 到 <= 0) return null;
  return { 到, 原因键: typeof 记录.原因键 === 'string' ? 记录.原因键 : '手机.出行.拉黑.抢车' };
}

export function 剩余拉黑毫秒(记录: 拉黑记录 | null, 现在 = Date.now()): number {
  if (!记录) return 0;
  return Math.max(0, 记录.到 - 现在);
}
