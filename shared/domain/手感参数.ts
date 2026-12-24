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
  | 'pickup'
  | 'hitHeavy'
  | 'block'
  | 'perfectBlock'
  | 'hurt'
  | 'carjack'
  | 'missionUpdate'
  | 'achievement'
  | 'wanted';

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
  pickup: Object.freeze({ 分组: '事件' as const, 层级: 0.16, 最长: 0.7 }),
  hitHeavy: Object.freeze({ 分组: '事件' as const, 层级: 0.34, 最长: 0.5 }),
  block: Object.freeze({ 分组: '事件' as const, 层级: 0.22, 最长: 0.4 }),
  perfectBlock: Object.freeze({ 分组: '事件' as const, 层级: 0.28, 最长: 0.6 }),
  hurt: Object.freeze({ 分组: '事件' as const, 层级: 0.26, 最长: 0.4 }),
  carjack: Object.freeze({ 分组: '事件' as const, 层级: 0.32, 最长: 0.8 }),
  missionUpdate: Object.freeze({ 分组: '事件' as const, 层级: 0.14, 最长: 0.5 }),
  achievement: Object.freeze({ 分组: '事件' as const, 层级: 0.26, 最长: 1.4 }),
  wanted: Object.freeze({ 分组: '事件' as const, 层级: 0.24, 最长: 1.0 })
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

export type 抓地型号 = '轿车' | '出租车' | '跑车' | '巴士' | '卡车';

export type 抓地参数 = Readonly<{
  型号: 抓地型号;
  横向加速度上限: number;
  推头掉速: number;
  滑移系数: number;
  操控横滚上限: number;
  撞击横滚系数: number;
  落地横滚系数: number;
  撞击翻覆速度: number;
  落地翻覆速度: number;
  冲击窗口秒: number;
}>;

export type 抓地数值键 = Exclude<keyof 抓地参数, '型号'>;

export const 抓地参数范围: Readonly<Record<抓地数值键, Readonly<{ 最小: number; 最大: number }>>> = Object.freeze({
  横向加速度上限: Object.freeze({ 最小: 6, 最大: 14 }),
  推头掉速: Object.freeze({ 最小: 0.4, 最大: 6 }),
  滑移系数: Object.freeze({ 最小: 0, 最大: 3 }),
  操控横滚上限: Object.freeze({ 最小: 0.6, 最大: 1.12 }),
  撞击横滚系数: Object.freeze({ 最小: 0.05, 最大: 0.6 }),
  落地横滚系数: Object.freeze({ 最小: 0.5, 最大: 4 }),
  撞击翻覆速度: Object.freeze({ 最小: 3, 最大: 14 }),
  落地翻覆速度: Object.freeze({ 最小: 1, 最大: 6 }),
  冲击窗口秒: Object.freeze({ 最小: 0.4, 最大: 3 })
});

export const 抓地参数表: Readonly<Record<抓地型号, 抓地参数>> = Object.freeze({
  轿车: Object.freeze({ 型号: '轿车' as const, 横向加速度上限: 9.5, 推头掉速: 2.4, 滑移系数: 1.6, 操控横滚上限: 1.02, 撞击横滚系数: 0.45, 落地横滚系数: 2.6, 撞击翻覆速度: 6, 落地翻覆速度: 2.6, 冲击窗口秒: 1.2 }),
  出租车: Object.freeze({ 型号: '出租车' as const, 横向加速度上限: 9.2, 推头掉速: 2.5, 滑移系数: 1.7, 操控横滚上限: 1.02, 撞击横滚系数: 0.45, 落地横滚系数: 2.6, 撞击翻覆速度: 6, 落地翻覆速度: 2.6, 冲击窗口秒: 1.2 }),
  跑车: Object.freeze({ 型号: '跑车' as const, 横向加速度上限: 12.0, 推头掉速: 2.0, 滑移系数: 1.9, 操控横滚上限: 1.06, 撞击横滚系数: 0.42, 落地横滚系数: 2.4, 撞击翻覆速度: 7, 落地翻覆速度: 3.0, 冲击窗口秒: 1.2 }),
  巴士: Object.freeze({ 型号: '巴士' as const, 横向加速度上限: 6.2, 推头掉速: 1.4, 滑移系数: 1.1, 操控横滚上限: 0.96, 撞击横滚系数: 0.38, 落地横滚系数: 2.2, 撞击翻覆速度: 5, 落地翻覆速度: 2.2, 冲击窗口秒: 1.4 }),
  卡车: Object.freeze({ 型号: '卡车' as const, 横向加速度上限: 6.8, 推头掉速: 1.6, 滑移系数: 1.2, 操控横滚上限: 0.98, 撞击横滚系数: 0.40, 落地横滚系数: 2.3, 撞击翻覆速度: 5, 落地翻覆速度: 2.4, 冲击窗口秒: 1.4 })
});

export const 抓地默认: 抓地参数 = 抓地参数表.轿车;

export const 抓地型号清单: readonly 抓地型号[] = Object.freeze(['轿车', '出租车', '跑车', '巴士', '卡车'] as const);

export function 取抓地参数(型号?: string | null): 抓地参数 {
  if (!型号) return 抓地默认;
  const 命中 = (抓地参数表 as Readonly<Record<string, 抓地参数>>)[型号];
  return 命中 ?? 抓地默认;
}

export const 车型抓地映射: Readonly<Record<string, 抓地型号>> = Object.freeze({
  taxi: '出租车',
  sedan: '轿车',
  suv: '轿车',
  coupe: '跑车',
  race: '跑车',
  bus: '巴士',
  pickup: '卡车',
  van: '卡车',
  minivan: '卡车',
  boat: '轿车',
  helicopter: '轿车',
  plane: '轿车',
  bicycle: '轿车'
});

export function 车型抓地型号(车型: unknown): 抓地型号 {
  if (typeof 车型 !== 'string') return 抓地默认.型号;
  return 车型抓地映射[车型] ?? 抓地默认.型号;
}

export type 转向几何参数 = Readonly<{ 轴距: number; 过弯系数: number; 最大舵角: number }>;

export const 转向几何: 转向几何参数 = Object.freeze({ 轴距: 2.76, 过弯系数: 10.5, 最大舵角: 0.6 });

export function 满舵角(速度: number, 几何: 转向几何参数 = 转向几何): number {
  const 速 = Math.abs(有限数(速度, 0));
  const 转弯能力 = 几何.轴距 * 几何.过弯系数;
  return Math.atan(转弯能力 / Math.max(速 * 速, 转弯能力 / Math.tan(几何.最大舵角)));
}

export function 过弯需求(速度: number, 转向角: number, 几何: 转向几何参数 = 转向几何): number {
  const 速 = Math.abs(有限数(速度, 0));
  const 角 = Math.min(几何.最大舵角, Math.abs(有限数(转向角, 0)));
  return (速 * 速 * Math.tan(角)) / 几何.轴距;
}

export function 夹取抓地数值(键: 抓地数值键, 值: number): number {
  const 范围 = 抓地参数范围[键];
  return Math.max(范围.最小, Math.min(范围.最大, 有限数(值, 抓地默认[键])));
}

export function 夹取抓地参数(源: Partial<抓地参数> & { 型号?: 抓地型号 }): 抓地参数 {
  const 型号 = 源.型号 && 抓地参数表[源.型号] ? 源.型号 : 抓地默认.型号;
  const 基 = 抓地参数表[型号];
  const 取值 = (键: 抓地数值键): number => 夹取抓地数值(键, 有限数(源[键] ?? 基[键], 基[键]));
  return Object.freeze({
    型号,
    横向加速度上限: 取值('横向加速度上限'),
    推头掉速: 取值('推头掉速'),
    滑移系数: 取值('滑移系数'),
    操控横滚上限: 取值('操控横滚上限'),
    撞击横滚系数: 取值('撞击横滚系数'),
    落地横滚系数: 取值('落地横滚系数'),
    撞击翻覆速度: 取值('撞击翻覆速度'),
    落地翻覆速度: 取值('落地翻覆速度'),
    冲击窗口秒: 取值('冲击窗口秒')
  });
}

export type 车辆操作输入 = Readonly<{
  油门: number;
  刹车: number;
  转向: number;
  手刹: boolean;
  倒车: boolean;
}>;

export type 输入斜坡参数 = Readonly<{
  油门升起: number;
  油门释放: number;
  刹车升起: number;
  刹车释放: number;
  转向升起: number;
  转向回中: number;
}>;

export const 输入斜坡默认: 输入斜坡参数 = Object.freeze({
  油门升起: 3.6,
  油门释放: 6.5,
  刹车升起: 6,
  刹车释放: 9,
  转向升起: 4.2,
  转向回中: 9
});

export const 输入斜坡范围: Readonly<Record<keyof 输入斜坡参数, Readonly<{ 最小: number; 最大: number }>>> = Object.freeze({
  油门升起: Object.freeze({ 最小: 1, 最大: 20 }),
  油门释放: Object.freeze({ 最小: 1, 最大: 30 }),
  刹车升起: Object.freeze({ 最小: 1, 最大: 30 }),
  刹车释放: Object.freeze({ 最小: 1, 最大: 30 }),
  转向升起: Object.freeze({ 最小: 1, 最大: 30 }),
  转向回中: Object.freeze({ 最小: 1, 最大: 40 })
});

function 夹零一到一(值: number): number {
  return Math.max(0, Math.min(1, 有限数(值, 0)));
}

function 夹负一到一(值: number): number {
  return Math.max(-1, Math.min(1, 有限数(值, 0)));
}

function 斜坡逼近(当前: number, 目标: number, 升起: number, 释放: number, 间隔秒: number): number {
  const 差 = 目标 - 当前;
  if (差 === 0) return 目标;
  const 加力 = 目标 * 当前 < 0 || Math.abs(目标) < Math.abs(当前);
  const 速率 = Math.max(0, 有限数(加力 ? 释放 : 升起, 0));
  const 步 = 速率 * 间隔秒;
  if (Math.abs(差) <= 步) return 目标;
  return 当前 + Math.sign(差) * 步;
}

export function 塑造车辆输入(
  前: Partial<车辆操作输入> | null | undefined,
  目标: Partial<车辆操作输入> | null | undefined,
  间隔秒: number,
  参数: 输入斜坡参数 = 输入斜坡默认,
  输出?: { 油门: number; 刹车: number; 转向: number; 手刹: boolean; 倒车: boolean } | null
): 车辆操作输入 {
  const 表 = 目标 && typeof 目标 === 'object' ? 目标 : {};
  const 源 = 前 && typeof 前 === 'object' ? 前 : {};
  const 步 = Math.max(0, 有限数(Number(间隔秒), 0));
  const 油现 = 夹零一到一(Number(源.油门));
  const 刹现 = 夹零一到一(Number(源.刹车));
  const 转现 = 夹负一到一(Number(源.转向));
  const 油门 = 斜坡逼近(油现, 夹零一到一(Number(表.油门)), 参数.油门升起, 参数.油门释放, 步);
  const 刹车 = 斜坡逼近(刹现, 夹零一到一(Number(表.刹车)), 参数.刹车升起, 参数.刹车释放, 步);
  const 转向 = 斜坡逼近(转现, 夹负一到一(Number(表.转向)), 参数.转向升起, 参数.转向回中, 步);
  const 手刹 = 表.手刹 === true;
  const 倒车 = 表.倒车 === true;
  if (输出) {
    输出.油门 = 油门;
    输出.刹车 = 刹车;
    输出.转向 = 转向;
    输出.手刹 = 手刹;
    输出.倒车 = 倒车;
    return 输出 as 车辆操作输入;
  }
  return { 油门, 刹车, 转向, 手刹, 倒车 };
}

export type 过弯结算结果 = Readonly<{
  需求: number;
  上限: number;
  抓地: number;
  超出比例: number;
  掉速: number;
  横向滑移: number;
  打滑: boolean;
}>;

export function 结算过弯(横向加速度: number, 参数: 抓地参数 = 抓地默认): 过弯结算结果 {
  const 需求 = Math.abs(有限数(横向加速度, 0));
  const 上限 = Math.max(0, 有限数(参数.横向加速度上限, 抓地默认.横向加速度上限));
  const 超出比例 = 需求 > 上限 && 需求 > 0 ? Math.min(1, (需求 - 上限) / 需求) : 0;
  const 掉速率 = Math.max(0, 有限数(参数.推头掉速, 抓地默认.推头掉速));
  const 滑移系数 = Math.max(0, 有限数(参数.滑移系数, 抓地默认.滑移系数));
  return Object.freeze({
    需求,
    上限,
    抓地: Math.min(需求, 上限),
    超出比例,
    掉速: 超出比例 * 掉速率,
    横向滑移: 超出比例 * 滑移系数,
    打滑: 超出比例 > 0.02
  });
}

export function 侧向撞击横滚(冲击速度: number, 参数: 抓地参数 = 抓地默认): number {
  const 速度 = Math.max(0, 有限数(冲击速度, 0));
  const 阈值 = Math.max(0, 有限数(参数.撞击翻覆速度, 抓地默认.撞击翻覆速度));
  if (速度 < 阈值) return 0;
  return 速度 * Math.max(0, 有限数(参数.撞击横滚系数, 抓地默认.撞击横滚系数));
}

export function 落地横滚(竖直冲击: number, 参数: 抓地参数 = 抓地默认): number {
  const 冲击 = Math.abs(有限数(竖直冲击, 0));
  const 阈值 = Math.max(0, 有限数(参数.落地翻覆速度, 抓地默认.落地翻覆速度));
  if (冲击 < 阈值) return 0;
  return 冲击 * Math.max(0, 有限数(参数.落地横滚系数, 抓地默认.落地横滚系数));
}

export function 推进冲击余量(余量秒: number, 间隔秒: number): number {
  return Math.max(0, 有限数(余量秒, 0) - Math.max(0, 有限数(间隔秒, 0)));
}

export function 冲击可翻覆(余量秒: number): boolean {
  return 有限数(余量秒, 0) > 0;
}

export type 姿态角 = Readonly<{ 横滚: number; 俯仰: number; 横滚速度: number; 俯仰速度: number; 状态?: string }>;

export function 夹操控姿态(姿态: 姿态角, 冲击余量秒: number, 参数: 抓地参数 = 抓地默认): 姿态角 {
  if (冲击可翻覆(冲击余量秒) || 姿态.状态 === '翻覆') return 姿态;
  const 上限 = Math.max(0, 有限数(参数.操控横滚上限, 抓地默认.操控横滚上限));
  const 夹 = (角: number, 速: number): Readonly<{ 角: number; 速: number }> => {
    const 角值 = 有限数(角, 0);
    const 速值 = 有限数(速, 0);
    if (角值 > 上限) return { 角: 上限, 速: Math.min(0, 速值) };
    if (角值 < -上限) return { 角: -上限, 速: Math.max(0, 速值) };
    return { 角: 角值, 速: 速值 };
  };
  const 横 = 夹(姿态.横滚, 姿态.横滚速度);
  const 俯 = 夹(姿态.俯仰, 姿态.俯仰速度);
  if (横.角 === 姿态.横滚 && 俯.角 === 姿态.俯仰) return 姿态;
  return Object.freeze({ 横滚: 横.角, 俯仰: 俯.角, 横滚速度: 横.速, 俯仰速度: 俯.速 });
}

export type 枪口参数 = Readonly<{ 火光秒: number; 弹壳寿命: number; 弹壳初速: number; 抖动峰值: number; 抖动秒: number }>;

export const 开枪默认: 枪口参数 = Object.freeze({ 火光秒: 0.055, 弹壳寿命: 1.6, 弹壳初速: 3.4, 抖动峰值: 0.045, 抖动秒: 0.26 });

export const 受击抖动: 枪口参数 = Object.freeze({ 火光秒: 0.14, 弹壳寿命: 0, 弹壳初速: 0, 抖动峰值: 0.085, 抖动秒: 0.42 });
