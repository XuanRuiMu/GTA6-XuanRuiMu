export type 三维 = Readonly<{ x: number; y: number; z: number }>;
export type 镜头类型 = '推轨' | '摇臂' | '环绕' | '肩扛' | '俯拍' | '低角' | '手持晃动' | '变焦推' | '甩镜' | '过肩双人';
export type 切换方式 = '硬切' | '淡入淡出' | '白闪' | '黑场';
export type 缓动名 = '线性' | '缓入' | '缓出' | '缓入缓出';
export type 追车机位类型 = '侧向跟拍' | '车载' | '航拍';
export type 载具类别 = '轿车' | '摩托' | '卡车' | '船只' | '直升机';

export type 机位 = Readonly<{
  位置: 三维;
  注视: 三维;
  焦距: number;
  俯仰: number;
  晃动: number;
}>;

export type 镜头参数 = Readonly<{
  焦距: number;
  焦距范围: readonly [number, number];
  距离: number;
  距离范围: readonly [number, number];
  高度: number;
  高度范围: readonly [number, number];
  俯仰: number;
  俯仰范围: readonly [number, number];
  缓动: 缓动名;
  时长: number;
  时长范围: readonly [number, number];
  晃动: number;
  晃动上限: number;
}>;

function 参数(值: 镜头参数): 镜头参数 {
  return Object.freeze(值);
}

export const 镜头类型表: readonly 镜头类型[] = Object.freeze([
  '推轨', '摇臂', '环绕', '肩扛', '俯拍', '低角', '手持晃动', '变焦推', '甩镜', '过肩双人'
] as const);

const 镜头参数原始: Record<镜头类型, 镜头参数> = {
  推轨: 参数({ 焦距: 40, 焦距范围: [24, 55], 距离: 7, 距离范围: [4, 12], 高度: 1.6, 高度范围: [1.2, 2.4], 俯仰: -0.06, 俯仰范围: [-0.2, 0.05], 缓动: '缓入缓出', 时长: 4, 时长范围: [2.5, 7], 晃动: 0.02, 晃动上限: 0.08 }),
  摇臂: 参数({ 焦距: 45, 焦距范围: [30, 60], 距离: 12, 距离范围: [8, 20], 高度: 6, 高度范围: [3, 12], 俯仰: -0.35, 俯仰范围: [-0.7, -0.1], 缓动: '缓入缓出', 时长: 6, 时长范围: [4, 9], 晃动: 0, 晃动上限: 0.05 }),
  环绕: 参数({ 焦距: 50, 焦距范围: [35, 65], 距离: 6, 距离范围: [4, 10], 高度: 1.9, 高度范围: [1.4, 2.8], 俯仰: -0.08, 俯仰范围: [-0.25, 0.05], 缓动: '缓入缓出', 时长: 5, 时长范围: [3, 8], 晃动: 0, 晃动上限: 0.05 }),
  肩扛: 参数({ 焦距: 35, 焦距范围: [28, 50], 距离: 3, 距离范围: [2, 4], 高度: 1.65, 高度范围: [1.5, 1.85], 俯仰: -0.02, 俯仰范围: [-0.1, 0.06], 缓动: '缓出', 时长: 3, 时长范围: [1.5, 5], 晃动: 0.18, 晃动上限: 0.3 }),
  俯拍: 参数({ 焦距: 30, 焦距范围: [20, 45], 距离: 18, 距离范围: [10, 30], 高度: 22, 高度范围: [14, 35], 俯仰: -0.9, 俯仰范围: [-1.2, -0.6], 缓动: '缓入', 时长: 5, 时长范围: [3, 8], 晃动: 0.02, 晃动上限: 0.06 }),
  低角: 参数({ 焦距: 24, 焦距范围: [18, 35], 距离: 2.6, 距离范围: [1.8, 4], 高度: 0.55, 高度范围: [0.3, 0.9], 俯仰: 0.16, 俯仰范围: [0.08, 0.3], 缓动: '缓出', 时长: 3.5, 时长范围: [2, 6], 晃动: 0.03, 晃动上限: 0.1 }),
  手持晃动: 参数({ 焦距: 38, 焦距范围: [30, 55], 距离: 2.8, 距离范围: [2, 4], 高度: 1.7, 高度范围: [1.5, 2], 俯仰: -0.03, 俯仰范围: [-0.12, 0.06], 缓动: '线性', 时长: 4, 时长范围: [2, 7], 晃动: 0.26, 晃动上限: 0.4 }),
  变焦推: 参数({ 焦距: 70, 焦距范围: [35, 135], 距离: 8, 距离范围: [5, 14], 高度: 2, 高度范围: [1.4, 3], 俯仰: -0.05, 俯仰范围: [-0.18, 0.05], 缓动: '缓入', 时长: 3, 时长范围: [1.5, 5], 晃动: 0, 晃动上限: 0.04 }),
  甩镜: 参数({ 焦距: 42, 焦距范围: [28, 70], 距离: 5, 距离范围: [3, 9], 高度: 1.8, 高度范围: [1.2, 2.6], 俯仰: -0.02, 俯仰范围: [-0.15, 0.08], 缓动: '缓入缓出', 时长: 0.9, 时长范围: [0.5, 1.6], 晃动: 0.04, 晃动上限: 0.12 }),
  过肩双人: 参数({ 焦距: 50, 焦距范围: [40, 85], 距离: 1.4, 距离范围: [0.9, 2.2], 高度: 1.55, 高度范围: [1.4, 1.75], 俯仰: -0.04, 俯仰范围: [-0.12, 0.04], 缓动: '缓入缓出', 时长: 2.4, 时长范围: [1.2, 4.5], 晃动: 0.01, 晃动上限: 0.05 }),
};

export const 镜头参数表: Readonly<Record<镜头类型, 镜头参数>> = Object.freeze(镜头参数原始);

export const 切换规则表: Readonly<Record<切换方式, Readonly<{ 时长秒: number; 遮罩: string; 遮罩峰值: number }>>> = Object.freeze({
  硬切: Object.freeze({ 时长秒: 0, 遮罩: '无', 遮罩峰值: 0 }),
  淡入淡出: Object.freeze({ 时长秒: 0.6, 遮罩: '黑', 遮罩峰值: 0.85 }),
  白闪: Object.freeze({ 时长秒: 0.22, 遮罩: '白', 遮罩峰值: 1 }),
  黑场: Object.freeze({ 时长秒: 0.8, 遮罩: '黑', 遮罩峰值: 1 })
});

export const 切换方式表: readonly 切换方式[] = Object.freeze(['硬切', '淡入淡出', '白闪', '黑场'] as const);

export const 轴线参数 = Object.freeze({
  肩位偏移: 0.62,
  机位退距: 1.15,
  视线匹配最小角: 0.17,
  视线匹配最大角: 0.92,
  头部高度比: 0.92
});

export const 追车参数表: Readonly<Record<追车机位类型, Readonly<{
  高度: number;
  高度随速: number;
  最高高度: number;
  侧向: number;
  前瞻: number;
  焦距: number;
  巡航速度: number;
}>>> = Object.freeze({
  侧向跟拍: Object.freeze({ 高度: 1.8, 高度随速: 1.6, 最高高度: 5.4, 侧向: 6.5, 前瞻: 2.2, 焦距: 38, 巡航速度: 18 }),
  车载: Object.freeze({ 高度: 1.15, 高度随速: 0.35, 最高高度: 1.9, 侧向: 0.55, 前瞻: 3.4, 焦距: 32, 巡航速度: 22 }),
  航拍: Object.freeze({ 高度: 9, 高度随速: 22, 最高高度: 46, 侧向: 4.5, 前瞻: 12, 焦距: 30, 巡航速度: 26 })
});

export const 追车触发 = Object.freeze({
  航拍最低速度: 26,
  侧向最低速度: 12,
  直升机最低高度: 18,
  摩托侧向加权: 1.15
});

export const 避让参数 = Object.freeze({
  抬高: 2.4,
  侧移: 1.9,
  逼近: 0.72,
  最低净空: 0.8,
  遮挡比例阈值: 0.6
});

export const 过场参数 = Object.freeze({
  接管平滑秒: 0.45,
  单帧上限秒: 0.05,
  时间缩放最小: 0.1,
  时间缩放最大: 2,
  跳变阈值: 0.6,
  打断速度: 1.5,
  打断宽限秒: 2
});

export const 种子尺度 = 9973;
export const 手持频率 = 2.6;
export const 默认帧率 = 60;

function 夹取(值: number, 最小: number, 最大: number): number {
  const 数 = Number.isFinite(值) ? 值 : 最小;
  return Math.min(最大, Math.max(最小, 数));
}

function 有限值(值: number, 回退 = 0): number {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 回退;
}

export function 缓动(名: 缓动名, 进度: number): number {
  const t = 夹取(进度, 0, 1);
  if (名 === '线性') return t;
  if (名 === '缓入') return t * t;
  if (名 === '缓出') return 1 - (1 - t) * (1 - t);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function 切换时长(方式: 切换方式): number {
  const 规则 = 切换规则表[方式] ?? 切换规则表.硬切;
  return 规则.时长秒;
}

export function 切换遮罩(方式: 切换方式, 进度: number): number {
  const 规则 = 切换规则表[方式] ?? 切换规则表.硬切;
  const t = 夹取(进度, 0, 1);
  if (方式 === '硬切' || t <= 0 || t >= 1) return 0;
  if (方式 === '黑场') return 规则.遮罩峰值;
  return 规则.遮罩峰值 * Math.sin(Math.PI * t);
}

export function 镜头参数合法性(类型: 镜头类型): string[] {
  const 参数 = 镜头参数表[类型];
  if (!参数) return ['未知镜头类型'];
  const 问题: string[] = [];
  const 检范围 = (名: string, 值: number, 范围: readonly [number, number]) => {
    if (!Number.isFinite(值) || 值 < 范围[0] || 值 > 范围[1]) 问题.push(`${名}越界`);
  };
  检范围('焦距', 参数.焦距, 参数.焦距范围);
  检范围('距离', 参数.距离, 参数.距离范围);
  检范围('高度', 参数.高度, 参数.高度范围);
  检范围('俯仰', 参数.俯仰, 参数.俯仰范围);
  检范围('时长', 参数.时长, 参数.时长范围);
  if (参数.焦距范围[0] > 参数.焦距范围[1]) 问题.push('焦距范围倒置');
  if (参数.距离范围[0] > 参数.距离范围[1]) 问题.push('距离范围倒置');
  if (参数.时长范围[0] > 参数.时长范围[1]) 问题.push('时长范围倒置');
  if (参数.晃动 < 0 || 参数.晃动 > 参数.晃动上限) 问题.push('晃动越界');
  return 问题;
}

export function 种子随机(种子: number, 序号: number): number {
  let 值 = (Math.trunc(种子) * 种子尺度 + Math.trunc(序号) * 2654435761) >>> 0;
  值 ^= 值 << 13;
  值 >>>= 0;
  值 ^= 值 >> 17;
  值 ^= 值 << 5;
  值 >>>= 0;
  return (值 / 4294967296) * 2 - 1;
}

function 单位(向量: 三维): 三维 {
  const 长 = Math.hypot(向量.x, 向量.z) || 1;
  return { x: 向量.x / 长, y: 向量.y, z: 向量.z / 长 };
}

function 朝向向量(朝向: number): 三维 {
  return { x: Math.sin(朝向), y: 0, z: Math.cos(朝向) };
}

function 右向量(朝向: number): 三维 {
  return { x: Math.cos(朝向), y: 0, z: -Math.sin(朝向) };
}

function 偏移(基点: 三维, 前: number, 右: number, 上: number, 朝向: number): 三维 {
  const 前向 = 朝向向量(朝向);
  const 右向 = 右向量(朝向);
  return {
    x: 基点.x + 前向.x * 前 + 右向.x * 右,
    y: 基点.y + 上,
    z: 基点.z + 前向.z * 前 + 右向.z * 右
  };
}

function 俯仰角(位置: 三维, 注视: 三维): number {
  const 水平 = Math.hypot(注视.x - 位置.x, 注视.z - 位置.z) || 0.001;
  return Math.atan2(注视.y - 位置.y, 水平);
}

function 机位(位置: 三维, 注视: 三维, 焦距: number, 晃动: number): 机位 {
  return Object.freeze({ 位置: Object.freeze({ ...位置 }), 注视: Object.freeze({ ...注视 }), 焦距, 俯仰: 俯仰角(位置, 注视), 晃动 });
}

export type 镜头描述 = Readonly<{
  类型: 镜头类型;
  主体: 三维;
  朝向: number;
  种子: number;
  时长?: number;
  第二主体?: 三维;
  距离倍率?: number;
  高度倍率?: number;
}>;

export function 正反打机位(甲: 三维, 乙: 三维, 选项: { 距离?: number; 高度?: number; 焦距?: number; 肩位?: number } = {}): Readonly<{ 甲机位: 机位; 乙机位: 机位; 轴向: 三维; 同侧: boolean }> {
  const 参数 = 镜头参数表.过肩双人;
  const 距离 = 夹取(选项.距离 ?? 参数.距离, 参数.距离范围[0], 参数.距离范围[1]);
  const 高度 = 夹取(选项.高度 ?? 参数.高度, 参数.高度范围[0], 参数.高度范围[1]);
  const 焦距 = 夹取(选项.焦距 ?? 参数.焦距, 参数.焦距范围[0], 参数.焦距范围[1]);
  const 肩位 = 夹取(选项.肩位 ?? 轴线参数.肩位偏移, 0, 3);
  const 轴向 = 单位({ x: 乙.x - 甲.x, y: 0, z: 乙.z - 甲.z });
  const 法向 = { x: -轴向.z, y: 0, z: 轴向.x };
  const 甲位置 = { x: 甲.x - 轴向.x * 距离 + 法向.x * 肩位, y: 甲.y + 高度, z: 甲.z - 轴向.z * 距离 + 法向.z * 肩位 };
  const 乙位置 = { x: 乙.x + 轴向.x * 距离 + 法向.x * 肩位, y: 乙.y + 高度, z: 乙.z + 轴向.z * 距离 + 法向.z * 肩位 };
  const 甲注视 = { x: 乙.x, y: 乙.y + 高度 * 轴线参数.头部高度比, z: 乙.z };
  const 乙注视 = { x: 甲.x, y: 甲.y + 高度 * 轴线参数.头部高度比, z: 甲.z };
  const 同侧 = 轴侧(甲位置, 甲, 轴向) === 轴侧(乙位置, 甲, 轴向);
  return Object.freeze({
    甲机位: 机位(甲位置, 甲注视, 焦距, 0.01),
    乙机位: 机位(乙位置, 乙注视, 焦距, 0.01),
    轴向: Object.freeze(轴向),
    同侧
  });
}

export function 轴侧(点: 三维, 轴上点: 三维, 轴向: 三维): number {
  const 叉 = 轴向.x * (点.z - 轴上点.z) - 轴向.z * (点.x - 轴上点.x);
  return Math.abs(叉) < 1e-6 ? 0 : Math.sign(叉);
}

export function 视线匹配(机位点: 机位, 说话人: 三维, 听者: 三维): boolean {
  const 到说话人 = 单位({ x: 说话人.x - 机位点.位置.x, y: 0, z: 说话人.z - 机位点.位置.z });
  const 对话轴 = 单位({ x: 听者.x - 说话人.x, y: 0, z: 听者.z - 说话人.z });
  const 点积 = 夹取(到说话人.x * 对话轴.x + 到说话人.z * 对话轴.z, -1, 1);
  const 夹角 = Math.acos(点积);
  return 夹角 >= 轴线参数.视线匹配最小角 && 夹角 <= 轴线参数.视线匹配最大角;
}

export function 追车机位参数(类型: 追车机位类型, 速度: number, 类别: 载具类别 = '轿车'): Readonly<{ 高度: number; 侧向: number; 前瞻: number; 焦距: number }> {
  const 参数 = 追车参数表[类型];
  const 速度数 = Math.max(0, Number.isFinite(速度) ? 速度 : 0);
  const 比例 = 夹取(速度数 / 参数.巡航速度, 0, 1.6);
  const 高度 = 夹取(参数.高度 + 参数.高度随速 * 比例, 参数.高度, 参数.最高高度);
  const 侧向 = 参数.侧向 * (类别 === '摩托' ? 追车触发.摩托侧向加权 : 1);
  return Object.freeze({ 高度, 侧向, 前瞻: 参数.前瞻 * (1 + 比例 * 0.35), 焦距: 参数.焦距 });
}

export function 选择追车机位(速度: number, 类别: 载具类别 = '轿车', 高度: number = 0): 追车机位类型 {
  const 速度数 = Math.max(0, Number.isFinite(速度) ? 速度 : 0);
  if (类别 === '直升机' && 高度 >= 追车触发.直升机最低高度) return '航拍';
  if (速度数 >= 追车触发.航拍最低速度) return '航拍';
  if (速度数 >= 追车触发.侧向最低速度) return '侧向跟拍';
  return '车载';
}

export function 追车机位(类型: 追车机位类型, 车辆: 三维, 朝向: number, 速度: number, 类别: 载具类别 = '轿车'): 机位 {
  const 参数 = 追车机位参数(类型, 速度, 类别);
  const 侧 = 类型 === '车载' ? 参数.侧向 : 参数.侧向;
  const 位置 = 类型 === '航拍'
    ? 偏移(车辆, -参数.侧向, 参数.侧向 * 0.35, 参数.高度, 朝向)
    : 偏移(车辆, -参数.前瞻, 侧, 参数.高度, 朝向);
  const 注视 = 偏移(车辆, 参数.前瞻 * 0.6, 0, 0.9, 朝向);
  return 机位(位置, 注视, 参数.焦距, 类型 === '车载' ? 0.05 : 0.01);
}

function 手持抖动(种子: number, 帧: number, 幅度: number): 三维 {
  const 甲 = 种子随机(种子, 帧) * 幅度;
  const 乙 = 种子随机(种子 ^ 0x9e3779b9, 帧 + 1) * 幅度;
  const 丙 = 种子随机(种子 ^ 0x85ebca6b, 帧 + 2) * 幅度 * 0.5;
  return { x: 甲, y: 乙, z: 丙 };
}

export function 采样机位(描述: 镜头描述, 进度: number, 帧序号?: number): 机位 {
  const 参数 = 镜头参数表[描述.类型] ?? 镜头参数表.推轨;
  const 缓 = 缓动(参数.缓动, 进度);
  const 距离 = 夹取(参数.距离 * (描述.距离倍率 ?? 1), 参数.距离范围[0], 参数.距离范围[1]);
  const 高度 = 夹取(参数.高度 * (描述.高度倍率 ?? 1), 参数.高度范围[0], 参数.高度范围[1]);
  const 朝向 = Number.isFinite(描述.朝向) ? 描述.朝向 : 0;
  const 主体 = 描述.主体;
  const 头部 = { x: 主体.x, y: 主体.y + 高度 * 轴线参数.头部高度比, z: 主体.z };
  const 帧 = 帧序号 ?? Math.round(进度 * (描述.时长 ?? 参数.时长) * 默认帧率);

  if (描述.类型 === '推轨') {
    const 当前距离 = 距离 * (1.25 - 0.45 * 缓);
    const 位置 = 偏移(主体, -当前距离, 0.9 - 0.7 * 缓, 高度 * (1.12 - 0.12 * 缓), 朝向);
    return 机位(位置, 头部, 参数.焦距, 参数.晃动);
  }
  if (描述.类型 === '摇臂') {
    const 当前高度 = 参数.高度范围[0] + (高度 - 参数.高度范围[0]) * 缓;
    const 当前距离 = 距离 * (0.45 + 0.55 * 缓);
    const 位置 = 偏移(主体, -当前距离, 0.6, 当前高度, 朝向);
    return 机位(位置, 头部, 参数.焦距, 参数.晃动);
  }
  if (描述.类型 === '环绕') {
    const 角 = 朝向 + (-0.75 + 1.5 * 缓);
    const 位置 = { x: 主体.x - Math.sin(角) * 距离, y: 主体.y + 高度, z: 主体.z - Math.cos(角) * 距离 };
    return 机位(位置, 头部, 参数.焦距, 参数.晃动);
  }
  if (描述.类型 === '肩扛') {
    const 位置 = 偏移(主体, -距离, 0.55, 高度, 朝向);
    return 机位(位置, 头部, 参数.焦距, 参数.晃动);
  }
  if (描述.类型 === '俯拍') {
    const 当前高度 = 高度 * (1.15 - 0.15 * 缓);
    const 位置 = 偏移(主体, -距离 * 0.35, 0, 当前高度, 朝向);
    return 机位(位置, 头部, 参数.焦距, 参数.晃动);
  }
  if (描述.类型 === '低角') {
    const 位置 = 偏移(主体, -距离, 0.5, 高度, 朝向);
    const 注视 = { x: 主体.x, y: 主体.y + 1.45, z: 主体.z };
    return 机位(位置, 注视, 参数.焦距, 参数.晃动);
  }
  if (描述.类型 === '手持晃动') {
    const 抖 = 手持抖动(描述.种子, 帧, 参数.晃动);
    const 位置 = 偏移(主体, -距离, 0.55, 高度, 朝向);
    return 机位({ x: 位置.x + 抖.x, y: 位置.y + 抖.y, z: 位置.z + 抖.z }, 头部, 参数.焦距, 参数.晃动);
  }
  if (描述.类型 === '变焦推') {
    const 位置 = 偏移(主体, -距离, 0, 高度, 朝向);
    const 焦距 = 参数.焦距范围[0] + (参数.焦距 - 参数.焦距范围[0]) * 缓;
    return 机位(位置, 头部, 焦距, 参数.晃动);
  }
  if (描述.类型 === '甩镜') {
    const 甩角 = 朝向 + 1.65 * (1 - 缓);
    const 位置 = 偏移(主体, -距离, 0, 高度, 甩角);
    return 机位(位置, 头部, 参数.焦距, 参数.晃动);
  }
  const 乙 = 描述.第二主体 ?? 偏移(主体, 1.6, 0.35, 0, 朝向);
  const 双人 = 正反打机位(主体, 乙, { 距离: 参数.距离, 高度: 参数.高度, 焦距: 参数.焦距 });
  return 进度 < 0.5 ? 双人.甲机位 : 双人.乙机位;
}

export function 采样序列(描述: 镜头描述, 帧数: number, 帧间隔: number = 1 / 默认帧率): readonly 机位[] {
  const 总数 = Math.max(1, Math.floor(帧数));
  const 时长 = 描述.时长 ?? 镜头参数表[描述.类型].时长;
  const 结果: 机位[] = [];
  for (let 帧 = 0; 帧 < 总数; 帧 += 1) {
    const 进度 = 时长 > 0 ? Math.min(1, (帧 * 帧间隔) / 时长) : 1;
    结果.push(采样机位(描述, 进度, 帧));
  }
  return 结果;
}

export type 射线遮挡检测 = (起点: 三维, 终点: 三维) => boolean;

export function 生成避让备选(原始: 机位, 观察点: 三维): readonly 机位[] {
  const 抬 = 避让参数.抬高;
  const 侧 = 避让参数.侧移;
  const 方向 = 单位({ x: 原始.位置.x - 观察点.x, y: 0, z: 原始.位置.z - 观察点.z });
  const 侧向 = { x: -方向.z, y: 0, z: 方向.x };
  const 抬高 = { x: 原始.位置.x, y: 原始.位置.y + 抬, z: 原始.位置.z };
  const 侧移 = { x: 原始.位置.x + 侧向.x * 侧, y: 原始.位置.y + 抬 * 0.4, z: 原始.位置.z + 侧向.z * 侧 };
  const 逼近 = {
    x: 观察点.x + (原始.位置.x - 观察点.x) * 避让参数.逼近,
    y: 观察点.y + (原始.位置.y - 观察点.y) * 避让参数.逼近 + 避让参数.最低净空,
    z: 观察点.z + (原始.位置.z - 观察点.z) * 避让参数.逼近
  };
  return Object.freeze([
    原始,
    机位(抬高, 原始.注视, 原始.焦距, 原始.晃动),
    机位(侧移, 原始.注视, 原始.焦距, 原始.晃动),
    机位(逼近, 原始.注视, 原始.焦距, 原始.晃动)
  ]);
}

export function 选择可用机位(候选: readonly 机位[], 观察点: 三维, 射线: 射线遮挡检测): Readonly<{ 机位: 机位; 索引: number; 命中: boolean }> {
  const 列表 = 候选.length > 0 ? 候选 : 生成避让备选(机位(观察点, 观察点, 镜头参数表.推轨.焦距, 0), 观察点);
  for (let 索引 = 0; 索引 < 列表.length; 索引 += 1) {
    const 项 = 列表[索引];
    if (!射线(观察点, 项.位置)) return Object.freeze({ 机位: 项, 索引, 命中: false });
  }
  return Object.freeze({ 机位: 列表[列表.length - 1], 索引: 列表.length - 1, 命中: true });
}

export const 步行平稳阈值 = Object.freeze({
  绝对上限: 0.004,
  基线倍数: 1.15,
  固定步长上限: 1e-4,
  相对倍数: 1
});

export function 抖动地板(_帧间隔中位秒: number, 帧间隔差均方根秒: number, 速度: number): number {
  const 差 = Math.max(0, 有限值(帧间隔差均方根秒));
  return Math.max(0, Math.abs(有限值(速度))) * 差;
}

export type 步行平稳口径结果 = Readonly<{ 口径: string; 实测: number; 上限: number; 通过: boolean }>;

export function 固定步长判据(均方根: number): 步行平稳口径结果 {
  const 实测 = Number.isFinite(均方根) ? Math.max(0, 均方根) : Infinity;
  const 上限 = 步行平稳阈值.固定步长上限;
  return Object.freeze({ 口径: '绝对口径·60Hz 定步长', 实测, 上限, 通过: 实测 <= 上限 });
}

export function 相对口径判据(均方根: number, 基线: number): 步行平稳口径结果 {
  const 实测 = Number.isFinite(均方根) ? Math.max(0, 均方根) : Infinity;
  const 基 = Number.isFinite(基线) && 基线 > 0 ? 基线 : 0;
  const 上限 = 基 * 步行平稳阈值.相对倍数;
  return Object.freeze({
    口径: '相对口径·真机 rAF',
    实测,
    上限,
    通过: 基 > 0 && 实测 <= 上限
  });
}

export function 步行平稳双口径判定(
  固定步长均方根: number,
  真机均方根: number,
  基线: number
): Readonly<{ 通过: boolean; 固定步长: 步行平稳口径结果; 相对: 步行平稳口径结果 }> {
  const 固定步长 = 固定步长判据(固定步长均方根);
  const 相对 = 相对口径判据(真机均方根, 基线);
  return Object.freeze({ 通过: 固定步长.通过 && 相对.通过, 固定步长, 相对 });
}

export function 相机二阶差分(采样: readonly 三维[]): readonly 三维[] {
  const 点数 = 采样 ? 采样.length : 0;
  if (点数 < 3) return Object.freeze([]);
  const 结果: 三维[] = [];
  for (let 序 = 1; 序 < 点数 - 1; 序 += 1) {
    const 前 = 采样[序 - 1];
    const 今 = 采样[序];
    const 后 = 采样[序 + 1];
    结果.push(Object.freeze({
      x: 有限值(后.x) - 2 * 有限值(今.x) + 有限值(前.x),
      y: 有限值(后.y) - 2 * 有限值(今.y) + 有限值(前.y),
      z: 有限值(后.z) - 2 * 有限值(今.z) + 有限值(前.z)
    }));
  }
  return Object.freeze(结果);
}

export function 相机晃动均方根(采样: readonly 三维[]): number {
  const 差分 = 相机二阶差分(采样);
  if (!差分.length) return 0;
  let 平方和 = 0;
  for (const 点 of 差分) 平方和 += 点.x * 点.x + 点.y * 点.y + 点.z * 点.z;
  return Math.sqrt(平方和 / 差分.length);
}

export function 步行平稳判据(均方根: number, 基线: number): Readonly<{ 上限: number; 通过: boolean; 基线倍数: number }> {
  const 实测 = Number.isFinite(均方根) ? Math.max(0, 均方根) : Infinity;
  const 基 = Number.isFinite(基线) && 基线 > 0 ? 基线 : 0;
  const 上限 = 基 > 0
    ? Math.min(步行平稳阈值.绝对上限, 步行平稳阈值.基线倍数 * 基)
    : 步行平稳阈值.绝对上限;
  return Object.freeze({ 上限, 通过: 实测 <= 上限, 基线倍数: 步行平稳阈值.基线倍数 });
}
