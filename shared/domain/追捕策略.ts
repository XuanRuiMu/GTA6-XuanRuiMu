import { 通缉梯队, type 警察行为状态 } from './通缉领域.js';
export type 平面点 = { x: number; z: number };

export type 追捕单位类型 = '巡警车' | '快速响应' | 'SUV' | '直升机' | '路障队';
export const 追捕单位类型表: readonly 追捕单位类型[] = Object.freeze(['巡警车', '快速响应', 'SUV', '直升机', '路障队']);
export type 追捕单位 = { 类型: 追捕单位类型; 数量: number };

export const 编成公式 = Object.freeze({
  快速响应起始星级: 2,
  快速响应每星: 1,
  SUV起始星级: 3,
  SUV每星: 1,
  最高星级: 6
});

export const PIT参数 = Object.freeze({
  最低星级: 2,
  目标最低速度: 4,
  速度差最小: 2.5,
  速度差最大: 14,
  距离最小米: 2.5,
  距离最大米: 8,
  角度窗口: 0.6,
  成功率基数: 0.35,
  速度差增益: 0.035,
  星级增益: 0.06,
  角对齐增益: 0.3,
  成功率下限: 0.05,
  成功率上限: 0.95
});

export const 搜索参数 = Object.freeze({
  扩散最小比例: 0.15,
  扩散每秒比例: 0.06,
  扇形弧度: Math.PI * 0.75,
  放弃距离倍数: 1.8,
  放弃超时秒: 45,
  采样上限: 64
});

export const 路障参数 = Object.freeze({
  前方距离米: 35,
  横向偏移表: Object.freeze([-4.2, -2.1, 0, 2.1, 4.2])
});

export const 投降参数 = Object.freeze({
  血量阈值: 0.35,
  包围数需求: 3,
  无械包围数需求: 2,
  最高星级: 4
});

export const 掩体参数 = Object.freeze({
  距离权重: 0.08,
  暴露权重: 2.4,
  低血量阈值: 0.4,
  低血量距离权重: 0.2
});

export const 误伤参数 = Object.freeze({
  每次声望损失: 12,
  停火递增秒: 4,
  停火上限秒: 20
});

export const 直升机参数 = Object.freeze({
  探照灯距离米: 160,
  照度基数: 0.35,
  夜间照度增益: 0.65,
  夜间启用阈值: 0.5
});

const clamp = (值: number, 低: number, 高: number): number => Math.max(低, Math.min(高, 值));
const 有限 = (值: number, 兜底 = 0): number => (Number.isFinite(值) ? 值 : 兜底);
const 星级夹持 = (星级: number): number => clamp(Math.floor(有限(星级)), 0, 编成公式.最高星级);

export function 追捕编成(星级: number): readonly 追捕单位[] {
  const 级 = 星级夹持(星级);
  const 梯队 = 通缉梯队(级);
  const 快速响应 = Math.max(0, 级 - 编成公式.快速响应起始星级 + 1) * 编成公式.快速响应每星;
  const suv = Math.max(0, 级 - 编成公式.SUV起始星级 + 1) * 编成公式.SUV每星;
  return [
    { 类型: '巡警车', 数量: 梯队.单位.巡逻车 },
    { 类型: '快速响应', 数量: 快速响应 },
    { 类型: 'SUV', 数量: suv },
    { 类型: '直升机', 数量: 梯队.单位.直升机 },
    { 类型: '路障队', 数量: 梯队.单位.路障 }
  ];
}

export type PIT条件 = { 自身速度: number; 目标速度: number; 相对角度: number; 距离米: number; 星级: number };
export type PIT判定原因 = '可用' | '星级不足' | '速度窗口' | '距离窗口' | '角度窗口';
export type PIT判定 = { 可触发: boolean; 成功概率: number; 原因: PIT判定原因 };

export function 判定PIT(条件: PIT条件): PIT判定 {
  const 星级 = 星级夹持(条件.星级);
  const 自身 = Math.max(0, 有限(条件.自身速度));
  const 目标 = Math.max(0, 有限(条件.目标速度));
  const 距离 = Math.max(0, 有限(条件.距离米));
  let 角度 = Math.abs(有限(条件.相对角度));
  while (角度 > Math.PI) 角度 = Math.abs(角度 - Math.PI * 2);
  if (星级 < PIT参数.最低星级) return { 可触发: false, 成功概率: 0, 原因: '星级不足' };
  if (目标 < PIT参数.目标最低速度) return { 可触发: false, 成功概率: 0, 原因: '速度窗口' };
  const 速度差 = 自身 - 目标;
  if (速度差 < PIT参数.速度差最小 || 速度差 > PIT参数.速度差最大) return { 可触发: false, 成功概率: 0, 原因: '速度窗口' };
  if (距离 < PIT参数.距离最小米 || 距离 > PIT参数.距离最大米) return { 可触发: false, 成功概率: 0, 原因: '距离窗口' };
  if (角度 > PIT参数.角度窗口) return { 可触发: false, 成功概率: 0, 原因: '角度窗口' };
  const 对齐 = 1 - 角度 / PIT参数.角度窗口;
  const 概率 = clamp(
    PIT参数.成功率基数 + 速度差 * PIT参数.速度差增益 + 星级 * PIT参数.星级增益 + 对齐 * PIT参数.角对齐增益,
    PIT参数.成功率下限,
    PIT参数.成功率上限
  );
  return { 可触发: true, 成功概率: 概率, 原因: '可用' };
}

export function 最后目击扩散半径(经过秒: number, 星级: number): number {
  const 梯队 = 通缉梯队(星级夹持(星级));
  const 半径上限 = Math.max(0, 梯队.热区半径米);
  const 最小 = 半径上限 * 搜索参数.扩散最小比例;
  const 扩张 = Math.max(0, 有限(经过秒)) * 半径上限 * 搜索参数.扩散每秒比例;
  return Math.min(半径上限, 最小 + 扩张);
}

export type 追捕状态输入 = { 视线: boolean; 距离米: number; 视距米: number; 最后目击经过秒: number; 搜索秒: number };

export function 追捕状态判定(输入: 追捕状态输入): 警察行为状态 {
  const 距离 = Math.max(0, 有限(输入.距离米, Infinity));
  const 视距 = Math.max(0, 有限(输入.视距米));
  if (输入.视线 === true && 距离 <= 视距) return '追逐';
  if (有限(输入.最后目击经过秒) >= Math.max(0, 有限(输入.搜索秒))) return '放弃';
  return '搜索';
}

export type 放弃输入 = { 距离米: number; 追逐秒: number; 星级: number; 有视线: boolean; 目标被包围: boolean };

export function 应放弃(输入: 放弃输入): boolean {
  if (输入.有视线 === true) return false;
  const 梯队 = 通缉梯队(星级夹持(输入.星级));
  const 距离 = Math.max(0, 有限(输入.距离米, Infinity));
  const 追逐 = Math.max(0, 有限(输入.追逐秒));
  if (输入.目标被包围 === true && 追逐 >= 梯队.搜索秒) return true;
  if (距离 > 梯队.视距米 * 搜索参数.放弃距离倍数 && 追逐 >= 梯队.搜索秒) return true;
  return 追逐 >= 搜索参数.放弃超时秒;
}

export function 路障位置(
  目标: 平面点,
  朝向弧度: number,
  距离米: number,
  横向偏移表: readonly number[],
  在陆地: (x: number, z: number) => boolean
): 平面点 | null {
  const 距离 = Math.max(0, 有限(距离米, 路障参数.前方距离米));
  const 朝向 = 有限(朝向弧度);
  const 前x = Math.sin(朝向);
  const 前z = Math.cos(朝向);
  const 右x = Math.cos(朝向);
  const 右z = -Math.sin(朝向);
  for (const 偏移 of 横向偏移表) {
    const x = 目标.x + 前x * 距离 + 右x * 有限(偏移);
    const z = 目标.z + 前z * 距离 + 右z * 有限(偏移);
    if (在陆地(x, z)) return { x, z };
  }
  return null;
}

export function 搜索扇形采样(最后目击点: 平面点, 朝向弧度: number, 扩散半径: number, 数量: number): 平面点[] {
  const 个数 = clamp(Math.floor(有限(数量, 1)), 1, 搜索参数.采样上限);
  const 半径 = Math.max(0, 有限(扩散半径));
  const 朝向 = 有限(朝向弧度);
  const 结果: 平面点[] = [];
  for (let 号 = 0; 号 < 个数; 号++) {
    const 比例 = (号 + 0.5) / 个数;
    const 角 = 朝向 + (比例 - 0.5) * 搜索参数.扇形弧度;
    const 距离 = 半径 * 比例;
    结果.push({ x: 最后目击点.x + Math.sin(角) * 距离, z: 最后目击点.z + Math.cos(角) * 距离 });
  }
  return 结果;
}

export function 包夹点位(目标: 平面点, 朝向弧度: number, 半径米: number, 数量: number): 平面点[] {
  const 个数 = clamp(Math.floor(有限(数量, 2)), 1, 搜索参数.采样上限);
  const 半径 = Math.max(0, 有限(半径米));
  const 朝向 = 有限(朝向弧度);
  const 结果: 平面点[] = [];
  for (let 号 = 0; 号 < 个数; 号++) {
    const 角 = 朝向 + ((号 + 0.5) / 个数 - 0.5) * Math.PI * 2;
    const 距离 = 半径 * (1 + 0.15 * (号 % 2));
    结果.push({ x: 目标.x + Math.sin(角) * 距离, z: 目标.z + Math.cos(角) * 距离 });
  }
  return 结果;
}

export type 投降输入 = { 包围数: number; 血量比: number; 星级: number; 是否持械: boolean };

export function 投降判定(输入: 投降输入): boolean {
  const 包围 = Math.max(0, Math.floor(有限(输入.包围数)));
  const 血量 = clamp(有限(输入.血量比, 1), 0, 1);
  const 星级 = 星级夹持(输入.星级);
  if (星级 > 投降参数.最高星级) return false;
  if (输入.是否持械 === false && 包围 >= 投降参数.无械包围数需求) return true;
  return 血量 <= 投降参数.血量阈值 && 包围 >= 投降参数.包围数需求;
}

export type 掩体候选 = { 编号: string; 距离米: number; 暴露度: number; 有掩体: boolean };

export function 选择掩体(候选: readonly 掩体候选[], 生命比: number): string | null {
  const 血量 = clamp(有限(生命比, 1), 0, 1);
  const 距离权重 = 血量 <= 掩体参数.低血量阈值 ? 掩体参数.低血量距离权重 : 掩体参数.距离权重;
  let 最优: 掩体候选 | null = null;
  let 最优分 = Infinity;
  for (const 项 of 候选) {
    if (!项.有掩体) continue;
    const 分 = clamp(有限(项.暴露度), 0, 1) * 掩体参数.暴露权重 + Math.max(0, 有限(项.距离米)) * 距离权重;
    if (分 < 最优分 || (分 === 最优分 && 最优 !== null && 项.编号 < 最优.编号)) {
      最优 = 项;
      最优分 = 分;
    }
  }
  return 最优 ? 最优.编号 : null;
}

export function 误伤同伴代价(次数: number): { 声望损失: number; 停火秒: number } {
  const 次 = Math.max(0, Math.floor(有限(次数)));
  return {
    声望损失: 次 * 误伤参数.每次声望损失,
    停火秒: Math.min(误伤参数.停火上限秒, 次 * 误伤参数.停火递增秒)
  };
}

export type 探照灯输入 = { 目标可见: boolean; 距离米: number; 夜间系数: number };
export type 探照灯输出 = { 开启: boolean; 照度: number };

export function 直升机探照灯(输入: 探照灯输入): 探照灯输出 {
  const 距离 = Math.max(0, 有限(输入.距离米, Infinity));
  const 夜间 = clamp(有限(输入.夜间系数), 0, 1);
  const 开启 = 距离 <= 直升机参数.探照灯距离米 && (输入.目标可见 === true || 夜间 >= 直升机参数.夜间启用阈值);
  const 照度 = 开启 ? clamp(直升机参数.照度基数 + 夜间 * 直升机参数.夜间照度增益, 0, 1) : 0;
  return { 开启, 照度 };
}
