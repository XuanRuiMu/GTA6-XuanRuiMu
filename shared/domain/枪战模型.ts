import { 命中部位伤害倍率_待补充, type 命中部位 } from './战斗领域.js';

export type 平面坐标 = { x: number; z: number };
export type 开火姿态 = '站' | '蹲' | '趴' | '冲刺';
export type 交战难度 = '简单' | '普通' | '困难' | '精英';
export type 瞄准方式 = '腰射' | '瞄准' | '敌人';
export type 压制档位 = 0 | 1 | 2 | 3;
export type 压制档名 = '未受压' | '受影响' | '被压制' | '重度压制';
export type 投掷物种类 = '手雷' | '燃烧瓶';

export const 交战难度表: readonly 交战难度[] = Object.freeze(['简单', '普通', '困难', '精英']);

const 有限值 = (值: unknown, 默认值: number): number => (typeof 值 === 'number' && Number.isFinite(值) ? 值 : 默认值);
const 夹取 = (值: number, 下限: number, 上限: number): number => Math.min(上限, Math.max(下限, 值));
const 角度系数 = Math.PI / 180;

export const 散布参数 = Object.freeze({
  距离每米度: 0.004,
  距离封顶米: 120,
  移动每米秒度: 0.09,
  移动封顶米秒: 7,
  连发每发度: 0.16,
  连发封顶发: 15,
  压制每点度: 0.006,
  最小度: 0,
  上限度: 16,
  姿态系数: Object.freeze<Record<开火姿态, number>>({ 站: 1, 蹲: 0.8, 趴: 0.62, 冲刺: 1.7 })
});

export const 瞄准系数表: Readonly<Record<瞄准方式, number>> = Object.freeze({ 腰射: 1, 瞄准: 0.55, 敌人: 0.2 });

export type 散布输入 = {
  距离米: number;
  基础散布度: number;
  姿态?: 开火姿态;
  移动速度米秒?: number;
  连发序号?: number;
  被压制值?: number;
};

export function 散布角(输入: Partial<散布输入>): number {
  const 距 = Math.max(0, 有限值(输入.距离米, 0));
  const 移 = Math.max(0, 有限值(输入.移动速度米秒, 0));
  const 发 = Math.max(0, 有限值(输入.连发序号, 0));
  const 压 = Math.max(0, 有限值(输入.被压制值, 0));
  const 基础 = Math.max(0, 有限值(输入.基础散布度, 0));
  const 系数 = 散布参数.姿态系数[输入.姿态 ?? '站'] ?? 1;
  const 角 =
    基础 * 系数 +
    Math.min(距, 散布参数.距离封顶米) * 散布参数.距离每米度 +
    Math.min(移, 散布参数.移动封顶米秒) * 散布参数.移动每米秒度 +
    Math.min(发, 散布参数.连发封顶发) * 散布参数.连发每发度 +
    Math.min(压, 100) * 散布参数.压制每点度;
  return 夹取(角, 散布参数.最小度, 散布参数.上限度);
}

export const 命中几何 = Object.freeze({
  目标半径米: 0.55,
  最小距离米: 1,
  最小角度度: 0.01,
  最小概率: 0.01,
  最大概率: 0.98
});

export function 目标角半径度(距离米: number, 目标半径米: number = 命中几何.目标半径米): number {
  const 距 = Math.max(命中几何.最小距离米, 有限值(距离米, 命中几何.最小距离米));
  const 半 = Math.max(命中几何.最小角度度, 有限值(目标半径米, 命中几何.目标半径米));
  return Math.atan2(半, 距) / 角度系数;
}

export function 命中概率(输入: Partial<散布输入> & { 目标半径米?: number }): number {
  const 角 = 散布角(输入);
  const 目标角 = 目标角半径度(有限值(输入.距离米, 0), 输入.目标半径米);
  const 概率 = 目标角 / (目标角 + 角);
  return 夹取(概率, 命中几何.最小概率, 命中几何.最大概率);
}

export function 判定命中(输入: Partial<散布输入> & { 目标半径米?: number; 随机值?: number }): boolean {
  return 夹取(有限值(输入.随机值, 0.5), 0, 1) < 命中概率(输入);
}

export function 散布偏移(散布度: number, 随机值 = 0.5): { 偏航: number; 俯仰: number } {
  const 弧 = Math.max(0, 有限值(散布度, 0)) * 角度系数;
  const u1 = 夹取(有限值(随机值, 0.5), 0, 0.999999);
  const u2 = (u1 * 7919.13) % 1;
  const 半径 = Math.sqrt(u1) * 弧;
  const 偏 = u2 * Math.PI * 2;
  return { 偏航: Math.cos(偏) * 半径, 俯仰: Math.sin(偏) * 半径 };
}

export const 伤害衰减参数 = Object.freeze({
  满伤比例: 0.35,
  最低比例: 0.45
});

export function 距离衰减比例(距离米: number, 射程米: number): number {
  const 射程 = Math.max(1, 有限值(射程米, 1));
  const 距 = Math.max(0, 有限值(距离米, 0));
  const 满伤内 = 射程 * 伤害衰减参数.满伤比例;
  if (距 <= 满伤内) return 1;
  const 落 = (距 - 满伤内) / (射程 - 满伤内);
  return 夹取(1 - (1 - 伤害衰减参数.最低比例) * 落, 伤害衰减参数.最低比例, 1);
}

export function 距离伤害(基础伤害: number, 距离米: number, 射程米: number): number {
  return Math.max(0, 有限值(基础伤害, 0) * 距离衰减比例(距离米, 射程米));
}

export const 护甲参数 = Object.freeze({
  基础吸收率: 0.2,
  护甲满吸收系数: 0.6,
  吸收率上限: 0.8,
  每级穿甲减吸收: 0.25,
  穿甲上限级: 3
});

export function 护甲吸收(伤害: number, 护甲: number, 穿甲等级 = 0): { 甲损: number; 血损: number } {
  if (!Number.isFinite(伤害) || 伤害 <= 0 || !Number.isFinite(护甲) || 护甲 <= 0) {
    return { 甲损: 0, 血损: Math.max(0, Number.isFinite(伤害) ? 伤害 : 0) };
  }
  const 甲 = Math.min(100, 护甲);
  const 穿 = 夹取(有限值(穿甲等级, 0), 0, 护甲参数.穿甲上限级);
  const 吸收率 = 夹取(
    护甲参数.基础吸收率 + 护甲参数.护甲满吸收系数 * (甲 / 100) - 穿 * 护甲参数.每级穿甲减吸收,
    0,
    护甲参数.吸收率上限
  );
  const 甲损 = Math.min(护甲, 伤害 * 吸收率);
  return { 甲损, 血损: 伤害 - 甲损 };
}

export const 部位权重表: Readonly<Record<命中部位, number>> = Object.freeze({ 头: 0.07, 躯干: 0.5, 手: 0.13, 腿: 0.22, 脚: 0.08 });
export const 部位距离修正 = Object.freeze({ 起始距离米: 40, 完全修正距离米: 160, 头手衰减: 0.5 });

export function 抽取命中部位(随机值: number, 距离米 = 0): 命中部位 {
  const 远 = 夹取(
    (有限值(距离米, 0) - 部位距离修正.起始距离米) / (部位距离修正.完全修正距离米 - 部位距离修正.起始距离米),
    0,
    1
  );
  const 系数 = 1 - 部位距离修正.头手衰减 * 远;
  const 头 = 部位权重表.头 * 系数;
  const 手 = 部位权重表.手 * 系数;
  const 躯干 = 部位权重表.躯干 + 部位权重表.头 - 头 + 部位权重表.手 - 手;
  const 腿 = 部位权重表.腿;
  const 脚 = 部位权重表.脚;
  const 总 = 头 + 躯干 + 手 + 腿 + 脚;
  let 落 = 夹取(有限值(随机值, 0.5), 0, 0.999999) * 总;
  if ((落 -= 头) < 0) return '头';
  if ((落 -= 躯干) < 0) return '躯干';
  if ((落 -= 手) < 0) return '手';
  if ((落 -= 腿) < 0) return '腿';
  return '脚';
}

export type 命中结算输入 = {
  基础伤害: number;
  距离米: number;
  射程米: number;
  部位: 命中部位;
  护甲?: number;
  穿甲等级?: number;
};

export type 命中结算 = { 部位: 命中部位; 伤害: number; 甲损: number; 血损: number };

export function 结算命中(输入: 命中结算输入): 命中结算 {
  const 衰减后 = 距离伤害(输入.基础伤害, 输入.距离米, 输入.射程米);
  const 倍率 = 命中部位伤害倍率_待补充[输入.部位] ?? 1;
  const 伤害 = Math.max(0, 衰减后 * 倍率);
  const { 甲损, 血损 } = 护甲吸收(伤害, 有限值(输入.护甲, 0), 输入.穿甲等级 ?? 0);
  return { 部位: 输入.部位, 伤害, 甲损, 血损 };
}

export const 压制参数 = Object.freeze({
  每发基础值: 9,
  参考距离米: 40,
  近距系数下限: 0.5,
  近距系数上限: 2,
  消退时间常数秒: 1.8,
  上限: 100,
  受影响阈值: 25,
  压制阈值: 60,
  重度阈值: 85
});

export function 压制累积(当前值: number, 距离米: number, 发数 = 1): number {
  const 距 = Math.max(1, 有限值(距离米, 压制参数.参考距离米));
  const 系数 = 夹取(压制参数.参考距离米 / 距, 压制参数.近距系数下限, 压制参数.近距系数上限);
  const 增量 = 压制参数.每发基础值 * 系数 * Math.max(1, Math.floor(有限值(发数, 1)));
  return 夹取(Math.max(0, 有限值(当前值, 0)) + 增量, 0, 压制参数.上限);
}

export function 压制消退(当前值: number, 经过秒: number): number {
  const 值 = Math.max(0, 有限值(当前值, 0));
  const 秒 = Math.max(0, 有限值(经过秒, 0));
  return 夹取(值 * Math.exp(-秒 / 压制参数.消退时间常数秒), 0, 压制参数.上限);
}

export function 压制等级(值: number): 压制档位 {
  const 压 = Math.max(0, 有限值(值, 0));
  if (压 >= 压制参数.重度阈值) return 3;
  if (压 >= 压制参数.压制阈值) return 2;
  if (压 >= 压制参数.受影响阈值) return 1;
  return 0;
}

export const 压制档名表: Readonly<Record<压制档位, 压制档名>> = Object.freeze({ 0: '未受压', 1: '受影响', 2: '被压制', 3: '重度压制' });

export const 反应时间参数 = Object.freeze({
  难度均值秒: Object.freeze<Record<交战难度, number>>({ 简单: 0.95, 普通: 0.68, 困难: 0.48, 精英: 0.34 }),
  距离每米秒: 0.0035,
  距离封顶米: 60,
  每档压制加分秒: 0.16,
  变异系数: 0.28,
  下限秒: 0.1,
  上限秒: 3
});

export type 反应时间输入 = {
  难度?: 交战难度;
  距离米?: number;
  被压制值?: number;
  随机1?: number;
  随机2?: number;
};

export function 反应时间秒(输入: Partial<反应时间输入>): number {
  const 难度 = 输入.难度 && 反应时间参数.难度均值秒[输入.难度] !== undefined ? 输入.难度 : '普通';
  const 目标 = 反应时间参数.难度均值秒[难度]
    + Math.min(Math.max(0, 有限值(输入.距离米, 0)), 反应时间参数.距离封顶米) * 反应时间参数.距离每米秒
    + 压制等级(有限值(输入.被压制值, 0)) * 反应时间参数.每档压制加分秒;
  const u1 = 夹取(有限值(输入.随机1, 0.5), 1e-6, 1 - 1e-6);
  const u2 = 夹取(有限值(输入.随机2, 0.5), 0, 0.999999);
  const 方差项 = Math.log(1 + 反应时间参数.变异系数 ** 2);
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const 值 = Math.exp(Math.log(目标) - 方差项 / 2 + Math.sqrt(方差项) * z);
  return 夹取(值, 反应时间参数.下限秒, 反应时间参数.上限秒);
}

export const 点射参数 = Object.freeze({
  连发: Object.freeze({ 串发数: 5, 串间秒: 0.45 }),
  半自动: Object.freeze({ 串发数: 1, 串间秒: 0.22 }),
  近战: Object.freeze({ 串发数: 1, 串间秒: 0.6 })
});

export type 点射节奏 = { 串发数: number; 串内间隔秒: number; 串间秒: number };

export function 点射节奏(武器: { id: string; automatic: boolean; rpm: number }): 点射节奏 {
  const 组 = 武器.id === 'fists' ? 点射参数.近战 : 武器.automatic ? 点射参数.连发 : 点射参数.半自动;
  const 间隔 = 武器.id === 'fists' ? 0.6 : 武器.rpm > 0 ? 60 / 武器.rpm : 0.6;
  return { 串发数: 组.串发数, 串内间隔秒: 间隔, 串间秒: 组.串间秒 };
}

export const 换弹参数 = Object.freeze({
  低弹匣比例: 0.25,
  安全余量发数: 2,
  脱离交火秒: 2.5
});

export function 应换弹(剩余发数: number, 弹匣容量: number, 交火中: boolean, 距上次开火秒: number): boolean {
  const 容量 = Math.floor(有限值(弹匣容量, 0));
  if (容量 <= 0) return false;
  const 剩余 = 夹取(有限值(剩余发数, 0), 0, 容量);
  if (剩余 <= 0) return true;
  const 低 = 剩余 <= 换弹参数.安全余量发数 || 剩余 / 容量 <= 换弹参数.低弹匣比例;
  if (!低) return false;
  return !交火中 || 有限值(距上次开火秒, 0) >= 换弹参数.脱离交火秒;
}

export type 投掷物参数 = {
  初速米秒: number;
  引信秒: number;
  最大距离米: number;
  爆炸半径米: number;
  伤害: number;
  压制值: number;
};

export const 投掷物表: Readonly<Record<投掷物种类, 投掷物参数>> = Object.freeze({
  手雷: Object.freeze({ 初速米秒: 18, 引信秒: 3, 最大距离米: 32, 爆炸半径米: 6, 伤害: 110, 压制值: 70 }),
  燃烧瓶: Object.freeze({ 初速米秒: 15, 引信秒: 0, 最大距离米: 24, 爆炸半径米: 4.5, 伤害: 60, 压制值: 50 })
});

export const 投掷参数 = Object.freeze({
  重力: 9.81,
  固定仰角弧度: 0.62,
  最小距离米: 2,
  高度差下限米: -2,
  高度差上限米: 6
});

export type 投掷解 = { 速度米秒: number; 仰角弧度: number; 飞行秒: number };

export function 解投掷(种类: 投掷物种类, 距离米: number, 高度差米 = 0): 投掷解 | null {
  const 表 = 投掷物表[种类];
  if (!表 || !Number.isFinite(距离米)) return null;
  if (距离米 < 投掷参数.最小距离米 || 距离米 > 表.最大距离米) return null;
  const 角 = 投掷参数.固定仰角弧度;
  const 高差 = 夹取(有限值(高度差米, 0), 投掷参数.高度差下限米, 投掷参数.高度差上限米);
  const 余式 = 距离米 * Math.tan(角) - 高差;
  if (余式 <= 0) return null;
  const 速 = Math.sqrt((投掷参数.重力 * 距离米 * 距离米) / (2 * Math.cos(角) ** 2 * 余式));
  if (!Number.isFinite(速) || 速 > 表.初速米秒) return null;
  return { 速度米秒: 速, 仰角弧度: 角, 飞行秒: 距离米 / (速 * Math.cos(角)) };
}

export function 剩余引信秒(种类: 投掷物种类, 飞行秒: number): number {
  const 表 = 投掷物表[种类];
  if (!表) return 0;
  return Math.max(0, 表.引信秒 - Math.max(0, 有限值(飞行秒, 0)));
}

export const 流弹参数 = Object.freeze({ 波及半径米: 2.2, 伤害比例: 0.35, 压制值: 25, 目标上限: 3 });

export type 流弹单位 = { id: string; x: number; z: number };
export type 流弹命中 = { id: string; 距离米: number; 伤害: number; 压制值: number };

export function 流弹波及(落点: 平面坐标, 基础伤害: number, 单位: readonly 流弹单位[], 输出: 流弹命中[] = []): 流弹命中[] {
  输出.length = 0;
  const 伤害 = Math.max(0, 有限值(基础伤害, 0)) * 流弹参数.伤害比例;
  for (const 项 of 单位) {
    if (输出.length >= 流弹参数.目标上限) break;
    const dx = 有限值(项.x, 0) - 有限值(落点?.x, 0);
    const dz = 有限值(项.z, 0) - 有限值(落点?.z, 0);
    const 距离 = Math.sqrt(dx * dx + dz * dz);
    if (!(距离 <= 流弹参数.波及半径米)) continue;
    const 比例 = 1 - 距离 / 流弹参数.波及半径米;
    输出.push({ id: 项.id, 距离米: 距离, 伤害: 伤害 * (0.5 + 0.5 * 比例), 压制值: 流弹参数.压制值 * 比例 });
  }
  return 输出;
}

export const 命中标记参数 = Object.freeze({
  基础缩放: 1,
  每点伤害增益: 0.004,
  缩放上限: 1.35,
  头部放大: 1.15,
  击杀放大: 1.2,
  缩放松紧上限: 1.6,
  基础亮起秒: 0.2,
  每点伤害亮起秒: 0.001,
  亮起上限秒: 0.35,
  击杀亮起秒: 0.45
});

export type 命中标记样式 = { 缩放: number; 不透明度: number; 亮起秒: number };

export function 命中标记样式(伤害: number, 部位: 命中部位, 击杀 = false): 命中标记样式 {
  const 伤 = Math.max(0, 有限值(伤害, 0));
  let 缩放 = 命中标记参数.基础缩放 + 伤 * 命中标记参数.每点伤害增益;
  if (部位 === '头') 缩放 *= 命中标记参数.头部放大;
  if (击杀) 缩放 *= 命中标记参数.击杀放大;
  缩放 = Math.min(命中标记参数.缩放松紧上限, Math.max(1, 缩放));
  const 亮起秒 = 击杀
    ? 命中标记参数.击杀亮起秒
    : Math.min(命中标记参数.亮起上限秒, 命中标记参数.基础亮起秒 + 伤 * 命中标记参数.每点伤害亮起秒);
  return { 缩放, 不透明度: 1, 亮起秒 };
}

export const 压制反馈参数 = Object.freeze({ 每档强度: 0.3, 飘字间隔秒: 0.9 });

export function 压制反馈强度(值: number): number {
  return Math.min(1, 压制等级(值) * 压制反馈参数.每档强度);
}
