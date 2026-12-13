export const 街面接管参数 = Object.freeze({
  接管半径米: 3.6,
  占用半径米: 2.2,
  冷却毫秒: 3000,
  最慢可接管速度: 1.2,
  默认车型: 'sedan',
  可接管车型: Object.freeze(['sedan', 'suv', 'minivan', 'pickup', 'van', 'taxi'] as const)
});

export type 街面接管拒绝码 =
  | 'TRAFFIC_NOT_FOUND'
  | 'TRAFFIC_TOO_FAR'
  | 'TRAFFIC_OCCUPIED'
  | 'TRAFFIC_LOCKED'
  | 'TRAFFIC_COOLDOWN';

export type 街面接管判定 =
  | { 允许: true }
  | { 允许: false; 码: 街面接管拒绝码; 距离米: number | null };

export interface 街面接管输入 {
  存活: boolean;
  在车: boolean;
  室内: boolean;
  本地模式: string;
  玩法锁定: boolean;
  目标: { x: number; z: number } | null;
  玩家位置: { x: number; z: number } | null;
  他人在场: ReadonlyArray<{ x: number; z: number }>;
  目标在道路: boolean;
  现在: number;
  上次接管: number;
}

export function 规范化街面车型(值: unknown): string {
  return typeof 值 === 'string' && (街面接管参数.可接管车型 as readonly string[]).includes(值) ? 值 : 街面接管参数.默认车型;
}

function 有限点(点: { x: number; z: number } | null): 点 is { x: number; z: number } {
  return Boolean(点) && Number.isFinite(点!.x) && Number.isFinite(点!.z);
}

export function 判定街面接管(输入: 街面接管输入): 街面接管判定 {
  if (输入.室内 || 输入.玩法锁定 || !输入.存活 || 输入.在车 || 输入.本地模式 !== 'person') return { 允许: false, 码: 'TRAFFIC_LOCKED', 距离米: null };
  if (!有限点(输入.目标) || !有限点(输入.玩家位置)) return { 允许: false, 码: 'TRAFFIC_NOT_FOUND', 距离米: null };
  const 距离米 = Math.hypot(输入.目标.x - 输入.玩家位置.x, 输入.目标.z - 输入.玩家位置.z);
  if (距离米 > 街面接管参数.接管半径米) return { 允许: false, 码: 'TRAFFIC_TOO_FAR', 距离米 };
  if (!输入.目标在道路) return { 允许: false, 码: 'TRAFFIC_NOT_FOUND', 距离米 };
  if (输入.现在 - 输入.上次接管 < 街面接管参数.冷却毫秒) return { 允许: false, 码: 'TRAFFIC_COOLDOWN', 距离米 };
  for (const 他人 of 输入.他人在场) {
    if (!有限点(他人)) continue;
    if (Math.hypot(他人.x - 输入.目标.x, 他人.z - 输入.目标.z) <= 街面接管参数.占用半径米) {
      return { 允许: false, 码: 'TRAFFIC_OCCUPIED', 距离米 };
    }
  }
  return { 允许: true };
}

export function 街面接管文本键(码: 街面接管拒绝码): string {
  if (码 === 'TRAFFIC_NOT_FOUND') return '载具.拒绝.载具不在附近';
  if (码 === 'TRAFFIC_TOO_FAR') return '载具.拒绝.载具不在附近';
  if (码 === 'TRAFFIC_OCCUPIED') return '载具.拒绝.载具被占用';
  if (码 === 'TRAFFIC_COOLDOWN') return '载具.拒绝.抢车冷却';
  return '载具.拒绝.无法抢车';
}

export const 抢车QTE参数 = Object.freeze({
  总时限毫秒: 3000,
  步进毫秒: 600,
  进度上限: 100,
  正确推进: 25,
  错误回退: 20,
  超时回退: 25,
  起步耐力: 100,
  耐力上限: 100,
  正确耐力: 8,
  错误耐力: 18,
  超时耐力: 12,
  耐力恢复每秒: 12,
  最短输入间隔毫秒: 60,
  序列长度: 4
});

export const 抢车按键表 = Object.freeze(['W', 'A', 'S', 'D'] as const);

export type 抢车按键 = (typeof 抢车按键表)[number];

export function 是抢车按键(值: unknown): 值 is 抢车按键 {
  return typeof 值 === 'string' && (抢车按键表 as readonly string[]).includes(值);
}

export function 生成抢车序列(抽样: () => number, 长度 = 抢车QTE参数.序列长度): 抢车按键[] {
  const 数量 = Math.max(1, Math.min(抢车按键表.length * 2, Math.floor(Number(长度) || 抢车QTE参数.序列长度)));
  const 序列: 抢车按键[] = [];
  for (let 序 = 0; 序 < 数量; 序 += 1) {
    const 值 = typeof 抽样 === 'function' ? 抽样() : 0;
    const 位 = Math.max(0, Math.min(抢车按键表.length - 1, Math.floor((Number.isFinite(值) ? 值 : 0) * 抢车按键表.length)));
    序列.push(抢车按键表[位]);
  }
  return 序列;
}

export type 抢车QTE阶段 = '进行' | '成功' | '失败';

export type 抢车失败原因 = '条清空' | '耐力耗尽' | '取消';

export interface 抢车QTE状态 {
  阶段: 抢车QTE阶段;
  开始: number;
  截止: number;
  进度: number;
  条: number;
  耐力: number;
  步骤: number;
  步骤到期: number;
  序列: 抢车按键[];
  上次输入: number;
  失败原因: 抢车失败原因 | null;
}

export interface 抢车QTE快照 {
  阶段: 抢车QTE阶段;
  进度: number;
  条: number;
  耐力: number;
  期望键: 抢车按键 | null;
  剩余毫秒: number;
  步骤: number;
  失败原因: 抢车失败原因 | null;
}

function 夹进度(值: number): number {
  return Math.max(0, Math.min(抢车QTE参数.进度上限, 值));
}

function 夹耐力(值: number): number {
  return Math.max(0, Math.min(抢车QTE参数.耐力上限, 值));
}

function 有限时(值: unknown, 兜底: number): number {
  return typeof 值 === 'number' && Number.isFinite(值) ? 值 : 兜底;
}

export function 开始抢车QTE(现在: number, 序列: readonly 抢车按键[], 耐力: number): 抢车QTE状态 {
  const 时 = 有限时(现在, 0);
  const 键序 = Array.isArray(序列) && 序列.length > 0 ? 序列.filter(是抢车按键) : [];
  const 有效序 = 键序.length > 0 ? 键序 : [抢车按键表[0]];
  return {
    阶段: '进行',
    开始: 时,
    截止: 时 + 抢车QTE参数.总时限毫秒,
    进度: 0,
    条: 100,
    耐力: 夹耐力(有限时(耐力, 抢车QTE参数.起步耐力)),
    步骤: 0,
    步骤到期: 时 + 抢车QTE参数.步进毫秒,
    序列: 有效序.slice(0, 抢车QTE参数.序列长度),
    上次输入: 时 - 抢车QTE参数.最短输入间隔毫秒,
    失败原因: null
  };
}

export function 期望抢车按键(状态: 抢车QTE状态): 抢车按键 | null {
  if (!状态 || 状态.阶段 !== '进行') return null;
  return 状态.序列[状态.步骤] ?? null;
}

function 结束(状态: 抢车QTE状态, 阶段: '成功' | '失败', 失败原因: 抢车失败原因 | null): 抢车QTE状态 {
  return { ...状态, 阶段, 失败原因: 阶段 === '失败' ? 失败原因 : null };
}

export function 推进抢车QTE(状态: 抢车QTE状态, 现在: number): 抢车QTE状态 {
  if (!状态 || 状态.阶段 !== '进行') return 状态;
  const 时 = 有限时(现在, 状态.开始);
  const 已过 = Math.max(0, 时 - 状态.开始);
  const 条 = Math.max(0, Math.min(100, 100 * (1 - 已过 / 抢车QTE参数.总时限毫秒)));
  if (时 >= 状态.截止) return 结束({ ...状态, 条: 0 }, '失败', '条清空');
  if (时 < 状态.步骤到期) return { ...状态, 条 };
  const 耐力 = 夹耐力(状态.耐力 - 抢车QTE参数.超时耐力);
  if (耐力 <= 0) return 结束({ ...状态, 条, 耐力: 0 }, '失败', '耐力耗尽');
  return {
    ...状态,
    条,
    耐力,
    进度: 夹进度(状态.进度 - 抢车QTE参数.超时回退),
    步骤到期: 时 + 抢车QTE参数.步进毫秒,
    上次输入: 时 - 抢车QTE参数.最短输入间隔毫秒
  };
}

export function 提交抢车按键(状态: 抢车QTE状态, 键: 抢车按键, 现在: number): 抢车QTE状态 {
  if (!状态 || 状态.阶段 !== '进行' || !是抢车按键(键)) return 状态;
  const 时 = 有限时(现在, 状态.开始);
  if (时 - 状态.上次输入 < 抢车QTE参数.最短输入间隔毫秒) return 状态;
  if (时 >= 状态.截止) return 结束({ ...状态, 条: 0 }, '失败', '条清空');
  const 期望 = 状态.序列[状态.步骤] ?? null;
  if (期望 !== null && 键 === 期望) {
    const 耐力 = 夹耐力(状态.耐力 - 抢车QTE参数.正确耐力);
    const 进度 = 夹进度(状态.进度 + 抢车QTE参数.正确推进);
    const 后续: 抢车QTE状态 = {
      ...状态,
      进度,
      耐力,
      步骤: 状态.步骤 + 1,
      步骤到期: 时 + 抢车QTE参数.步进毫秒,
      上次输入: 时,
      条: Math.max(0, Math.min(100, 100 * (1 - Math.max(0, 时 - 状态.开始) / 抢车QTE参数.总时限毫秒)))
    };
    if (进度 >= 抢车QTE参数.进度上限) return 结束(后续, '成功', null);
    if (耐力 <= 0) return 结束({ ...后续, 步骤: 状态.步骤 }, '失败', '耐力耗尽');
    return 后续;
  }
  const 耐力 = 夹耐力(状态.耐力 - 抢车QTE参数.错误耐力);
  if (耐力 <= 0) return 结束({ ...状态, 耐力: 0 }, '失败', '耐力耗尽');
  return {
    ...状态,
    耐力,
    进度: 夹进度(状态.进度 - 抢车QTE参数.错误回退),
    步骤到期: 时 + 抢车QTE参数.步进毫秒,
    上次输入: 时,
    条: Math.max(0, Math.min(100, 100 * (1 - Math.max(0, 时 - 状态.开始) / 抢车QTE参数.总时限毫秒)))
  };
}

export function 抢车QTE快照(状态: 抢车QTE状态, 现在: number): 抢车QTE快照 {
  const 时 = 有限时(现在, 状态?.开始 ?? 0);
  return {
    阶段: 状态?.阶段 ?? '失败',
    进度: Math.round(状态?.进度 ?? 0),
    条: Math.round(Math.max(0, Math.min(100, 状态?.条 ?? 0))),
    耐力: Math.round(状态?.耐力 ?? 0),
    期望键: 期望抢车按键(状态),
    剩余毫秒: Math.max(0, Math.round((状态?.截止 ?? 时) - 时)),
    步骤: 状态?.步骤 ?? 0,
    失败原因: 状态?.失败原因 ?? null
  };
}

export function 抢车耐力恢复(当前: number, dt秒: number): number {
  const 秒 = Math.max(0, 有限时(dt秒, 0));
  return 夹耐力(有限时(当前, 抢车QTE参数.起步耐力) + 抢车QTE参数.耐力恢复每秒 * 秒);
}
