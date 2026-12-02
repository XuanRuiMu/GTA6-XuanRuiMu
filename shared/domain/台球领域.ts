export type 台球模式 = '练习' | '对赌';
export type 台球花色 = '开放' | '全色' | '花色';
export type 台球袋口名称 = '左上' | '上中' | '右上' | '左下' | '下中' | '右下';
export type 台球违例原因 = '白球落袋' | '空杆' | '先碰对方球' | '先碰8号' | '击球超时' | '连续犯规';
export type 台球胜负 = '进行中' | '我方胜' | '我方负';
export type 台球之手 = '我' | '对手';

export interface 台球球 {
  号: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  已落袋: boolean;
}

export interface 台球局面 {
  模式: 台球模式;
  球: 台球球[];
  我方花色: 台球花色;
  对手花色: 台球花色;
  当前手: 台球之手;
  自由球: boolean;
  开球: boolean;
  我方犯规: number;
  对手犯规: number;
  我方连续犯规: number;
  对手连续犯规: number;
  击球序号: number;
  杆数: number;
  我方进球: number;
  对手进球: number;
  对手编号: string;
  三库达成: boolean;
  结束: '我方胜' | '我方负' | null;
  下次可击球毫秒: number;
  开始毫秒: number;
  逐杆记录: 台球逐杆明细[];
}

export interface 台球落袋项 {
  号: number;
  袋: 台球袋口名称;
}

export interface 台球逐杆明细 {
  击球序号: number;
  手: 台球之手;
  进袋: Array<{ 号: number; 球型: '全色' | '花色' | '8号' | '白球'; 袋: 台球袋口名称 }>;
  空杆: boolean;
  犯规: 台球违例原因[];
  首碰: number | null;
  换手: boolean;
}

export interface 台球击球结果 {
  落袋: 台球落袋项[];
  首碰: number | null;
  白球碰库次数: number;
  白球落袋: boolean;
  打进对方球: boolean;
  停球: Array<{ 号: number; x: number; z: number }>;
  违例: 台球违例原因[];
  换手: boolean;
  胜负: 台球胜负;
  下一手: 台球之手;
  自由球: boolean;
  击球序号: number;
  下次可击球毫秒: number;
  结束: boolean;
}

export interface 台球快照 {
  球: Array<{ 号: number; x: number; z: number }>;
  我方花色: 台球花色;
  对手花色: 台球花色;
  当前手: 台球之手;
  自由球: boolean;
  可击球: boolean;
  开球: boolean;
  下次可击球毫秒: number;
  我方犯规: number;
  对手犯规: number;
  我方进球: number;
  对手进球: number;
  杆数: number;
  击球序号: number;
  对手编号: string;
  胜负: '我方胜' | '我方负' | null;
  上一杆: 台球逐杆明细 | null;
  逐杆: 台球逐杆明细[];
}

export type 台球推进事件 =
  | { 类型: '电脑击球'; 结果: 台球击球结果 }
  | { 类型: '我方超时'; 违例: '击球超时'; 下一位: 台球之手; 结束: '我方胜' | '我方负' | null };

export const 台球桌参数 = Object.freeze({
  长: 2.54,
  宽: 1.27,
  球半径: 0.028575,
  角袋判定: 0.06,
  中袋判定: 0.07,
  最小初速: 0.3,
  最大初速: 6.5,
  滚动减速度: 0.4,
  库边恢复: 0.78,
  球球恢复: 0.95,
  单杆秒上限: 20,
  单杆步数上限: 60000,
  击球间隔毫秒: 1200,
  单杆时限毫秒: 30000,
  连续犯规上限: 3
} as const);

export const 台球袋口表: ReadonlyArray<{ 名称: 台球袋口名称; x: number; z: number; 判定: number }> = Object.freeze([
  { 名称: '左上', x: -1.27, z: -0.635, 判定: 台球桌参数.角袋判定 },
  { 名称: '上中', x: 0, z: -0.635, 判定: 台球桌参数.中袋判定 },
  { 名称: '右上', x: 1.27, z: -0.635, 判定: 台球桌参数.角袋判定 },
  { 名称: '左下', x: -1.27, z: 0.635, 判定: 台球桌参数.角袋判定 },
  { 名称: '下中', x: 0, z: 0.635, 判定: 台球桌参数.中袋判定 },
  { 名称: '右下', x: 1.27, z: 0.635, 判定: 台球桌参数.角袋判定 }
]);

const 摆球顺序: readonly number[] = Object.freeze([1, 2, 9, 3, 8, 10, 4, 11, 12, 5, 13, 6, 14, 15, 7]);
const 四分之一长 = 台球桌参数.长 / 4;
const 半长 = 台球桌参数.长 / 2;
const 半宽 = 台球桌参数.宽 / 2;
const 半径 = 台球桌参数.球半径;
const 摆球行距 = 2 * 半径 * Math.cos(Math.PI / 6);

function 造球(号: number, x: number, z: number): 台球球 {
  return { 号, x, z, vx: 0, vz: 0, 已落袋: false };
}

export function 球组(号: number): 台球花色 {
  if (号 >= 1 && 号 <= 7) return '全色';
  if (号 >= 9 && 号 <= 15) return '花色';
  return '开放';
}

function 对方花色(花色: 台球花色): 台球花色 {
  if (花色 === '全色') return '花色';
  if (花色 === '花色') return '全色';
  return '开放';
}

function 找球(局面: 台球局面, 号: number): 台球球 | undefined {
  return 局面.球.find(球 => 球.号 === 号);
}

function 剩余组球(局面: 台球局面, 花色: 台球花色): number {
  if (花色 === '开放') return 0;
  return 局面.球.filter(球 => !球.已落袋 && 球组(球.号) === 花色).length;
}

function 射手的组(局面: 台球局面): 台球花色 {
  return 局面.当前手 === '我' ? 局面.我方花色 : 局面.对手花色;
}

function 射手的对方组(局面: 台球局面): 台球花色 {
  return 对方花色(射手的组(局面));
}

function 舍入(值: number): number {
  return Math.round(值 * 1000) / 1000;
}

function 线段到点距离(甲x: number, 甲z: number, 乙x: number, 乙z: number, 点x: number, 点z: number): number {
  const 段长平方 = (乙x - 甲x) ** 2 + (乙z - 甲z) ** 2;
  if (段长平方 <= 1e-12) return Math.hypot(点x - 甲x, 点z - 甲z);
  const 投影 = Math.max(0, Math.min(1, ((点x - 甲x) * (乙x - 甲x) + (点z - 甲z) * (乙z - 甲z)) / 段长平方));
  const 最近x = 甲x + (乙x - 甲x) * 投影;
  const 最近z = 甲z + (乙z - 甲z) * 投影;
  return Math.hypot(点x - 最近x, 点z - 最近z);
}

function 在台面内(x: number, z: number): boolean {
  return x >= -半长 + 半径 && x <= 半长 - 半径 && z >= -半宽 + 半径 && z <= 半宽 - 半径;
}

function 路径畅通(局面: 台球局面, 甲x: number, 甲z: number, 乙x: number, 乙z: number, 排除号: number[]): boolean {
  for (const 球 of 局面.球) {
    if (球.已落袋 || 排除号.includes(球.号)) continue;
    if (线段到点距离(甲x, 甲z, 乙x, 乙z, 球.x, 球.z) < 2 * 半径 - 0.002) return false;
  }
  return true;
}

export function 建台球局面(模式: 台球模式, 对手编号: string, 现在: number): 台球局面 {
  const 球: 台球球[] = [造球(0, -四分之一长, 0)];
  let 序号 = 0;
  for (let 排 = 0; 排 < 5; 排++) {
    const x = 四分之一长 + 排 * 摆球行距;
    for (let 位 = 0; 位 <= 排; 位++) {
      const z = (位 - 排 / 2) * 2 * 半径;
      球.push(造球(摆球顺序[序号], x, z));
      序号 += 1;
    }
  }
  return {
    模式,
    球,
    我方花色: '开放',
    对手花色: '开放',
    当前手: '我',
    自由球: true,
    开球: true,
    我方犯规: 0,
    对手犯规: 0,
    我方连续犯规: 0,
    对手连续犯规: 0,
    击球序号: 0,
    杆数: 0,
    我方进球: 0,
    对手进球: 0,
    对手编号,
    三库达成: false,
    结束: null,
    下次可击球毫秒: 现在,
    开始毫秒: 现在,
    逐杆记录: []
  };
}

export function 放置白球(局面: 台球局面, x: number, z: number): boolean {
  if (局面.结束 !== null || !局面.自由球) return false;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (!在台面内(x, z)) return false;
  if (局面.开球 && 局面.击球序号 === 0 && x > -四分之一长) return false;
  for (const 球 of 局面.球) {
    if (球.号 === 0 || 球.已落袋) continue;
    if (Math.hypot(x - 球.x, z - 球.z) < 2 * 半径 + 0.001) return false;
  }
  for (const 袋 of 台球袋口表) if (Math.hypot(x - 袋.x, z - 袋.z) <= 袋.判定) return false;
  const 白球 = 找球(局面, 0);
  if (!白球) return false;
  白球.x = x;
  白球.z = z;
  白球.vx = 0;
  白球.vz = 0;
  白球.已落袋 = false;
  局面.自由球 = false;
  return true;
}

export function 可击球(局面: 台球局面, 现在: number): boolean {
  return 局面.结束 === null && 局面.当前手 === '我' && !局面.自由球 && 现在 >= 局面.下次可击球毫秒;
}

function 判定落袋(球: 台球球): { 名称: 台球袋口名称; 判定: number } | null {
  for (const 袋 of 台球袋口表) {
    if (Math.hypot(球.x - 袋.x, 球.z - 袋.z) <= 袋.判定) return 袋;
  }
  return null;
}

function 最大球速(球列表: 台球球[]): number {
  let 最大 = 0;
  for (const 球 of 球列表) {
    if (球.已落袋) continue;
    最大 = Math.max(最大, Math.hypot(球.vx, 球.vz));
  }
  return 最大;
}

function 靠近袋口(球: 台球球): boolean {
  for (const 袋 of 台球袋口表) {
    if (Math.hypot(球.x - 袋.x, 球.z - 袋.z) <= 袋.判定 + 半径) return true;
  }
  return false;
}

function 处理库边(球: 台球球): boolean {
  const 近袋 = 靠近袋口(球);
  const 左 = -半长 + 半径;
  const 右 = 半长 - 半径;
  const 上 = -半宽 + 半径;
  const 下 = 半宽 - 半径;
  let 反弹 = false;
  if (球.x < 左) {
    球.x = 左;
    if (!近袋 && 球.vx < 0) {
      球.vx = -球.vx * 台球桌参数.库边恢复;
      反弹 = true;
    }
  }
  if (球.x > 右) {
    球.x = 右;
    if (!近袋 && 球.vx > 0) {
      球.vx = -球.vx * 台球桌参数.库边恢复;
      反弹 = true;
    }
  }
  if (球.z < 上) {
    球.z = 上;
    if (!近袋 && 球.vz < 0) {
      球.vz = -球.vz * 台球桌参数.库边恢复;
      反弹 = true;
    }
  }
  if (球.z > 下) {
    球.z = 下;
    if (!近袋 && 球.vz > 0) {
      球.vz = -球.vz * 台球桌参数.库边恢复;
      反弹 = true;
    }
  }
  return 反弹;
}

function 处理球球碰撞(甲: 台球球, 乙: 台球球): boolean {
  const dx = 乙.x - 甲.x;
  const dz = 乙.z - 甲.z;
  const 距离 = Math.hypot(dx, dz);
  if (距离 >= 2 * 半径 || 距离 <= 0) return false;
  const 法x = dx / 距离;
  const 法z = dz / 距离;
  const 重叠 = 2 * 半径 - 距离;
  甲.x -= 法x * 重叠 / 2;
  甲.z -= 法z * 重叠 / 2;
  乙.x += 法x * 重叠 / 2;
  乙.z += 法z * 重叠 / 2;
  const 相对x = 乙.vx - 甲.vx;
  const 相对z = 乙.vz - 甲.vz;
  const 法向 = 相对x * 法x + 相对z * 法z;
  if (法向 < 0) {
    const 冲量 = -(1 + 台球桌参数.球球恢复) * 法向 / 2;
    甲.vx -= 冲量 * 法x;
    甲.vz -= 冲量 * 法z;
    乙.vx += 冲量 * 法x;
    乙.vz += 冲量 * 法z;
  }
  return true;
}

function 施加摩擦(局面: 台球局面, dt: number): void {
  for (const 球 of 局面.球) {
    if (球.已落袋) continue;
    const 速度 = Math.hypot(球.vx, 球.vz);
    if (速度 <= 0) continue;
    const 新速度 = 速度 - 台球桌参数.滚动减速度 * dt;
    if (新速度 <= 0.01) {
      球.vx = 0;
      球.vz = 0;
      continue;
    }
    const 比例 = 新速度 / 速度;
    球.vx *= 比例;
    球.vz *= 比例;
  }
}

interface 物理结果 {
  落袋: 台球落袋项[];
  首碰: number | null;
  白球碰库次数: number;
  三库在落袋前: boolean;
}

function 推进物理(局面: 台球局面): 物理结果 {
  const 落袋: 台球落袋项[] = [];
  let 首碰: number | null = null;
  let 白球碰库次数 = 0;
  let 首次落袋步 = -1;
  let 第三次碰库步 = -1;
  let 步数 = 0;
  let 时间 = 0;
  while (步数 < 台球桌参数.单杆步数上限 && 时间 < 台球桌参数.单杆秒上限) {
    const 最大速度 = 最大球速(局面.球);
    if (最大速度 <= 0.001) break;
    const dt = Math.min(1 / 240, 半径 / (2 * 最大速度));
    for (const 球 of 局面.球) {
      if (球.已落袋) continue;
      球.x += 球.vx * dt;
      球.z += 球.vz * dt;
    }
    for (const 球 of 局面.球) {
      if (球.已落袋) continue;
      const 袋 = 判定落袋(球);
      if (袋) {
        球.已落袋 = true;
        球.vx = 0;
        球.vz = 0;
        落袋.push({ 号: 球.号, 袋: 袋.名称 });
        if (首次落袋步 < 0) 首次落袋步 = 步数;
      }
    }
    for (const 球 of 局面.球) {
      if (球.已落袋) continue;
      if (处理库边(球) && 球.号 === 0) {
        白球碰库次数 += 1;
        if (白球碰库次数 === 3 && 第三次碰库步 < 0) 第三次碰库步 = 步数;
      }
    }
    for (let 甲 = 0; 甲 < 局面.球.length; 甲++) {
      for (let 乙 = 甲 + 1; 乙 < 局面.球.length; 乙++) {
        const 球甲 = 局面.球[甲];
        const 球乙 = 局面.球[乙];
        if (球甲.已落袋 || 球乙.已落袋) continue;
        const 碰撞 = 处理球球碰撞(球甲, 球乙);
        if (碰撞 && 首碰 === null && (球甲.号 === 0 || 球乙.号 === 0)) {
          首碰 = 球甲.号 === 0 ? 球乙.号 : 球甲.号;
        }
      }
    }
    施加摩擦(局面, dt);
    步数 += 1;
    时间 += dt;
  }
  for (const 球 of 局面.球) {
    if (球.已落袋) continue;
    球.x = Math.min(半长 - 半径, Math.max(-半长 + 半径, 球.x));
    球.z = Math.min(半宽 - 半径, Math.max(-半宽 + 半径, 球.z));
  }
  const 三库在落袋前 = 第三次碰库步 >= 0 && 首次落袋步 >= 0 && 第三次碰库步 < 首次落袋步;
  return { 落袋, 首碰, 白球碰库次数, 三库在落袋前 };
}

export function 计算定组(落袋球号: readonly number[]): 台球花色 {
  const 组 = new Set<台球花色>();
  for (const 号 of 落袋球号) {
    const 花色 = 球组(号);
    if (花色 !== '开放') 组.add(花色);
  }
  if (组.size !== 1) return '开放';
  return [...组][0];
}

export function 判定八号(开球: boolean, 清台前: boolean, 本杆清台: boolean, 白球落袋: boolean): '我方胜' | '我方负' {
  if (白球落袋) return '我方负';
  if (开球) return '我方胜';
  if (清台前 || 本杆清台) return '我方胜';
  return '我方负';
}

function 电脑放置白球(局面: 台球局面): boolean {
  if (放置白球(局面, -四分之一长, 0)) return true;
  for (let x = -1.2; x <= 1.2; x += 0.2) {
    for (let z = -0.55; z <= 0.55; z += 0.1) {
      if (放置白球(局面, x, z)) return true;
    }
  }
  return false;
}

function 取随机值(抽样: () => number): number {
  const 值 = 抽样();
  return Number.isFinite(值) ? Math.min(0.999999, Math.max(0, 值)) : 0.5;
}

function 最近球(白球: 台球球, 候选: 台球球[]): 台球球 {
  let 最近 = 候选[0];
  let 最近距离 = Math.hypot(最近.x - 白球.x, 最近.z - 白球.z);
  for (const 球 of 候选) {
    const 距离 = Math.hypot(球.x - 白球.x, 球.z - 白球.z);
    if (距离 < 最近距离) {
      最近 = 球;
      最近距离 = 距离;
    }
  }
  return 最近;
}

export function 选择电脑击球(局面: 台球局面, 抽样: () => number): { 角度: number; 力度: number } {
  const 白球 = 找球(局面, 0);
  if (!白球) return { 角度: 0, 力度: 0.3 };
  if (局面.击球序号 === 0) return { 角度: Math.atan2(-白球.z, 四分之一长 - 白球.x), 力度: 0.95 };
  const 组 = 局面.对手花色;
  let 候选 = 组 === '开放'
    ? 局面.球.filter(球 => !球.已落袋 && 球.号 >= 1 && 球.号 <= 15 && 球.号 !== 8)
    : 局面.球.filter(球 => !球.已落袋 && 球组(球.号) === 组);
  if (候选.length === 0) 候选 = 局面.球.filter(球 => !球.已落袋 && 球.号 === 8);
  if (候选.length === 0) return { 角度: 0, 力度: 0.3 };
  let 最佳角度: number | null = null;
  let 最佳距离 = Number.POSITIVE_INFINITY;
  for (const 目标 of 候选) {
    for (const 袋 of 台球袋口表) {
      const 目标到袋 = Math.hypot(袋.x - 目标.x, 袋.z - 目标.z);
      if (目标到袋 <= 2 * 半径) continue;
      const 法x = (袋.x - 目标.x) / 目标到袋;
      const 法z = (袋.z - 目标.z) / 目标到袋;
      const 鬼x = 目标.x - 法x * 2 * 半径;
      const 鬼z = 目标.z - 法z * 2 * 半径;
      if (!在台面内(鬼x, 鬼z)) continue;
      if (!路径畅通(局面, 白球.x, 白球.z, 鬼x, 鬼z, [0, 目标.号])) continue;
      if (!路径畅通(局面, 目标.x, 目标.z, 袋.x, 袋.z, [目标.号])) continue;
      const 白球到鬼 = Math.hypot(鬼x - 白球.x, 鬼z - 白球.z);
      const 距离 = 白球到鬼 + 目标到袋;
      if (距离 < 最佳距离) {
        最佳距离 = 距离;
        最佳角度 = Math.atan2(鬼z - 白球.z, 鬼x - 白球.x);
      }
    }
  }
  let 角度: number;
  let 距离值: number;
  if (最佳角度 === null) {
    const 最近 = 最近球(白球, 候选);
    角度 = Math.atan2(最近.z - 白球.z, 最近.x - 白球.x);
    距离值 = Math.hypot(最近.x - 白球.x, 最近.z - 白球.z);
  } else {
    角度 = 最佳角度;
    距离值 = 最佳距离;
  }
  const 噪声角 = (取随机值(抽样) - 0.5) * 0.03;
  const 噪声力 = (取随机值(抽样) - 0.5) * 0.08;
  const 力度 = Math.max(0.15, Math.min(0.95, 0.25 + 距离值 / 4 + 噪声力));
  return { 角度: 角度 + 噪声角, 力度 };
}

function 内部击球(局面: 台球局面, 角度: number, 力度: number, 现在: number): 台球击球结果 {
  const 白球 = 找球(局面, 0);
  const 射手 = 局面.当前手;
  const 射手花色 = 射手的组(局面);
  const 对方组 = 射手的对方组(局面);
  const 本杆开球 = 局面.击球序号 === 0;
  const 本组剩余前 = 射手花色 === '开放' ? 0 : 剩余组球(局面, 射手花色);
  if (白球) {
    const 初速 = 台球桌参数.最小初速 + 力度 * (台球桌参数.最大初速 - 台球桌参数.最小初速);
    白球.vx = Math.cos(角度) * 初速;
    白球.vz = Math.sin(角度) * 初速;
  }
  const 物理 = 推进物理(局面);
  const 落袋号 = 物理.落袋.map(项 => 项.号);
  const 落袋非白 = 落袋号.filter(号 => 号 !== 0);
  const 八号落袋 = 落袋号.includes(8);
  const 白球落袋 = 落袋号.includes(0);
  const 违例: 台球违例原因[] = [];
  if (白球落袋) 违例.push('白球落袋');
  else if (物理.首碰 === null) 违例.push('空杆');
  else if (物理.首碰 === 8) {
    if (!(射手花色 !== '开放' && 本组剩余前 === 0)) 违例.push('先碰8号');
  } else if (射手花色 !== '开放' && 本组剩余前 > 0 && 球组(物理.首碰) !== 射手花色) {
    违例.push('先碰对方球');
  } else if (射手花色 !== '开放' && 本组剩余前 === 0 && 物理.首碰 !== 8) {
    违例.push('先碰对方球');
  }
  const 打进对方球 = 射手花色 !== '开放' && 落袋号.some(号 => 号 !== 0 && 球组(号) === 对方组);
  let 我方花色后 = 局面.我方花色;
  let 对手花色后 = 局面.对手花色;
  const 定组 = 计算定组(落袋号);
  if (!八号落袋 && 违例.length === 0 && 射手花色 === '开放' && 定组 !== '开放') {
    if (射手 === '我') {
      我方花色后 = 定组;
      对手花色后 = 对方花色(定组);
    } else {
      对手花色后 = 定组;
      我方花色后 = 对方花色(定组);
    }
    局面.我方花色 = 我方花色后;
    局面.对手花色 = 对手花色后;
  }
  const 本组剩余后 = 射手花色 === '开放' ? 0 : 剩余组球(局面, 射手花色);
  const 本杆清台 = 射手花色 !== '开放' && 本组剩余前 > 0 && 本组剩余后 === 0 && 落袋非白.some(号 => 球组(号) === 射手花色);
  let 胜负: 台球胜负 = '进行中';
  if (八号落袋) {
    const 射手判定 = 判定八号(本杆开球, 射手花色 !== '开放' && 本组剩余前 === 0, 本杆清台, 白球落袋);
    if (射手 === '我') 胜负 = 射手判定;
    else 胜负 = 射手判定 === '我方胜' ? '我方负' : '我方胜';
  }
  if (胜负 !== '进行中') {
    局面.结束 = 胜负;
  }
  const 射手进球数 = 落袋非白.filter(号 => 号 !== 8 && (射手花色 === '开放' || 球组(号) === 射手花色)).length;
  if (射手 === '我') 局面.我方进球 += 射手进球数;
  else 局面.对手进球 += 射手进球数;
  let 换手 = false;
  let 自由球 = false;
  if (胜负 === '进行中') {
    if (违例.length > 0) {
      换手 = true;
      自由球 = true;
    } else {
      const 继续 = 射手花色 === '开放'
        ? 落袋非白.some(号 => 号 !== 8)
        : 落袋非白.some(号 => 球组(号) === 射手花色);
      if (!(继续 && !打进对方球)) 换手 = true;
    }
  }
  if (违例.length > 0 && 胜负 === '进行中') {
    if (射手 === '我') {
      局面.我方犯规 += 1;
      局面.我方连续犯规 += 1;
      if (局面.我方连续犯规 >= 台球桌参数.连续犯规上限) 局面.结束 = '我方负';
    } else {
      局面.对手犯规 += 1;
      局面.对手连续犯规 += 1;
      if (局面.对手连续犯规 >= 台球桌参数.连续犯规上限) 局面.结束 = '我方胜';
    }
  } else if (胜负 === '进行中') {
    if (射手 === '我') 局面.我方连续犯规 = 0;
    else 局面.对手连续犯规 = 0;
  }
  if (局面.结束 !== null) {
    换手 = false;
    if (胜负 === '进行中') 胜负 = 局面.结束;
  }
  if (换手) {
    局面.当前手 = 射手 === '我' ? '对手' : '我';
    局面.自由球 = 自由球;
  } else if (局面.结束 === null) {
    局面.自由球 = false;
  }
  if (白球落袋 && 局面.结束 === null) {
    const 球 = 找球(局面, 0);
    if (球) {
      球.已落袋 = false;
      球.x = -四分之一长;
      球.z = 0;
      球.vx = 0;
      球.vz = 0;
    }
  }
  if (射手 === '我' && 物理.三库在落袋前) 局面.三库达成 = true;
  局面.击球序号 += 1;
  局面.杆数 += 1;
  局面.开球 = false;
  局面.下次可击球毫秒 = 现在 + 台球桌参数.击球间隔毫秒;
  const 停球 = 局面.球.filter(球 => !球.已落袋).map(球 => ({ 号: 球.号, x: 球.x, z: 球.z }));
  局面.逐杆记录.push({
    击球序号: 局面.击球序号,
    手: 射手,
    进袋: 物理.落袋.map(项 => ({ 号: 项.号, 球型: 项.号 === 0 ? '白球' as const : 项.号 === 8 ? '8号' as const : 球组(项.号) === '花色' ? '花色' as const : '全色' as const, 袋: 项.袋 })),
    空杆: 物理.首碰 === null && !白球落袋,
    犯规: [...违例],
    首碰: 物理.首碰,
    换手
  });
  if (局面.逐杆记录.length > 12) 局面.逐杆记录.splice(0, 局面.逐杆记录.length - 12);
  return {
    落袋: 物理.落袋,
    首碰: 物理.首碰,
    白球碰库次数: 物理.白球碰库次数,
    白球落袋,
    打进对方球,
    停球,
    违例,
    换手,
    胜负,
    下一手: 局面.当前手,
    自由球: 局面.自由球,
    击球序号: 局面.击球序号,
    下次可击球毫秒: 局面.下次可击球毫秒,
    结束: 局面.结束 !== null
  };
}

export function 击球(局面: 台球局面, 角度: number, 力度: number, 现在: number): 台球击球结果 | null {
  if (!Number.isFinite(角度) || !Number.isFinite(力度)) return null;
  if (力度 < 0 || 力度 > 1) return null;
  if (!可击球(局面, 现在)) return null;
  return 内部击球(局面, 角度, 力度, 现在);
}

export function 推进台球(局面: 台球局面, 现在: number, 抽样: () => number): 台球推进事件 | null {
  if (局面.结束 !== null) return null;
  if (局面.当前手 === '我') {
    if (现在 <= 局面.下次可击球毫秒 + 台球桌参数.单杆时限毫秒) return null;
    局面.我方犯规 += 1;
    局面.我方连续犯规 += 1;
    if (局面.我方连续犯规 >= 台球桌参数.连续犯规上限) 局面.结束 = '我方负';
    if (局面.结束 === null) {
      局面.当前手 = '对手';
      局面.自由球 = true;
      局面.下次可击球毫秒 = 现在 + 台球桌参数.击球间隔毫秒;
    }
    return { 类型: '我方超时', 违例: '击球超时', 下一位: 局面.当前手, 结束: 局面.结束 };
  }
  if (现在 < 局面.下次可击球毫秒) return null;
  if (局面.自由球 && !电脑放置白球(局面)) return null;
  const 选择 = 选择电脑击球(局面, 抽样);
  const 结果 = 内部击球(局面, 选择.角度, 选择.力度, 现在);
  return { 类型: '电脑击球', 结果 };
}

export function 台球快照(局面: 台球局面, 现在: number): 台球快照 {
  return {
    球: 局面.球.filter(球 => !球.已落袋).map(球 => ({ 号: 球.号, x: 舍入(球.x), z: 舍入(球.z) })),
    我方花色: 局面.我方花色,
    对手花色: 局面.对手花色,
    当前手: 局面.当前手,
    自由球: 局面.自由球,
    可击球: 可击球(局面, 现在),
    开球: 局面.开球,
    下次可击球毫秒: 局面.下次可击球毫秒,
    我方犯规: 局面.我方犯规,
    对手犯规: 局面.对手犯规,
    我方进球: 局面.我方进球,
    对手进球: 局面.对手进球,
    杆数: 局面.杆数,
    击球序号: 局面.击球序号,
    对手编号: 局面.对手编号,
    胜负: 局面.结束,
    上一杆: 局面.逐杆记录[局面.逐杆记录.length - 1] ?? null,
    逐杆: 局面.逐杆记录.map(项 => ({ ...项, 进袋: 项.进袋.map(袋 => ({ ...袋 })), 犯规: [...项.犯规] }))
  };
}

export function 台球结束(局面: 台球局面): '我方胜' | '我方负' | null {
  return 局面.结束;
}
