export type 地面材质 = '水泥' | '柏油' | '草地' | '沙地' | '水面' | '室内地板';

export type 脚步材质参数 = Readonly<{
  材质: 地面材质;
  低频: number;
  中频: number;
  高频: number;
  低频权重: number;
  中频权重: number;
  高频权重: number;
  衰减: number;
  混响: number;
  步频: number;
  音量: number;
}>;

export const 脚步材质参数表: Readonly<Record<地面材质, 脚步材质参数>> = Object.freeze({
  水泥: Object.freeze({ 材质: '水泥' as const, 低频: 210, 中频: 1150, 高频: 5400, 低频权重: 1.10, 中频权重: 1.25, 高频权重: 0.62, 衰减: 60, 混响: 0.30, 步频: 1.00, 音量: 1.00 }),
  柏油: Object.freeze({ 材质: '柏油' as const, 低频: 165, 中频: 820, 高频: 3900, 低频权重: 1.55, 中频权重: 0.70, 高频权重: 0.24, 衰减: 86, 混响: 0.16, 步频: 0.96, 音量: 0.90 }),
  草地: Object.freeze({ 材质: '草地' as const, 低频: 110, 中频: 2700, 高频: 7600, 低频权重: 0.22, 中频权重: 0.85, 高频权重: 1.65, 衰减: 34, 混响: 0.05, 步频: 1.07, 音量: 0.70 }),
  沙地: Object.freeze({ 材质: '沙地' as const, 低频: 140, 中频: 3600, 高频: 9800, 低频权重: 0.16, 中频权重: 0.60, 高频权重: 2.05, 衰减: 24, 混响: 0.03, 步频: 1.12, 音量: 0.62 }),
  水面: Object.freeze({ 材质: '水面' as const, 低频: 280, 中频: 1700, 高频: 6800, 低频权重: 0.55, 中频权重: 1.75, 高频权重: 0.95, 衰减: 28, 混响: 0.45, 步频: 0.88, 音量: 0.78 }),
  室内地板: Object.freeze({ 材质: '室内地板' as const, 低频: 320, 中频: 2200, 高频: 6100, 低频权重: 0.45, 中频权重: 1.80, 高频权重: 0.40, 衰减: 44, 混响: 0.58, 步频: 1.02, 音量: 0.86 })
});

export const 地面材质清单: readonly 地面材质[] = Object.freeze(['水泥', '柏油', '草地', '沙地', '水面', '室内地板'] as const);

export type 地面判定 = Readonly<{
  在水面: boolean;
  在室内: boolean;
  公园: boolean;
  路面距离: number;
  路面半宽: number;
  人行道宽: number;
  海岸距离: number;
}>;

const 有限数 = (值: number, 回退: number): number => (Number.isFinite(值) ? 值 : 回退);

export function 判定地面材质(输入: 地面判定): 地面材质 {
  if (输入.在室内) return '室内地板';
  if (输入.在水面) return '水面';
  const 路面距离 = Math.max(0, 有限数(输入.路面距离, Infinity));
  const 路面半宽 = Math.max(0, 有限数(输入.路面半宽, 0));
  const 人行道宽 = Math.max(0, 有限数(输入.人行道宽, 0));
  const 海岸距离 = Math.max(0, 有限数(输入.海岸距离, Infinity));
  if (路面距离 <= 路面半宽) return '柏油';
  if (输入.公园) return 海岸距离 < 14 ? '沙地' : '草地';
  if (路面距离 <= 路面半宽 + 人行道宽) return '水泥';
  if (海岸距离 < 14) return '沙地';
  return '水泥';
}

export function 脚步参数(材质: 地面材质): 脚步材质参数 {
  return 脚步材质参数表[材质] ?? 脚步材质参数表.水泥;
}

export type 音量分组 = '环境' | '事件' | '引擎' | '音乐' | '对白';

export const 分组基础增益: Readonly<Record<音量分组, number>> = Object.freeze({
  环境: 0.70,
  事件: 0.86,
  引擎: 0.80,
  音乐: 0.40,
  对白: 1.00
});

export const 音量分组清单: readonly 音量分组[] = Object.freeze(['环境', '事件', '引擎', '音乐', '对白'] as const);

export function 分组增益(组: 音量分组, 用户音量 = 1): number {
  const 基础 = 分组基础增益[组] ?? 0;
  const 音量 = Math.max(0, Math.min(1, 有限数(用户音量, 1)));
  return 基础 * 音量;
}

export type 事件种类 =
  | 'footstep'
  | 'talk'
  | 'chatter'
  | 'horn'
  | 'signal'
  | 'crash'
  | 'gunshot'
  | 'punch'
  | 'reload'
  | 'shell'
  | 'door'
  | 'enterVehicle'
  | 'exitVehicle'
  | 'brake'
  | 'sirenNear'
  | 'sirenFar'
  | 'mission'
  | 'missionStart'
  | 'missionFailed'
  | 'pickup';

export type 事件音量定义 = Readonly<{ 分组: 音量分组; 层级: number; 最长: number }>;

export const 事件音量表: Readonly<Record<事件种类, 事件音量定义>> = Object.freeze({
  footstep: Object.freeze({ 分组: '事件' as const, 层级: 0.22, 最长: 0.5 }),
  talk: Object.freeze({ 分组: '对白' as const, 层级: 0.075, 最长: 1.6 }),
  chatter: Object.freeze({ 分组: '对白' as const, 层级: 0.055, 最长: 0.8 }),
  horn: Object.freeze({ 分组: '事件' as const, 层级: 0.23, 最长: 1.0 }),
  signal: Object.freeze({ 分组: '环境' as const, 层级: 0.13, 最长: 0.6 }),
  crash: Object.freeze({ 分组: '事件' as const, 层级: 0.35, 最长: 0.9 }),
  gunshot: Object.freeze({ 分组: '事件' as const, 层级: 0.55, 最长: 0.5 }),
  punch: Object.freeze({ 分组: '事件' as const, 层级: 0.24, 最长: 0.35 }),
  reload: Object.freeze({ 分组: '事件' as const, 层级: 0.18, 最长: 0.9 }),
  shell: Object.freeze({ 分组: '事件' as const, 层级: 0.10, 最长: 0.4 }),
  door: Object.freeze({ 分组: '事件' as const, 层级: 0.24, 最长: 1.0 }),
  enterVehicle: Object.freeze({ 分组: '事件' as const, 层级: 0.26, 最长: 0.8 }),
  exitVehicle: Object.freeze({ 分组: '事件' as const, 层级: 0.24, 最长: 0.8 }),
  brake: Object.freeze({ 分组: '事件' as const, 层级: 0.20, 最长: 0.7 }),
  sirenNear: Object.freeze({ 分组: '环境' as const, 层级: 0.22, 最长: 1.6 }),
  sirenFar: Object.freeze({ 分组: '环境' as const, 层级: 0.08, 最长: 2.4 }),
  mission: Object.freeze({ 分组: '事件' as const, 层级: 0.30, 最长: 1.8 }),
  missionStart: Object.freeze({ 分组: '事件' as const, 层级: 0.24, 最长: 0.9 }),
  missionFailed: Object.freeze({ 分组: '事件' as const, 层级: 0.28, 最长: 1.3 }),
  pickup: Object.freeze({ 分组: '事件' as const, 层级: 0.16, 最长: 0.7 })
});

export const 事件种类清单: readonly 事件种类[] = Object.freeze(Object.keys(事件音量表) as 事件种类[]);

export function 事件增益(种类: 事件种类, 强度 = 1): number {
  const 定义 = 事件音量表[种类];
  if (!定义) return 0;
  return 定义.层级 * Math.max(0, Math.min(1, 有限数(强度, 1)));
}

export function 事件分组(种类: 事件种类): 音量分组 {
  return 事件音量表[种类]?.分组 ?? '事件';
}

export type 相机距离参数 = Readonly<{ 最大增量: number; 参考速度: number; 步行速度: number }>;

export const 相机距离默认: 相机距离参数 = Object.freeze({ 最大增量: 0.5, 参考速度: 14, 步行速度: 2.2 });

export function 相机距离(基础距离: number, 速度: number, 参数: 相机距离参数 = 相机距离默认): number {
  const 基 = Math.max(0.5, 有限数(基础距离, 4));
  const 速 = Math.max(0, Math.abs(有限数(速度, 0)));
  const 步行 = Math.max(0.001, 参数.步行速度);
  const 参考 = Math.max(步行 + 0.001, 参数.参考速度);
  const 慢 = Math.min(1, 速 / 步行);
  const 快 = Math.min(1, Math.max(0, (速 - 步行) / (参考 - 步行)));
  const 平滑 = 快 * 快 * (3 - 2 * 快);
  return 基 * (0.96 + 0.04 * 慢 + 参数.最大增量 * 平滑);
}

export type 视野参数 = Readonly<{ 上限加成: number; 参考速度: number; 起速: number }>;

export const 视野默认: 视野参数 = Object.freeze({ 上限加成: 8, 参考速度: 16, 起速: 2 });

export function 相机视野(基础视野: number, 速度: number, 参数: 视野参数 = 视野默认): number {
  const 基 = Math.max(20, Math.min(120, 有限数(基础视野, 56)));
  const 速 = Math.max(0, Math.abs(有限数(速度, 0)));
  const 起 = Math.max(0, Math.min(参数.参考速度 - 0.001, 参数.起速));
  const 比例 = Math.min(1, Math.max(0, (速 - 起) / (参数.参考速度 - 起)));
  const 平滑 = 比例 * 比例 * (3 - 2 * 比例);
  return 基 + Math.max(0, Math.min(8, 参数.上限加成)) * 平滑;
}

export function 抖动衰减(峰值: number, 已过: number, 时长: number): number {
  const 峰 = Math.max(0, 有限数(峰值, 0));
  const 时 = Math.max(0.001, 有限数(时长, 0.001));
  const 过 = Math.max(0, 有限数(已过, 0));
  if (过 >= 时) return 0;
  const 剩余 = 1 - 过 / 时;
  return 峰 * 剩余 * 剩余 * 剩余;
}

export function 抖动偏移(峰值: number, 已过: number, 时长: number, 频率: number, 相位: number): number {
  const 包络 = 抖动衰减(峰值, 已过, 时长);
  if (包络 <= 0) return 0;
  return 包络 * Math.sin(频率 * Math.max(0, 有限数(已过, 0)) * Math.PI * 2 + 有限数(相位, 0));
}

export function 遮挡距离(期望距离: number, 最小距离: number, 遮挡比例: number): number {
  const 期望 = Math.max(0, 有限数(期望距离, 0));
  const 最小 = Math.max(0.4, 有限数(最小距离, 0.4));
  const 比例 = Math.max(0, Math.min(1, 有限数(遮挡比例, 0)));
  return Math.max(最小, 期望 - (期望 - 最小) * 比例);
}

export type 电台风格 = '白天' | '深夜';

export function 电台风格(时段: string): 电台风格 {
  return 时段 === 'midnight' ? '深夜' : '白天';
}

export function 音乐切换秒数(风格: 电台风格): number {
  return 风格 === '深夜' ? 3.4 : 2.6;
}

export function 音乐淡入(进度: number): number {
  const 比例 = Math.max(0, Math.min(1, 有限数(进度, 0)));
  return 比例 * 比例 * (3 - 2 * 比例);
}

export type 枪口参数 = Readonly<{ 火光秒: number; 弹壳寿命: number; 弹壳初速: number; 抖动峰值: number; 抖动秒: number }>;

export const 开枪默认: 枪口参数 = Object.freeze({ 火光秒: 0.055, 弹壳寿命: 1.6, 弹壳初速: 3.4, 抖动峰值: 0.045, 抖动秒: 0.26 });

export const 受击抖动: 枪口参数 = Object.freeze({ 火光秒: 0.14, 弹壳寿命: 0, 弹壳初速: 0, 抖动峰值: 0.085, 抖动秒: 0.42 });
