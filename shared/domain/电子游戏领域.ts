export type 街机敌机类型 = '杂兵' | '精英';

export type 街机敌机 = {
  id: number;
  x: number;
  y: number;
  基准x: number;
  相位: number;
  振幅: number;
  速度: number;
  生命: number;
  分数: number;
  类型: 街机敌机类型;
  开火计时: number;
};

export type 街机子弹 = { id: number; x: number; y: number; 敌弹: boolean };

export type 街机结果 = '通关' | '失败' | '超时';

export type 街机会话 = {
  玩家id: string;
  场地id: string;
  玩家x: number;
  无敌到: number;
  命: number;
  分数: number;
  击落数: number;
  波次: number;
  本波总数: number;
  本波已生成: number;
  波间计时: number;
  生成计时: number;
  上次射击: number;
  敌机: 街机敌机[];
  子弹: 街机子弹[];
  阶段: '进行中' | '结束';
  结果: 街机结果 | null;
  开始毫秒: number;
  下一编号: number;
};

export type 街机输入 = { 移动: number; 开火: boolean };

export const 街机场地宽 = 100;
export const 街机场地高 = 150;
export const 街机玩家半径 = 4;
export const 街机玩家速度 = 62;
export const 街机玩家起始y = 12;
export const 街机子弹速度 = 140;
export const 街机射击间隔毫秒 = 180;
export const 街机子弹上限 = 5;
export const 街机初始命 = 3;
export const 街机无敌毫秒 = 1200;
export const 街机敌机半径 = 4;
export const 街机敌弹速度 = 70;
export const 街机掉命线 = -10;
export const 街机生成间隔毫秒 = 520;
export const 街机波间毫秒 = 1200;
export const 街机时限毫秒 = 5 * 60 * 1000;
export const 街机通关奖励每条命 = 25;

export type 街机波次 = { 数量: number; 速度: number; 振幅: number; 开火间隔毫秒: number };

export const 街机波次表: readonly 街机波次[] = Object.freeze([
  Object.freeze({ 数量: 8, 速度: 18, 振幅: 14, 开火间隔毫秒: 2200 }),
  Object.freeze({ 数量: 10, 速度: 22, 振幅: 20, 开火间隔毫秒: 1800 }),
  Object.freeze({ 数量: 12, 速度: 26, 振幅: 26, 开火间隔毫秒: 1500 })
]);

export const 街机总波数 = 街机波次表.length;

export function 建街机会话(玩家id: string, 场地id: string, 现在: number): 街机会话 {
  const 会话: 街机会话 = {
    玩家id,
    场地id,
    玩家x: 街机场地宽 / 2,
    无敌到: 现在,
    命: 街机初始命,
    分数: 0,
    击落数: 0,
    波次: 0,
    本波总数: 0,
    本波已生成: 0,
    波间计时: 0,
    生成计时: 0,
    上次射击: -Infinity,
    敌机: [],
    子弹: [],
    阶段: '进行中',
    结果: null,
    开始毫秒: 现在,
    下一编号: 1
  };
  开波(会话);
  return 会话;
}

function 开波(会话: 街机会话): void {
  const 波 = 街机波次表[会话.波次];
  if (!波) return;
  会话.本波总数 = 波.数量;
  会话.本波已生成 = 0;
  会话.生成计时 = 0;
}

function 结算结束(会话: 街机会话, 结果: 街机结果): void {
  会话.阶段 = '结束';
  会话.结果 = 结果;
  if (结果 === '通关') 会话.分数 += 会话.命 * 街机通关奖励每条命;
}

function 取波(会话: 街机会话): 街机波次 | null {
  return 街机波次表[会话.波次] ?? null;
}

function 生成敌机(会话: 街机会话, 抽样: () => number): void {
  const 波 = 取波(会话);
  if (!波) return;
  const 精英 = 会话.本波已生成 === 会话.本波总数 - 1;
  const 基准x = 12 + 抽样() * (街机场地宽 - 24);
  const id = 会话.下一编号++;
  会话.敌机.push({
    id,
    x: 基准x,
    y: 街机场地高 + 街机敌机半径,
    基准x,
    相位: 抽样() * Math.PI * 2,
    振幅: 精英 ? 波.振幅 * 0.5 : 波.振幅,
    速度: 波.速度 * (精英 ? 0.8 : 1),
    生命: 精英 ? 2 : 1,
    分数: 精英 ? 30 : 10,
    类型: 精英 ? '精英' : '杂兵',
    开火计时: 波.开火间隔毫秒 * (0.5 + 抽样())
  });
  会话.本波已生成++;
}

export function 街机推进(会话: 街机会话, 输入: 街机输入, dt: number, 现在: number, 抽样: () => number): void {
  if (会话.阶段 === '结束') return;
  if (现在 - 会话.开始毫秒 >= 街机时限毫秒) {
    结算结束(会话, '超时');
    return;
  }
  const 步长 = Number.isFinite(dt) && dt > 0 ? Math.min(0.5, dt) : 0;
  if (步长 === 0) return;
  const 移动 = Number.isFinite(输入.移动) ? Math.max(-1, Math.min(1, 输入.移动)) : 0;
  会话.玩家x = Math.max(街机玩家半径, Math.min(街机场地宽 - 街机玩家半径, 会话.玩家x + 移动 * 街机玩家速度 * 步长));
  const 开火 = 输入.开火 === true;
  if (开火 && 现在 - 会话.上次射击 >= 街机射击间隔毫秒 && 会话.子弹.filter(弹 => !弹.敌弹).length < 街机子弹上限) {
    会话.上次射击 = 现在;
    会话.子弹.push({ id: 会话.下一编号++, x: 会话.玩家x, y: 街机玩家起始y + 4, 敌弹: false });
  }
  const 波 = 取波(会话);
  if (波 && 会话.本波已生成 < 会话.本波总数 && 会话.波间计时 <= 0) {
    会话.生成计时 -= 步长 * 1000;
    if (会话.生成计时 <= 0) {
      生成敌机(会话, 抽样);
      会话.生成计时 = 街机生成间隔毫秒;
    }
  }
  for (const 弹 of 会话.子弹) 弹.y += (弹.敌弹 ? -街机敌弹速度 : 街机子弹速度) * 步长;
  会话.子弹 = 会话.子弹.filter(弹 => 弹.y > -6 && 弹.y < 街机场地高 + 8);
  for (const 机 of 会话.敌机) {
    机.相位 += 步长 * 1.8;
    机.y -= 机.速度 * 步长;
    机.x = 机.基准x + Math.sin(机.相位) * 机.振幅;
    机.开火计时 -= 步长 * 1000;
    if (波 && 机.开火计时 <= 0 && 机.y > 10 && 机.y < 街机场地高) {
      机.开火计时 = 波.开火间隔毫秒;
      会话.子弹.push({ id: 会话.下一编号++, x: 机.x, y: 机.y - 街机敌机半径, 敌弹: true });
    }
  }
  const 打掉的弹 = new Set<number>();
  const 打掉的机 = new Set<number>();
  for (const 弹 of 会话.子弹) {
    if (弹.敌弹 || 打掉的弹.has(弹.id)) continue;
    const 命中 = 会话.敌机.find(机 => !打掉的机.has(机.id) && Math.hypot(机.x - 弹.x, 机.y - 弹.y) <= 街机敌机半径 + 2);
    if (!命中) continue;
    打掉的弹.add(弹.id);
    命中.生命 -= 1;
    if (命中.生命 <= 0) {
      会话.分数 += 命中.分数;
      会话.击落数 += 1;
      打掉的机.add(命中.id);
    }
  }
  会话.子弹 = 会话.子弹.filter(弹 => !打掉的弹.has(弹.id));
  会话.敌机 = 会话.敌机.filter(机 => !打掉的机.has(机.id));
  const 未无敌 = 现在 >= 会话.无敌到;
  if (未无敌) {
    const 中弹 = 会话.子弹.find(弹 => 弹.敌弹 && Math.hypot(弹.x - 会话.玩家x, 弹.y - 街机玩家起始y) <= 街机玩家半径 + 2);
    if (中弹) {
      会话.子弹 = 会话.子弹.filter(弹 => 弹.id !== 中弹.id);
      会话.命 -= 1;
      会话.无敌到 = 现在 + 街机无敌毫秒;
    } else {
      const 撞机 = 会话.敌机.find(机 => Math.hypot(机.x - 会话.玩家x, 机.y - 街机玩家起始y) <= 街机敌机半径 + 街机玩家半径);
      if (撞机) {
        会话.敌机 = 会话.敌机.filter(机 => 机.id !== 撞机.id);
        会话.命 -= 1;
        会话.无敌到 = 现在 + 街机无敌毫秒;
      }
    }
  }
  const 漏过 = 会话.敌机.filter(机 => 机.y <= 街机掉命线);
  if (漏过.length > 0) {
    会话.命 -= 漏过.length;
    会话.敌机 = 会话.敌机.filter(机 => 机.y > 街机掉命线);
  }
  if (会话.命 <= 0) {
    会话.命 = 0;
    结算结束(会话, '失败');
    return;
  }
  if (会话.本波已生成 >= 会话.本波总数 && 会话.敌机.length === 0) {
    会话.波间计时 += 步长 * 1000;
    if (会话.波间计时 >= 街机波间毫秒) {
      会话.波次 += 1;
      if (会话.波次 >= 街机总波数) {
        结算结束(会话, '通关');
        return;
      }
      会话.波间计时 = 0;
      开波(会话);
    }
  }
}

export type 街机结算结果 = {
  得分: number;
  击落数: number;
  波次: number;
  通关: boolean;
  结果: 街机结果 | null;
  用时毫秒: number;
  剩余命: number;
};

export function 街机结算(会话: 街机会话, 现在: number): 街机结算结果 {
  return {
    得分: 会话.分数,
    击落数: 会话.击落数,
    波次: 会话.波次,
    通关: 会话.结果 === '通关',
    结果: 会话.结果,
    用时毫秒: Math.max(0, 现在 - 会话.开始毫秒),
    剩余命: 会话.命
  };
}

export function 街机快照(会话: 街机会话, 现在: number, 最高分 = 0): Record<string, unknown> {
  return {
    类型: '电子游戏',
    玩法id: '电子游戏',
    场地id: 会话.场地id,
    玩家x: Math.round(会话.玩家x * 10) / 10,
    命: 会话.命,
    分数: 会话.分数,
    击落数: 会话.击落数,
    波次: Math.min(街机总波数, 会话.波次 + 1),
    总波数: 街机总波数,
    本波剩余: Math.max(0, 会话.敌机.length),
    敌机: 会话.敌机.filter(机 => 机.y > -12).map(机 => ({ x: Math.round(机.x * 10) / 10, y: Math.round(机.y * 10) / 10, 类型: 机.类型 })),
    子弹: 会话.子弹.map(弹 => ({ x: Math.round(弹.x * 10) / 10, y: Math.round(弹.y * 10) / 10, 敌弹: 弹.敌弹 })),
    阶段: 会话.阶段,
    结果: 会话.结果,
    无敌: 现在 < 会话.无敌到,
    最高分: Math.max(0, Math.floor(最高分)),
    剩余毫秒: Math.max(0, 会话.开始毫秒 + 街机时限毫秒 - 现在)
  };
}
