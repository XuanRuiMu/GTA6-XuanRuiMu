import { 车身投影界米, 走廊界米 } from './街面路权领域.js';

export const 街面行人警戒参数 = Object.freeze({
  留意前方米: 26,
  鸣笛前方米: 20,
  鸣笛横向米: 3.2,
  放缓目标速度: 3.2,
  玩家半宽米: 0.32,
  制动减速度: 6
});

export type 路面行人级别 = '无' | '放缓' | '刹停' | '刹不住';

export type 路面行人结论 = {
  级别: 路面行人级别;
  制动距离米: number;
  停止距离米: number;
  鸣笛: boolean;
  刹停界米: number;
  走廊界米: number;
  走廊内: boolean;
};

const 无线 = Object.freeze({
  级别: '无' as 路面行人级别,
  制动距离米: Infinity,
  停止距离米: Infinity,
  鸣笛: false,
  刹停界米: 0,
  走廊界米: 0,
  走廊内: false
});

function 有限(值: unknown): number {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : NaN;
}

export function 停止距离米(车速米每秒: unknown, 制动减速度: unknown = 街面行人警戒参数.制动减速度): number {
  const 车速 = 有限(车速米每秒);
  const 减速 = 有限(制动减速度);
  if (!Number.isFinite(车速) || !Number.isFinite(减速)) return Number.POSITIVE_INFINITY;
  const 车速正 = Math.max(0, 车速);
  const 减速正 = Math.max(0.1, 减速);
  return (车速正 * 车速正) / (2 * 减速正);
}

export function 路面行人警戒(前方米: unknown, 侧向米: unknown, 车半宽米: unknown, 车半长米: unknown, 玩家半长米: unknown, 车速米每秒: unknown = 0): 路面行人结论 {
  const 前 = 有限(前方米);
  const 侧 = Math.abs(有限(侧向米));
  const 车半宽 = 有限(车半宽米);
  const 车半长 = 有限(车半长米);
  const 人半长 = 有限(玩家半长米);
  if (![前, 侧, 车半宽, 车半长, 人半长].every(Number.isFinite)) return 无线;
  if (!(前 > 0) || 前 > 街面行人警戒参数.留意前方米) return 无线;
  const 刹停界 = 车身投影界米(车半宽, 街面行人警戒参数.玩家半宽米);
  const 走廊界 = 走廊界米(车半宽);
  const 制动距离米 = Math.max(0, 前 - 车半长 - 人半长);
  const 所需停止距离 = 停止距离米(车速米每秒);
  const 刹得住 = 制动距离米 >= 所需停止距离;
  const 级别: 路面行人级别 = 侧 > 走廊界
    ? '无'
    : !刹得住
      ? '刹不住'
      : 侧 <= 刹停界 ? '刹停' : '放缓';
  if (级别 === '无') return 无线;
  const 鸣笛 = 前 <= 街面行人警戒参数.鸣笛前方米 && 侧 <= 车半宽 + 街面行人警戒参数.鸣笛横向米;
  return { 级别, 制动距离米, 停止距离米: 所需停止距离, 鸣笛, 刹停界米: 刹停界, 走廊界米: 走廊界, 走廊内: 侧 <= 走廊界 };
}
