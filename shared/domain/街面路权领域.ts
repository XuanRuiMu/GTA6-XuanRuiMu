import { 街面叙事参数 } from './街面叙事参数.js';

export type 路权等级 = 0 | 1 | 2 | 3 | 4;

export const 路权等级表: readonly 路权等级[] = Object.freeze([0, 1, 2, 3, 4] as const);

export interface 车道矩形 {
  中心x: number;
  中心z: number;
  方向x: number;
  方向z: number;
  半宽米: number;
  半长米: number;
}

export interface 路权目标 {
  x: number;
  z: number;
  速度米每秒: number;
}

export interface 路权输入 {
  目标: 路权目标;
  车道: 车道矩形 | null | undefined;
  持续秒: number;
  挑衅?: boolean;
  碰撞?: boolean;
}

export interface 车道投影 {
  在内: boolean;
  横向米: number;
  纵向米: number;
}

export interface 路权交通建议 {
  减速: boolean;
  停车排队: boolean;
  轻鸣笛: boolean;
  绕行: boolean;
  司机下车理论: boolean;
  报案: boolean;
}

export interface 路权行人建议 {
  让行: boolean;
  绕行: boolean;
  侧目: boolean;
}

export interface 路权结论 {
  等级: 路权等级;
  在车道内: boolean;
  横向米: number;
  纵向米: number;
  持续秒: number;
  原因: string[];
  交通: 路权交通建议;
  行人: 路权行人建议;
}

function 有限(值: unknown, 兜底: number): number {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 兜底;
}

export function 车道投影(车道: 车道矩形 | null | undefined, x: unknown, z: unknown): 车道投影 {
  const 无 = { 在内: false, 横向米: Infinity, 纵向米: Infinity };
  if (!车道) return 无;
  const 横 = 有限(x, NaN);
  const 纵 = 有限(z, NaN);
  if (!Number.isFinite(横) || !Number.isFinite(纵)) return 无;
  const 向量长 = Math.hypot(有限(车道.方向x, 0), 有限(车道.方向z, 0));
  if (!(向量长 > 0)) return 无;
  const 方向x = 有限(车道.方向x, 0) / 向量长;
  const 方向z = 有限(车道.方向z, 0) / 向量长;
  const 差x = 横 - 有限(车道.中心x, 0);
  const 差z = 纵 - 有限(车道.中心z, 0);
  const 纵向米 = 差x * 方向x + 差z * 方向z;
  const 横向米 = 差x * -方向z + 差z * 方向x;
  const 半宽 = Math.abs(有限(车道.半宽米, 0));
  const 半长 = Math.abs(有限(车道.半长米, 0));
  const 在内 = 半宽 > 0 && 半长 > 0 && Math.abs(横向米) <= 半宽 && Math.abs(纵向米) <= 半长;
  return { 在内, 横向米, 纵向米 };
}

export function 车身投影界米(车半宽米: unknown, 目标半宽米: unknown, 余量米: unknown = 街面叙事参数.路权.横向安全余量米): number {
  const 车半宽 = Math.abs(有限(车半宽米, 0));
  const 目标半宽 = Math.abs(有限(目标半宽米, 0));
  const 余量 = Math.max(0, 有限(余量米, 街面叙事参数.路权.横向安全余量米));
  return 车半宽 + 目标半宽 + 余量;
}

export function 走廊界米(车半宽米: unknown, 车道半宽米: unknown = 街面叙事参数.路权.车道半宽米, 余量米: unknown = 街面叙事参数.路权.走廊余量米): number {
  const 车半宽 = Math.abs(有限(车半宽米, 0));
  const 车道半宽 = Math.abs(有限(车道半宽米, 街面叙事参数.路权.车道半宽米));
  const 余量 = Math.max(0, 有限(余量米, 街面叙事参数.路权.走廊余量米));
  return 车半宽 + 车道半宽 + 余量;
}

export function 路权等级判定(在车道内: boolean, 持续秒: unknown, 挑衅: boolean, 碰撞: boolean): 路权等级 {
  if (挑衅 === true || 碰撞 === true) return 4;
  if (在车道内 !== true) return 0;
  const 持续 = Math.max(0, 有限(持续秒, 0));
  const 参数 = 街面叙事参数.路权;
  if (持续 >= 参数.报警阈值秒) return 4;
  if (持续 >= 参数.理论阈值秒) return 3;
  if (持续 >= 参数.停车阈值秒) return 2;
  if (持续 >= 参数.减速阈值秒) return 1;
  return 0;
}

export const 路权阶段表: readonly string[] = Object.freeze(['通畅', '减速', '停车排队', '司机下车理论', '报警'] as const);

export function 路权阶段名(等级: unknown): string {
  const 级 = Math.max(0, Math.min(4, Math.floor(有限(等级, 0))));
  return 路权阶段表[级]!;
}

export function 路权建议(等级: unknown): { 交通: 路权交通建议; 行人: 路权行人建议 } {
  const 级 = Math.max(0, Math.min(4, Math.floor(有限(等级, 0))));
  return {
    交通: {
      减速: 级 >= 1,
      停车排队: 级 >= 2,
      轻鸣笛: 级 >= 2,
      绕行: 级 >= 2,
      司机下车理论: 级 >= 3,
      报案: 级 >= 4
    },
    行人: {
      让行: 级 >= 1,
      绕行: 级 >= 2,
      侧目: 级 >= 3
    }
  };
}

export function 推进路权秒(旧值: unknown, 阻挡中: boolean, dt: unknown): number {
  const 秒 = Number.isFinite(dt) && Number(dt) > 0 ? Math.min(Number(dt), 0.1) : 0;
  const 旧 = Number.isFinite(旧值) && Number(旧值) > 0 ? Number(旧值) : 0;
  if (阻挡中) return 旧 + 秒;
  return Math.max(0, 旧 - 秒 * 街面叙事参数.路权.持续衰减系数);
}

export function 静止判定(速度米每秒: unknown, 阈值米每秒: unknown = 街面叙事参数.路权.占道静止速度米每秒): boolean {
  const 速度 = 有限(速度米每秒, Number.POSITIVE_INFINITY);
  const 阈值 = Math.max(0, 有限(阈值米每秒, 街面叙事参数.路权.占道静止速度米每秒));
  return Math.abs(速度) < 阈值;
}

export function 推进占道秒(旧值: unknown, 在车道: boolean, 速度米每秒: unknown, dt: unknown): number {
  if (在车道 !== true) return 推进路权秒(旧值, false, dt);
  if (!静止判定(速度米每秒)) {
    const 旧 = Number.isFinite(旧值) && Number(旧值) > 0 ? Number(旧值) : 0;
    return 旧;
  }
  return 推进路权秒(旧值, true, dt);
}

export interface 绕行输入 {
  玩家横向米: number;
  需要横向米: number;
  当前偏移米: number;
  可用偏移米: readonly number[];
  最大偏移米: number;
}

export interface 绕行结论 {
  绕行: boolean;
  目标偏移米: number;
  原因: string[];
}

export function 绕行决策(输入: 绕行输入): 绕行结论 {
  const 需要 = Math.max(0, 有限(输入?.需要横向米, 0));
  const 玩家横向 = 有限(输入?.玩家横向米, 0);
  const 最大 = Math.max(0, 有限(输入?.最大偏移米, 0));
  const 当前 = 有限(输入?.当前偏移米, 0);
  const 候选 = (Array.isArray(输入?.可用偏移米) ? 输入.可用偏移米 : [])
    .map(项 => 有限(项, NaN))
    .filter(值 => Number.isFinite(值) && Math.abs(值 - 当前) <= 最大 && Math.abs(值 - 玩家横向) >= 需要 - 1e-6);
  if (候选.length === 0) return { 绕行: false, 目标偏移米: 0, 原因: ['侧方无间隙'] };
  const 目标 = 候选.reduce((甲, 乙) => {
    const 位移甲 = Math.abs(甲 - 当前);
    const 位移乙 = Math.abs(乙 - 当前);
    if (位移乙 < 位移甲 - 1e-9) return 乙;
    if (位移甲 < 位移乙 - 1e-9) return 甲;
    return Math.abs(乙 - 玩家横向) > Math.abs(甲 - 玩家横向) ? 乙 : 甲;
  });
  return { 绕行: true, 目标偏移米: 目标, 原因: ['侧方有间隙', `让开${需要.toFixed(2)}米`] };
}

export interface 绕行横移输入 {
  玩家横向米: number;
  间隙米: number;
  当前横移米: number;
  步进米: number;
}

export interface 绕行横移结论 {
  横移米: number;
  方向: number;
  目标米: number;
  原因: string[];
}

export function 绕行横移(输入: 绕行横移输入): 绕行横移结论 {
  const 玩家横向 = 有限(输入?.玩家横向米, 0);
  const 间隙 = Math.abs(有限(输入?.间隙米, 0));
  const 当前 = 有限(输入?.当前横移米, 0);
  const 步进 = Math.abs(有限(输入?.步进米, 0));
  const 方向 = 玩家横向 > 0 ? -1 : 1;
  const 目标米 = 方向 * 间隙;
  const 差 = 目标米 - 当前;
  const 横移米 = Math.abs(差) <= 步进 ? 目标米 : 当前 + Math.sign(差) * 步进;
  return { 横移米, 方向, 目标米, 原因: ['避开挡路玩家'] };
}

export function 路权评估(输入: 路权输入): 路权结论 {
  const 目标 = 输入?.目标;
  const 投影 = 车道投影(输入?.车道, 目标?.x, 目标?.z);
  const 持续秒 = Math.max(0, 有限(输入?.持续秒, 0));
  const 挑衅 = 输入?.挑衅 === true;
  const 碰撞 = 输入?.碰撞 === true;
  const 等级 = 路权等级判定(投影.在内, 持续秒, 挑衅, 碰撞);
  const 建议 = 路权建议(等级);
  const 原因: string[] = [];
  if (!投影.在内) 原因.push('不在车道内');
  else {
    原因.push('在车道内');
    if (挑衅) 原因.push('挑衅');
    if (碰撞) 原因.push('碰撞');
    if (持续秒 >= 街面叙事参数.路权.报警阈值秒) 原因.push('久占不挪');
    else if (持续秒 >= 街面叙事参数.路权.理论阈值秒) 原因.push('长时间占道');
    else if (持续秒 >= 街面叙事参数.路权.停车阈值秒) 原因.push('持续占道');
  }
  return {
    等级,
    在车道内: 投影.在内,
    横向米: 投影.横向米,
    纵向米: 投影.纵向米,
    持续秒,
    原因,
    交通: 建议.交通,
    行人: 建议.行人
  };
}
