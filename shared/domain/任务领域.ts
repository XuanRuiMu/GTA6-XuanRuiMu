
export type 任务状态 = 'available' | 'active' | 'completed' | 'aborted';
export type 已保存任务状态 = 'active' | 'completed' | 'aborted';
export type 任务类型 = '主线' | '陌生人' | '抢劫';
export type 任务实例 = { id: string; ownerId: string; partyId: string; status: 已保存任务状态; step: number; startedAt: number; reward: number; participants: Set<string> };
export type 任务目标类型 = 'reach' | 'enterVehicle' | 'interact';
export type 任务目标 = { type: 任务目标类型; x?: number; z?: number; radius?: number; targetId?: string };
export type 赌场目标 = { type: 'interact'; targetId: 'casino-table'; gameId: 'blackjack' | 'roulette' | 'slots'; x?: number; z?: number; radius?: number };
export type 抢劫阶段目标 = '收银' | '监控' | '保险箱' | '赃物';
export type 抢劫目标 = { type: '抢劫'; shopId: string; 阶段: 抢劫阶段目标; x?: number; z?: number; radius?: number };
export type 通缉清零目标 = { type: '通缉清零'; x?: number; z?: number; radius?: number };
export const 到达联系人目标: 任务目标 = { type: 'reach', x: -1853, z: -2991, radius: 8, targetId: 'mission-contact' };
export type 任务定义 = {
  id: string;
  titleKey: string;
  descriptionKey: string;
  steps: readonly string[];
  objectives: readonly (任务目标 | 赌场目标 | 抢劫目标 | 通缉清零目标)[];
  reward: number;
  minimumLevel: number;
  类型: 任务类型;
  章节: number;
  前置: readonly string[];
  失败条件?: { 死亡失败: boolean };
};

const 主线失败 = Object.freeze({ 死亡失败: true });
const 抢劫失败 = Object.freeze({ 死亡失败: true });

export const 自拟任务定义表: Readonly<Record<string, 任务定义>> = {
  'welcome-vice-city': { id: 'welcome-vice-city', titleKey: '任务.欢迎来到罪恶都市', descriptionKey: '任务.欢迎来到罪恶都市.描述', steps: ['到达海滨', '与联系人见面'], objectives: [{ type: 'reach', x: -1858.3, z: -2986.6, radius: 35 }, 到达联系人目标], reward: 750, minimumLevel: 1, 类型: '主线', 章节: 0, 前置: [], 失败条件: 主线失败 },
  'ocean-drive-run': { id: 'ocean-drive-run', titleKey: '任务.海滨速递', descriptionKey: '任务.海滨速递.描述', steps: ['取车', '送达海滨'], objectives: [{ type: 'enterVehicle' }, { type: 'reach', x: -1858.3, z: -2986.6, radius: 35 }], reward: 1250, minimumLevel: 1, 类型: '主线', 章节: 0, 前置: [], 失败条件: 主线失败 },
  'casino-opening': { id: 'casino-opening', titleKey: '任务.赌场开业', descriptionKey: '任务.赌场开业.描述', steps: ['进入赌场', '完成一局'], objectives: [{ type: 'reach', x: 4, z: 480, radius: 60 }, { type: 'interact', targetId: 'casino-table', gameId: 'blackjack' }], reward: 2000, minimumLevel: 2, 类型: '主线', 章节: 0, 前置: [], 失败条件: 主线失败 },
  'heist-shop': { id: 'heist-shop', titleKey: '任务.小恶入门', descriptionKey: '任务.小恶入门.描述', steps: ['便利店抢收银台'], objectives: [{ type: '抢劫', shopId: 'BianLiDian', 阶段: '收银' }], reward: 1500, minimumLevel: 1, 类型: '抢劫', 章节: 1, 前置: ['welcome-vice-city'], 失败条件: 抢劫失败 },
  'heist-pawn': { id: 'heist-pawn', titleKey: '任务.当铺夜话', descriptionKey: '任务.当铺夜话.描述', steps: ['当铺抢收银台', '撬开当铺保险箱'], objectives: [{ type: '抢劫', shopId: 'DangPu', 阶段: '收银' }, { type: '抢劫', shopId: 'DangPu', 阶段: '保险箱' }], reward: 4000, minimumLevel: 1, 类型: '抢劫', 章节: 2, 前置: ['heist-shop'], 失败条件: 抢劫失败 },
  'heist-jewel': { id: 'heist-jewel', titleKey: '任务.珠光银影', descriptionKey: '任务.珠光银影.描述', steps: ['破坏珠宝店监控', '撬开珠宝店保险箱', '取走珠宝'], objectives: [{ type: '抢劫', shopId: 'ZhuBaoDian', 阶段: '监控' }, { type: '抢劫', shopId: 'ZhuBaoDian', 阶段: '保险箱' }, { type: '抢劫', shopId: 'ZhuBaoDian', 阶段: '赃物' }], reward: 12000, minimumLevel: 2, 类型: '抢劫', 章节: 3, 前置: ['heist-pawn'], 失败条件: 抢劫失败 },
  'heist-bank': { id: 'heist-bank', titleKey: '任务.金纸质押', descriptionKey: '任务.金纸质押.描述', steps: ['抢小银行收银台', '破坏银行监控', '凿开保险箱', '带赃款摆脱通缉'], objectives: [{ type: '抢劫', shopId: 'XiaoYinHang', 阶段: '收银' }, { type: '抢劫', shopId: 'XiaoYinHang', 阶段: '监控' }, { type: '抢劫', shopId: 'XiaoYinHang', 阶段: '保险箱' }, { type: '通缉清零' }], reward: 30000, minimumLevel: 2, 类型: '抢劫', 章节: 4, 前置: ['heist-jewel'], 失败条件: 抢劫失败 },
  'heist-vault': { id: 'heist-vault', titleKey: '任务.终极金库', descriptionKey: '任务.终极金库.描述', steps: ['夺下大金库', '破坏金库监控', '破开主保险箱', '搬走赃款', '摆脱通缉'], objectives: [{ type: '抢劫', shopId: 'DaJinKu', 阶段: '收银' }, { type: '抢劫', shopId: 'DaJinKu', 阶段: '监控' }, { type: '抢劫', shopId: 'DaJinKu', 阶段: '保险箱' }, { type: '抢劫', shopId: 'DaJinKu', 阶段: '赃物' }, { type: '通缉清零' }], reward: 80000, minimumLevel: 3, 类型: '抢劫', 章节: 5, 前置: ['heist-bank'], 失败条件: 抢劫失败 }
};

export const 任务定义表: Readonly<Record<string, 任务定义>> = 自拟任务定义表;

import { 日志实例 } from './日志.js';

export class 任务领域 {
  private readonly 定义 = new Map<string, 任务定义>();
  private readonly 实例 = new Map<string, 任务实例>();
  private readonly 玩家任务 = new Map<string, string>();
  private readonly 已领奖 = new Map<string, Set<string>>();
  private 序号 = 0;
  constructor(定义: Readonly<Record<string, 任务定义>> = 任务定义表, private readonly 时钟: () => number = Date.now) {
    for (const value of Object.values(定义)) {
      if (value.steps.length === 0 || value.objectives.length !== value.steps.length || value.objectives.some(目标 => !目标)) throw new Error('任务定义必须具有非空步骤和一一对应的目标');
      this.定义.set(value.id, value);
    }
  }
  列表(ownerId: string): Array<Record<string, unknown>> {
    const current = this.当前(ownerId);
    const definitions = current && current.status !== 'active' && current.participants.size === 1
      ? [...this.定义.values()].filter(definition => definition.id !== current.id.split(':')[0])
      : [...this.定义.values()];
    return definitions.map(definition => {
      const status = this.当前状态(ownerId, definition.id);
      const instance = this.匹配实例(ownerId, definition.id, status);
      const step = status === 'active' && instance ? instance.step : status === 'completed' ? definition.steps.length : 0;
      const 前置满足 = definition.前置.every(前置 => this.当前状态(ownerId, 前置) === 'completed');
      return {
        id: definition.id,
        titleKey: definition.titleKey,
        descriptionKey: definition.descriptionKey,
        reward: definition.reward,
        minimumLevel: definition.minimumLevel,
        status,
        step,
        steps: [...definition.steps],
        类型: definition.类型,
        章节: definition.章节,
        前置: [...definition.前置],
        前置满足
      };
    });
  }
  接取(ownerId: string, taskId: string, partyId = `solo:${ownerId}`, level = 1): 任务实例 | null {
    this.清理历史(ownerId);
    const definition = this.定义.get(taskId);
    if (!definition || this.进行中(ownerId) || this.当前状态(ownerId, taskId) === 'completed') return null;
    if (!definition.前置.every(前置 => this.当前状态(ownerId, 前置) === 'completed')) return null;
    const active = [...this.实例.values()].find(item => item.status === 'active' && item.partyId === partyId && item.id.startsWith(`${taskId}:`));
    if (active) {
      if (active.ownerId === ownerId) return active;
      active.participants.add(ownerId);
      this.玩家任务.set(ownerId, active.id);
      return active;
    }
    if (level < definition.minimumLevel) return null;
    const instance: 任务实例 = { id: `${taskId}:${++this.序号}`, ownerId, partyId, status: 'active', step: 0, startedAt: this.时钟(), reward: definition.reward, participants: new Set([ownerId]) };
    this.实例.set(instance.id, instance); this.玩家任务.set(ownerId, instance.id);
    日志实例().信息('任务', '任务开始', { 玩家: ownerId, 任务: taskId, 实例: instance.id, 步骤数: definition.steps.length });
    return instance;
  }
  推进(ownerId: string): { completed: boolean; reward: number; instanceId?: string } {
    const instance = this.当前(ownerId);
    const definition = instance ? this.定义.get(instance.id.split(':')[0]) : null;
    if (!instance || !definition || instance.status !== 'active') return { completed: false, reward: 0 };
    instance.step++;
    if (instance.step < definition.steps.length) return { completed: false, reward: 0 };
    instance.status = 'completed';
    日志实例().信息('任务', '任务完成', { 玩家: ownerId, 任务: instance.id.split(':')[0], 实例: instance.id, 奖励: instance.reward });
    return { completed: true, reward: instance.reward, instanceId: instance.id };
  }
  恢复进度(ownerId: string, instanceId: string, step: number, status: 已保存任务状态, partyId = `solo:${ownerId}`): boolean {
    const definition = this.定义.get(instanceId.split(':')[0]);
    if (!definition || instanceId !== `${definition.id}:${instanceId.slice(definition.id.length + 1)}` || !Number.isSafeInteger(step) || step < 0 || step > definition.steps.length || (status === 'completed' && step !== definition.steps.length)) return false;
    if (this.玩家任务.has(ownerId) || this.实例.has(instanceId)) return false;
    const instance: 任务实例 = { id: instanceId, ownerId, partyId, status, step, startedAt: this.时钟(), reward: definition.reward, participants: new Set([ownerId]) };
    this.实例.set(instance.id, instance);
    this.玩家任务.set(ownerId, instance.id);
    return true;
  }
  标记领奖(ownerId: string, taskId: string): boolean {
    const 记录 = this.已领奖.get(ownerId) ?? new Set<string>();
    if (记录.has(taskId)) {
      日志实例().追踪('任务', '奖励重复领取被拒', { 玩家: ownerId, 任务: taskId });
      return false;
    }
    记录.add(taskId);
    this.已领奖.set(ownerId, 记录);
    日志实例().信息('任务', '奖励发放', { 玩家: ownerId, 任务: taskId });
    return true;
  }
  复玩(ownerId: string, taskId: string): boolean {
    const instance = [...this.实例.values()].reverse().find(item => item.status === 'completed' && item.participants.has(ownerId) && item.id.startsWith(`${taskId}:`));
    if (!instance || instance.participants.size > 1) return false;
    instance.status = 'aborted';
    instance.step = 0;
    instance.startedAt = this.时钟();
    if (this.玩家任务.get(ownerId) === instance.id) this.玩家任务.delete(ownerId);
    日志实例().信息('任务', '任务复玩', { 玩家: ownerId, 任务: taskId, 实例: instance.id });
    return true;
  }
  回退完成(ownerId: string): void {
    const instance = this.当前(ownerId);
    if (!instance || instance.status !== 'completed') return;
    instance.status = 'active';
    instance.step = Math.max(0, instance.step - 1);
  }
  当前(ownerId: string): 任务实例 | null { const id = this.玩家任务.get(ownerId); return id ? this.实例.get(id) || null : null; }
  放弃(ownerId: string): boolean {
    const instance = this.当前(ownerId);
    if (!instance || instance.status !== 'active') return false;
    instance.status = 'aborted';
    日志实例().信息('任务', '任务放弃', { 玩家: ownerId, 任务: instance.id.split(':')[0], 实例: instance.id, 步骤: instance.step });
    return true;
  }
  快照(ownerId: string): Record<string, unknown> | null { const instance = this.当前(ownerId); return instance ? { ...instance, participants: [...instance.participants] } : null; }
  定义查询(taskId: string): 任务定义 | null { return this.定义.get(taskId) ?? null; }
  状态查询(ownerId: string, taskId: string): 任务状态 { return this.当前状态(ownerId, taskId); }
  private 进行中(ownerId: string): boolean {
    const current = this.当前(ownerId);
    if (current?.status === 'active') return true;
    return false;
  }
  private 清理历史(ownerId: string): void {
    const 相关 = [...this.实例.values()].filter(实例值 => 实例值.participants.has(ownerId));
    if (相关.length <= 30) return;
    for (const 实例值 of 相关.slice(0, 相关.length - 30)) {
      if (实例值.status === 'active') continue;
      this.实例.delete(实例值.id);
      if (this.玩家任务.get(ownerId) === 实例值.id) this.玩家任务.delete(ownerId);
    }
  }
  private 当前状态(ownerId: string, taskId: string): 任务状态 {
    const instance = this.匹配实例(ownerId, taskId);
    if (instance) return instance.status;
    return 'available';
  }
  private 匹配实例(ownerId: string, taskId: string, 状态?: 任务状态): 任务实例 | null {
    return [...this.实例.values()].reverse().find(item => item.participants.has(ownerId) && item.id.startsWith(`${taskId}:`) && (!状态 || item.status === 状态)) ?? null;
  }
}
