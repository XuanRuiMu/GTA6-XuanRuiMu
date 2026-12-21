import {
  兵器参数, 处决参数, 倒地参数, 轻击段表, 连段窗口毫秒, 闪避参数, 近战基础表,
  体力输出参数, 体力输出系数, 擒拿参数, 重击定义
} from './近战领域.js';
import { 命中帧毫秒, type 动作状态名, type 动画层类别 } from './动画过渡.js';
import type { 反馈类别 } from './反馈编排.js';

export type 编排动作名 =
  | '轻击'
  | '重击'
  | '格挡'
  | '闪避'
  | '抓取'
  | '追打'
  | '推摔'
  | '投掷'
  | '处决'
  | '受击轻'
  | '受击中'
  | '受击重'
  | '上车'
  | '下车'
  | '拽司机'
  | '抢车';

export type 编排来源 =
  | 'combat:melee'
  | 'combat:grab'
  | 'combat:chase'
  | 'combat:throw'
  | 'combat:guard'
  | 'combat:dodge'
  | 'combat:execute'
  | 'combat:hit'
  | 'vehicle:enter'
  | 'vehicle:exit'
  | 'vehicle:carjack'
  | 'traffic:takeover';

export type 编排阶段名 = '前摇' | '命中帧' | '收招';

export type 编排阶段 = Readonly<{
  名: 编排阶段名;
  起毫秒: number;
  止毫秒: number;
  在偏移毫秒: number;
  动画状态: 动作状态名;
  触发判定: '无' | '命中判定';
  触发反馈: 反馈类别 | null;
  可取消: boolean;
}>;

export type 编排分段 = Readonly<{ 动画状态: 动作状态名; 伤害: number; 体力消耗: number; 击倒: boolean }>;

export type 编排定义 = Readonly<{
  动作: 编排动作名;
  来源: 编排来源;
  动画状态: 动作状态名;
  占用层: 动画层类别;
  前摇常数毫秒: number;
  总预算毫秒: number;
  输入锁毫秒: number;
  可取消前摇: boolean;
  体力消耗: number;
  伤害基值: number;
  击倒: boolean;
  破防: boolean;
  反馈类别: 反馈类别 | null;
  连段窗口毫秒: number;
  冷却毫秒: number;
  出招预算毫秒: number;
  分段: readonly 编排分段[] | null;
}>;

export type 编排时序 = Readonly<{
  命中帧毫秒: number | null;
  前摇毫秒: number;
  收招毫秒: number;
  总毫秒: number;
  结算触发毫秒: number;
}>;

export const 编排id最大长度 = 128;

export const 处决伤害基值 = 999;

export const 推摔参数 = Object.freeze({ 距离米: 2.6, 体力消耗: 18, 伤害: 12, 硬直毫秒: 620 });

export const 投掷参数 = Object.freeze({ 距离米: 6.2, 体力消耗: 24, 伤害: 10, 硬直毫秒: 480 });

export const 抓取链顺序: readonly 编排动作名[] = Object.freeze(['抓取', '追打', '推摔']);

export const 抓取链投掷顺序: readonly 编排动作名[] = Object.freeze(['抓取', '追打', '投掷']);

const 轻击分段: readonly 编排分段[] = Object.freeze([
  Object.freeze({ 动画状态: '近战左勾' as 动作状态名, 伤害: 轻击段表[0].伤害, 体力消耗: 轻击段表[0].体力消耗, 击倒: 轻击段表[0].击倒 }),
  Object.freeze({ 动画状态: '近战右勾' as 动作状态名, 伤害: 轻击段表[1].伤害, 体力消耗: 轻击段表[1].体力消耗, 击倒: 轻击段表[1].击倒 }),
  Object.freeze({ 动画状态: '近战踢' as 动作状态名, 伤害: 轻击段表[2].伤害, 体力消耗: 轻击段表[2].体力消耗, 击倒: 轻击段表[2].击倒 })
]);

const 目录项 = (
  动作: 编排动作名,
  来源: 编排来源,
  动画状态: 动作状态名,
  占用层: 动画层类别,
  前摇常数毫秒: number,
  总预算毫秒: number,
  输入锁毫秒: number,
  可取消前摇: boolean,
  体力消耗: number,
  伤害基值: number,
  击倒: boolean,
  破防: boolean,
  反馈类别: 反馈类别 | null,
  连段窗口毫秒: number,
  冷却毫秒: number,
  出招预算毫秒: number,
  分段: readonly 编排分段[] | null = null
): 编排定义 => Object.freeze({
  动作, 来源, 动画状态, 占用层, 前摇常数毫秒, 总预算毫秒, 输入锁毫秒, 可取消前摇,
  体力消耗, 伤害基值, 击倒, 破防, 反馈类别, 连段窗口毫秒, 冷却毫秒, 出招预算毫秒, 分段
});

export const 编排目录表: Readonly<Record<编排动作名, 编排定义>> = Object.freeze({
  轻击: 目录项('轻击', 'combat:melee', '近战左勾', '上半身覆盖', 近战基础表.轻击.出招毫秒, 近战基础表.轻击.冷却毫秒, 近战基础表.轻击.冷却毫秒, true, 轻击段表[0].体力消耗, 轻击段表[0].伤害, 轻击段表[0].击倒, false, '轻击命中', 连段窗口毫秒, 近战基础表.轻击.冷却毫秒, 近战基础表.轻击.出招毫秒, 轻击分段),
  重击: 目录项('重击', 'combat:melee', '近战踢', '上半身覆盖', 近战基础表.重击.出招毫秒, 近战基础表.重击.冷却毫秒, 近战基础表.重击.冷却毫秒, true, 重击定义.体力消耗, 重击定义.伤害, 重击定义.击倒, 重击定义.破防, '重击命中', 0, 近战基础表.重击.冷却毫秒, 近战基础表.重击.出招毫秒),
  格挡: 目录项('格挡', 'combat:guard', '瞄准', '上半身覆盖', 120, 兵器参数.格挡持续毫秒, 兵器参数.格挡持续毫秒, false, 兵器参数.空手格挡体力消耗, 0, false, false, '被格挡', 0, 0, 0),
  闪避: 目录项('闪避', 'combat:dodge', '走', '下半身', 60, 闪避参数.时长毫秒, 闪避参数.时长毫秒, false, 闪避参数.体力消耗, 0, false, false, null, 0, 闪避参数.冷却毫秒, 0),
  抓取: 目录项('抓取', 'combat:grab', '抓取', '上半身覆盖', 200, 600, 600, true, 擒拿参数.体力消耗, 0, false, false, '被擒', 0, 600, 0),
  追打: 目录项('追打', 'combat:chase', '追打', '全身', 200, 600, 600, true, 倒地参数.追击体力消耗, Math.round(轻击段表[0].伤害 * 倒地参数.追击伤害倍率), true, false, '重击命中', 0, 600, 0),
  推摔: 目录项('推摔', 'combat:throw', '推摔', '全身', 240, 800, 800, true, 推摔参数.体力消耗, 推摔参数.伤害, true, false, '重击命中', 0, 800, 0),
  投掷: 目录项('投掷', 'combat:throw', '投掷', '全身', 260, 900, 900, true, 投掷参数.体力消耗, 投掷参数.伤害, true, false, '重击命中', 0, 900, 0),
  处决: 目录项('处决', 'combat:execute', '近战踢', '上半身覆盖', 400, 处决参数.硬直毫秒, 处决参数.硬直毫秒, false, 处决参数.体力消耗, 处决伤害基值, true, false, '处决', 0, 0, 0),
  受击轻: 目录项('受击轻', 'combat:hit', '受击轻', '上半身覆盖', 80, 320, 320, false, 0, 0, false, false, '受击', 0, 0, 0),
  受击中: 目录项('受击中', 'combat:hit', '受击中', '上半身覆盖', 100, 400, 400, false, 0, 0, false, false, '受击', 0, 0, 0),
  受击重: 目录项('受击重', 'combat:hit', '受击重', '全身', 120, 540, 540, false, 0, 0, false, false, '受击', 0, 0, 0),
  上车: 目录项('上车', 'vehicle:enter', '上车', '全身', 1200, 1200, 1200, false, 0, 0, false, false, '上车', 0, 0, 0),
  下车: 目录项('下车', 'vehicle:exit', '下车', '全身', 1200, 1200, 1200, false, 0, 0, false, false, '下车', 0, 0, 0),
  拽司机: 目录项('拽司机', 'vehicle:carjack', '受击重', '全身', 300, 1000, 1000, false, 0, 0, false, false, '被拽下车', 0, 0, 0),
  抢车: 目录项('抢车', 'traffic:takeover', '上车', '全身', 300, 1200, 1200, false, 0, 0, false, false, '抢车成功', 0, 0, 0)
});

export function 推导编排时序(定义: 编排定义, 动画状态: 动作状态名): 编排时序 {
  const 命中 = 命中帧毫秒(动画状态);
  const 前摇毫秒 = 命中 ?? 定义.前摇常数毫秒;
  const 总毫秒 = 定义.总预算毫秒;
  return Object.freeze({
    命中帧毫秒: 命中,
    前摇毫秒,
    收招毫秒: Math.max(0, 总毫秒 - 前摇毫秒),
    总毫秒,
    结算触发毫秒: 命中 ?? 前摇毫秒
  });
}

export type 动作编排 = Readonly<{
  编排id: string;
  来源: 编排来源;
  动作: 编排动作名;
  发起者: string;
  目标: string | null;
  段: number;
  阶段: readonly 编排阶段[];
  占用层: 动画层类别;
  动画状态: 动作状态名;
  命中帧毫秒: number | null;
  前摇毫秒: number;
  收招毫秒: number;
  总毫秒: number;
  结算触发毫秒: number;
  输入锁毫秒: number;
  可取消窗口: Readonly<{ 起毫秒: number; 止毫秒: number }> | null;
  体力消耗: number;
  伤害基值: number;
  击倒: boolean;
  破防: boolean;
  反馈类别: 反馈类别 | null;
  连段窗口毫秒: number;
  冷却毫秒: number;
  出招预算毫秒: number;
}>;

export type 编排拒绝码 = '体力不足' | '非有限输入' | '编排不存在' | '已取消' | '未到命中帧' | '结果非法' | '编排已结算';

export type 建编排结果 = { 编排: 动作编排 } | { 拒绝码: 编排拒绝码 };

function 建阶段(时序: 编排时序, 动画状态: 动作状态名, 反馈: 反馈类别 | null, 可取消前摇: boolean): readonly 编排阶段[] {
  const 命中 = 时序.命中帧毫秒;
  const 收招起 = 命中 ?? 时序.前摇毫秒;
  const 阶段: 编排阶段[] = [
    Object.freeze({
      名: '前摇',
      起毫秒: 0,
      止毫秒: 时序.前摇毫秒,
      在偏移毫秒: 0,
      动画状态,
      触发判定: '无',
      触发反馈: null,
      可取消: 可取消前摇
    })
  ];
  if (命中 !== null) {
    阶段.push(Object.freeze({
      名: '命中帧',
      起毫秒: 命中,
      止毫秒: 命中,
      在偏移毫秒: 命中,
      动画状态,
      触发判定: '命中判定',
      触发反馈: 反馈,
      可取消: false
    }));
  }
  阶段.push(Object.freeze({
    名: '收招',
    起毫秒: 收招起,
    止毫秒: 时序.总毫秒,
    在偏移毫秒: 收招起,
    动画状态,
    触发判定: '无',
    触发反馈: null,
    可取消: true
  }));
  return Object.freeze(阶段);
}

export function 建动作编排(输入: { 编排id: string; 动作: 编排动作名; 发起者: string; 目标?: string; 段?: number }): 建编排结果 {
  const 编排id = typeof 输入?.编排id === 'string' ? 输入.编排id.trim() : '';
  if (!编排id || 编排id.length > 编排id最大长度) return { 拒绝码: '非有限输入' };
  const 发起者 = typeof 输入?.发起者 === 'string' ? 输入.发起者.trim() : '';
  if (!发起者) return { 拒绝码: '非有限输入' };
  const 动作 = 输入?.动作;
  if (typeof 动作 !== 'string' || !Object.hasOwn(编排目录表, 动作)) return { 拒绝码: '非有限输入' };
  const 定义 = 编排目录表[动作 as 编排动作名];
  let 段 = 1;
  let 动画状态 = 定义.动画状态;
  let 伤害基值 = 定义.伤害基值;
  let 体力消耗 = 定义.体力消耗;
  let 击倒 = 定义.击倒;
  if (定义.分段) {
    const 序 = 输入.段 === undefined ? 1 : Number(输入.段);
    if (!Number.isInteger(序) || 序 < 1 || 序 > 定义.分段.length) return { 拒绝码: '非有限输入' };
    段 = 序;
    const 项 = 定义.分段[序 - 1];
    动画状态 = 项.动画状态;
    伤害基值 = 项.伤害;
    体力消耗 = 项.体力消耗;
    击倒 = 项.击倒;
  }
  const 时序 = 推导编排时序(定义, 动画状态);
  const 可取消窗口 = 定义.可取消前摇 ? Object.freeze({ 起毫秒: 0, 止毫秒: 时序.前摇毫秒 }) : null;
  const 编排: 动作编排 = Object.freeze({
    编排id,
    来源: 定义.来源,
    动作,
    发起者,
    目标: typeof 输入.目标 === 'string' && 输入.目标.length > 0 ? 输入.目标 : null,
    段,
    阶段: 建阶段(时序, 动画状态, 定义.反馈类别, 定义.可取消前摇),
    占用层: 定义.占用层,
    动画状态,
    命中帧毫秒: 时序.命中帧毫秒,
    前摇毫秒: 时序.前摇毫秒,
    收招毫秒: 时序.收招毫秒,
    总毫秒: 时序.总毫秒,
    结算触发毫秒: 时序.结算触发毫秒,
    输入锁毫秒: 定义.输入锁毫秒,
    可取消窗口,
    体力消耗,
    伤害基值,
    击倒,
    破防: 定义.破防,
    反馈类别: 定义.反馈类别,
    连段窗口毫秒: 定义.连段窗口毫秒,
    冷却毫秒: 定义.冷却毫秒,
    出招预算毫秒: 定义.出招预算毫秒
  });
  return { 编排 };
}

export function 编排当前阶段(编排: 动作编排, 已过毫秒: number): { 阶段: 编排阶段名; 进度: number } {
  const 过 = Math.max(0, Number.isFinite(已过毫秒) ? 已过毫秒 : 0);
  const 命中 = 编排.命中帧毫秒;
  if (命中 !== null) {
    if (过 < 命中) {
      const 进度 = 命中 > 0 ? Math.max(0, Math.min(1, 过 / 命中)) : 1;
      return Object.freeze({ 阶段: '前摇', 进度 });
    }
    if (过 === 命中) return Object.freeze({ 阶段: '命中帧', 进度: 1 });
    const 跨度 = Math.max(1, 编排.总毫秒 - 命中);
    return Object.freeze({ 阶段: '收招', 进度: Math.max(0, Math.min(1, (过 - 命中) / 跨度)) });
  }
  const 前摇 = 编排.前摇毫秒;
  if (过 < 前摇) {
    const 进度 = 前摇 > 0 ? Math.max(0, Math.min(1, 过 / 前摇)) : 1;
    return Object.freeze({ 阶段: '前摇', 进度 });
  }
  const 跨度 = Math.max(1, 编排.总毫秒 - 前摇);
  return Object.freeze({ 阶段: '收招', 进度: Math.max(0, Math.min(1, (过 - 前摇) / 跨度)) });
}

export function 方向单位向量(朝向: number): { x: number; z: number } {
  const 角 = Number.isFinite(朝向) ? 朝向 : 0;
  return Object.freeze({ x: Math.sin(角), z: Math.cos(角) });
}

export function 推摔位移(朝向: number, 距离米: number = 推摔参数.距离米): { x: number; z: number } {
  const 单位 = 方向单位向量(朝向);
  const 距 = Number.isFinite(距离米) && 距离米 > 0 ? 距离米 : 推摔参数.距离米;
  return Object.freeze({ x: 单位.x * 距, z: 单位.z * 距 });
}

export function 投掷位移(朝向: number, 距离米: number = 投掷参数.距离米): { x: number; z: number } {
  const 单位 = 方向单位向量(朝向);
  const 距 = Number.isFinite(距离米) && 距离米 > 0 ? 距离米 : 投掷参数.距离米;
  return Object.freeze({ x: 单位.x * 距, z: 单位.z * 距 });
}

export function 建抓取链(输入: { 链id: string; 发起者: string; 目标: string; 终结?: '推摔' | '投掷' }): readonly 动作编排[] {
  const 顺序 = 输入?.终结 === '投掷' ? 抓取链投掷顺序 : 抓取链顺序;
  const 链id = typeof 输入?.链id === 'string' ? 输入.链id.trim() : '';
  const 输出: 动作编排[] = [];
  for (let 序 = 0; 序 < 顺序.length; 序++) {
    const 结果 = 建动作编排({ 编排id: `${链id}#${序 + 1}`, 动作: 顺序[序], 发起者: 输入.发起者, 目标: 输入.目标 });
    if ('编排' in 结果) 输出.push(结果.编排);
  }
  return Object.freeze(输出);
}

export type 编排结果 = '命中' | '落空' | '取消';

export type 编排结算 = Readonly<{
  编排id: string;
  结果: 编排结果;
  伤害: number;
  消耗体力: number;
  反馈: 反馈类别 | null;
  命中帧: number;
  收招: number;
}>;

export type 编排条目 = Readonly<{
  编排id: string;
  编排: 动作编排;
  起手于: number;
  触发到: number;
  收招到: number;
  结算: 编排结算 | null;
}>;

export type 完成摘要 = Readonly<{
  编排id: string;
  编排: 动作编排;
  完成于: number;
  结果: 编排结果;
}>;

export type 起手判定 =
  | { 接受: true; 首次: boolean; 编排: 动作编排 }
  | { 接受: false; 码: 编排拒绝码 };

export type 结算判定 =
  | { 接受: true; 首次: boolean; 体力: number; 伤害: number; 反馈: 反馈类别 | null; 编排: 动作编排 }
  | { 接受: false; 码: 编排拒绝码 };

export const 编排账本参数 = Object.freeze({
  活跃条目上限: 64,
  完成摘要上限: 512,
  完成摘要保留毫秒: 60_000
});

export class 动作编排执行器 {
  private 体力值: number;
  private readonly 条目表 = new Map<string, 编排条目>();
  private readonly 摘要表 = new Map<string, 完成摘要>();

  constructor(体力: number = 体力输出参数.体力上限) {
    const 值 = Number(体力);
    this.体力值 = Number.isFinite(值) ? Math.max(0, Math.min(体力输出参数.体力上限, 值)) : 体力输出参数.体力上限;
  }

  取体力(): number {
    return this.体力值;
  }

  账本规模(): { 活跃条目数: number; 完成摘要数: number } {
    return Object.freeze({ 活跃条目数: this.条目表.size, 完成摘要数: this.摘要表.size });
  }

  起手(输入: { 编排: 动作编排; 现在: number }): 起手判定 {
    const 编排 = 输入?.编排;
    if (!编排 || typeof 编排.编排id !== 'string' || !编排.编排id) return { 接受: false, 码: '非有限输入' };
    const 现在 = Number(输入.现在);
    if (!Number.isFinite(现在)) return { 接受: false, 码: '非有限输入' };
    this.清理(现在);
    const 已有 = this.条目表.get(编排.编排id);
    if (已有) return { 接受: true, 首次: false, 编排: 已有.编排 };
    const 摘要 = this.摘要表.get(编排.编排id);
    if (摘要) return { 接受: false, 码: 摘要.结果 === '取消' ? '已取消' : '编排已结算' };
    if (this.体力值 < 编排.体力消耗) return { 接受: false, 码: '体力不足' };
    while (this.条目表.size >= 编排账本参数.活跃条目上限) {
      if (!this.淘汰最旧条目()) break;
    }
    this.条目表.set(编排.编排id, Object.freeze({
      编排id: 编排.编排id,
      编排,
      起手于: 现在,
      触发到: 现在 + 编排.结算触发毫秒,
      收招到: 现在 + 编排.总毫秒,
      结算: null
    }));
    return { 接受: true, 首次: true, 编排 };
  }

  推进(现在: number): readonly 编排条目[] {
    const 时刻 = Number(现在);
    if (!Number.isFinite(时刻)) return Object.freeze([]);
    this.清理(时刻);
    const 输出: 编排条目[] = [];
    for (const 条目 of this.条目表.values()) {
      if (条目.触发到 > 时刻) continue;
      输出.push(条目);
    }
    return Object.freeze(输出);
  }

  结算(输入: { 编排id: string; 结果: 编排结果; 现在: number }): 结算判定 {
    const 编排id = typeof 输入?.编排id === 'string' ? 输入.编排id : '';
    const 现在 = Number(输入.现在);
    if (!Number.isFinite(现在)) return { 接受: false, 码: '非有限输入' };
    const 结果 = 输入?.结果;
    if (结果 !== '命中' && 结果 !== '落空' && 结果 !== '取消') return { 接受: false, 码: '结果非法' };
    this.清理(现在);
    const 摘要 = this.摘要表.get(编排id);
    if (摘要) {
      if (摘要.结果 === '取消') return { 接受: false, 码: '已取消' };
      return { 接受: true, 首次: false, 体力: this.体力值, 伤害: 0, 反馈: null, 编排: 摘要.编排 };
    }
    const 条目 = this.条目表.get(编排id);
    if (!条目) return { 接受: false, 码: '编排不存在' };
    if (现在 < 条目.触发到) return { 接受: false, 码: '未到命中帧' };
    const 编排 = 条目.编排;
    const 消耗体力 = 结果 === '取消' ? 0 : 编排.体力消耗;
    const 伤害 = 结果 === '命中' ? Math.max(0, Math.round(编排.伤害基值 * 体力输出系数(this.体力值))) : 0;
    const 反馈 = 结果 === '命中' ? 编排.反馈类别 : null;
    this.体力值 = Math.max(0, this.体力值 - 消耗体力);
    const 结算: 编排结算 = Object.freeze({
      编排id,
      结果,
      伤害,
      消耗体力,
      反馈,
      命中帧: 条目.触发到,
      收招: 条目.收招到
    });
    this.条目表.delete(编排id);
    this.记摘要(Object.freeze({ 编排id, 编排, 完成于: 现在, 结果 }));
    return { 接受: true, 首次: true, 体力: this.体力值, 伤害: 结算.伤害, 反馈: 结算.反馈, 编排 };
  }

  取消(编排id: string, 现在 = 0): boolean {
    const 键 = typeof 编排id === 'string' ? 编排id : '';
    const 条目 = this.条目表.get(键);
    if (!条目) return false;
    const 时刻 = Number.isFinite(现在) ? 现在 : 0;
    this.条目表.delete(键);
    this.记摘要(Object.freeze({ 编排id: 键, 编排: 条目.编排, 完成于: 时刻, 结果: '取消' }));
    return true;
  }

  取条目(编排id: string): 编排条目 | null {
    const 键 = typeof 编排id === 'string' ? 编排id : '';
    return this.条目表.get(键) ?? null;
  }

  活跃条目(): readonly 编排条目[] {
    return Object.freeze([...this.条目表.values()]);
  }

  private 清理(现在: number): void {
    for (const [键, 摘要] of this.摘要表) {
      if (现在 - 摘要.完成于 > 编排账本参数.完成摘要保留毫秒) this.摘要表.delete(键);
    }
  }

  private 记摘要(摘要: 完成摘要): void {
    this.摘要表.set(摘要.编排id, 摘要);
    while (this.摘要表.size > 编排账本参数.完成摘要上限) {
      let 最旧键: string | null = null;
      let 最旧时间 = Number.POSITIVE_INFINITY;
      for (const [键, 项] of this.摘要表) {
        if (项.完成于 < 最旧时间) {
          最旧时间 = 项.完成于;
          最旧键 = 键;
        }
      }
      if (最旧键 === null) break;
      this.摘要表.delete(最旧键);
    }
  }

  private 淘汰最旧条目(): boolean {
    let 最旧键: string | null = null;
    let 最旧时间 = Number.POSITIVE_INFINITY;
    for (const [键, 条目] of this.条目表) {
      if (条目.起手于 < 最旧时间) {
        最旧时间 = 条目.起手于;
        最旧键 = 键;
      }
    }
    if (最旧键 === null) return false;
    const 条目 = this.条目表.get(最旧键);
    this.条目表.delete(最旧键);
    if (条目) this.记摘要(Object.freeze({ 编排id: 最旧键, 编排: 条目.编排, 完成于: 条目.起手于, 结果: '取消' }));
    return true;
  }
}
