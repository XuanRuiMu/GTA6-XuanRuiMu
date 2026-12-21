export type 近战招式 = '轻击' | '重击';
export type 闪避方向 = '前' | '后' | '左' | '右';
export type 近战阶段 = '待机' | '挥招' | '硬直' | '格挡' | '闪避' | '擒拿' | '被擒' | '锁喉' | '倒地' | '处决' | '反击';
export type 近战动作 = '格挡' | '闪避' | '反击' | '擒拿' | '锁喉';
export type 近战拒绝码 =
  | '无武器'
  | '体力不足'
  | '硬直中'
  | '窗口过期'
  | '距离不符'
  | '角度不符'
  | '目标无效'
  | '倒地中'
  | '已被擒'
  | '不可处决'
  | '处决中'
  | '非有限输入';
export type 受击结果 = '命中' | '格挡' | '完美格挡' | '闪避' | '击倒' | '落空';

export type 近战动作数值 = Readonly<{
  判定窗口毫秒: number;
  耐力消耗: number;
  伤害倍率: number;
  硬直毫秒: number;
  距离米: number;
  完美窗口毫秒: number;
  空手伤害倍率: number;
}>;

export const 近战动作数值表: Readonly<Record<近战动作, 近战动作数值>> = Object.freeze({
  格挡: Object.freeze({ 判定窗口毫秒: 1200, 耐力消耗: 6, 伤害倍率: 0.25, 硬直毫秒: 360, 距离米: 1.8, 完美窗口毫秒: 180, 空手伤害倍率: 0.55 }),
  闪避: Object.freeze({ 判定窗口毫秒: 220, 耐力消耗: 18, 伤害倍率: 0, 硬直毫秒: 380, 距离米: 2.2, 完美窗口毫秒: 0, 空手伤害倍率: 0 }),
  反击: Object.freeze({ 判定窗口毫秒: 800, 耐力消耗: 0, 伤害倍率: 1.35, 硬直毫秒: 900, 距离米: 2.4, 完美窗口毫秒: 0, 空手伤害倍率: 0 }),
  擒拿: Object.freeze({ 判定窗口毫秒: 6000, 耐力消耗: 15, 伤害倍率: 0, 硬直毫秒: 0, 距离米: 1.25, 完美窗口毫秒: 0, 空手伤害倍率: 0 }),
  锁喉: Object.freeze({ 判定窗口毫秒: 6000, 耐力消耗: 15, 伤害倍率: 1.2, 硬直毫秒: 320, 距离米: 1.25, 完美窗口毫秒: 0, 空手伤害倍率: 0 })
});

export const 锁喉压制参数 = Object.freeze({ 连打硬直毫秒: 320, 连打体力消耗: 5, 致昏毫秒: 1400, 连打上限次: 8 });

export const 近战基础表 = Object.freeze({
  轻击: Object.freeze({ 冷却毫秒: 600, 距离米: 1.8, 半角弧度: Math.PI / 3, 出招毫秒: 200 }),
  重击: Object.freeze({ 冷却毫秒: 1000, 距离米: 1.9, 半角弧度: Math.PI / 4, 出招毫秒: 320 })
});

export const 轻击段表 = Object.freeze([
  Object.freeze({ 段: 1, 伤害: 15, 硬直毫秒: 420, 位移米: 0.25, 体力消耗: 0, 击倒: false, 击退米: 0.18 }),
  Object.freeze({ 段: 2, 伤害: 18, 硬直毫秒: 480, 位移米: 0.35, 体力消耗: 4, 击倒: false, 击退米: 0.26 }),
  Object.freeze({ 段: 3, 伤害: 24, 硬直毫秒: 620, 位移米: 0.45, 体力消耗: 8, 击倒: true, 击退米: 0.42 })
]);

export const 重击定义 = Object.freeze({ 伤害: 27, 硬直毫秒: 620, 位移米: 0.4, 体力消耗: 12, 击倒: false, 击退米: 0.55, 破防: true });

export const 体力输出参数 = Object.freeze({ 体力上限: 100, 最低系数: 0.6 });

export function 体力输出系数(体力: number): number {
  const 值 = Number(体力);
  if (!Number.isFinite(值)) return 体力输出参数.最低系数;
  if (值 <= 0) return 体力输出参数.最低系数;
  if (值 >= 体力输出参数.体力上限) return 1;
  return 体力输出参数.最低系数 + (1 - 体力输出参数.最低系数) * (值 / 体力输出参数.体力上限);
}

export const 连段窗口毫秒 = 420;

export const 锁喉连打伤害 = Math.round(轻击段表[0].伤害 * 近战动作数值表.锁喉.伤害倍率);

export const 兵器参数 = Object.freeze({
  格挡持械减伤: 1 - 近战动作数值表.格挡.伤害倍率,
  格挡空手减伤: 1 - 近战动作数值表.格挡.空手伤害倍率,
  格挡硬直缩放: 0.6,
  格挡移动系数: 0.35,
  格挡持续毫秒: 近战动作数值表.格挡.判定窗口毫秒,
  完美格挡窗口毫秒: 近战动作数值表.格挡.完美窗口毫秒,
  完美格挡硬直毫秒: 近战动作数值表.反击.硬直毫秒,
  完美格挡反击窗口毫秒: 近战动作数值表.反击.判定窗口毫秒,
  完美格挡噪音半径米: 4,
  空手格挡体力消耗: 近战动作数值表.格挡.耐力消耗
});

export const 闪避参数 = Object.freeze({
  无敌毫秒: 近战动作数值表.闪避.判定窗口毫秒,
  时长毫秒: 近战动作数值表.闪避.硬直毫秒,
  冷却毫秒: 650,
  体力消耗: 近战动作数值表.闪避.耐力消耗,
  距离表: Object.freeze({ 前: 2.2, 后: 1.6, 左: 1.8, 右: 1.8 } as Record<闪避方向, number>)
});

export const 反击参数 = Object.freeze({
  伤害倍率: 近战动作数值表.反击.伤害倍率,
  距离米: 近战动作数值表.反击.距离米,
  硬直毫秒: 近战动作数值表.反击.硬直毫秒,
  体力消耗: 近战动作数值表.反击.耐力消耗
});

export const 擒拿挣脱窗口毫秒 = 900;

export const 擒拿参数 = Object.freeze({
  距离米: 近战动作数值表.擒拿.距离米,
  半角弧度: Math.PI / 3,
  体力消耗: 近战动作数值表.擒拿.耐力消耗,
  持续毫秒: 近战动作数值表.擒拿.判定窗口毫秒,
  挣脱体力: 25,
  挣脱窗口毫秒: 擒拿挣脱窗口毫秒,
  锁喉拖行速度系数: 0.45,
  深角余弦: -0.5,
  脱离距离米: 2.4
});

export const 处决参数 = Object.freeze({
  距离米: 1.4,
  硬直毫秒: 1400,
  体力消耗: 20,
  一击必杀: true,
  环境距离米: 1.6,
  环境提示半径米: 2.4,
  守卫阶段: Object.freeze(['硬直', '被擒', '锁喉', '倒地', '挥招', '闪避'] as const),
  守卫码: Object.freeze({ 硬直: '硬直中', 被擒: '已被擒', 锁喉: '已被擒', 倒地: '倒地中', 挥招: '窗口过期', 闪避: '窗口过期' } as Record<string, 近战拒绝码>)
});

export const 倒地参数 = Object.freeze({ 时长毫秒: 3200, 追击伤害倍率: 1.5, 追击体力消耗: 6, 起身硬直毫秒: 320 });

export const 近战噪音半径米: Readonly<Record<近战招式 | '处决' | '擒拿', number>> = Object.freeze({ 轻击: 6, 重击: 11, 处决: 14, 擒拿: 5 });

export const 近战拒绝文案键: Readonly<Record<近战拒绝码, string>> = Object.freeze({
  无武器: '战斗.近战.无武器',
  体力不足: '战斗.近战.体力不足',
  硬直中: '战斗.近战.硬直中',
  窗口过期: '战斗.近战.窗口过期',
  距离不符: '战斗.近战.距离不符',
  角度不符: '战斗.近战.角度不符',
  目标无效: '战斗.近战.目标无效',
  倒地中: '战斗.近战.倒地中',
  已被擒: '战斗.近战.已被擒',
  不可处决: '战斗.近战.不可处决',
  处决中: '战斗.近战.处决中',
  非有限输入: '战斗.近战.非有限输入'
});

export type 近战状态 = {
  阶段: 近战阶段;
  阶段到: number;
  出招冷却到: number;
  连段段数: number;
  连段窗口到: number;
  无敌到: number;
  格挡开始时刻: number;
  格挡到: number;
  反击到: number;
  倒地到: number;
  擒拿目标: string | null;
  被擒住: boolean;
  锁喉中: boolean;
  锁喉开始时刻: number;
  上次招式: 近战招式 | null;
};

export function 新建近战状态(): 近战状态 {
  return {
    阶段: '待机',
    阶段到: 0,
    出招冷却到: 0,
    连段段数: 0,
    连段窗口到: 0,
    无敌到: 0,
    格挡开始时刻: Number.NEGATIVE_INFINITY,
    格挡到: 0,
    反击到: 0,
    倒地到: 0,
    擒拿目标: null,
    被擒住: false,
    锁喉中: false,
    锁喉开始时刻: Number.NEGATIVE_INFINITY,
    上次招式: null
  };
}

export function 克隆近战状态(状态: 近战状态): 近战状态 {
  return { ...状态 };
}

export function 是近战招式(值: unknown): 值 is 近战招式 {
  return 值 === '轻击' || 值 === '重击';
}

export function 是闪避方向(值: unknown): 值 is 闪避方向 {
  return 值 === '前' || 值 === '后' || 值 === '左' || 值 === '右';
}

export function 推进近战(状态: 近战状态, 现在: number): 近战状态 {
  const 下一 = 克隆近战状态(状态);
  const 时刻 = Number.isFinite(现在) ? 现在 : 0;
  if (下一.阶段 === '待机') {
    if (下一.倒地到 <= 时刻 && 下一.连段窗口到 <= 时刻 && 下一.连段段数 !== 0) 下一.连段段数 = 0;
    return 下一;
  }
  if (下一.阶段 === '被擒' || 下一.阶段 === '锁喉') {
    if (下一.阶段到 > 0 && 下一.阶段到 <= 时刻) return 结束擒拿状态(下一);
    return 下一;
  }
  if (下一.阶段 === '倒地') {
    if (下一.倒地到 <= 时刻) {
      下一.阶段 = '待机';
      下一.阶段到 = 0;
      下一.倒地到 = 0;
    }
    return 下一;
  }
  if (下一.阶段到 <= 时刻) {
    下一.阶段 = '待机';
    下一.阶段到 = 0;
  }
  return 下一;
}

export type 擒拿终止 = '超时' | '施术者被打断' | '目标死亡' | '目标脱离';

export function 结束擒拿状态(状态: 近战状态): 近战状态 {
  const 下一 = 克隆近战状态(状态);
  下一.阶段 = '待机';
  下一.阶段到 = 0;
  下一.被擒住 = false;
  下一.锁喉中 = false;
  下一.擒拿目标 = null;
  return 下一;
}

export function 应终止擒拿(输入: { 持有: 近战状态; 现在: number; 目标存活: boolean; 距离米: number }): 擒拿终止 | null {
  const 持有 = 输入?.持有;
  const 现在 = Number(输入?.现在);
  if (!持有 || !处于擒拿(持有) || !Number.isFinite(现在)) return null;
  if (持有.阶段到 > 0 && 现在 >= 持有.阶段到) return '超时';
  if (输入.目标存活 !== true) return '目标死亡';
  const 距离 = Number(输入.距离米);
  if (Number.isFinite(距离) && 距离 > 擒拿参数.脱离距离米) return '目标脱离';
  return null;
}

export function 处于倒地(状态: 近战状态, 现在: number): boolean {
  return 状态.倒地到 > 现在 || 状态.阶段 === '倒地';
}

export function 处于无敌(状态: 近战状态, 现在: number): boolean {
  return 状态.无敌到 > 现在 && 状态.阶段 !== '倒地';
}

export function 处于擒拿(状态: 近战状态): boolean {
  return 状态.阶段 === '擒拿' || 状态.阶段 === '锁喉';
}

export type 起手输入 = { 现在: number; 体力: number; 持械: boolean; 招式: unknown };

export type 起手结果 =
  | {
      通过: true;
      状态: 近战状态;
      招式: 近战招式;
      段: number;
      伤害: number;
      硬直毫秒: number;
      位移米: number;
      击倒: boolean;
      击退米: number;
      破防: boolean;
      消耗体力: number;
      冷却毫秒: number;
      距离米: number;
      半角弧度: number;
      反击: boolean;
      噪音半径米: number;
    }
  | { 通过: false; 码: 近战拒绝码; 状态: 近战状态 };

export function 起手近战(状态: 近战状态, 输入: 起手输入): 起手结果 {
  const 现在 = Number(输入.现在);
  const 体力 = Number(输入.体力);
  if (!Number.isFinite(现在) || !Number.isFinite(体力) || !是近战招式(输入.招式)) {
    return { 通过: false, 码: '非有限输入', 状态 };
  }
  const 当前 = 推进近战(状态, 现在);
  if (输入.持械) return { 通过: false, 码: '无武器', 状态: 当前 };
  if (当前.阶段 === '倒地' || 当前.倒地到 > 现在) return { 通过: false, 码: '倒地中', 状态: 当前 };
  if (当前.阶段 === '被擒' || 当前.阶段 === '锁喉') return { 通过: false, 码: '已被擒', 状态: 当前 };
  if (当前.阶段 === '处决') return { 通过: false, 码: '处决中', 状态: 当前 };
  if (当前.阶段 === '硬直') return { 通过: false, 码: '硬直中', 状态: 当前 };
  if (当前.阶段 === '擒拿' || 当前.阶段 === '挥招' || 当前.阶段 === '闪避') {
    return { 通过: false, 码: '窗口过期', 状态: 当前 };
  }
  if (现在 < 当前.出招冷却到) return { 通过: false, 码: '窗口过期', 状态: 当前 };
  const 招式 = 输入.招式;
  const 基础 = 近战基础表[招式];
  const 反击 = 当前.反击到 > 现在;
  let 段 = 1;
  let 伤害: number;
  let 硬直毫秒: number;
  let 位移米: number;
  let 击倒: boolean;
  let 击退米: number;
  let 消耗体力: number;
  if (招式 === '轻击') {
    段 = 当前.连段窗口到 > 现在 ? 当前.连段段数 % 轻击段表.length + 1 : 1;
    const 档 = 轻击段表[段 - 1];
    伤害 = 档.伤害;
    硬直毫秒 = 档.硬直毫秒;
    位移米 = 档.位移米;
    击倒 = 档.击倒;
    击退米 = 档.击退米;
    消耗体力 = 档.体力消耗;
  } else {
    伤害 = 重击定义.伤害;
    硬直毫秒 = 重击定义.硬直毫秒;
    位移米 = 重击定义.位移米;
    击倒 = 重击定义.击倒;
    击退米 = 重击定义.击退米;
    消耗体力 = 重击定义.体力消耗;
  }
  if (反击) {
    段 = 1;
    消耗体力 = 反击参数.体力消耗;
    伤害 = Math.round(伤害 * 反击参数.伤害倍率);
    硬直毫秒 = Math.max(硬直毫秒, 反击参数.硬直毫秒);
    击倒 = false;
  }
  if (体力 < 消耗体力) return { 通过: false, 码: '体力不足', 状态: 当前 };
  const 下一 = 克隆近战状态(当前);
  下一.阶段 = '挥招';
  下一.阶段到 = 现在 + 基础.出招毫秒;
  下一.出招冷却到 = 现在 + 基础.冷却毫秒;
  下一.上次招式 = 招式;
  下一.连段段数 = 招式 === '轻击' ? 段 : 0;
  下一.连段窗口到 = 招式 === '轻击' ? 现在 + 基础.冷却毫秒 + 连段窗口毫秒 : 0;
  if (反击) 下一.反击到 = 0;
  return {
    通过: true,
    状态: 下一,
    招式,
    段,
    伤害,
    硬直毫秒,
    位移米,
    击倒,
    击退米,
    破防: 反击 || (招式 === '重击' && 重击定义.破防),
    消耗体力,
    冷却毫秒: 基础.冷却毫秒,
    距离米: 反击 ? Math.max(基础.距离米, 反击参数.距离米) : 基础.距离米,
    半角弧度: 基础.半角弧度,
    反击,
    噪音半径米: 近战噪音半径米[招式]
  };
}

export function 开始格挡(状态: 近战状态, 现在: number): 近战状态 | 近战拒绝码 {
  if (!Number.isFinite(现在)) return '非有限输入';
  const 当前 = 推进近战(状态, 现在);
  if (当前.阶段 === '倒地' || 当前.倒地到 > 现在) return '倒地中';
  if (当前.阶段 === '被擒' || 当前.阶段 === '锁喉') return '已被擒';
  if (当前.阶段 === '处决' || 当前.阶段 === '硬直') return '硬直中';
  const 下一 = 克隆近战状态(当前);
  下一.阶段 = '格挡';
  下一.格挡开始时刻 = 现在;
  下一.格挡到 = 现在 + 兵器参数.格挡持续毫秒;
  下一.阶段到 = 下一.格挡到;
  return 下一;
}

export function 结束格挡(状态: 近战状态, 现在: number): 近战状态 {
  const 当前 = 推进近战(状态, 现在);
  if (当前.阶段 !== '格挡') return 当前;
  const 下一 = 克隆近战状态(当前);
  下一.阶段 = '待机';
  下一.阶段到 = 0;
  下一.格挡到 = 0;
  return 下一;
}

export type 闪避结果 = { 通过: true; 状态: 近战状态; 距离米: number; 消耗体力: number } | { 通过: false; 码: 近战拒绝码; 状态: 近战状态 };

export function 闪避单位向量(朝向: number, 方向: 闪避方向): { x: number; z: number } {
  const 角 = Number.isFinite(朝向) ? 朝向 : 0;
  const 表: Record<闪避方向, number> = { 前: 0, 右: Math.PI / 2, 后: Math.PI, 左: -Math.PI / 2 };
  const 绝对 = 角 + 表[方向];
  return { x: Math.sin(绝对), z: Math.cos(绝对) };
}

export function 起手闪避(状态: 近战状态, 输入: { 现在: number; 体力: number; 方向: unknown }): 闪避结果 {
  const 现在 = Number(输入.现在);
  const 体力 = Number(输入.体力);
  if (!Number.isFinite(现在) || !Number.isFinite(体力) || !是闪避方向(输入.方向)) return { 通过: false, 码: '非有限输入', 状态 };
  const 当前 = 推进近战(状态, 现在);
  if (当前.阶段 === '倒地' || 当前.倒地到 > 现在) return { 通过: false, 码: '倒地中', 状态: 当前 };
  if (当前.阶段 === '被擒' || 当前.阶段 === '锁喉') return { 通过: false, 码: '已被擒', 状态: 当前 };
  if (当前.阶段 === '处决') return { 通过: false, 码: '处决中', 状态: 当前 };
  if (体力 < 闪避参数.体力消耗) return { 通过: false, 码: '体力不足', 状态: 当前 };
  const 下一 = 克隆近战状态(当前);
  下一.阶段 = '闪避';
  下一.阶段到 = 现在 + 闪避参数.时长毫秒;
  下一.无敌到 = 现在 + 闪避参数.无敌毫秒;
  下一.出招冷却到 = Math.max(下一.出招冷却到, 现在 + 闪避参数.冷却毫秒);
  return { 通过: true, 状态: 下一, 距离米: 闪避参数.距离表[输入.方向], 消耗体力: 闪避参数.体力消耗 };
}

export type 命中输入 = {
  现在: number;
  攻击者位置: { x: number; z: number };
  攻击者朝向: number;
  目标位置: { x: number; z: number };
  距离上限米: number;
  半角弧度: number;
  伤害: number;
  硬直毫秒: number;
  击退米: number;
  破防: boolean;
  击倒: boolean;
  目标状态: 近战状态;
  目标持械格挡: boolean;
  目标体力: number;
  强制命中: boolean;
};

export type 命中结算 = {
  结果: 受击结果;
  距离米: number;
  伤害: number;
  硬直毫秒: number;
  击退米: number;
  目标状态: 近战状态;
  攻击者硬直毫秒: number;
  反击窗口到: number;
  消耗体力: number;
};

export function 距离与朝向(攻击者位置: { x: number; z: number }, 朝向: number, 目标位置: { x: number; z: number }): { 距离米: number; 朝向余弦: number } {
  const dx = Number(目标位置.x) - Number(攻击者位置.x);
  const dz = Number(目标位置.z) - Number(攻击者位置.z);
  const 距离米 = Math.hypot(dx, dz);
  if (!Number.isFinite(距离米)) return { 距离米: Number.POSITIVE_INFINITY, 朝向余弦: -1 };
  if (距离米 < 1e-6) return { 距离米: 0, 朝向余弦: 1 };
  const 前 = { x: Math.sin(Number(朝向) || 0), z: Math.cos(Number(朝向) || 0) };
  return { 距离米, 朝向余弦: (dx * 前.x + dz * 前.z) / 距离米 };
}

export function 在扇形内(距离米: number, 朝向余弦: number, 距离上限米: number, 半角弧度: number, 碰撞半径米 = 0.45): boolean {
  if (!Number.isFinite(距离米) || !Number.isFinite(朝向余弦)) return false;
  if (距离米 > 距离上限米 + 碰撞半径米) return false;
  return 朝向余弦 >= Math.cos(半角弧度);
}

export function 判定命中(输入: 命中输入): 命中结算 {
  const 现在 = Number(输入.现在);
  const 目标状态 = 推进近战(输入.目标状态, 现在);
  const { 距离米, 朝向余弦 } = 距离与朝向(输入.攻击者位置, 输入.攻击者朝向, 输入.目标位置);
  const 空结算: 命中结算 = { 结果: '落空', 距离米, 伤害: 0, 硬直毫秒: 0, 击退米: 0, 目标状态, 攻击者硬直毫秒: 0, 反击窗口到: 0, 消耗体力: 0 };
  if (!Number.isFinite(现在) || !Number.isFinite(输入.伤害)) return 空结算;
  if (!输入.强制命中 && !在扇形内(距离米, 朝向余弦, 输入.距离上限米, 输入.半角弧度)) return 空结算;
  if (处于无敌(目标状态, 现在)) return { ...空结算, 结果: '闪避' };
  const 基础伤害 = Math.max(0, 输入.伤害);
  if (目标状态.阶段 === '格挡' && 目标状态.格挡到 > 现在 && !输入.破防 && 现在 - 目标状态.格挡开始时刻 <= 兵器参数.完美格挡窗口毫秒) {
    const 下一 = 克隆近战状态(目标状态);
    下一.阶段 = '待机';
    下一.阶段到 = 0;
    下一.格挡到 = 0;
    下一.反击到 = 现在 + 兵器参数.完美格挡反击窗口毫秒;
    return {
      结果: '完美格挡',
      距离米,
      伤害: 0,
      硬直毫秒: 0,
      击退米: 0,
      目标状态: 下一,
      攻击者硬直毫秒: 兵器参数.完美格挡硬直毫秒,
      反击窗口到: 下一.反击到,
      消耗体力: 0
    };
  }
  const 格挡中 = 目标状态.阶段 === '格挡' && 目标状态.格挡到 > 现在;
  if (格挡中 && !输入.破防) {
    const 减伤 = 输入.目标持械格挡 ? 兵器参数.格挡持械减伤 : 兵器参数.格挡空手减伤;
    const 伤害 = Math.max(1, Math.round(基础伤害 * (1 - 减伤)));
    const 下一 = 克隆近战状态(目标状态);
    下一.阶段 = '硬直';
    下一.阶段到 = 现在 + Math.round(输入.硬直毫秒 * 兵器参数.格挡硬直缩放);
    下一.格挡到 = 0;
    return {
      结果: '格挡',
      距离米,
      伤害,
      硬直毫秒: Math.round(输入.硬直毫秒 * 兵器参数.格挡硬直缩放),
      击退米: 输入.击退米 * 兵器参数.格挡硬直缩放,
      目标状态: 下一,
      攻击者硬直毫秒: 0,
      反击窗口到: 0,
      消耗体力: 输入.目标持械格挡 ? 0 : 兵器参数.空手格挡体力消耗
    };
  }
  const 倒地 = 处于倒地(目标状态, 现在);
  const 倍率 = 倒地 ? 倒地参数.追击伤害倍率 : 1;
  const 伤害 = Math.max(1, Math.round(基础伤害 * 倍率));
  const 下一 = 克隆近战状态(目标状态);
  下一.阶段 = 输入.击倒 || 倒地 ? '倒地' : '硬直';
  下一.阶段到 = 现在 + 输入.硬直毫秒;
  下一.倒地到 = 输入.击倒 ? 现在 + 倒地参数.时长毫秒 : Math.max(下一.倒地到, 0);
  下一.格挡到 = 0;
  if (处于擒拿(目标状态)) {
    下一.擒拿目标 = null;
    下一.锁喉中 = false;
  }
  return {
    结果: 输入.击倒 ? '击倒' : '命中',
    距离米,
    伤害,
    硬直毫秒: 输入.硬直毫秒,
    击退米: 输入.击退米,
    目标状态: 下一,
    攻击者硬直毫秒: 0,
    反击窗口到: 0,
    消耗体力: 0
  };
}

export type 擒拿结果 =
  | { 通过: true; 状态: 近战状态; 锁喉: boolean; 消耗体力: number }
  | { 通过: false; 码: 近战拒绝码; 状态: 近战状态 };

export function 起手擒拿(状态: 近战状态, 输入: { 现在: number; 体力: number; 距离米: number; 朝向余弦: number }): 擒拿结果 {
  const 现在 = Number(输入.现在);
  const 体力 = Number(输入.体力);
  const 距离米 = Number(输入.距离米);
  const 朝向余弦 = Number(输入.朝向余弦);
  if (![现在, 体力, 距离米, 朝向余弦].every(Number.isFinite)) return { 通过: false, 码: '非有限输入', 状态 };
  const 当前 = 推进近战(状态, 现在);
  if (当前.阶段 === '倒地' || 当前.倒地到 > 现在) return { 通过: false, 码: '倒地中', 状态: 当前 };
  if (当前.阶段 === '被擒' || 当前.阶段 === '锁喉') return { 通过: false, 码: '已被擒', 状态: 当前 };
  if (当前.阶段 === '处决') return { 通过: false, 码: '处决中', 状态: 当前 };
  if (当前.阶段 === '硬直') return { 通过: false, 码: '硬直中', 状态: 当前 };
  if (体力 < 擒拿参数.体力消耗) return { 通过: false, 码: '体力不足', 状态: 当前 };
  if (距离米 > 擒拿参数.距离米) return { 通过: false, 码: '距离不符', 状态: 当前 };
  const 正面 = 朝向余弦 >= Math.cos(擒拿参数.半角弧度);
  const 背面 = 朝向余弦 <= 擒拿参数.深角余弦;
  if (!正面 && !背面) return { 通过: false, 码: '角度不符', 状态: 当前 };
  const 下一 = 克隆近战状态(当前);
  下一.阶段 = 背面 ? '锁喉' : '擒拿';
  下一.阶段到 = 现在 + 擒拿参数.持续毫秒;
  下一.锁喉中 = 背面;
  return { 通过: true, 状态: 下一, 锁喉: 背面, 消耗体力: 擒拿参数.体力消耗 };
}

export function 被擒状态(状态: 近战状态, 现在: number, 锁喉: boolean, 保持毫秒: number = 擒拿参数.持续毫秒): 近战状态 {
  const 下一 = 克隆近战状态(状态);
  const 现在值 = Number.isFinite(现在) ? 现在 : 0;
  const 保持 = Math.max(擒拿参数.挣脱窗口毫秒, Number.isFinite(保持毫秒) ? 保持毫秒 : 擒拿参数.持续毫秒);
  下一.阶段 = '被擒';
  下一.阶段到 = 现在值 + 保持;
  下一.被擒住 = true;
  下一.锁喉中 = 锁喉;
  下一.锁喉开始时刻 = 锁喉 ? 现在值 : Number.NEGATIVE_INFINITY;
  return 下一;
}

export function 挣脱擒拿(状态: 近战状态, 输入: { 现在: number; 体力: number }): { 成功: boolean; 状态: 近战状态; 码?: 近战拒绝码 } {
  const 现在 = Number(输入.现在);
  const 体力 = Number(输入.体力);
  if (!Number.isFinite(现在) || !Number.isFinite(体力)) return { 成功: false, 状态, 码: '非有限输入' };
  if (状态.阶段 !== '被擒' && 状态.阶段 !== '锁喉') return { 成功: false, 状态, 码: '目标无效' };
  if (体力 < 擒拿参数.挣脱体力) return { 成功: false, 状态, 码: '体力不足' };
  const 下一 = 克隆近战状态(状态);
  下一.阶段 = '待机';
  下一.阶段到 = 0;
  下一.被擒住 = false;
  下一.锁喉中 = false;
  return { 成功: true, 状态: 下一 };
}

export function 释放擒拿(状态: 近战状态): 近战状态 {
  return 结束擒拿状态(状态);
}

export type 锁喉连打结果 =
  | { 通过: true; 伤害: number; 硬直毫秒: number; 消耗体力: number; 次数: number; 致昏: boolean }
  | { 通过: false; 码: 近战拒绝码 };

export function 锁喉连打(输入: { 体力: unknown; 连打次数?: unknown; 持有状态?: 近战状态 }): 锁喉连打结果 {
  const 体力 = Number(输入?.体力);
  const 次数 = 输入?.连打次数 === undefined ? 0 : Number(输入.连打次数);
  if (!Number.isFinite(体力) || !Number.isFinite(次数) || 次数 < 0) return { 通过: false, 码: '非有限输入' };
  if (输入?.持有状态 && !(输入.持有状态.阶段 === '锁喉' && 输入.持有状态.锁喉中)) return { 通过: false, 码: '目标无效' };
  if (体力 < 锁喉压制参数.连打体力消耗) return { 通过: false, 码: '体力不足' };
  const 第 = Math.floor(次数) + 1;
  return {
    通过: true,
    伤害: 锁喉连打伤害,
    硬直毫秒: 锁喉压制参数.连打硬直毫秒,
    消耗体力: 锁喉压制参数.连打体力消耗,
    次数: 第,
    致昏: 第 >= 锁喉压制参数.连打上限次
  };
}

export function 可处决(目标状态: 近战状态, 现在: number, 被锁喉: boolean): boolean {
  return 被锁喉 || 处于倒地(目标状态, 现在) || 目标状态.阶段 === '被擒' || 目标状态.阶段 === '锁喉';
}

export type 处决结果 = { 通过: true; 状态: 近战状态; 硬直毫秒: number; 消耗体力: number } | { 通过: false; 码: 近战拒绝码; 状态: 近战状态 };

export function 起手处决(状态: 近战状态, 输入: { 现在: number; 体力: number; 距离米: number; 目标可处决: boolean }): 处决结果 {
  const 现在 = Number(输入.现在);
  const 体力 = Number(输入.体力);
  const 距离米 = Number(输入.距离米);
  if (![现在, 体力, 距离米].every(Number.isFinite)) return { 通过: false, 码: '非有限输入', 状态 };
  const 当前 = 推进近战(状态, 现在);
  if (当前.阶段 === '处决') return { 通过: false, 码: '处决中', 状态: 当前 };
  for (const 阶段 of 处决参数.守卫阶段) {
    if (当前.阶段 !== 阶段) continue;
    return { 通过: false, 码: 处决参数.守卫码[阶段] ?? '硬直中', 状态: 当前 };
  }
  if (处于倒地(当前, 现在)) return { 通过: false, 码: '倒地中', 状态: 当前 };
  if (!输入.目标可处决) return { 通过: false, 码: '不可处决', 状态: 当前 };
  if (体力 < 处决参数.体力消耗) return { 通过: false, 码: '体力不足', 状态: 当前 };
  if (距离米 > 处决参数.距离米) return { 通过: false, 码: '距离不符', 状态: 当前 };
  const 下一 = 克隆近战状态(当前);
  下一.阶段 = '处决';
  下一.阶段到 = 现在 + 处决参数.硬直毫秒;
  return { 通过: true, 状态: 下一, 硬直毫秒: 处决参数.硬直毫秒, 消耗体力: 处决参数.体力消耗 };
}

export type 环境处决类型 = '翻越栏杆' | '撞墙' | '拖出车窗';

export const 环境处决提示表: Readonly<Record<环境处决类型, { 类型: string; 文案键: string }>> = Object.freeze({
  翻越栏杆: Object.freeze({ 类型: '栏杆', 文案键: '战斗.处决.栏杆' }),
  撞墙: Object.freeze({ 类型: '墙', 文案键: '战斗.处决.墙' }),
  拖出车窗: Object.freeze({ 类型: '车窗', 文案键: '战斗.处决.车窗' })
});

export function 环境处决(提示: { 类型?: unknown; 距离米?: unknown } | null | undefined): 环境处决类型 | null {
  if (!提示) return null;
  const 距离米 = Number(提示.距离米);
  if (!Number.isFinite(距离米) || 距离米 > 处决参数.环境距离米) return null;
  for (const [类型, 项] of Object.entries(环境处决提示表) as Array<[环境处决类型, { 类型: string }]>) {
    if (项.类型 === 提示.类型) return 类型;
  }
  return null;
}

export function 锁喉拖行系数(状态: 近战状态): number {
  return 状态.阶段 === '锁喉' || 状态.阶段 === '擒拿' ? 擒拿参数.锁喉拖行速度系数 : 1;
}

export function 近战快照(状态: 近战状态, 现在: number): Record<string, unknown> {
  const 当前 = 推进近战(状态, 现在);
  return {
    阶段: 当前.阶段,
    连段: 当前.连段段数,
    格挡: 当前.阶段 === '格挡' && 当前.格挡到 > 现在,
    无敌: 处于无敌(当前, 现在),
    倒地: 处于倒地(当前, 现在),
    被擒: 当前.阶段 === '被擒' || 当前.阶段 === '锁喉',
    可反击: 当前.反击到 > 现在,
    剩余毫秒: Math.max(0, Math.round(Math.min(当前.阶段到, 当前.出招冷却到) - 现在)),
    连段窗口剩余: Math.max(0, Math.round(当前.连段窗口到 - 现在))
  };
}
