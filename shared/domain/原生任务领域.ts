import { 原生任务表 } from './任务数据.js';
import type { 原生任务定义, 任务地点, 任务奖励, 原型参数, 原型标识 } from './任务数据.js';

export type 坐标 = { x: number; z: number };
export type 触发区 = { x: number; z: number; 半径: number };
export type 目标状态值 = '存活' | '死亡' | '倒地' | '被控制' | '摧毁' | '逃脱';
export type 追击目标状态 = '逃跑' | '被追上' | '被击倒' | '被摧毁' | '逃脱';
export type 交互观测 = { 对象: string; 成功: boolean };
export type 对话观测 = { 对象: string; 完成: boolean };
export type 护送观测 = { 存活: boolean; 距离: number; 已解救: boolean };
export type 追击观测 = { 距离: number; 目标状态: 追击目标状态 };
export type 守住观测 = { 已完成: boolean; 保护对象存活: boolean };
export type 竞速观测 = { 完成: boolean; 名次: number | null; 退赛: boolean };
export type 小游戏观测 = { 完成: boolean; 失败: boolean };
export type 抢劫观测 = { 目标: string; 阶段: string; 失败: boolean };

export type 世界观测 = {
  位置: 坐标;
  玩家存活?: boolean;
  余额?: number;
  银行存款?: number;
  载具?: string | null;
  载具已解锁?: boolean;
  持有物品?: readonly string[];
  交互事件?: readonly 交互观测[];
  对话事件?: readonly 对话观测[];
  目标状态?: Readonly<Record<string, 目标状态值>>;
  敌人剩余?: number | null;
  敌人波次?: number | null;
  守住?: 守住观测 | null;
  跟随距离?: number | null;
  跟随目标状态?: '存活' | '逃脱' | '死亡' | null;
  追击?: 追击观测 | null;
  追兵最近距离?: number | null;
  被逮捕?: boolean;
  护送对象?: 护送观测 | null;
  被发现?: boolean;
  观察点已标记?: number;
  照片已拍?: number;
  放置点已放置?: number;
  竞速?: 竞速观测 | null;
  小游戏?: 小游戏观测 | null;
  支付完成?: readonly string[];
  改装完成?: readonly string[];
  抉择选项?: string | null;
  等待条件满足?: boolean;
  场景确认?: boolean;
  抢劫?: 抢劫观测 | null;
};

export type 判定上下文 = { 坐标表: (地点: 任务地点) => 触发区 | null };
export type 原型判定 = '达成' | '失败' | '未达成' | '无变化';
export type 判定函数 = (参数: 原型参数, 观测: 世界观测, 上下文: 判定上下文) => 原型判定;

export const 默认可玩参数 = Object.freeze({ 跟随半径: 20, 护送半径: 20, 甩开半径: 60 });

const 制伏接受状态: Readonly<Record<string, readonly 目标状态值[]>> = {
  击杀: ['死亡'],
  击倒: ['倒地', '死亡'],
  擒拿: ['被控制'],
  迷晕: ['被控制'],
  摧毁: ['摧毁'],
  拖住: ['被控制'],
};

function 距离(左: 坐标, 右: 坐标): number {
  return Math.hypot(左.x - 右.x, 左.z - 右.z);
}

function 在区内(位置: 坐标, 区: 触发区): boolean {
  return 距离(位置, 区) <= 区.半径;
}

export const 原型判定器表: Readonly<Record<原型标识, 判定函数>> = {
  到达: (参数, 观测, 上下文) => {
    const 区 = 参数.地点 ? 上下文.坐标表(参数.地点) : null;
    if (!区) return '无变化';
    return 在区内(观测.位置, 区) ? '达成' : '未达成';
  },
  进入载具: (参数, 观测) => {
    if (观测.载具 !== (参数.载具 ?? null)) return '未达成';
    return 参数.解锁 === undefined || 观测.载具已解锁 === true ? '达成' : '未达成';
  },
  拾取: (参数, 观测) => ((观测.持有物品 ?? []).includes(参数.物品 ?? '') ? '达成' : '未达成'),
  送达: (参数, 观测, 上下文) => {
    const 区 = 参数.目的地 ? 上下文.坐标表(参数.目的地) : null;
    if (!区) return '无变化';
    if (!(观测.持有物品 ?? []).includes(参数.物品 ?? '')) return '未达成';
    return 在区内(观测.位置, 区) ? '达成' : '未达成';
  },
  交互: (参数, 观测) => {
    const 事件 = (观测.交互事件 ?? []).filter((项) => 项.对象 === (参数.对象 ?? ''));
    if (事件.length === 0) return '未达成';
    return 事件.some((项) => 项.成功) ? '达成' : '未达成';
  },
  对话: (参数, 观测) => {
    const 事件 = (观测.对话事件 ?? []).filter((项) => 项.对象 === (参数.对象 ?? ''));
    if (事件.length === 0) return '未达成';
    return 事件.some((项) => 项.完成) ? '达成' : '未达成';
  },
  制伏: (参数, 观测) => {
    const 状态 = 观测.目标状态?.[参数.目标 ?? ''];
    if (!状态) return '无变化';
    if (状态 === '逃脱') return '失败';
    const 接受 = 制伏接受状态[参数.方式 ?? ''] ?? ['死亡', '倒地', '被控制', '摧毁'];
    return 接受.includes(状态) ? '达成' : '未达成';
  },
  清场: (参数, 观测) => {
    if (观测.敌人剩余 === undefined || 观测.敌人剩余 === null) return '无变化';
    if (观测.敌人剩余 > 0) return '未达成';
    return (观测.敌人波次 ?? 1) >= (参数.波次 ?? 1) ? '达成' : '未达成';
  },
  守住: (_参数, 观测) => {
    if (!观测.守住) return '无变化';
    if (!观测.守住.保护对象存活) return '失败';
    return 观测.守住.已完成 ? '达成' : '未达成';
  },
  跟随: (_参数, 观测) => {
    if (观测.跟随目标状态 === '逃脱' || 观测.跟随目标状态 === '死亡') return '失败';
    if (观测.跟随距离 === undefined || 观测.跟随距离 === null) return '无变化';
    return 观测.跟随距离 <= 默认可玩参数.跟随半径 ? '达成' : '未达成';
  },
  追击: (参数, 观测) => {
    if (!观测.追击) return '无变化';
    if (观测.追击.目标状态 === '逃脱') return '失败';
    const 目标 = 参数.结果 === '摧毁' ? '被摧毁' : 参数.结果 === '击倒' ? '被击倒' : '被追上';
    return 观测.追击.目标状态 === 目标 ? '达成' : '未达成';
  },
  甩开: (_参数, 观测) => {
    if (观测.被逮捕 === true) return '失败';
    if (观测.追兵最近距离 === undefined) return '无变化';
    if (观测.追兵最近距离 === null) return '达成';
    return 观测.追兵最近距离 > 默认可玩参数.甩开半径 ? '达成' : '未达成';
  },
  护送: (参数, 观测, 上下文) => {
    const 对象 = 观测.护送对象;
    if (!对象) return '无变化';
    if (!对象.存活) return '失败';
    const 区 = 参数.目的地 ? 上下文.坐标表(参数.目的地) : null;
    if (!区) return '无变化';
    if (参数.解救 === true && !对象.已解救) return '未达成';
    if (对象.距离 > 默认可玩参数.护送半径) return '未达成';
    return 在区内(观测.位置, 区) ? '达成' : '未达成';
  },
  潜入: (参数, 观测, 上下文) => {
    const 区 = 参数.地点 ? 上下文.坐标表(参数.地点) : null;
    if (!区) return '无变化';
    if (观测.被发现 === true) return 参数.被发现即失败 === true ? '失败' : '未达成';
    return 在区内(观测.位置, 区) ? '达成' : '未达成';
  },
  侦察: (参数, 观测) => ((观测.观察点已标记 ?? 0) >= (参数.点数 ?? 1) ? '达成' : '未达成'),
  拍照: (_参数, 观测) => ((观测.照片已拍 ?? 0) >= 1 ? '达成' : '未达成'),
  放置: (参数, 观测) => ((观测.放置点已放置 ?? 0) >= (参数.点位 ?? 1) ? '达成' : '未达成'),
  竞速: (参数, 观测) => {
    if (!观测.竞速) return '无变化';
    if (观测.竞速.退赛) return '失败';
    if (!观测.竞速.完成) return '未达成';
    if (参数.名次要求 !== undefined && (观测.竞速.名次 === null || 观测.竞速.名次 > 参数.名次要求)) return '未达成';
    return '达成';
  },
  小游戏: (_参数, 观测) => {
    if (!观测.小游戏) return '无变化';
    if (观测.小游戏.失败) return '失败';
    return 观测.小游戏.完成 ? '达成' : '未达成';
  },
  支付: (参数, 观测) => {
    if ((观测.支付完成 ?? []).includes(参数.收款方 ?? '')) return '达成';
    if (参数.金额 !== undefined && (观测.余额 ?? 0) < 参数.金额 && (观测.银行存款 ?? 0) < 参数.金额) return '失败';
    return '未达成';
  },
  改装: (参数, 观测) => ((观测.改装完成 ?? []).includes(参数.对象 ?? '') ? '达成' : '未达成'),
  抉择: (参数, 观测) => {
    const 选项 = 观测.抉择选项;
    if (选项 === undefined || 选项 === null) return '未达成';
    return (参数.选项 ?? []).includes(选项) ? '达成' : '失败';
  },
  等待: (_参数, 观测) => (观测.等待条件满足 === true ? '达成' : '未达成'),
  过场: (_参数, 观测) => (观测.场景确认 === true ? '达成' : '未达成'),
  抢劫: (参数, 观测) => {
    if (!观测.抢劫) return '无变化';
    if (观测.抢劫.失败) return '失败';
    if (观测.抢劫.目标 !== (参数.目标 ?? '')) return '未达成';
    return 观测.抢劫.阶段 === (参数.阶段 ?? '收银') ? '达成' : '未达成';
  },
};

export type 任务状态 = '未解锁' | '可接' | '进行中' | '已完成' | '失败' | '已错过';
export type 失败原因 = '死亡' | '主动放弃' | '超时' | '条件';

export type 任务视图 = {
  id: string;
  章节: number;
  章内顺序: number;
  状态: 任务状态;
  已完成步骤: number;
  总步骤: number;
  前置: readonly string[];
  前置满足: boolean;
  章节解锁: boolean;
  检查点: number;
  失败次数: number;
  跳过次数: number;
  可跳过: boolean;
  奖励折扣: number;
};

export type 任务快照 = {
  任务: string;
  当前步骤: number;
  总步骤: number;
  原型: 原型标识;
  参数: 原型参数;
  剩余秒: number | null;
};

export type 推进结果 = {
  结果: '未接取' | '进行中' | '完成' | '失败';
  任务?: string;
  当前步骤?: number;
  判定?: 原型判定;
  奖励?: 任务奖励 | null;
  失败原因?: 失败原因;
  折扣?: number;
};

export type 任务存档项 = {
  状态: '进行中' | '已完成' | '失败';
  步骤: number;
  步骤开始: number;
  任务开始: number;
  失败次数: number;
  死亡次数: number;
  失败原因: 失败原因 | null;
  已领奖: boolean;
  检查点: number;
  跳过次数: number;
};

export type 任务存档 = {
  版本: 1;
  活动任务: string | null;
  任务: Readonly<Record<string, 任务存档项>>;
  已错过: readonly string[];
};

export type 可错过规则 = { 任务: string; 截止于: string };

export const 默认可错过规则: readonly 可错过规则[] = [{ 任务: 'ambulanceChaser', 截止于: 'slamDunk' }];

export const 跳过所需失败次数 = 3;
export const 跳过折扣步长 = 0.1;
export const 跳过折扣下限 = 0.5;

export function 跳过折扣(跳过次数: number): number {
  const 次数 = Number.isFinite(跳过次数) ? Math.max(0, Math.floor(跳过次数)) : 0;
  return Math.max(跳过折扣下限, 1 - 次数 * 跳过折扣步长);
}

export type 原生任务领域选项 = {
  任务表?: readonly 原生任务定义[];
  时钟: () => number;
  坐标表?: (地点: 任务地点) => 触发区 | null;
  可错过规则?: readonly 可错过规则[];
};

export class 原生任务领域 {
  private readonly 任务表 = new Map<string, 原生任务定义>();
  private readonly 记录 = new Map<string, 任务存档项>();
  private readonly 已错过 = new Set<string>();
  private readonly 时钟: () => number;
  private readonly 坐标表: (地点: 任务地点) => 触发区 | null;
  private readonly 可错过规则: readonly 可错过规则[];
  private 活动: string | null = null;

  constructor(选项: 原生任务领域选项) {
    for (const 定义 of 选项.任务表 ?? 原生任务表) {
      if (this.任务表.has(定义.id)) throw new Error(`任务 id 重复：${定义.id}`);
      if (定义.步骤.length === 0) throw new Error(`任务没有步骤：${定义.id}`);
      this.任务表.set(定义.id, 定义);
    }
    this.时钟 = 选项.时钟;
    this.坐标表 = 选项.坐标表 ?? (() => null);
    this.可错过规则 = 选项.可错过规则 ?? 默认可错过规则;
  }

  任务定义(id: string): 原生任务定义 | null {
    return this.任务表.get(id) ?? null;
  }

  状态(id: string): 任务状态 {
    const 定义 = this.任务表.get(id);
    if (!定义) return '未解锁';
    const 记录 = this.记录.get(id);
    if (记录?.状态 === '已完成') return '已完成';
    if (this.已错过.has(id)) return '已错过';
    if (记录?.状态 === '进行中') return '进行中';
    if (记录?.状态 === '失败') return '失败';
    return this.前置满足(定义) && this.章节解锁(定义.章节) ? '可接' : '未解锁';
  }

  列表(): 任务视图[] {
    return [...this.任务表.values()].map((定义) => {
      const 记录 = this.记录.get(定义.id);
      return {
        id: 定义.id,
        章节: 定义.章节,
        章内顺序: 定义.章内顺序,
        状态: this.状态(定义.id),
        已完成步骤: 记录?.状态 === '已完成' ? 定义.步骤.length : 记录?.状态 === '进行中' ? 记录.步骤 : 记录?.检查点 ?? 0,
        总步骤: 定义.步骤.length,
        前置: 定义.前置,
        前置满足: this.前置满足(定义),
        章节解锁: this.章节解锁(定义.章节),
        检查点: 记录?.检查点 ?? 0,
        失败次数: 记录?.失败次数 ?? 0,
        跳过次数: 记录?.跳过次数 ?? 0,
        可跳过: Boolean(记录 && 记录.状态 === '失败' && 记录.失败次数 >= 跳过所需失败次数 && 记录.检查点 < 定义.步骤.length),
        奖励折扣: 跳过折扣(记录?.跳过次数 ?? 0),
      };
    });
  }

  当前任务(): string | null {
    return this.活动;
  }

  接取(id: string): boolean {
    const 定义 = this.任务表.get(id);
    if (!定义) return false;
    if (this.活动 !== null) return false;
    const 当前状态 = this.状态(id);
    if (当前状态 !== '可接' && 当前状态 !== '失败') return false;
    const 现在 = this.时钟();
    const 旧 = this.记录.get(id);
    const 起点 = 旧 && 当前状态 === '失败' ? Math.min(定义.步骤.length - 1, Math.max(0, 旧.检查点)) : 0;
    this.记录.set(id, {
      状态: '进行中',
      步骤: 起点,
      步骤开始: 现在,
      任务开始: 现在,
      失败次数: 旧?.失败次数 ?? 0,
      死亡次数: 旧?.死亡次数 ?? 0,
      失败原因: null,
      已领奖: 旧?.已领奖 ?? false,
      检查点: 旧?.检查点 ?? 0,
      跳过次数: 旧?.跳过次数 ?? 0,
    });
    this.活动 = id;
    this.应用可错过(id);
    return true;
  }

  可跳过(id: string): boolean {
    const 定义 = this.任务表.get(id);
    const 记录 = this.记录.get(id);
    if (!定义 || !记录) return false;
    if (记录.状态 !== '失败') return false;
    if (记录.失败次数 < 跳过所需失败次数) return false;
    return 记录.检查点 < 定义.步骤.length;
  }

  跳过检查点(id: string): { ok: boolean; 原因?: '无记录' | '未失败' | '失败次数不足' | '已到最后检查点' | '已有进行中任务'; 步骤?: number; 折扣?: number } {
    const 定义 = this.任务表.get(id);
    const 记录 = this.记录.get(id);
    if (!定义 || !记录) return { ok: false, 原因: '无记录' };
    if (记录.状态 !== '失败') return { ok: false, 原因: '未失败' };
    if (记录.失败次数 < 跳过所需失败次数) return { ok: false, 原因: '失败次数不足' };
    if (记录.检查点 >= 定义.步骤.length) return { ok: false, 原因: '已到最后检查点' };
    if (this.活动 !== null) return { ok: false, 原因: '已有进行中任务' };
    const 现在 = this.时钟();
    const 新步骤 = Math.min(定义.步骤.length - 1, 记录.检查点 + 1);
    记录.状态 = '进行中';
    记录.步骤 = 新步骤;
    记录.检查点 = 新步骤;
    记录.跳过次数 += 1;
    记录.步骤开始 = 现在;
    记录.任务开始 = 现在;
    记录.失败原因 = null;
    this.活动 = id;
    return { ok: true, 步骤: 新步骤 + 1, 折扣: 跳过折扣(记录.跳过次数) };
  }

  重开(id: string): boolean {
    const 记录 = this.记录.get(id);
    if (!记录 || 记录.状态 !== '失败') return false;
    return this.接取(id);
  }

  推进(观测: 世界观测): 推进结果 {
    const id = this.活动;
    if (id === null) return { 结果: '未接取' };
    const 定义 = this.任务表.get(id);
    const 记录 = this.记录.get(id);
    if (!定义 || !记录) return { 结果: '未接取' };
    const 现在 = this.时钟();
    if (观测.玩家存活 === false) return this.失败(id, '死亡');
    const 步骤 = 定义.步骤[记录.步骤];
    if (!步骤) return this.失败(id, '条件');
    if (步骤.参数.限时秒 !== undefined && 现在 - 记录.步骤开始 >= 步骤.参数.限时秒 * 1000) return this.失败(id, '超时');
    const 判定 = 原型判定器表[步骤.原型](步骤.参数, 观测, { 坐标表: this.坐标表 });
    if (判定 === '失败') return this.失败(id, '条件');
    if (判定 !== '达成') return { 结果: '进行中', 任务: id, 当前步骤: 记录.步骤 + 1, 判定 };
    const 下一步 = 记录.步骤 + 1;
    if (下一步 < 定义.步骤.length) {
      记录.步骤 = 下一步;
      记录.检查点 = 下一步;
      记录.步骤开始 = 现在;
      return { 结果: '进行中', 任务: id, 当前步骤: 下一步 + 1, 判定 };
    }
    记录.状态 = '已完成';
    记录.步骤 = 定义.步骤.length;
    记录.检查点 = 定义.步骤.length;
    记录.步骤开始 = 现在;
    this.活动 = null;
    const 折扣值 = 跳过折扣(记录.跳过次数);
    const 原奖励 = 记录.已领奖 ? null : 定义.奖励;
    const 奖励 = 原奖励 ? { ...原奖励, 现金: Math.round((原奖励.现金 ?? 0) * 折扣值) } : null;
    记录.已领奖 = true;
    return { 结果: '完成', 任务: id, 当前步骤: 定义.步骤.length, 判定, 奖励, 折扣: 折扣值 };
  }

  放弃(原因: '主动' | '死亡' = '主动'): boolean {
    if (this.活动 === null) return false;
    this.失败(this.活动, 原因 === '死亡' ? '死亡' : '主动放弃');
    return true;
  }

  快照(): 任务快照 | null {
    if (this.活动 === null) return null;
    const 定义 = this.任务表.get(this.活动);
    const 记录 = this.记录.get(this.活动);
    if (!定义 || !记录) return null;
    const 步骤 = 定义.步骤[记录.步骤];
    if (!步骤) return null;
    const 限时 = 步骤.参数.限时秒;
    return {
      任务: 定义.id,
      当前步骤: 记录.步骤 + 1,
      总步骤: 定义.步骤.length,
      原型: 步骤.原型,
      参数: 步骤.参数,
      剩余秒: 限时 === undefined ? null : Math.max(0, 限时 - (this.时钟() - 记录.步骤开始) / 1000),
    };
  }

  序列化(): 任务存档 {
    const 任务: Record<string, 任务存档项> = {};
    for (const [id, 记录] of this.记录) 任务[id] = { ...记录 };
    return { 版本: 1, 活动任务: this.活动, 任务, 已错过: [...this.已错过] };
  }

  反序列化(存档: 任务存档): boolean {
    if (!存档 || 存档.版本 !== 1) return false;
    const 临时 = new Map<string, 任务存档项>();
    for (const [id, 项] of Object.entries(存档.任务 ?? {})) {
      const 定义 = this.任务表.get(id);
      if (!定义) continue;
      if (项.状态 !== '进行中' && 项.状态 !== '已完成' && 项.状态 !== '失败') return false;
      if (!Number.isSafeInteger(项.步骤) || 项.步骤 < 0 || 项.步骤 > 定义.步骤.length) return false;
      if (项.状态 === '已完成' && 项.步骤 !== 定义.步骤.length) return false;
      if (!Number.isFinite(项.步骤开始) || !Number.isFinite(项.任务开始)) return false;
      const 失败原因 = 项.失败原因 === '死亡' || 项.失败原因 === '主动放弃' || 项.失败原因 === '超时' || 项.失败原因 === '条件' ? 项.失败原因 : null;
      const 检查点 = Number.isSafeInteger(项.检查点) && 项.检查点 >= 0 && 项.检查点 <= 定义.步骤.length ? 项.检查点 : 项.步骤;
      const 跳过次数 = Number.isSafeInteger(项.跳过次数) && 项.跳过次数 >= 0 && 项.跳过次数 <= 99 ? 项.跳过次数 : 0;
      临时.set(id, {
        状态: 项.状态,
        步骤: 项.步骤,
        步骤开始: 项.步骤开始,
        任务开始: 项.任务开始,
        失败次数: Number.isSafeInteger(项.失败次数) && 项.失败次数 > 0 ? 项.失败次数 : 0,
        死亡次数: Number.isSafeInteger(项.死亡次数) && 项.死亡次数 > 0 ? 项.死亡次数 : 0,
        失败原因,
        已领奖: Boolean(项.已领奖),
        检查点,
        跳过次数,
      });
    }
    const 错过 = new Set<string>();
    for (const id of 存档.已错过 ?? []) if (this.任务表.has(id)) 错过.add(id);
    const 活动 = 存档.活动任务;
    const 进行中 = [...临时.entries()].filter(([, 项]) => 项.状态 === '进行中').map(([id]) => id);
    if (进行中.length > 1) return false;
    if (进行中.length === 1 && 进行中[0] !== 活动) return false;
    if (进行中.length === 0 && 活动 !== null) return false;
    const 恢复活动 = 进行中[0] ?? null;
    this.记录.clear();
    for (const [id, 项] of 临时) this.记录.set(id, 项);
    this.已错过.clear();
    for (const id of 错过) this.已错过.add(id);
    this.活动 = 恢复活动;
    return true;
  }

  private 失败(id: string, 原因: 失败原因): 推进结果 {
    const 记录 = this.记录.get(id);
    if (!记录) return { 结果: '失败', 任务: id, 失败原因: 原因 };
    记录.状态 = '失败';
    记录.检查点 = Math.max(记录.检查点, 记录.步骤);
    记录.步骤 = 记录.检查点;
    记录.步骤开始 = this.时钟();
    记录.失败次数 += 1;
    if (原因 === '死亡') 记录.死亡次数 += 1;
    记录.失败原因 = 原因;
    this.活动 = null;
    return { 结果: '失败', 任务: id, 失败原因: 原因 };
  }

  private 应用可错过(id: string): void {
    for (const 规则 of this.可错过规则) {
      if (规则.截止于 !== id) continue;
      if (!this.任务表.has(规则.任务)) continue;
      if (this.已完成(规则.任务)) continue;
      this.已错过.add(规则.任务);
    }
  }

  private 已完成(id: string): boolean {
    return this.记录.get(id)?.状态 === '已完成';
  }

  private 前置满足(定义: 原生任务定义): boolean {
    return 定义.前置.every((id) => this.已完成(id));
  }

  private 章节解锁(章: number): boolean {
    if (章 <= 1) return true;
    for (const 定义 of this.任务表.values()) {
      if (定义.章节 < 章 && !this.已完成(定义.id)) return false;
    }
    return true;
  }
}
