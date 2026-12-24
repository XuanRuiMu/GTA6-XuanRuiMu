import { 约束世界坐标 } from './罪恶都市世界.js';
import { 玩法场地坐标表导出 } from './世界锚点派生.js';

export type 玩法编号 = '台球' | '迷你高尔夫' | '传统高尔夫' | '钓鱼' | '射击靶' | '无人机' | '竞速' | '电子游戏' | '健身' | '拳赛' | '送货' | '救火' | '物业维修';
export type 玩法回合结果 = '命中' | '未中' | '脱钩' | '成功' | '失败';

export interface 玩法场地 {
  id: string;
  x: number;
  z: number;
  价格: number;
  titleKey: string;
  洞数?: number;
  来源: string;
}

export interface 玩法定义 {
  id: 玩法编号;
  titleKey: string;
  描述key: string;
  场地: readonly 玩法场地[];
  回合数: number;
  命中窗口: number;
  冷却毫秒: number;
  现金上限: number;
  专注上限: number;
  规则: '回合命中' | '钓鱼' | '高尔夫' | '竞速' | '射击靶' | '无人机' | '电子游戏街机';
}

function 建场地(id: string, x: number, z: number, 价格: number, titleKey: string, 洞数?: number): 玩法场地 {
  const 点 = 约束世界坐标({ x, z });
  return Object.freeze({ id, x: 点.x, z: 点.z, 价格, titleKey, ...(洞数 === undefined ? {} : { 洞数 }), 来源: '当前街区块派生的可玩数据' });
}

const 台球场地: 玩法场地[] = [];
for (let 序号 = 1; 序号 <= 10; 序号++) {
  const id = `台球-单人-${序号}`;
  台球场地.push(建场地(id, 玩法场地坐标表导出[id].x, 玩法场地坐标表导出[id].z, 0, '玩法.台球单人'));
}
for (let 序号 = 1; 序号 <= 7; 序号++) {
  const id = `台球-对赌-${序号}`;
  台球场地.push(建场地(id, 玩法场地坐标表导出[id].x, 玩法场地坐标表导出[id].z, 20, '玩法.台球对赌'));
}

const 场地坐标 = (id: string): { x: number; z: number } => 玩法场地坐标表导出[id];

export const 玩法定义表: Readonly<Record<玩法编号, 玩法定义>> = Object.freeze({
  台球: { id: '台球', titleKey: '玩法.台球', 描述key: '玩法.台球.描述', 场地: Object.freeze(台球场地), 回合数: 3, 命中窗口: 0.12, 冷却毫秒: 5 * 60 * 1000, 现金上限: 20, 专注上限: 4, 规则: '回合命中' },
  迷你高尔夫: { id: '迷你高尔夫', titleKey: '玩法.迷你高尔夫', 描述key: '玩法.迷你高尔夫.描述', 场地: Object.freeze([建场地('迷你高尔夫-国王鳄', 场地坐标('迷你高尔夫-国王鳄').x, 场地坐标('迷你高尔夫-国王鳄').z, 15, '玩法.国王鳄球场', 18), 建场地('迷你高尔夫-边疆', 场地坐标('迷你高尔夫-边疆').x, 场地坐标('迷你高尔夫-边疆').z, 15, '玩法.边疆球场', 18), 建场地('迷你高尔夫-恐龙', 场地坐标('迷你高尔夫-恐龙').x, 场地坐标('迷你高尔夫-恐龙').z, 0, '玩法.恐龙球场', 18)]), 回合数: 6, 命中窗口: 0.1, 冷却毫秒: 10 * 60 * 1000, 现金上限: 0, 专注上限: 6, 规则: '高尔夫' },
  传统高尔夫: { id: '传统高尔夫', titleKey: '玩法.传统高尔夫', 描述key: '玩法.传统高尔夫.描述', 场地: Object.freeze([建场地('传统高尔夫-叶链', 场地坐标('传统高尔夫-叶链').x, 场地坐标('传统高尔夫-叶链').z, 0, '玩法.叶链球场', 9), 建场地('传统高尔夫-海尔山', 场地坐标('传统高尔夫-海尔山').x, 场地坐标('传统高尔夫-海尔山').z, 0, '玩法.海尔山球场', 18)]), 回合数: 9, 命中窗口: 0.09, 冷却毫秒: 15 * 60 * 1000, 现金上限: 0, 专注上限: 9, 规则: '高尔夫' },
  钓鱼: { id: '钓鱼', titleKey: '玩法.钓鱼', 描述key: '玩法.钓鱼.描述', 场地: Object.freeze([建场地('钓鱼-海滨栈桥', 场地坐标('钓鱼-海滨栈桥').x, 场地坐标('钓鱼-海滨栈桥').z, 0, '玩法.海滨钓点'), 建场地('钓鱼-北岸', 场地坐标('钓鱼-北岸').x, 场地坐标('钓鱼-北岸').z, 0, '玩法.北岸钓点')]), 回合数: 3, 命中窗口: 0.2, 冷却毫秒: 5 * 60 * 1000, 现金上限: 0, 专注上限: 2, 规则: '钓鱼' },
  射击靶: { id: '射击靶', titleKey: '玩法.射击靶', 描述key: '玩法.射击靶.描述', 场地: Object.freeze([建场地('射击靶-码头靶场', 场地坐标('射击靶-码头靶场').x, 场地坐标('射击靶-码头靶场').z, 0, '玩法.码头靶场')]), 回合数: 3, 命中窗口: 0.14, 冷却毫秒: 10 * 60 * 1000, 现金上限: 0, 专注上限: 6, 规则: '射击靶' },
  无人机: { id: '无人机', titleKey: '玩法.无人机', 描述key: '玩法.无人机.描述', 场地: Object.freeze([建场地('无人机-停机坪', 场地坐标('无人机-停机坪').x, 场地坐标('无人机-停机坪').z, 0, '玩法.停机坪赛道')]), 回合数: 5, 命中窗口: 0.13, 冷却毫秒: 10 * 60 * 1000, 现金上限: 0, 专注上限: 5, 规则: '无人机' },
  竞速: { id: '竞速', titleKey: '玩法.竞速', 描述key: '玩法.竞速.描述', 场地: Object.freeze([建场地('竞速-环城', 场地坐标('竞速-环城').x, 场地坐标('竞速-环城').z, 0, '玩法.环城赛道'), 建场地('竞速-泥地', 场地坐标('竞速-泥地').x, 场地坐标('竞速-泥地').z, 0, '玩法.泥地赛道')]), 回合数: 3, 命中窗口: 0.15, 冷却毫秒: 10 * 60 * 1000, 现金上限: 0, 专注上限: 2, 规则: '竞速' },
  电子游戏: { id: '电子游戏', titleKey: '玩法.电子游戏', 描述key: '玩法.电子游戏.描述', 场地: Object.freeze([建场地('电子游戏-家用机', 场地坐标('电子游戏-家用机').x, 场地坐标('电子游戏-家用机').z, 0, '玩法.家用游戏机'), 建场地('电子游戏-街机', 场地坐标('电子游戏-街机').x, 场地坐标('电子游戏-街机').z, 0, '玩法.街机柜')]), 回合数: 3, 命中窗口: 0.16, 冷却毫秒: 10 * 60 * 1000, 现金上限: 0, 专注上限: 2, 规则: '电子游戏街机' },
  健身: { id: '健身', titleKey: '玩法.健身', 描述key: '玩法.健身.描述', 场地: Object.freeze([建场地('健身-中央器械区', 场地坐标('健身-中央器械区').x, 场地坐标('健身-中央器械区').z, 0, '玩法.中央器械区'), 建场地('健身-海滨健身房', 场地坐标('健身-海滨健身房').x, 场地坐标('健身-海滨健身房').z, 0, '玩法.海滨健身房')]), 回合数: 4, 命中窗口: 0.14, 冷却毫秒: 5 * 60 * 1000, 现金上限: 0, 专注上限: 3, 规则: '回合命中' },
  拳赛: { id: '拳赛', titleKey: '玩法.拳赛', 描述key: '玩法.拳赛.描述', 场地: Object.freeze([建场地('拳赛-地下拳台', 场地坐标('拳赛-地下拳台').x, 场地坐标('拳赛-地下拳台').z, 0, '玩法.地下拳台')]), 回合数: 3, 命中窗口: 0.12, 冷却毫秒: 8 * 60 * 1000, 现金上限: 0, 专注上限: 4, 规则: '回合命中' },
  送货: { id: '送货', titleKey: '玩法.送货', 描述key: '玩法.送货.描述', 场地: Object.freeze([建场地('cangKu03', 场地坐标('cangKu03').x, 场地坐标('cangKu03').z, 0, '玩法.送货仓库'), 建场地('maTou01', 场地坐标('maTou01').x, 场地坐标('maTou01').z, 0, '玩法.送货码头'), 建场地('jiChang01', 场地坐标('jiChang01').x, 场地坐标('jiChang01').z, 0, '玩法.送货机场')]), 回合数: 3, 命中窗口: 0.13, 冷却毫秒: 4 * 60 * 1000, 现金上限: 40, 专注上限: 3, 规则: '回合命中' },
  救火: { id: '救火', titleKey: '玩法.救火', 描述key: '玩法.救火.描述', 场地: Object.freeze([建场地('shuiNiChang01', 场地坐标('shuiNiChang01').x, 场地坐标('shuiNiChang01').z, 0, '玩法.救火水泥厂'), 建场地('xiCheDian01', 场地坐标('xiCheDian01').x, 场地坐标('xiCheDian01').z, 0, '玩法.救火洗车店'), 建场地('tuoChe01', 场地坐标('tuoChe01').x, 场地坐标('tuoChe01').z, 0, '玩法.救火拖车场')]), 回合数: 3, 命中窗口: 0.11, 冷却毫秒: 6 * 60 * 1000, 现金上限: 60, 专注上限: 4, 规则: '回合命中' },
  物业维修: { id: '物业维修', titleKey: '玩法.物业维修', 描述key: '玩法.物业维修.描述', 场地: Object.freeze([建场地('gongYu01', 场地坐标('gongYu01').x, 场地坐标('gongYu01').z, 0, '玩法.维修公寓'), 建场地('banGongShi03', 场地坐标('banGongShi03').x, 场地坐标('banGongShi03').z, 0, '玩法.维修办公层'), 建场地('jiuDian02', 场地坐标('jiuDian02').x, 场地坐标('jiuDian02').z, 0, '玩法.维修酒店')]), 回合数: 4, 命中窗口: 0.12, 冷却毫秒: 5 * 60 * 1000, 现金上限: 30, 专注上限: 3, 规则: '回合命中' }
});

export type 玩法开始结果 =
  | { ok: true; 玩法: 玩法定义; 场地: 玩法场地; 目标: number; 方向?: '左' | '右' }
  | { ok: false; 原因: '玩法不存在' | '场地不存在' | '已在玩法中' | '冷却中' | '未到场' };

export type 玩法动作结果 =
  | { ok: true; 回合结果: 玩法回合结果; 得分: number; 回合: number; 目标?: number; 方向?: '左' | '右' }
  | { ok: false; 原因: '无会话' | '回合已满' | '参数非法' };

export type 玩法结算结果 =
  | { ok: true; 玩法id: 玩法编号; 得分: number; 胜利: boolean; 现金: number; 专注: number; 金牌: boolean }
  | { ok: false; 原因: '无会话' };

interface 玩法会话 {
  玩家id: string;
  玩法id: 玩法编号;
  场地id: string;
  回合: number;
  得分: number;
  目标: number;
  提示: number;
  方向: '左' | '右';
  开始毫秒: number;
}

export type 玩法快照 = {
  玩法id: 玩法编号;
  场地id: string;
  回合: number;
  得分: number;
  目标提示: number;
  剩余毫秒: number;
} | null;

export class 玩法领域 {
  private readonly 会话 = new Map<string, 玩法会话>();
  private readonly 冷却 = new Map<string, number>();
  private readonly 抽样: () => number;
  private readonly 动作日志 = new Map<string, number>();

  constructor(抽样: () => number = Math.random) {
    this.抽样 = () => {
      const 值 = 抽样();
      return Number.isFinite(值) ? Math.min(0.999999, Math.max(0, 值)) : 0.5;
    };
  }

  开始(玩家id: string, 玩法id: string, 场地id: string, 坐标: { x: number; z: number }, 现在: number): 玩法开始结果 {
    if (!Object.hasOwn(玩法定义表, 玩法id)) return { ok: false, 原因: '玩法不存在' };
    const 定义 = 玩法定义表[玩法id as 玩法编号];
    const 场地 = 定义.场地.find(项 => 项.id === 场地id);
    if (!场地) return { ok: false, 原因: '场地不存在' };
    if (this.会话.has(玩家id)) return { ok: false, 原因: '已在玩法中' };
    const 到期 = this.冷却.get(`${玩家id}:${玩法id}`) ?? 0;
    if (现在 < 到期) return { ok: false, 原因: '冷却中' };
    if (Math.hypot(坐标.x - 场地.x, 坐标.z - 场地.z) > 8) return { ok: false, 原因: '未到场' };
    const 目标 = 0.2 + this.抽样() * 0.6;
    const 提示 = this.计算提示(目标);
    const 方向 = this.抽样() < 0.5 ? '左' : '右';
    this.会话.set(玩家id, { 玩家id, 玩法id: 定义.id, 场地id, 回合: 0, 得分: 0, 目标, 提示, 方向, 开始毫秒: 现在 });
    this.动作日志.delete(玩家id);
    return { ok: true, 玩法: 定义, 场地, 目标, 方向 };
  }

  动作(玩家id: string, 参数: number, 现在: number): 玩法动作结果 {
    const 会话 = this.会话.get(玩家id);
    if (!会话) return { ok: false, 原因: '无会话' };
    if (现在 - 会话.开始毫秒 > 15 * 60 * 1000) {
      this.会话.delete(玩家id);
      this.动作日志.delete(玩家id);
      return { ok: false, 原因: '无会话' };
    }
    if (现在 - (this.动作日志.get(玩家id) ?? -Infinity) < 200) return { ok: false, 原因: '参数非法' };
    this.动作日志.set(玩家id, 现在);
    if (会话.回合 >= 玩法定义表[会话.玩法id].回合数) return { ok: false, 原因: '回合已满' };
    if (!Number.isFinite(参数) || 参数 < 0 || 参数 > 1) return { ok: false, 原因: '参数非法' };
    const 定义 = 玩法定义表[会话.玩法id];
    if (定义.规则 === '射击靶' || 定义.规则 === '无人机' || 定义.规则 === '钓鱼' || 定义.规则 === '电子游戏街机') return { ok: false, 原因: '参数非法' };
    会话.回合 += 1;
    const 命中 = Math.abs(参数 - 会话.目标) <= 定义.命中窗口;
    if (命中) 会话.得分 += 1;
    会话.目标 = 0.2 + this.抽样() * 0.6;
    会话.提示 = this.计算提示(会话.目标);
    return { ok: true, 回合结果: 命中 ? '命中' : '未中', 得分: 会话.得分, 回合: 会话.回合, 目标: 会话.目标 };
  }



  结算(玩家id: string, 现在: number): 玩法结算结果 {
    const 会话 = this.会话.get(玩家id);
    if (!会话) return { ok: false, 原因: '无会话' };
    const 定义 = 玩法定义表[会话.玩法id];
    this.会话.delete(玩家id);
    this.冷却.set(`${玩家id}:${会话.玩法id}`, 现在 + 定义.冷却毫秒);
    const 得分 = 会话.得分;
    const 胜利 = 定义.id === '台球' ? 得分 >= 2 : 得分 >= Math.ceil(定义.回合数 / 2);
    const 金牌 = 定义.id === '竞速' && 得分 >= 3;
    const 场地 = 定义.场地.find(项 => 项.id === 会话.场地id)!;
    const 现金 = 胜利 && 定义.现金上限 > 0 && (定义.id !== '台球' || 场地.价格 > 0) ? 定义.现金上限 : 0;
    const 专注 = Math.min(定义.专注上限, 得分);
    return { ok: true, 玩法id: 定义.id, 得分, 胜利, 现金, 专注, 金牌 };
  }

  放弃(玩家id: string, 现在: number): boolean {
    const 会话 = this.会话.get(玩家id);
    if (!会话) return false;
    this.会话.delete(玩家id);
    this.动作日志.delete(玩家id);
    this.冷却.set(`${玩家id}:${会话.玩法id}`, 现在 + 60 * 1000);
    return true;
  }

  移除(玩家id: string): void {
    this.会话.delete(玩家id);
    this.动作日志.delete(玩家id);
    for (const 键 of [...this.冷却.keys()]) if (键.startsWith(`${玩家id}:`)) this.冷却.delete(键);
  }

  快照(玩家id: string, 现在: number): 玩法快照 {
    const 会话 = this.会话.get(玩家id);
    if (!会话) return null;
    return { 玩法id: 会话.玩法id, 场地id: 会话.场地id, 回合: 会话.回合, 得分: 会话.得分, 目标提示: 会话.提示, 剩余毫秒: Math.max(0, 会话.开始毫秒 + 15 * 60 * 1000 - 现在) };
  }

  private 计算提示(目标: number): number {
    const 提示 = 目标 + (this.抽样() - 0.5) * 0.4;
    return Math.min(1, Math.max(0, 提示));
  }
}

export interface 完成度统计输入 {
  主线完成: number;
  主线总数: number;
  可选完成: number;
  可选总数: number;
  收藏完成: number;
  收藏总数: number;
  发现完成: number;
  发现总数: number;
  挑战完成: number;
  挑战总数: number;
  金牌完成: number;
  金牌总数: number;
}

export interface 完成度明细 {
  主线: number;
  可选: number;
  收藏: number;
  发现: number;
  挑战: number;
  金牌: number;
  总: number;
}

function 比例(完成: number, 总数: number): number {
  if (!Number.isFinite(完成) || !Number.isFinite(总数) || 总数 <= 0) return 0;
  return Math.max(0, Math.min(1, 完成 / 总数));
}

export function 计算完成度(统计: 完成度统计输入): 完成度明细 {
  const 主线 = 比例(统计.主线完成, 统计.主线总数);
  const 可选 = 比例(统计.可选完成, 统计.可选总数);
  const 收藏 = 比例(统计.收藏完成, 统计.收藏总数);
  const 发现 = 比例(统计.发现完成, 统计.发现总数);
  const 挑战 = 比例(统计.挑战完成, 统计.挑战总数);
  const 金牌 = 比例(统计.金牌完成, 统计.金牌总数);
  const 各项 = [主线, 可选, 收藏, 发现, 挑战, 金牌];
  return { 主线, 可选, 收藏, 发现, 挑战, 金牌, 总: 各项.reduce((合计, 项) => 合计 + 项, 0) / 各项.length };
}
