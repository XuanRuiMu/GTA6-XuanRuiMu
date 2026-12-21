export const 挑衅动作表 = Object.freeze(['鸣笛短', '鸣笛长', '嘴炮', '竖中指', '轻击'] as const);
export type 挑衅动作 = (typeof 挑衅动作表)[number];

export const 挑衅分档表 = Object.freeze(['轻', '中', '重'] as const);
export type 挑衅分档 = (typeof 挑衅分档表)[number];

export const 行人三态表 = Object.freeze(['正常', '警惕', '激怒'] as const);
export type 行人三态 = (typeof 行人三态表)[number];

export const 挑衅表现表 = Object.freeze(['侧目', '走开', '绕行', '回嘴', '叫同伴'] as const);
export type 挑衅表现 = (typeof 挑衅表现表)[number];

export interface 挑衅动作规格 {
  分档: 挑衅分档;
  分值: number;
  半径米: number;
  冷却秒: number;
  需车内: boolean;
}

const 动作规格 = Object.freeze({
  鸣笛短: Object.freeze({ 分档: '轻', 分值: 1, 半径米: 20, 冷却秒: 1, 需车内: true }),
  鸣笛长: Object.freeze({ 分档: '中', 分值: 2, 半径米: 26, 冷却秒: 2, 需车内: true }),
  嘴炮: Object.freeze({ 分档: '中', 分值: 2, 半径米: 9, 冷却秒: 1.5, 需车内: false }),
  竖中指: Object.freeze({ 分档: '中', 分值: 2, 半径米: 12, 冷却秒: 2.5, 需车内: false }),
  轻击: Object.freeze({ 分档: '重', 分值: 3, 半径米: 3.4, 冷却秒: 1, 需车内: false })
} as const satisfies Record<挑衅动作, 挑衅动作规格>);

export const 挑衅参数 = Object.freeze({
  长按秒: 0.45,
  动作: 动作规格,
  行人: Object.freeze({
    台词上限: 3,
    台词冷却秒: 5,
    同时台词上限: 3,
    记恨保持秒: 90,
    记恨衰减秒: 30,
    警惕阈值: 2,
    激怒阈值: 5,
    警惕保持秒: 20,
    激怒保持秒: 40,
    同伴召唤米: 4,
    近身米: 4.5,
    升格次数: 3,
    升格窗秒: 60,
    侧目秒: 1.2,
    走开秒: 4,
    回嘴秒: 2.5,
    走开加速: 1.45,
    服务端时钟容差毫秒: 2000
  }),
  性格偏置: Object.freeze({ 怯懦: -1, 强硬: 1, 好奇: 0, 公民: 0 }),
  报警性格: Object.freeze(['强硬', '公民'])
});

export function 是挑衅动作(值: unknown): 值 is 挑衅动作 {
  return typeof 值 === 'string' && (挑衅动作表 as readonly string[]).includes(值);
}

export function 是行人三态(值: unknown): 值 is 行人三态 {
  return typeof 值 === 'string' && (行人三态表 as readonly string[]).includes(值);
}

export function 挑衅规格(动作: unknown): 挑衅动作规格 {
  return 是挑衅动作(动作) ? 挑衅参数.动作[动作] : 挑衅参数.动作.鸣笛短;
}

export function 挑衅分值(动作: unknown): number {
  return 挑衅规格(动作).分值;
}

export function 挑衅半径米(动作: unknown): number {
  return 挑衅规格(动作).半径米;
}

export function 挑衅冷却秒(动作: unknown): number {
  return 挑衅规格(动作).冷却秒;
}

export function 挑衅需车内(动作: unknown): boolean {
  return 挑衅规格(动作).需车内;
}

export interface 挑衅受理输入 {
  动作: unknown;
  冷却余秒?: number;
  在载具?: boolean;
  存活?: boolean;
}

export interface 挑衅受理结论 {
  ok: boolean;
  动作: 挑衅动作;
  分档: 挑衅分档;
  分值: number;
  原因: string;
}

export function 挑衅受理(输入: 挑衅受理输入): 挑衅受理结论 {
  const 动作 = 是挑衅动作(输入?.动作) ? 输入.动作 : '鸣笛短';
  const 规格 = 挑衅参数.动作[动作];
  const 拒 = (原因: string): 挑衅受理结论 => ({ ok: false, 动作, 分档: 规格.分档, 分值: 规格.分值, 原因 });
  if (!是挑衅动作(输入?.动作)) return 拒('未知动作');
  if (输入.存活 === false) return 拒('未存活');
  if (规格.需车内 && 输入.在载具 !== true) return 拒('需在车内');
  if (有限(输入.冷却余秒, 0) > 0) return 拒('冷却中');
  return { ok: true, 动作, 分档: 规格.分档, 分值: 规格.分值, 原因: '受理' };
}

export function 挑衅引导(动作: 挑衅动作, 在载具: boolean): 挑衅动作 | null {
  if (动作 === '鸣笛短' && 在载具 !== true) return null;
  return 动作;
}

export function 记恨推进(当前分: unknown, 动作: unknown, 距上次秒: unknown): number {
  const 旧 = Math.max(0, 有限(当前分, 0));
  const 间隔 = Math.max(0, 有限(距上次秒, 0));
  const 衰减 = Math.floor(间隔 / 挑衅参数.行人.记恨衰减秒);
  const 基础 = 衰减 > 0 ? Math.max(0, 旧 - 衰减) : 旧;
  return Math.min(12, 基础 + 挑衅分值(动作));
}

export function 三态判定(记恨分: unknown, 性格: unknown): 行人三态 {
  const 偏置 = 挑衅参数.性格偏置[性格 as keyof typeof 挑衅参数.性格偏置] ?? 0;
  const 分 = 有限(记恨分, 0) + 偏置;
  if (分 >= 挑衅参数.行人.激怒阈值) return '激怒';
  if (分 >= 挑衅参数.行人.警惕阈值) return '警惕';
  return '正常';
}

export function 台词可出(已出: unknown, 距上次秒: unknown): boolean {
  if (有限(已出, 0) >= 挑衅参数.行人.台词上限) return false;
  return 有限(距上次秒, 挑衅参数.行人.台词冷却秒 + 1) >= 挑衅参数.行人.台词冷却秒;
}

export function 台词键(分档: unknown, 性格: unknown, 序号: unknown): string {
  const 档 = (挑衅分档表 as readonly string[]).includes(String(分档)) ? String(分档) : '轻';
  const 性 = ['怯懦', '强硬', '好奇', '公民'].includes(String(性格)) ? String(性格) : '怯懦';
  const 位 = Math.max(0, Math.floor(有限(序号, 0))) % 2;
  return `挑衅.台词.${档}.${性}.${位 + 1}`;
}

export function 动作提示键(动作: unknown): string {
  return `挑衅.动作.${是挑衅动作(动作) ? 动作 : '嘴炮'}`;
}

export interface 挑衅反应输入 {
  动作: unknown;
  性格: unknown;
  三态: unknown;
  有同伴?: boolean;
  在走廊?: boolean;
  距玩家米?: number;
}

export interface 挑衅反应结论 {
  分档: 挑衅分档;
  表现: 挑衅表现;
  时长秒: number;
  速度倍率: number;
  面向玩家: boolean;
  报警: boolean;
  回敬手势: boolean;
}

export function 挑衅反应判定(输入: 挑衅反应输入): 挑衅反应结论 {
  const 规格 = 挑衅规格(输入?.动作);
  const 态 = 是行人三态(输入?.三态) ? 输入.三态 : '正常';
  const 性格 = 输入?.性格;
  const 同伴 = 输入?.有同伴 === true;
  const 走廊 = 输入?.在走廊 === true;
  if (规格.分档 === '轻') {
    return {
      分档: '轻',
      表现: '侧目',
      时长秒: 挑衅参数.行人.侧目秒,
      速度倍率: 1,
      面向玩家: true,
      报警: false,
      回敬手势: false
    };
  }
  if (规格.分档 === '中') {
    if (态 === '激怒') {
      return { 分档: '中', 表现: '回嘴', 时长秒: 挑衅参数.行人.回嘴秒, 速度倍率: 0, 面向玩家: true, 报警: 同伴 && 性格 === '强硬', 回敬手势: true };
    }
    const 表现: 挑衅表现 = 走廊 ? '绕行' : '走开';
    return { 分档: '中', 表现, 时长秒: 挑衅参数.行人.走开秒, 速度倍率: 挑衅参数.行人.走开加速, 面向玩家: false, 报警: false, 回敬手势: false };
  }
  const 叫同伴 = 同伴 && 性格 === '强硬';
  return {
    分档: '重',
    表现: 叫同伴 ? '叫同伴' : '回嘴',
    时长秒: 挑衅参数.行人.回嘴秒,
    速度倍率: 0,
    面向玩家: true,
    报警: !叫同伴 && (挑衅参数.报警性格 as readonly string[]).includes(String(性格)) && 态 === '激怒',
    回敬手势: true
  };
}

export function 应升格(上次数: unknown, 距上次秒: unknown): boolean {
  if (有限(上次数, 0) < 挑衅参数.行人.升格次数 - 1) return false;
  return 有限(距上次秒, 挑衅参数.行人.升格窗秒 + 1) <= 挑衅参数.行人.升格窗秒;
}

export function 三态保持秒(态: unknown): number {
  if (态 === '激怒') return 挑衅参数.行人.激怒保持秒;
  if (态 === '警惕') return 挑衅参数.行人.警惕保持秒;
  return 0;
}

export function 挑衅半径上限米(): number {
  let 最大 = 0;
  for (const 动作 of 挑衅动作表) 最大 = Math.max(最大, 挑衅参数.动作[动作].半径米);
  return 最大;
}

export const 挑衅说明: Readonly<Record<挑衅分档, string>> = Object.freeze({
  轻: '短鸣笛一类：行人抬头侧目，强硬性格才嘀咕一句，状态不变',
  中: '长鸣笛、嘴炮、竖中指：转身走开或绕行，记恨分累积到警惕',
  重: '轻击命中或同一行人反复被挑衅：回嘴对峙、叫同伴，强硬/公民会掏手机报警'
});

function 有限(值: unknown, 兜底: number): number {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 兜底;
}
