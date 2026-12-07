import { 目的地注册表 } from '../../shared/domain/罪恶都市世界.js';
import { 电台表 } from '../audio/合成参数.js';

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
  统计最好: 'leonida.phone.bests',
  行程历史: 'leonida.phone.rides',
  镜头: 'leonida.phone.lens',
  主题: 'leonida.phone.theme',
  同玩: 'leonida.phone.coPlay',
  屏蔽: 'leonida.phone.blocked',
  音乐收藏: 'leonida.phone.radioFav',
  音量: 'leonida.phone.volume'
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

export type 相册条目 = { id: string; image: string; createdAt: number; title: string; 地点键: string; x?: number; z?: number };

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
        try { 振荡器.stop(); } catch {}
        try { 振荡器.disconnect(); } catch {}
        try { 增益.disconnect(); } catch {}
      }
    };
  } catch {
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
export type 信件 = { 编号: string; 类别: 邮件类别; 标题键: string; 正文键: string; 发件人键: string; 附件?: 邮件附件; 时间偏移分钟: number };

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
      名称: 文本(资料.yong_hu_ming) || 文本(资料.name) || 文本(用户.yong_hu_ming) || 文本(用户.name) || id,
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

export const 默认应用顺序 = Object.freeze(['photos', 'friends', 'missions', 'travel', 'camera', 'news', 'ringtones', 'bank', 'stats', 'shorts', 'music', 'map', 'messages', 'mail']);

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

export type 统计输入 = {
  现金: number;
  存款: number;
  击杀: number;
  通缉: number;
  游玩毫秒: number;
  收藏数: number;
  收藏总数: number;
  任务完成: number;
  任务总数: number;
  最常开的车: string;
};

export type 统计行 = { 键: string; 标签键: string; 数值: string; 百分比: number };

export const 载具名称键表: Readonly<Record<string, string>> = Object.freeze({
  taxi: '手机.统计.车.出租车',
  boat: '手机.统计.车.快艇',
  helicopter: '手机.统计.车.直升机',
  bicycle: '手机.统计.车.自行车',
  race: '手机.统计.车.跑车',
  plane: '手机.统计.车.飞机',
  police: '手机.统计.车.警车',
  未知: '手机.统计.车.未知'
});

export function 载具名称键(型号: string): string {
  return 载具名称键表[型号] ?? 载具名称键表['未知'];
}

export function 建统计数据(输入: 统计输入): 统计行[] {
  const 完成率 = 输入.任务总数 > 0 ? 输入.任务完成 / 输入.任务总数 : 0;
  const 收藏率 = 输入.收藏总数 > 0 ? 输入.收藏数 / 输入.收藏总数 : 0;
  return [
    { 键: '现金', 标签键: '手机.统计.现金', 数值: `$${输入.现金.toLocaleString('en-US')}`, 百分比: Math.round(夹(输入.现金 / 100000, 0, 1) * 100) },
    { 键: '存款', 标签键: '手机.统计.存款', 数值: `$${输入.存款.toLocaleString('en-US')}`, 百分比: Math.round(夹(输入.存款 / 100000, 0, 1) * 100) },
    { 键: '击杀', 标签键: '手机.统计.击杀', 数值: String(输入.击杀), 百分比: Math.round(夹(输入.击杀 / 50, 0, 1) * 100) },
    { 键: '通缉', 标签键: '手机.统计.通缉', 数值: `${输入.通缉} / 6`, 百分比: Math.round(夹(输入.通缉 / 6, 0, 1) * 100) },
    { 键: '游玩', 标签键: '手机.统计.游玩', 数值: 时间长度(输入.游玩毫秒), 百分比: Math.round(夹(输入.游玩毫秒 / (30 * 3600 * 1000), 0, 1) * 100) },
    { 键: '收藏', 标签键: '手机.统计.收藏', 数值: `${输入.收藏数} / ${输入.收藏总数}`, 百分比: Math.round(夹(收藏率, 0, 1) * 100) },
    { 键: '任务', 标签键: '手机.统计.任务', 数值: `${输入.任务完成} / ${输入.任务总数}`, 百分比: Math.round(夹(完成率, 0, 1) * 100) },
    { 键: '座驾', 标签键: '手机.统计.座驾', 数值: '', 百分比: 0 }
  ];
}

export type 排行榜 = { 最高通缉: number; 最多现金: number; 单日最长游玩: number };

export function 更新最好记录(旧: Partial<排行榜> | null, 输入: { 通缉: number; 现金: number; 游玩毫秒: number }): 排行榜 {
  return {
    最高通缉: Math.max(有限整数(旧?.最高通缉, 0), 有限整数(输入.通缉, 0)),
    最多现金: Math.max(有限整数(旧?.最多现金, 0), 有限整数(输入.现金, 0)),
    单日最长游玩: Math.max(有限整数(旧?.单日最长游玩, 0), 有限整数(输入.游玩毫秒, 0))
  };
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

export const 镜头滤镜表: readonly { 编号: string; 名称键: string; 样式: string }[] = Object.freeze([
  Object.freeze({ 编号: '原色', 名称键: '手机.镜头.原色', 样式: 'none' }),
  Object.freeze({ 编号: '霓虹', 名称键: '手机.镜头.霓虹', 样式: 'saturate(1.6) hue-rotate(-18deg)' }),
  Object.freeze({ 编号: '胶片', 名称键: '手机.镜头.胶片', 样式: 'sepia(0.35) contrast(1.1)' }),
  Object.freeze({ 编号: '冷调', 名称键: '手机.镜头.冷调', 样式: 'hue-rotate(28deg) saturate(0.85)' }),
  Object.freeze({ 编号: '夜视', 名称键: '手机.镜头.夜视', 样式: 'grayscale(1) brightness(1.25) contrast(1.3)' })
]);

export type 镜头设置 = { 滤镜: string; 网格: boolean; 定时秒: number; 前置: boolean };

export const 默认镜头设置: 镜头设置 = Object.freeze({ 滤镜: '原色', 网格: false, 定时秒: 0, 前置: false });

export function 规整镜头设置(原始: unknown): 镜头设置 {
  if (!原始 || typeof 原始 !== 'object') return { ...默认镜头设置 };
  const 记录 = 原始 as Partial<镜头设置>;
  const 滤镜 = 镜头滤镜表.some(项 => 项.编号 === 记录.滤镜) ? 记录.滤镜 as string : 默认镜头设置.滤镜;
  const 定时 = [0, 3, 10].includes(Number(记录.定时秒)) ? Number(记录.定时秒) : 0;
  return { 滤镜, 网格: 记录.网格 === true, 定时秒: 定时, 前置: 记录.前置 === true };
}

export function 滤镜样式(编号: string): string {
  return 镜头滤镜表.find(项 => 项.编号 === 编号)?.样式 ?? 'none';
}
