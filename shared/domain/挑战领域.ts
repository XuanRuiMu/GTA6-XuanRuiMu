export type 挑战玩法id = '台球' | '迷你高尔夫' | '传统高尔夫' | '竞速' | '钓鱼' | '射击靶' | '无人机' | '电子游戏';
export type 金牌单位 = '对手数' | '杆差' | '毫秒' | '鱼种数' | '得分' | '环数';
export type 金牌比较 = '大于等于' | '小于等于';

export interface 挑战奖励 {
  现金: number;
  专注: number;
}

export interface 挑战定义 {
  id: string;
  名称: string;
  名称en: string;
  描述: string;
  描述en: string;
  玩法id: 挑战玩法id;
  判定条件: string;
  数据来源: string;
  有一手来源: boolean;
  进度分母: number | null;
  奖励: 挑战奖励;
}

export interface 挑战判定输入 {
  玩法id: 挑战玩法id;
  场地id: string;
  胜利: boolean;
  得分: number;
  杆数: number;
  杆差: number | null;
  用时毫秒: number;
  每洞杆数: number[];
  最佳圈毫秒: number | null;
  圈数: number;
  白球碰库次数: number;
  本杆落袋数: number;
  开球: boolean;
  八号落袋: boolean;
  台球当日场地: string[];
  台球当日中断: boolean;
  高尔夫当日球场: string[];
  钓鱼图鉴: string[];
}

export interface 挑战进度 {
  已达成: boolean;
  进度: number;
  分母: number | null;
}

export interface 挑战判定 extends 挑战进度 {
  id: string;
  奖励: 挑战奖励;
}

export interface 金牌规则 {
  玩法id: 挑战玩法id;
  门槛: number;
  单位: 金牌单位;
  比较: 金牌比较;
  来源: string;
}

export interface 挑战状态 {
  挑战完成: string[];
  金牌: string[];
  奖励已发: string[];
}

export interface 挑战存档 {
  版本: number;
  挑战完成: string[];
  金牌: string[];
  奖励已发: string[];
}

export interface 挑战结算 {
  新完成: Array<{ id: string; 名称: string; 奖励: 挑战奖励 }>;
  奖励: 挑战奖励;
  已发奖励: boolean;
}

export interface 挑战完成度 {
  挑战完成: number;
  挑战总数: number;
  金牌完成: number;
  金牌总数: number;
  挑战比例: number;
  金牌比例: number;
}

export interface 旧存档进度 {
  玩法场次?: Record<string, number>;
  玩法金牌?: Record<string, number>;
  挑战完成?: string[];
}

export interface 迁移提示 {
  文案key: string;
  旧挑战完成数: number;
  旧挑战总数: number;
  新挑战总数: number;
  旧金牌完成数: number;
  旧金牌次数: number;
  旧金牌总数: number;
  新金牌完成数: number;
  新金牌总数: number;
}

export interface 迁移结果 {
  挑战完成: string[];
  金牌: string[];
  旧挑战完成数: number;
  旧挑战总数: number;
  旧金牌次数: number;
  旧金牌完成数: number;
  提示: 迁移提示;
}

const 基础奖励: 挑战奖励 = Object.freeze({ 现金: 0, 专注: 1 });

export const 挑战注册表: readonly 挑战定义[] = Object.freeze([
  {
    id: '台球-连胜三店',
    名称: '台球连胜',
    名称en: 'Pool Streak',
    描述: '同一自然日内在 3 个不同对赌场地各赢 1 局，期间没有输局或放弃',
    描述en: 'Win at 3 different pool venues in one day without a loss or forfeit',
    玩法id: '台球',
    判定条件: '台球当日场地去重数 >= 3 且台球当日中断为假',
    数据来源: '台球当日记录',
    有一手来源: true,
    进度分母: 3,
    奖励: 基础奖励
  },
  {
    id: '台球-三库',
    名称: '三库进球',
    名称en: 'Triple Bank',
    描述: '单杆内白球先碰库 3 次，随后本杆有球落袋',
    描述en: 'Cue ball hits 3 cushions then pots a ball in the same shot',
    玩法id: '台球',
    判定条件: '白球碰库次数 >= 3 且本杆落袋数 > 0',
    数据来源: '击球结果：白球碰库次数 + 落袋',
    有一手来源: true,
    进度分母: 3,
    奖励: 基础奖励
  },
  {
    id: '台球-开球8号',
    名称: '开球 8 号',
    名称en: '8-Ball Break',
    描述: '开球杆 8 号落袋并获胜',
    描述en: 'Pot the 8 on the break and win',
    玩法id: '台球',
    判定条件: '开球且八号落袋且胜利',
    数据来源: '击球结果：开球 + 8 号落袋',
    有一手来源: true,
    进度分母: null,
    奖励: 基础奖励
  },
  {
    id: '迷你-新秀',
    名称: '高尔夫新秀',
    名称en: 'Golf Rookie',
    描述: '国王鳄或边疆 18 洞，用时不超过 30 分钟，杆差不超过 -3',
    描述en: 'King Croc or Frontier 18 holes in 30 minutes with a score of -3 or better',
    玩法id: '迷你高尔夫',
    判定条件: '玩法为迷你高尔夫、场地为国王鳄或边疆、18 洞、用时 <= 30 分钟、杆差 <= -3',
    数据来源: '结算：杆差 + 用时',
    有一手来源: true,
    进度分母: null,
    奖励: 基础奖励
  },
  {
    id: '迷你-高手',
    名称: '高尔夫高手',
    名称en: 'Golf Pro',
    描述: '同一自然日两座球场各完成 18 洞且杆差不超过 0',
    描述en: 'Complete both courses in one day with a score of 0 or better',
    玩法id: '迷你高尔夫',
    判定条件: '高尔夫当日球场同时包含国王鳄与边疆',
    数据来源: '高尔夫当日完成',
    有一手来源: true,
    进度分母: 2,
    奖励: 基础奖励
  },
  {
    id: '迷你-连续一杆进洞',
    名称: '双一杆进洞',
    名称en: 'Double Hole in One',
    描述: '单局内连续两洞 1 杆进洞',
    描述en: 'Two consecutive holes in one in a single round',
    玩法id: '迷你高尔夫',
    判定条件: '每洞杆数中存在连续两个 1',
    数据来源: '结算：每洞杆数',
    有一手来源: true,
    进度分母: 2,
    奖励: 基础奖励
  },
  {
    id: '钓鱼-鹦鹉鱼',
    名称: '鹦鹉鱼',
    名称en: 'Parrotfish',
    描述: '钓到 Stoplight Parrotfish',
    描述en: 'Catch a Stoplight Parrotfish',
    玩法id: '钓鱼',
    判定条件: '钓鱼图鉴包含 Stoplight Parrotfish',
    数据来源: '钓鱼图鉴',
    有一手来源: true,
    进度分母: null,
    奖励: 基础奖励
  },
  {
    id: '传统-叶链红字',
    名称: '叶链红字',
    名称en: 'Leaf Chain Red',
    描述: '叶链 9 洞总杆不超过 33（标准杆 - 2）',
    描述en: 'Leaf Chain 9 holes with 33 strokes or fewer',
    玩法id: '传统高尔夫',
    判定条件: '场地为叶链且杆数 > 0 且杆数 <= 33',
    数据来源: '高尔夫结算',
    有一手来源: false,
    进度分母: null,
    奖励: 基础奖励
  },
  {
    id: '传统-海尔山红字',
    名称: '海尔山红字',
    名称en: 'Hillside Red',
    描述: '海尔山 18 洞总杆不超过 68（标准杆 - 2）',
    描述en: 'Hillside 18 holes with 68 strokes or fewer',
    玩法id: '传统高尔夫',
    判定条件: '场地为海尔山且杆数 > 0 且杆数 <= 68',
    数据来源: '高尔夫结算',
    有一手来源: false,
    进度分母: null,
    奖励: 基础奖励
  },
  {
    id: '竞速-完赛',
    名称: '三圈完赛',
    名称en: 'Three-Lap Finish',
    描述: '完成 3 圈',
    描述en: 'Finish 3 laps',
    玩法id: '竞速',
    判定条件: '圈数 >= 3',
    数据来源: '竞速结算',
    有一手来源: false,
    进度分母: 3,
    奖励: 基础奖励
  },
  {
    id: '竞速-金牌圈',
    名称: '金牌圈速',
    名称en: 'Gold Lap',
    描述: '最佳圈不超过 55 秒',
    描述en: 'Best lap 55 seconds or better',
    玩法id: '竞速',
    判定条件: '最佳圈毫秒 <= 55000',
    数据来源: '竞速结算',
    有一手来源: false,
    进度分母: null,
    奖励: 基础奖励
  },
  {
    id: '靶场-全中',
    名称: '靶场全中',
    名称en: 'Range Perfect',
    描述: '120 环',
    描述en: '120 rings',
    玩法id: '射击靶',
    判定条件: '得分 >= 120',
    数据来源: '结算环数合计',
    有一手来源: false,
    进度分母: 120,
    奖励: 基础奖励
  },
  {
    id: '无人机-全环',
    名称: '全环',
    名称en: 'Drone All Rings',
    描述: '5/5',
    描述en: 'Pass all 5 rings',
    玩法id: '无人机',
    判定条件: '得分 >= 5',
    数据来源: '结算得分',
    有一手来源: false,
    进度分母: 5,
    奖励: 基础奖励
  },
  {
    id: '电子游戏-通关',
    名称: '通关',
    名称en: 'Arcade Clear',
    描述: '三波全清',
    描述en: 'Clear all three waves',
    玩法id: '电子游戏',
    判定条件: '街机三波全清',
    数据来源: '结算得分',
    有一手来源: false,
    进度分母: 4,
    奖励: 基础奖励
  }
]);

export const 金牌规则表: readonly 金牌规则[] = Object.freeze([
  { 玩法id: '台球', 门槛: 7, 单位: '对手数', 比较: '大于等于', 来源: '一手来源：击败全部 7 名对手' },
  { 玩法id: '迷你高尔夫', 门槛: -3, 单位: '杆差', 比较: '小于等于', 来源: 'IGN Golf Rookie' },
  { 玩法id: '传统高尔夫', 门槛: 0, 单位: '杆差', 比较: '小于等于', 来源: '可玩参数' },
  { 玩法id: '竞速', 门槛: 55000, 单位: '毫秒', 比较: '小于等于', 来源: 'B5 环城金牌圈速 54.958s 取整' },
  { 玩法id: '钓鱼', 门槛: 2, 单位: '鱼种数', 比较: '大于等于', 来源: '可玩参数' },
  { 玩法id: '射击靶', 门槛: 120, 单位: '环数', 比较: '大于等于', 来源: '可玩参数：15 发平均 8 环' },
  { 玩法id: '无人机', 门槛: 5, 单位: '得分', 比较: '大于等于', 来源: '可玩参数' },
  { 玩法id: '电子游戏', 门槛: 300, 单位: '得分', 比较: '大于等于', 来源: '可玩参数：三波全清约 350 分' }
]);

function 进度判定(值: number, 分母: number): 挑战进度 {
  if (!Number.isFinite(值)) return { 已达成: false, 进度: 0, 分母 };
  const 夹 = Math.max(0, Math.min(分母, 值));
  return { 已达成: 值 >= 分母, 进度: 夹, 分母 };
}

function 二值判定(条件: boolean): 挑战进度 {
  return { 已达成: 条件, 进度: 条件 ? 1 : 0, 分母: null };
}

function 去重计数(列表: readonly string[]): number {
  return new Set(列表).size;
}

export function 判定台球连胜三店(输入: 挑战判定输入): 挑战进度 {
  if (输入.玩法id !== '台球') return { 已达成: false, 进度: 0, 分母: 3 };
  if (输入.台球当日中断) return { 已达成: false, 进度: 0, 分母: 3 };
  return 进度判定(去重计数(输入.台球当日场地), 3);
}

export function 判定台球三库(输入: 挑战判定输入): 挑战进度 {
  const 数 = Math.max(0, Math.floor(输入.白球碰库次数));
  return { 已达成: 输入.玩法id === '台球' && 数 >= 3 && 输入.本杆落袋数 > 0, 进度: Math.min(3, 数), 分母: 3 };
}

export function 判定台球开球八号(输入: 挑战判定输入): 挑战进度 {
  return 二值判定(输入.玩法id === '台球' && 输入.开球 && 输入.八号落袋 && 输入.胜利);
}

export function 判定迷你新秀(输入: 挑战判定输入): 挑战进度 {
  const 有效场地 = 输入.场地id === '迷你高尔夫-国王鳄' || 输入.场地id === '迷你高尔夫-边疆';
  const 条件 = 输入.玩法id === '迷你高尔夫'
    && 有效场地
    && 输入.每洞杆数.length === 18
    && 输入.用时毫秒 > 0
    && 输入.用时毫秒 <= 30 * 60 * 1000
    && 输入.杆差 !== null
    && 输入.杆差 <= -3;
  return 二值判定(条件);
}

export function 判定迷你高手(输入: 挑战判定输入): 挑战进度 {
  if (输入.玩法id !== '迷你高尔夫') return 进度判定(0, 2);
  const 场地 = new Set(输入.高尔夫当日球场);
  const 数 = (场地.has('迷你高尔夫-国王鳄') ? 1 : 0) + (场地.has('迷你高尔夫-边疆') ? 1 : 0);
  return 进度判定(数, 2);
}

export function 判定迷你连续一杆进洞(输入: 挑战判定输入): 挑战进度 {
  if (输入.玩法id !== '迷你高尔夫') return 进度判定(0, 2);
  let 最大 = 0;
  let 当前 = 0;
  for (const 杆 of 输入.每洞杆数) {
    if (杆 === 1) {
      当前 += 1;
      最大 = Math.max(最大, 当前);
    } else {
      当前 = 0;
    }
  }
  return 进度判定(最大, 2);
}

export function 判定钓鱼鹦鹉鱼(输入: 挑战判定输入): 挑战进度 {
  return 二值判定(输入.玩法id === '钓鱼' && 输入.钓鱼图鉴.includes('Stoplight Parrotfish'));
}

export function 判定传统叶链红字(输入: 挑战判定输入): 挑战进度 {
  return 二值判定(输入.玩法id === '传统高尔夫' && 输入.场地id === '传统高尔夫-叶链' && 输入.杆数 > 0 && 输入.杆数 <= 33);
}

export function 判定传统海尔山红字(输入: 挑战判定输入): 挑战进度 {
  return 二值判定(输入.玩法id === '传统高尔夫' && 输入.场地id === '传统高尔夫-海尔山' && 输入.杆数 > 0 && 输入.杆数 <= 68);
}

export function 判定竞速完赛(输入: 挑战判定输入): 挑战进度 {
  return 进度判定(输入.玩法id === '竞速' ? 输入.圈数 : 0, 3);
}

export function 判定竞速金牌圈(输入: 挑战判定输入): 挑战进度 {
  return 二值判定(输入.玩法id === '竞速' && 输入.最佳圈毫秒 !== null && 输入.最佳圈毫秒 > 0 && 输入.最佳圈毫秒 <= 55000);
}

export function 判定靶场全中(输入: 挑战判定输入): 挑战进度 {
  return 进度判定(输入.玩法id === '射击靶' ? 输入.得分 : 0, 120);
}

export function 判定无人机全环(输入: 挑战判定输入): 挑战进度 {
  return 进度判定(输入.玩法id === '无人机' ? 输入.得分 : 0, 5);
}

export function 判定电子游戏通关(输入: 挑战判定输入): 挑战进度 {
  return 进度判定(输入.玩法id === '电子游戏' && 输入.胜利 ? 4 : 0, 4);
}

const 判定表: Readonly<Record<string, (输入: 挑战判定输入) => 挑战进度>> = Object.freeze({
  '台球-连胜三店': 判定台球连胜三店,
  '台球-三库': 判定台球三库,
  '台球-开球8号': 判定台球开球八号,
  '迷你-新秀': 判定迷你新秀,
  '迷你-高手': 判定迷你高手,
  '迷你-连续一杆进洞': 判定迷你连续一杆进洞,
  '钓鱼-鹦鹉鱼': 判定钓鱼鹦鹉鱼,
  '传统-叶链红字': 判定传统叶链红字,
  '传统-海尔山红字': 判定传统海尔山红字,
  '竞速-完赛': 判定竞速完赛,
  '竞速-金牌圈': 判定竞速金牌圈,
  '靶场-全中': 判定靶场全中,
  '无人机-全环': 判定无人机全环,
  '电子游戏-通关': 判定电子游戏通关
});

export function 判定挑战(输入: 挑战判定输入): 挑战判定[] {
  return 挑战注册表.map(定义 => {
    const 进度 = 判定表[定义.id](输入);
    return { id: 定义.id, ...进度, 奖励: 定义.奖励 };
  });
}

export function 挑战总数(注册表: readonly 挑战定义[] = 挑战注册表): number {
  return 注册表.length;
}

export function 金牌总数(规则表: readonly 金牌规则[] = 金牌规则表): number {
  return 规则表.length;
}

export function 金牌门槛(玩法id: 挑战玩法id, 规则表: readonly 金牌规则[] = 金牌规则表): 金牌规则 | null {
  return 规则表.find(项 => 项.玩法id === 玩法id) ?? null;
}

export function 判定金牌(玩法id: 挑战玩法id, 数值: number, 规则表: readonly 金牌规则[] = 金牌规则表): boolean {
  const 规则 = 金牌门槛(玩法id, 规则表);
  if (!规则 || !Number.isFinite(数值)) return false;
  return 规则.比较 === '大于等于' ? 数值 >= 规则.门槛 : 数值 <= 规则.门槛;
}

export function 结算金牌(状态: 挑战状态, 玩法id: 挑战玩法id, 数值: number, 规则表: readonly 金牌规则[] = 金牌规则表): { 新金牌: boolean; 金牌完成: number } {
  if (!判定金牌(玩法id, 数值, 规则表) || 状态.金牌.includes(玩法id)) {
    return { 新金牌: false, 金牌完成: 金牌完成数(状态) };
  }
  状态.金牌.push(玩法id);
  return { 新金牌: true, 金牌完成: 金牌完成数(状态) };
}

export function 结算挑战(输入: 挑战判定输入, 状态: 挑战状态): 挑战结算 {
  const 新 = 判定挑战(输入).filter(项 => 项.已达成 && !状态.挑战完成.includes(项.id));
  if (新.length === 0) return { 新完成: [], 奖励: { 现金: 0, 专注: 0 }, 已发奖励: false };
  const 奖励: 挑战奖励 = { 现金: 0, 专注: 0 };
  const 新完成 = 新.map(项 => {
    if (!状态.挑战完成.includes(项.id)) 状态.挑战完成.push(项.id);
    if (!状态.奖励已发.includes(项.id)) 状态.奖励已发.push(项.id);
    奖励.现金 += 项.奖励.现金;
    奖励.专注 += 项.奖励.专注;
    const 定义 = 挑战注册表.find(项2 => 项2.id === 项.id);
    return { id: 项.id, 名称: 定义?.名称 ?? 项.id, 奖励: 项.奖励 };
  });
  return { 新完成, 奖励, 已发奖励: true };
}

export function 挑战完成数(状态: 挑战状态): number {
  const 有效 = new Set(挑战注册表.map(项 => 项.id));
  return new Set(状态.挑战完成.filter(id => 有效.has(id))).size;
}

export function 金牌完成数(状态: 挑战状态): number {
  const 有效: ReadonlySet<string> = new Set(金牌规则表.map(项 => 项.玩法id));
  return new Set(状态.金牌.filter(id => 有效.has(id))).size;
}

export function 计算挑战完成度(状态: 挑战状态): 挑战完成度 {
  const 完成 = 挑战完成数(状态);
  const 总数 = 挑战总数();
  const 金牌 = 金牌完成数(状态);
  const 金牌数 = 金牌总数();
  return {
    挑战完成: 完成,
    挑战总数: 总数,
    金牌完成: 金牌,
    金牌总数: 金牌数,
    挑战比例: 总数 > 0 ? 完成 / 总数 : 0,
    金牌比例: 金牌数 > 0 ? 金牌 / 金牌数 : 0
  };
}

export function 序列化挑战(状态: 挑战状态): 挑战存档 {
  return {
    版本: 1,
    挑战完成: [...状态.挑战完成],
    金牌: [...状态.金牌],
    奖励已发: [...状态.奖励已发]
  };
}

function 过滤有效(列表: unknown, 有效: ReadonlySet<string>): string[] {
  if (!Array.isArray(列表)) return [];
  const 结果: string[] = [];
  for (const 值 of 列表) {
    if (typeof 值 !== 'string' || !有效.has(值) || 结果.includes(值)) continue;
    结果.push(值);
    if (结果.length >= 64) break;
  }
  return 结果;
}

export function 反序列化挑战(存档: 挑战存档 | null | undefined): 挑战状态 {
  if (!存档 || 存档.版本 !== 1) return { 挑战完成: [], 金牌: [], 奖励已发: [] };
  const 挑战有效 = new Set(挑战注册表.map(项 => 项.id));
  const 金牌有效 = new Set(金牌规则表.map(项 => 项.玩法id));
  return {
    挑战完成: 过滤有效(存档.挑战完成, 挑战有效),
    金牌: 过滤有效(存档.金牌, 金牌有效),
    奖励已发: 过滤有效(存档.奖励已发, 挑战有效)
  };
}

export function 迁移旧存档(旧: 旧存档进度): 迁移结果 {
  const 旧口径金牌总数 = 2;
  const 玩法ids = 金牌规则表.map(项 => 项.玩法id);
  const 场次 = 旧.玩法场次 ?? {};
  const 金牌记录 = 旧.玩法金牌 ?? {};
  const 旧挑战完成数 = 玩法ids.filter(id => (场次[id] ?? 0) > 0).length;
  const 旧金牌完成数 = 玩法ids.filter(id => (金牌记录[id] ?? 0) > 0).length;
  const 旧金牌次数 = 玩法ids.reduce((和, id) => 和 + (金牌记录[id] ?? 0), 0);
  const 挑战完成 = 反序列化挑战({ 版本: 1, 挑战完成: 旧.挑战完成 ?? [], 金牌: [], 奖励已发: [] }).挑战完成;
  const 金牌 = 玩法ids.filter(id => (金牌记录[id] ?? 0) > 0);
  return {
    挑战完成,
    金牌,
    旧挑战完成数,
    旧挑战总数: 玩法ids.length,
    旧金牌次数,
    旧金牌完成数,
    提示: {
      文案key: '挑战.迁移提示',
      旧挑战完成数,
      旧挑战总数: 玩法ids.length,
      新挑战总数: 挑战总数(),
      旧金牌完成数,
      旧金牌次数,
      旧金牌总数: 旧口径金牌总数,
      新金牌完成数: 金牌.length,
      新金牌总数: 金牌总数()
    }
  };
}
