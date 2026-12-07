import { 取天气参数, 取夜间系数, type 天气类型, type 时段 } from './天气.js';

export type 道路等级 = '高速' | '主干道' | '次干道' | '支路';
export const 道路等级表: readonly 道路等级[] = Object.freeze(['高速', '主干道', '次干道', '支路']);

export type 道路参数 = {
  限速米每秒: number;
  车道宽米: number;
  横向加速度上限: number;
  公交专用: boolean;
};

export const 道路参数表: Readonly<Record<道路等级, 道路参数>> = Object.freeze({
  高速: { 限速米每秒: 30, 车道宽米: 3.6, 横向加速度上限: 4.2, 公交专用: false },
  主干道: { 限速米每秒: 18, 车道宽米: 3.4, 横向加速度上限: 3.5, 公交专用: true },
  次干道: { 限速米每秒: 14, 车道宽米: 3.2, 横向加速度上限: 3.0, 公交专用: false },
  支路: { 限速米每秒: 9, 车道宽米: 3.0, 横向加速度上限: 2.4, 公交专用: false }
});

export type 车辆类别 = '轿车' | '面包车' | '卡车' | '公交车';
export const 车辆类别表: readonly 车辆类别[] = Object.freeze(['轿车', '面包车', '卡车', '公交车']);

export type 跟车参数 = {
  最大加速度: number;
  舒适减速度: number;
  最大制动: number;
  期望时距: number;
  最小间距: number;
  横向加速度上限: number;
  抓地: number;
  最大转向角: number;
  转向速率: number;
  反应延迟下限: number;
  反应延迟上限: number;
};

export const 跟车参数表: Readonly<Record<车辆类别, 跟车参数>> = Object.freeze({
  轿车: {
    最大加速度: 2.0, 舒适减速度: 3.0, 最大制动: 8, 期望时距: 1.2, 最小间距: 2.0,
    横向加速度上限: 3.5, 抓地: 8, 最大转向角: 0.6, 转向速率: 0.3, 反应延迟下限: 0.6, 反应延迟上限: 1.0
  },
  面包车: {
    最大加速度: 1.7, 舒适减速度: 2.8, 最大制动: 7.2, 期望时距: 1.35, 最小间距: 2.2,
    横向加速度上限: 3.0, 抓地: 7, 最大转向角: 0.58, 转向速率: 0.3, 反应延迟下限: 0.65, 反应延迟上限: 1.1
  },
  卡车: {
    最大加速度: 1.3, 舒适减速度: 2.6, 最大制动: 6.5, 期望时距: 1.5, 最小间距: 2.6,
    横向加速度上限: 2.4, 抓地: 6, 最大转向角: 0.55, 转向速率: 0.28, 反应延迟下限: 0.75, 反应延迟上限: 1.25
  },
  公交车: {
    最大加速度: 1.1, 舒适减速度: 2.5, 最大制动: 6, 期望时距: 1.5, 最小间距: 2.5,
    横向加速度上限: 2.0, 抓地: 5, 最大转向角: 0.62, 转向速率: 0.3, 反应延迟下限: 0.8, 反应延迟上限: 1.3
  }
});

export const 交通常量 = Object.freeze({
  环境最小区间: 0.55,
  雨天减速比: 0.22,
  夜间减速比: 0.12,
  黄灯反应秒: 0.35,
  黄灯舒适减速比: 0.7,
  黄灯通过缓冲秒: 0.2,
  换道转向灯基准秒: 0.8,
  换道转向灯速度系数: 0.055,
  换道转向灯相对系数: 0.02,
  换道转向灯最小秒: 0.5,
  换道转向灯最大秒: 3.2,
  拥堵最小位移: 0,
  围观半径米: 45,
  围观最低速度系数: 0.35,
  紧急车辆让行距离米: 80,
  紧急车辆让行锥度: 0.9,
  行人安全余量米: 3,
  鸣笛触发秒: 1.2,
  鸣笛冷却秒: 2.4,
  跟车距离系数: 1.2,
  最小曲率: 1e-4
});

export const 停靠参数表 = Object.freeze({
  停靠确认秒: 0.6,
  开门秒: 0.8,
  关门秒: 0.7,
  起步秒: 1.0,
  每人上下客秒: 0.35,
  上下客基准秒: 0.5,
  车厢容量: 60,
  站距米: 140
});

export const 性能预算表 = Object.freeze({
  近距米: 120,
  中距米: 280,
  近距间隔帧: 1,
  中距间隔帧: 4,
  远距间隔帧: 8,
  全帧预算毫秒: 1.5
});

export type 黄灯决策结果 = '通过' | '急停' | '越线';
export type 转向 = '直行' | '左转' | '右转';
export type 路口候选 = { 编号: string; 到达秒: number; 轴向: number; 转向: 转向 };

const clamp = (值: number, 低: number, 高: number): number => Math.max(低, Math.min(高, 值));
const 有限 = (值: number, 兜底 = 0): number => (Number.isFinite(值) ? 值 : 兜底);
const 转向上限 = (值: number): number => clamp(有限(值), 0, 1);

export function 安全跟车距离(速度: number, 期望时距: number, 最小间距: number, 最大加速度: number, 舒适减速度: number): number {
  const 速度值 = Math.max(0, 有限(速度));
  const 时距 = Math.max(0, 有限(期望时距));
  const 间距 = Math.max(0, 有限(最小间距));
  const 制动 = Math.max(0.01, 有限(最大加速度, 2) * 有限(舒适减速度, 3));
  return 间距 + 速度值 * 时距 + (速度值 * 速度值) / (2 * Math.sqrt(制动));
}

export function 自由加速度(速度: number, 期望车速: number, 最大加速度: number): number {
  const 目标 = Math.max(0.1, 有限(期望车速, 10));
  const 加速度 = Math.max(0.01, 有限(最大加速度, 2));
  return 加速度 * (1 - Math.pow(Math.max(0, 有限(速度)) / 目标, 4));
}

export function 跟车交互加速度(
  自身速度: number,
  前车速度: number,
  间距: number,
  最大加速度: number,
  舒适减速度: number,
  期望时距: number,
  最小间距: number
): number {
  const 速度 = Math.max(0, 有限(自身速度));
  const 前速 = Math.max(0, 有限(前车速度));
  const 加速度 = Math.max(0.01, 有限(最大加速度, 2));
  const 减速度 = Math.max(0.01, 有限(舒适减速度, 3));
  const 期望 = Math.max(0, 有限(最小间距)) + Math.max(0, 速度 * Math.max(0, 有限(期望时距)) + (速度 * (速度 - 前速)) / (2 * Math.sqrt(加速度 * 减速度)));
  return clamp(-加速度 * Math.pow(期望 / Math.max(0.1, 有限(间距, 0.1)), 2), -9, 0);
}

export function 跟车加速度(
  自身速度: number,
  前车速度: number,
  间距: number,
  期望车速: number,
  最大加速度: number,
  舒适减速度: number,
  期望时距: number,
  最小间距: number
): number {
  const 加速度 = Math.max(0.01, 有限(最大加速度, 2));
  const 交互 = 跟车交互加速度(自身速度, 前车速度, 间距, 最大加速度, 舒适减速度, 期望时距, 最小间距);
  return clamp(自由加速度(自身速度, 期望车速, 加速度) + 交互, -9, 加速度);
}

export function 曲率限速(曲率: number, 横向加速度上限: number): number {
  const 横 = Math.max(0.01, 有限(横向加速度上限, 3));
  return Math.sqrt(横 / Math.max(交通常量.最小曲率, Math.abs(有限(曲率))));
}

export function 道路等级限速(等级: 道路等级): number {
  return 道路参数表[等级].限速米每秒;
}

export function 速度环境系数(雨量: number, 夜间系数: number): number {
  const 雨 = 转向上限(雨量);
  const 夜 = 转向上限(夜间系数);
  const 系数 = 1 - 雨 * 交通常量.雨天减速比 - 夜 * 交通常量.夜间减速比;
  return clamp(系数, 交通常量.环境最小区间, 1);
}

export function 按天气取速度系数(天气名: 天气类型, 时段名: 时段): number {
  return 速度环境系数(取天气参数(天气名).雨量, 取夜间系数(时段名));
}

export function 期望车速(等级: 道路等级, 曲率: number, 雨量: number, 夜间系数: number): number {
  const 参数 = 道路参数表[等级];
  const 弯道 = 曲率限速(曲率, 参数.横向加速度上限);
  return Math.min(参数.限速米每秒, 弯道) * 速度环境系数(雨量, 夜间系数);
}

export function 黄灯决策(车速: number, 距停止线米: number, 黄灯剩余秒: number, 最大减速度: number): 黄灯决策结果 {
  const 速度 = Math.max(0, 有限(车速));
  const 距离 = Math.max(0, 有限(距停止线米));
  const 剩余 = Math.max(0, 有限(黄灯剩余秒));
  const 制动 = Math.max(0.01, 有限(最大减速度, 8));
  if (距离 <= 0) return '通过';
  if (速度 <= 0.05) return '急停';
  if (距离 <= 速度 * 交通常量.黄灯反应秒) return '越线';
  const 所需减速度 = (速度 * 速度) / (2 * 距离);
  const 能停 = 所需减速度 <= 制动;
  const 通过需要秒 = 距离 / 速度;
  if (能停 && (通过需要秒 > 剩余 + 交通常量.黄灯通过缓冲秒 || 所需减速度 <= 制动 * 交通常量.黄灯舒适减速比)) return '急停';
  if (通过需要秒 <= 剩余 + 交通常量.黄灯通过缓冲秒) return '通过';
  return 能停 ? '急停' : '越线';
}

const 转向优先级: Readonly<Record<转向, number>> = Object.freeze({ 直行: 0, 右转: 1, 左转: 2 });

export function 路口通行次序(候选: readonly 路口候选[]): string[] {
  const 排序 = [...候选].sort((甲, 乙) => {
    const 到达差 = 有限(甲.到达秒) - 有限(乙.到达秒);
    if (Math.abs(到达差) > 1e-9) return 到达差;
    const 轴差 = 有限(甲.轴向) - 有限(乙.轴向);
    if (Math.abs(轴差) > 1e-9) return 轴差;
    const 转差 = 转向优先级[甲.转向] - 转向优先级[乙.转向];
    if (转差 !== 0) return 转差;
    return 甲.编号 < 乙.编号 ? -1 : 甲.编号 > 乙.编号 ? 1 : 0;
  });
  return 排序.map((项) => 项.编号);
}

export function 转向灯提前秒(车速: number, 相对速度: number): number {
  const 速度 = Math.max(0, 有限(车速));
  const 相对 = Math.max(0, 有限(相对速度));
  const 秒 = 交通常量.换道转向灯基准秒 + 速度 * 交通常量.换道转向灯速度系数 + 相对 * 交通常量.换道转向灯相对系数;
  return clamp(秒, 交通常量.换道转向灯最小秒, 交通常量.换道转向灯最大秒);
}

export function 该打转向灯(距目标车道米: number, 车速: number, 相对速度: number): boolean {
  return Math.max(0, 有限(距目标车道米)) <= Math.max(0, 有限(车速)) * 转向灯提前秒(车速, 相对速度);
}

export function 推进拥堵(
  速度: number,
  前车速度: number,
  间距: number,
  时间步: number,
  期望车速值: number,
  参数: 跟车参数
): { 速度: number; 位移: number } {
  const dt = Math.max(0, 有限(时间步));
  const 当前 = Math.max(0, 有限(速度));
  const 加速度 = 跟车加速度(
    当前,
    前车速度,
    间距,
    期望车速值,
    参数.最大加速度,
    参数.舒适减速度,
    参数.期望时距,
    参数.最小间距
  );
  const 上限 = Math.max(当前, 有限(前车速度), 有限(期望车速值));
  const 新速度 = clamp(当前 + 加速度 * dt, 0, 上限);
  const 位移 = Math.max(交通常量.拥堵最小位移, (当前 + 新速度) * 0.5 * dt);
  return { 速度: 新速度, 位移 };
}

export function 事故围观速度系数(距离米: number, 围观半径米 = 交通常量.围观半径米): number {
  const 半径 = Math.max(0.01, 有限(围观半径米, 交通常量.围观半径米));
  if (!Number.isFinite(距离米) || 距离米 >= 半径) return 1;
  const 比例 = clamp(Math.max(0, 距离米) / 半径, 0, 1);
  return 交通常量.围观最低速度系数 + (1 - 交通常量.围观最低速度系数) * 比例 * 比例;
}

export type 紧急车辆处置 = '正常' | '让行' | '靠边';

export function 紧急车辆处置(相对方位弧度: number, 距离米: number): 紧急车辆处置 {
  const 距离 = 有限(距离米, Infinity);
  if (距离 > 交通常量.紧急车辆让行距离米) return '正常';
  let 角度 = Math.abs(有限(相对方位弧度));
  while (角度 > Math.PI) 角度 = Math.abs(角度 - Math.PI * 2);
  if (角度 <= 交通常量.紧急车辆让行锥度) return '让行';
  return '靠边';
}

export type 绕行候选 = { 编号: string; 通行时间秒: number; 封闭: boolean };

export function 选择绕行(候选: readonly 绕行候选[]): string | null {
  let 最优: 绕行候选 | null = null;
  for (const 项 of 候选) {
    if (项.封闭) continue;
    if (!Number.isFinite(项.通行时间秒) || 项.通行时间秒 < 0) continue;
    if (!最优 || 项.通行时间秒 < 最优.通行时间秒 || (项.通行时间秒 === 最优.通行时间秒 && 项.编号 < 最优.编号)) 最优 = 项;
  }
  return 最优 ? 最优.编号 : null;
}

export function 行人让行判定(行人剩余秒: number, 车距米: number, 车速: number, 最大减速度: number): boolean {
  const 剩余 = 有限(行人剩余秒);
  if (剩余 <= 0) return false;
  const 距离 = Math.max(0, 有限(车距米));
  const 速度 = Math.max(0, 有限(车速));
  const 制动 = Math.max(0.01, 有限(最大减速度, 8));
  const 停车距离 = (速度 * 速度) / (2 * 制动) + 交通常量.行人安全余量米;
  return 距离 <= 停车距离 || 剩余 <= 1;
}

export function 需要鸣笛(被阻挡秒: number, 距上次鸣笛秒: number): boolean {
  return 有限(被阻挡秒) >= 交通常量.鸣笛触发秒 && 有限(距上次鸣笛秒) >= 交通常量.鸣笛冷却秒;
}

export function 车道转向许可(入车道数: number, 出车道数: number, 转向: 转向): boolean {
  const 入 = Math.max(0, Math.floor(有限(入车道数)));
  const 出 = Math.max(0, Math.floor(有限(出车道数)));
  if (入 < 1 || 出 < 1) return false;
  if (转向 === '直行') return true;
  if (转向 === '右转') return 入 >= 1 && 出 >= 1;
  return 入 >= 2 && 出 >= 1;
}

export type 公交停靠阶段 = '接近' | '停靠' | '开门' | '上下客' | '关门' | '起步';
export type 公交停靠状态 = { 阶段: 公交停靠阶段; 计时: number; 乘客: number };
export type 公交停靠输入 = { 到站: boolean; 候车人数: number };

export function 初始公交停靠(乘客 = 0): 公交停靠状态 {
  return { 阶段: '接近', 计时: 0, 乘客: Math.max(0, Math.floor(有限(乘客))) };
}

export function 推进公交停靠(状态: 公交停靠状态, 时间步: number, 输入: 公交停靠输入): 公交停靠状态 {
  const dt = Math.max(0, 有限(时间步));
  const 计时 = 状态.计时 + dt;
  const 候车 = Math.max(0, Math.floor(有限(输入.候车人数)));
  switch (状态.阶段) {
    case '接近':
      if (输入.到站) return { 阶段: '停靠', 计时: 0, 乘客: 状态.乘客 };
      return { 阶段: '接近', 计时: 0, 乘客: 状态.乘客 };
    case '停靠':
      if (计时 >= 停靠参数表.停靠确认秒) return { 阶段: '开门', 计时: 0, 乘客: 状态.乘客 };
      return { 阶段: '停靠', 计时, 乘客: 状态.乘客 };
    case '开门':
      if (计时 >= 停靠参数表.开门秒) {
        const 乘客 = Math.min(停靠参数表.车厢容量, 状态.乘客 + 候车);
        return { 阶段: '上下客', 计时: 0, 乘客 };
      }
      return { 阶段: '开门', 计时, 乘客: 状态.乘客 };
    case '上下客': {
      const 所需 = 停靠参数表.上下客基准秒 + 候车 * 停靠参数表.每人上下客秒;
      if (计时 >= 所需) return { 阶段: '关门', 计时: 0, 乘客: 状态.乘客 };
      return { 阶段: '上下客', 计时, 乘客: 状态.乘客 };
    }
    case '关门':
      if (计时 >= 停靠参数表.关门秒) return { 阶段: '起步', 计时: 0, 乘客: 状态.乘客 };
      return { 阶段: '关门', 计时, 乘客: 状态.乘客 };
    case '起步':
      if (计时 >= 停靠参数表.起步秒) return { 阶段: '接近', 计时: 0, 乘客: 状态.乘客 };
      return { 阶段: '起步', 计时, 乘客: 状态.乘客 };
  }
}

export function 决策间隔帧(距离米: number): number {
  const 距离 = Math.abs(有限(距离米, Infinity));
  if (距离 <= 性能预算表.近距米) return 性能预算表.近距间隔帧;
  if (距离 <= 性能预算表.中距米) return 性能预算表.中距间隔帧;
  return 性能预算表.远距间隔帧;
}
