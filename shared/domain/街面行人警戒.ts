export const 街面行人警戒参数 = Object.freeze({
  留意前方米: 26,
  留意横向米: 2.4,
  鸣笛前方米: 20,
  鸣笛横向米: 3.2,
  放缓目标速度: 3.2,
  玩家半宽米: 0.32
});

export type 路面行人级别 = '无' | '放缓' | '刹停';

export type 路面行人结论 = {
  级别: 路面行人级别;
  制动距离米: number;
  鸣笛: boolean;
};

const 无线 = Object.freeze({ 级别: '无' as 路面行人级别, 制动距离米: Infinity, 鸣笛: false });

function 有限(值: unknown): number {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : NaN;
}

export function 路面行人警戒(前方米: unknown, 侧向米: unknown, 车半宽米: unknown, 车半长米: unknown, 玩家半长米: unknown): 路面行人结论 {
  const 前 = 有限(前方米);
  const 侧 = Math.abs(有限(侧向米));
  const 车半宽 = 有限(车半宽米);
  const 车半长 = 有限(车半长米);
  const 人半长 = 有限(玩家半长米);
  if (![前, 侧, 车半宽, 车半长, 人半长].every(Number.isFinite)) return 无线;
  if (!(前 > 0) || 前 > 街面行人警戒参数.留意前方米) return 无线;
  const 刹停界 = 车半宽 + 街面行人警戒参数.玩家半宽米 + 0.4;
  const 减速界 = 车半宽 + 街面行人警戒参数.留意横向米;
  const 级别: 路面行人级别 = 侧 <= 刹停界 ? '刹停' : 侧 <= 减速界 ? '放缓' : '无';
  if (级别 === '无') return 无线;
  const 制动距离米 = Math.max(0, 前 - 车半长 - 人半长);
  const 鸣笛 = 前 <= 街面行人警戒参数.鸣笛前方米 && 侧 <= 车半宽 + 街面行人警戒参数.鸣笛横向米;
  return { 级别, 制动距离米, 鸣笛 };
}
