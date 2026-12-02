import { 商店, 店内距离, 在收银口, 在保险箱旁, 收入区间, 商店营业状态, type 商店定义 } from './商店实体.js';

export type 抢劫阶段 = '收银' | '监控' | '保险箱' | '赃物' | '逃亡';

export type 抢劫请求 = 'cashier' | 'hack' | 'loot' | 'control' | `box:${number}`;

export const 控场参数 = Object.freeze({ 时长毫秒: 12000, 人数上限: 6, 再冷却毫秒: 3000 });

export const 监控参数 = Object.freeze({ 窗口毫秒: 1200, 失误上限: 3 });

export const 保险箱参数 = Object.freeze({ 周期毫秒: 4000, 命中容差: 0.09, 校验容差: 0.12, 提交间隔毫秒: 450, 失误上限: 3, 时限倍率: 1.5 });

export type 抢劫开始结果 =
  | { ok: true; 商店: 商店定义 }
  | { ok: false; 原因: '店不存在' | '店已关门' | '已在抢劫中' | '未持械' | '未在店门口' };

export type 抢劫动作结果 =
  | { ok: true; 事件: '收银完成' | '监控完成' | '监控一次' | '保险箱完成' | '保险箱一阶' | '赃物到手' | '脱身' | '控场'; 阶段: 抢劫阶段; 收入: number; 人质?: number; 剩余毫秒?: number }
  | { ok: false; 原因: '无抢劫会话' | '阶段不符' | '时机未到' | '未到收银口' | '未在保险箱旁' | '未在店内' | '未脱身' | '已在控场' | '冷却中' | '错过窗口' | '超速提交' | '节奏不符' | '未击中' | '参数非法' | '失误过多' | '超时' };

const 会话超时毫秒 = 15 * 60 * 1000;

interface 控场记录 {
  开始毫秒: number;
  截止毫秒: number;
  人质数: number;
}

interface 监控记录 {
  当前台: number;
  台数: number;
  窗口起点: number;
  窗口终点: number;
  失误: number;
}

interface 保险箱记录 {
  阶段: number;
  阶段数: number;
  目标: number;
  提示: number;
  相位: number;
  阶段起点: number;
  截止毫秒: number;
  上次提交毫秒: number;
  失误: number;
}

interface 抢劫会话 {
  玩家id: string;
  商店id: string;
  阶段: 抢劫阶段;
  开始毫秒: number;
  收银截止毫秒: number;
  监控: 监控记录 | null;
  保险箱: 保险箱记录 | null;
  控场: 控场记录 | null;
  控场冷却到: number;
}

interface 商店状态记录 {
  状态: 商店营业状态;
  恢复毫秒: number;
}

export type 抢劫快照 = {
  商店id: string;
  阶段: 抢劫阶段;
  收银剩余毫秒: number;
  监控剩余数: number;
  监控剩余毫秒: number;
  保险箱剩余毫秒: number;
  监控台号: number;
  监控台数: number;
  监控窗口毫秒: number;
  监控窗口剩余毫秒: number;
  监控窗口开启毫秒: number;
  监控失误: number;
  监控失误上限: number;
  保险箱阶段: number;
  保险箱阶段数: number;
  保险箱目标提示: number;
  保险箱指针: number;
  保险箱相位: number;
  保险箱周期毫秒: number;
  保险箱失误: number;
  保险箱失误上限: number;
  控场剩余毫秒: number;
  控场人质数: number;
  控场冷却毫秒: number;
} | null;

export class 抢劫领域 {
  private readonly 会话 = new Map<string, 抢劫会话>();
  private readonly 商店状态 = new Map<string, 商店状态记录>();
  private readonly 里程碑 = new Map<string, Map<string, number>>();
  private readonly 失败记录 = new Map<string, { 原因: string; 商店id: string }>();
  private readonly 抽样: () => number;

  constructor(抽样: () => number = Math.random) {
    this.抽样 = () => {
      const 值 = Number(抽样());
      return Number.isFinite(值) ? Math.min(0.999999, Math.max(0, 值)) : 0.5;
    };
  }

  商店营业(id: string): 商店营业状态 {
    return this.商店状态.get(id)?.状态 ?? '营业';
  }

  开始(玩家id: string, 商店id: string, 坐标: { x: number; z: number }, 持械: boolean, 现在: number): 抢劫开始结果 {
    const 定义 = 商店(商店id);
    if (!定义) return { ok: false, 原因: '店不存在' };
    if (this.会话.has(玩家id)) return { ok: false, 原因: '已在抢劫中' };
    if (!持械) return { ok: false, 原因: '未持械' };
    if (this.商店营业(商店id) !== '营业') return { ok: false, 原因: '店已关门' };
    if (店内距离(定义, 坐标) > 定义.radius) return { ok: false, 原因: '未在店门口' };
    this.会话.set(玩家id, { 玩家id, 商店id, 阶段: '收银', 开始毫秒: 现在, 收银截止毫秒: 现在 + 定义.收银.收银毫秒, 监控: null, 保险箱: null, 控场: null, 控场冷却到: 0 });
    this.商店状态.set(商店id, { 状态: '警报', 恢复毫秒: 0 });
    this.失败记录.delete(玩家id);
    return { ok: true, 商店: 定义 };
  }

  收银(玩家id: string, 坐标: { x: number; z: number }, 现在: number): 抢劫动作结果 {
    const 失败 = this.校验(玩家id, '收银');
    if (失败) return 失败;
    const 会话 = this.会话.get(玩家id)!;
    const 定义 = 商店(会话.商店id)!;
    if (!在收银口(定义, 坐标)) return { ok: false, 原因: '未到收银口' };
    if (现在 < 会话.收银截止毫秒) return { ok: false, 原因: '时机未到' };
    const 收入 = 收入区间(定义.收银.收入下限, 定义.收银.收入上限, this.抽样);
    this.记里程碑(玩家id, 会话.商店id, '收银', 现在);
    if (定义.监控数 > 0) {
      会话.阶段 = '监控';
      会话.监控 = { 当前台: 0, 台数: 定义.监控数, 窗口起点: 现在 + 定义.监控毫秒, 窗口终点: 现在 + 定义.监控毫秒 + 监控参数.窗口毫秒, 失误: 0 };
    } else if (定义.保险箱) {
      会话.阶段 = '保险箱';
      this.开保险箱(会话, 定义, 现在);
    } else {
      会话.阶段 = '赃物';
    }
    return { ok: true, 事件: '收银完成', 阶段: 会话.阶段, 收入 };
  }

  监控(玩家id: string, 坐标: { x: number; z: number }, 现在: number): 抢劫动作结果 {
    const 失败 = this.校验(玩家id, '监控');
    if (失败) return 失败;
    const 会话 = this.会话.get(玩家id)!;
    const 定义 = 商店(会话.商店id)!;
    const 记录 = 会话.监控;
    if (!记录) return { ok: false, 原因: '阶段不符' };
    if (店内距离(定义, 坐标) > 定义.radius + 4) return { ok: false, 原因: '未在店内' };
    if (现在 < 记录.窗口起点) return { ok: false, 原因: '时机未到' };
    if (现在 > 记录.窗口终点) return this.监控失误(玩家id, 定义, 记录, 现在);
    记录.当前台 += 1;
    if (记录.当前台 < 记录.台数) {
      记录.窗口起点 = 现在 + 定义.监控毫秒;
      记录.窗口终点 = 记录.窗口起点 + 监控参数.窗口毫秒;
      return { ok: true, 事件: '监控一次', 阶段: '监控', 收入: 0 };
    }
    this.记里程碑(玩家id, 会话.商店id, '监控', 现在);
    会话.阶段 = 定义.保险箱 ? '保险箱' : '赃物';
    if (会话.阶段 === '保险箱') this.开保险箱(会话, 定义, 现在);
    return { ok: true, 事件: '监控完成', 阶段: 会话.阶段, 收入: 0 };
  }

  保险箱(玩家id: string, 坐标: { x: number; z: number }, 现在: number, 提交值?: number): 抢劫动作结果 {
    const 失败 = this.校验(玩家id, '保险箱');
    if (失败) return 失败;
    const 会话 = this.会话.get(玩家id)!;
    const 定义 = 商店(会话.商店id)!;
    const 记录 = 会话.保险箱;
    if (!定义.保险箱 || !记录 || !在保险箱旁(定义, 坐标)) return { ok: false, 原因: '未在保险箱旁' };
    if (现在 > 记录.截止毫秒) {
      this.失败结束(玩家id, 现在, '超时');
      return { ok: false, 原因: '超时' };
    }
    if (typeof 提交值 !== 'number' || !Number.isFinite(提交值) || 提交值 < 0 || 提交值 > 1) return { ok: false, 原因: '参数非法' };
    if (现在 - 记录.上次提交毫秒 < 保险箱参数.提交间隔毫秒) return { ok: false, 原因: '超速提交' };
    记录.上次提交毫秒 = 现在;
    const 指针 = this.指针位置(记录, 现在);
    if (Math.abs(提交值 - 指针) > 保险箱参数.校验容差) return { ok: false, 原因: '节奏不符' };
    if (Math.abs(指针 - 记录.目标) > 保险箱参数.命中容差) {
      记录.失误 += 1;
      if (记录.失误 >= 保险箱参数.失误上限) {
        this.失败结束(玩家id, 现在, '失误过多');
        return { ok: false, 原因: '失误过多' };
      }
      this.换目标(记录, 现在);
      return { ok: false, 原因: '未击中' };
    }
    记录.阶段 += 1;
    if (记录.阶段 < 记录.阶段数) {
      this.换目标(记录, 现在);
      return { ok: true, 事件: '保险箱一阶', 阶段: '保险箱', 收入: 0 };
    }
    const 收入 = 收入区间(定义.保险箱.收入下限, 定义.保险箱.收入上限, this.抽样);
    this.记里程碑(玩家id, 会话.商店id, '保险箱', 现在);
    会话.阶段 = '赃物';
    return { ok: true, 事件: '保险箱完成', 阶段: '赃物', 收入 };
  }

  控场(玩家id: string, 坐标: { x: number; z: number }, 现在: number): 抢劫动作结果 {
    const 会话 = this.会话.get(玩家id);
    if (!会话) return { ok: false, 原因: '无抢劫会话' };
    if (会话.阶段 === '逃亡') return { ok: false, 原因: '阶段不符' };
    if (会话.控场) return { ok: false, 原因: '已在控场' };
    if (现在 < 会话.控场冷却到) return { ok: false, 原因: '冷却中' };
    const 定义 = 商店(会话.商店id)!;
    if (店内距离(定义, 坐标) > 定义.radius + 4) return { ok: false, 原因: '未在店内' };
    const 人质数 = Math.min(控场参数.人数上限, 定义.店员数 + 定义.路人数);
    会话.控场 = { 开始毫秒: 现在, 截止毫秒: 现在 + 控场参数.时长毫秒, 人质数 };
    return { ok: true, 事件: '控场', 阶段: 会话.阶段, 收入: 0, 人质: 人质数, 剩余毫秒: 控场参数.时长毫秒 };
  }

  控场检查(玩家id: string, 坐标: { x: number; z: number }, 现在: number): { 状态: '无' | '保持' | '超时' | '离开'; 人质数: number } {
    const 会话 = this.会话.get(玩家id);
    const 记录 = 会话?.控场;
    if (!会话 || !记录) return { 状态: '无', 人质数: 0 };
    const 定义 = 商店(会话.商店id);
    if (现在 >= 记录.截止毫秒) {
      会话.控场 = null;
      会话.控场冷却到 = 现在 + 控场参数.再冷却毫秒;
      return { 状态: '超时', 人质数: 记录.人质数 };
    }
    if (!定义 || 店内距离(定义, 坐标) > 定义.radius + 4) {
      会话.控场 = null;
      会话.控场冷却到 = 现在 + 控场参数.再冷却毫秒;
      return { 状态: '离开', 人质数: 记录.人质数 };
    }
    return { 状态: '保持', 人质数: 记录.人质数 };
  }

  控场生效(玩家id: string, 现在: number): boolean {
    const 记录 = this.会话.get(玩家id)?.控场;
    return Boolean(记录) && 记录!.截止毫秒 > 现在;
  }

  赃物(玩家id: string, 坐标: { x: number; z: number }, 现在: number): 抢劫动作结果 {
    const 失败 = this.校验(玩家id, '赃物');
    if (失败) return 失败;
    const 会话 = this.会话.get(玩家id)!;
    const 定义 = 商店(会话.商店id)!;
    if (店内距离(定义, 坐标) > 定义.radius + 4) return { ok: false, 原因: '未在店内' };
    const 收入 = 收入区间(定义.赃物下限, 定义.赃物上限, this.抽样);
    this.记里程碑(玩家id, 会话.商店id, '赃物', 现在);
    会话.阶段 = '逃亡';
    return { ok: true, 事件: '赃物到手', 阶段: '逃亡', 收入 };
  }

  逃亡(玩家id: string, 坐标: { x: number; z: number }, 现在: number): 抢劫动作结果 {
    const 会话 = this.会话.get(玩家id);
    if (!会话) return { ok: false, 原因: '无抢劫会话' };
    if (会话.阶段 !== '逃亡') return { ok: false, 原因: '阶段不符' };
    const 定义 = 商店(会话.商店id)!;
    if (店内距离(定义, 坐标) <= 定义.radius + 6) return { ok: false, 原因: '未脱身' };
    this.结束会话(玩家id, 现在);
    return { ok: true, 事件: '脱身', 阶段: '逃亡', 收入: 0 };
  }

  放弃(玩家id: string, 现在: number): boolean {
     if (!this.会话.has(玩家id)) return false;
    this.结束会话(玩家id, 现在, true);
    return true;
  }

  快照(玩家id: string, 现在: number): 抢劫快照 {
    const 会话 = this.会话.get(玩家id);
    if (!会话) return null;
    const 监控 = 会话.监控;
    const 保险箱 = 会话.保险箱;
    const 控场 = 会话.控场;
    return {
      商店id: 会话.商店id,
      阶段: 会话.阶段,
      收银剩余毫秒: Math.max(0, 会话.收银截止毫秒 - 现在),
      监控剩余数: 监控 ? Math.max(0, 监控.台数 - 监控.当前台) : 0,
      监控剩余毫秒: 监控 ? Math.max(0, 监控.窗口终点 - 现在) : 0,
      保险箱剩余毫秒: 保险箱 ? Math.max(0, 保险箱.截止毫秒 - 现在) : 0,
      监控台号: 监控 ? 监控.当前台 : 0,
      监控台数: 监控 ? 监控.台数 : 0,
      监控窗口毫秒: 监控参数.窗口毫秒,
      监控窗口剩余毫秒: 监控 && 现在 >= 监控.窗口起点 ? Math.max(0, 监控.窗口终点 - 现在) : 0,
      监控窗口开启毫秒: 监控 ? Math.max(0, 监控.窗口起点 - 现在) : 0,
      监控失误: 监控 ? 监控.失误 : 0,
      监控失误上限: 监控参数.失误上限,
      保险箱阶段: 保险箱 ? 保险箱.阶段 : 0,
      保险箱阶段数: 保险箱 ? 保险箱.阶段数 : 0,
      保险箱目标提示: 保险箱 ? 保险箱.提示 : 0,
      保险箱指针: 保险箱 ? this.指针位置(保险箱, 现在) : 0,
      保险箱相位: 保险箱 ? ((保险箱.相位 + Math.max(0, 现在 - 保险箱.阶段起点) / 保险箱参数.周期毫秒) % 1 + 1) % 1 : 0,
      保险箱周期毫秒: 保险箱参数.周期毫秒,
      保险箱失误: 保险箱 ? 保险箱.失误 : 0,
      保险箱失误上限: 保险箱参数.失误上限,
      控场剩余毫秒: 控场 ? Math.max(0, 控场.截止毫秒 - 现在) : 0,
      控场人质数: 控场 ? 控场.人质数 : 0,
      控场冷却毫秒: Math.max(0, 会话.控场冷却到 - 现在)
    };
  }

  商店快照(): Record<string, { 状态: 商店营业状态; 恢复毫秒: number }> {
    const 结果: Record<string, { 状态: 商店营业状态; 恢复毫秒: number }> = {};
    for (const [id, 记录] of this.商店状态) 结果[id] = { 状态: 记录.状态, 恢复毫秒: Math.max(0, 记录.恢复毫秒) };
    return 结果;
  }

  推进(现在: number): string[] {
    const 恢复: string[] = [];
    for (const [id, 记录] of this.商店状态) {
      if (记录.状态 === '关门补货' && 记录.恢复毫秒 > 0 && 记录.恢复毫秒 <= 现在) {
        记录.状态 = '营业';
        记录.恢复毫秒 = 0;
        恢复.push(id);
      }
    }
    for (const [玩家id, 会话] of this.会话) {
      if (现在 - 会话.开始毫秒 > 会话超时毫秒) {
        this.失败结束(玩家id, 现在, '超时');
        continue;
      }
      if (会话.阶段 === '保险箱' && 会话.保险箱 && 现在 > 会话.保险箱.截止毫秒) this.失败结束(玩家id, 现在, '超时');
    }
    return 恢复;
  }

  里程碑查询(玩家id: string, 商店id: string, 阶段: string): number | null {
    const 记录 = this.里程碑.get(玩家id);
    return 记录?.get(`${商店id}:${阶段}`) ?? null;
  }

  取走失败(玩家id: string): { 原因: string; 商店id: string } | null {
    const 记录 = this.失败记录.get(玩家id) ?? null;
    this.失败记录.delete(玩家id);
    return 记录;
  }

  private 监控失误(玩家id: string, 定义: 商店定义, 记录: 监控记录, 现在: number): 抢劫动作结果 {
    记录.失误 += 1;
    if (记录.失误 >= 监控参数.失误上限) {
      this.失败结束(玩家id, 现在, '失误过多');
      return { ok: false, 原因: '失误过多' };
    }
    记录.窗口起点 = 现在 + 定义.监控毫秒;
    记录.窗口终点 = 记录.窗口起点 + 监控参数.窗口毫秒;
    return { ok: false, 原因: '错过窗口' };
  }

  private 开保险箱(会话: 抢劫会话, 定义: 商店定义, 现在: number): void {
    if (!定义.保险箱) { 会话.保险箱 = null; return; }
    const 阶段数 = Math.max(1, Math.min(4, 1 + Math.max(0, 定义.监控数)));
    const 目标 = this.新目标();
    会话.保险箱 = { 阶段: 0, 阶段数, 目标, 提示: this.提示(目标), 相位: this.抽样(), 阶段起点: 现在, 截止毫秒: 现在 + Math.round(定义.保险箱.开箱毫秒 * 保险箱参数.时限倍率), 上次提交毫秒: -Infinity, 失误: 0 };
  }

  private 换目标(记录: 保险箱记录, 现在: number): void {
    记录.目标 = this.新目标();
    记录.提示 = this.提示(记录.目标);
    记录.相位 = this.抽样();
    记录.阶段起点 = 现在;
  }

  private 新目标(): number {
    return 0.2 + this.抽样() * 0.6;
  }

  private 提示(目标: number): number {
    return Math.min(0.95, Math.max(0.05, 目标 + (this.抽样() - 0.5) * 0.08));
  }

  private 指针位置(记录: 保险箱记录, 现在: number): number {
    const 进度 = 记录.相位 + Math.max(0, 现在 - 记录.阶段起点) / 保险箱参数.周期毫秒;
    const 归一 = 进度 - Math.floor(进度);
    return 归一 < 0.5 ? 归一 * 2 : 2 - 归一 * 2;
  }

  private 失败结束(玩家id: string, 现在: number, 原因: string): void {
    const 会话 = this.会话.get(玩家id);
    if (!会话) return;
    this.失败记录.set(玩家id, { 原因, 商店id: 会话.商店id });
    this.结束会话(玩家id, 现在, true);
  }

  private 校验(玩家id: string, 阶段: 抢劫阶段): Extract<抢劫动作结果, { ok: false }> | null {
    const 会话 = this.会话.get(玩家id);
    if (!会话) return { ok: false, 原因: '无抢劫会话' };
    if (会话.阶段 !== 阶段) return { ok: false, 原因: '阶段不符' };
    return null;
  }

  private 记里程碑(玩家id: string, 商店id: string, 阶段: string, 现在: number): void {
    const 记录 = this.里程碑.get(玩家id) ?? new Map<string, number>();
    记录.set(`${商店id}:${阶段}`, 现在);
    this.里程碑.set(玩家id, 记录);
  }

  private 结束会话(玩家id: string, 现在: number, 短封锁 = false): void {
    const 会话 = this.会话.get(玩家id);
    if (!会话) return;
    this.会话.delete(玩家id);
    const 定义 = 商店(会话.商店id);
    if (定义) this.商店状态.set(会话.商店id, { 状态: '关门补货', 恢复毫秒: 现在 + (短封锁 ? Math.min(定义.补货毫秒, 60000) : 定义.补货毫秒) });
  }
}
