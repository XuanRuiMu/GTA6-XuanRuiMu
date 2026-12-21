export type 动作状态名 =
  | '待机'
  | '走'
  | '跑'
  | '冲刺'
  | '后退'
  | '侧移'
  | '蹲行'
  | '瞄准'
  | '射击'
  | '换弹'
  | '近战左勾'
  | '近战右勾'
  | '近战踢'
  | '受击轻'
  | '受击中'
  | '受击重'
  | '倒地'
  | '起身'
  | '跳跃'
  | '翻越'
  | '攀爬'
  | '游泳'
  | '漂浮'
  | '上车'
  | '下车'
  | '驾驶'
  | '乘车'
  | '掩体'
  | '抓取'
  | '追打'
  | '推摔'
  | '投掷'
  | '死亡布娃娃';

export type 动画层类别 = '全身' | '下半身' | '上半身覆盖';

export type 缓动名 = '线性' | '缓入' | '缓出' | '缓入缓出';

export type 速率规则 = Readonly<{
  随速度: boolean;
  基准速度: number;
  下限: number;
  上限: number;
  方向: 1 | -1;
}>;

export type 事件帧表 = Readonly<{
  脚步: readonly number[];
  命中: number | null;
  破门: number | null;
}>;

export type 状态定义 = Readonly<{
  片段: string;
  备选: readonly string[];
  循环: boolean;
  层: 动画层类别;
  根运动: boolean;
  速率: 速率规则;
  事件帧: 事件帧表;
}>;

const 固定速率: 速率规则 = Object.freeze({ 随速度: false, 基准速度: 1, 下限: 1, 上限: 1, 方向: 1 });

const 随速度速率 = (基准速度: number, 下限: number, 上限: number, 方向: 1 | -1 = 1): 速率规则 =>
  Object.freeze({ 随速度: true, 基准速度, 下限, 上限, 方向 });

const 无事件: 事件帧表 = Object.freeze({ 脚步: Object.freeze([]), 命中: null, 破门: null });

const 脚步事件 = (命中: number | null = null): 事件帧表 =>
  Object.freeze({ 脚步: Object.freeze([0.02, 0.52]), 命中, 破门: null });

const 命中事件 = (命中: number, 破门: number | null = null): 事件帧表 =>
  Object.freeze({ 脚步: Object.freeze([]), 命中, 破门 });

const 定义 = (片段: string, 层: 动画层类别, 循环: boolean, 速率: 速率规则, 事件帧: 事件帧表, 根运动 = false, 备选: readonly string[] = []): 状态定义 =>
  Object.freeze({ 片段, 备选: Object.freeze([...备选]), 循环, 层, 根运动, 速率, 事件帧 });

export const 步态表 = Object.freeze({
  走: Object.freeze({ 基准速度: 1.5, 片段时长: 1 }),
  跑: Object.freeze({ 基准速度: 4, 片段时长: 0.72 }),
  冲刺: Object.freeze({ 基准速度: 6, 片段时长: 0.62 }),
  后退: Object.freeze({ 基准速度: 1.2, 片段时长: 1 }),
  侧移: Object.freeze({ 基准速度: 1.1, 片段时长: 1 }),
  蹲行: Object.freeze({ 基准速度: 0.9, 片段时长: 1 })
});

export type 步态名 = keyof typeof 步态表;

export const 播放速率上下限 = Object.freeze({ 下限: 0.55, 上限: 1.8 });

export const 状态表: Readonly<Record<动作状态名, 状态定义>> = Object.freeze({
  待机: 定义('idle', '下半身', true, 固定速率, 无事件),
  走: 定义('walk', '下半身', true, 随速度速率(步态表.走.基准速度, 播放速率上下限.下限, 播放速率上下限.上限), 脚步事件()),
  跑: 定义('run', '下半身', true, 随速度速率(步态表.跑.基准速度, 播放速率上下限.下限, 播放速率上下限.上限), 脚步事件()),
  冲刺: 定义('sprint', '下半身', true, 随速度速率(步态表.冲刺.基准速度, 播放速率上下限.下限, 播放速率上下限.上限), 脚步事件()),
  后退: 定义('walk', '下半身', true, 随速度速率(步态表.后退.基准速度, 播放速率上下限.下限, 播放速率上下限.上限, -1), 脚步事件()),
  侧移: 定义('walk', '下半身', true, 随速度速率(步态表.侧移.基准速度, 播放速率上下限.下限, 播放速率上下限.上限), 脚步事件()),
  蹲行: 定义('crouch', '下半身', true, 随速度速率(步态表.蹲行.基准速度, 播放速率上下限.下限, 播放速率上下限.上限), 脚步事件()),
  瞄准: 定义('aim', '上半身覆盖', true, 固定速率, 无事件),
  射击: 定义('fire', '上半身覆盖', false, 固定速率, 命中事件(0.35), false, ['aim']),
  换弹: 定义('reload', '上半身覆盖', false, 固定速率, 命中事件(0.62), false, ['aim']),
  近战左勾: 定义('meleeLeft', '上半身覆盖', false, 固定速率, 命中事件(0.45), false, ['fire']),
  近战右勾: 定义('meleeRight', '上半身覆盖', false, 固定速率, 命中事件(0.45), false, ['fire']),
  近战踢: 定义('meleeKick', '上半身覆盖', false, 固定速率, 命中事件(0.5, 0.62), false, ['fire']),
  受击轻: 定义('hit', '上半身覆盖', false, 固定速率, 无事件),
  受击中: 定义('hit', '上半身覆盖', false, 固定速率, 无事件),
  受击重: 定义('hit', '全身', false, 固定速率, 无事件),
  倒地: 定义('death', '全身', false, 固定速率, 无事件),
  起身: 定义('death', '全身', false, 固定速率, 无事件),
  跳跃: 定义('jump', '全身', false, 固定速率, 无事件),
  翻越: 定义('climb', '全身', false, 固定速率, 无事件, true),
  攀爬: 定义('climb', '全身', true, 固定速率, 无事件, true),
  游泳: 定义('swim', '全身', true, 固定速率, 无事件),
  漂浮: 定义('swim', '全身', true, 固定速率, 无事件),
  上车: 定义('enterVehicle', '全身', false, 固定速率, 无事件, true),
  下车: 定义('exitVehicle', '全身', false, 固定速率, 无事件, true),
  驾驶: 定义('vehicleDrive', '下半身', true, 固定速率, 无事件),
  乘车: 定义('vehiclePassenger', '下半身', true, 固定速率, 无事件),
  掩体: 定义('aim', '上半身覆盖', true, 固定速率, 无事件),
  抓取: 定义('meleeLeft', '上半身覆盖', false, 固定速率, 命中事件(0.45)),
  追打: 定义('meleeKick', '全身', false, 固定速率, 命中事件(0.5)),
  推摔: 定义('meleeRight', '全身', false, 固定速率, 命中事件(0.45)),
  投掷: 定义('meleeLeft', '全身', false, 固定速率, 命中事件(0.45)),
  死亡布娃娃: 定义('death', '全身', false, 固定速率, 无事件)
});

export const 状态名清单: readonly 动作状态名[] = Object.freeze(Object.keys(状态表) as 动作状态名[]);

export const 片段时长毫秒表: Readonly<Record<string, number>> = Object.freeze({
  jump: 650, crouch: 1000, aim: 1000, fire: 200, reload: 900, hit: 320,
  meleeLeft: 420, meleeRight: 420, meleeKick: 550, death: 1100,
  enterVehicle: 1200, exitVehicle: 1200, walk: 1000, run: 720, sprint: 620,
  swim: 1100, climb: 1000
});

export function 取片段时长毫秒(片段名: unknown): number | null {
  if (typeof 片段名 !== 'string') return null;
  const 毫秒 = 片段时长毫秒表[片段名];
  return Number.isFinite(毫秒) ? 毫秒 : null;
}

export function 命中帧毫秒(状态: 动作状态名): number | null {
  const 定义项 = 状态表[状态];
  if (!定义项) return null;
  const 比例 = 定义项.事件帧.命中;
  if (比例 === null) return null;
  const 时长 = 取片段时长毫秒(定义项.片段);
  if (时长 === null) return null;
  return Math.round(比例 * 时长);
}

export const 步态状态清单: readonly 步态名[] = Object.freeze(['走', '跑', '冲刺', '后退', '侧移', '蹲行']);

export function 是步态状态(名称: 动作状态名): boolean {
  return (步态状态清单 as readonly string[]).includes(名称);
}

export function 是全身状态(名称: 动作状态名): boolean {
  return 状态表[名称]?.层 === '全身';
}

export function 是上半身覆盖状态(名称: 动作状态名): boolean {
  return 状态表[名称]?.层 === '上半身覆盖';
}

const 动作名到状态: Readonly<Record<string, 动作状态名>> = Object.freeze({
  idle: '待机',
  walk: '走',
  run: '跑',
  sprint: '冲刺',
  crouch: '蹲行',
  aim: '瞄准',
  fire: '射击',
  reload: '换弹',
  hit: '受击中',
  death: '死亡布娃娃',
  jump: '跳跃',
  climb: '攀爬',
  swim: '游泳',
  enterVehicle: '上车',
  exitVehicle: '下车',
  wave: '待机',
  vehicleDrive: '驾驶',
  vehiclePassenger: '乘车',
  meleeLeft: '近战左勾',
  meleeRight: '近战右勾',
  meleeKick: '近战踢',
  vault: '翻越',
  mantle: '攀爬',
  cover: '掩体',
  getUp: '起身',
  待机: '待机',
  走: '走',
  跑: '跑',
  冲刺: '冲刺',
  后退: '后退',
  侧移: '侧移',
  蹲行: '蹲行',
  瞄准: '瞄准',
  射击: '射击',
  换弹: '换弹',
  近战左勾: '近战左勾',
  近战右勾: '近战右勾',
  近战踢: '近战踢',
  受击轻: '受击轻',
  受击中: '受击中',
  受击重: '受击重',
  倒地: '倒地',
  起身: '起身',
  跳跃: '跳跃',
  翻越: '翻越',
  攀爬: '攀爬',
  游泳: '游泳',
  漂浮: '漂浮',
  上车: '上车',
  下车: '下车',
  驾驶: '驾驶',
  乘车: '乘车',
  掩体: '掩体',
  抓取: '抓取',
  追打: '追打',
  推摔: '推摔',
  投掷: '投掷',
  死亡布娃娃: '死亡布娃娃'
});

export const 未知状态: 动作状态名 = '待机';

export function 动作名转状态(名称: unknown): 动作状态名 {
  if (typeof 名称 !== 'string' || 名称.length === 0) return 未知状态;
  return 动作名到状态[名称] ?? 未知状态;
}

export function 是动作状态(名称: unknown): 名称 is 动作状态名 {
  return typeof 名称 === 'string' && Object.hasOwn(状态表, 名称);
}

export type 过渡定义 = Readonly<{ 秒: number; 缓动: 缓动名 }>;

export const 过渡时长范围 = Object.freeze({ 最小秒: 0.06, 最大秒: 0.5 });

export const 默认过渡: 过渡定义 = Object.freeze({ 秒: 0.18, 缓动: '缓入缓出' });

const 过渡 = (秒: number, 缓动: 缓动名 = '缓入缓出'): 过渡定义 => Object.freeze({ 秒, 缓动 });

const 转移源表: ReadonlyArray<readonly [动作状态名, readonly 动作状态名[], 过渡定义]> = [
  ['待机', ['走', '跑', '冲刺', '后退', '侧移', '蹲行'], 过渡(0.2)],
  ['待机', ['瞄准', '射击', '换弹', '近战左勾', '近战右勾', '近战踢', '掩体'], 过渡(0.16, '缓出')],
  ['待机', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['待机', ['翻越', '攀爬', '游泳', '上车', '驾驶', '乘车', '掩体'], 过渡(0.22)],
  ['走', ['待机', '跑', '冲刺', '后退', '侧移', '蹲行'], 过渡(0.2)],
  ['走', ['瞄准', '射击', '换弹', '近战左勾', '近战右勾', '近战踢', '掩体'], 过渡(0.16, '缓出')],
  ['走', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['走', ['翻越', '攀爬', '游泳', '上车', '驾驶', '乘车'], 过渡(0.22)],
  ['跑', ['待机', '走', '冲刺', '后退', '侧移', '蹲行'], 过渡(0.24)],
  ['跑', ['瞄准', '射击', '换弹', '近战左勾', '近战右勾', '近战踢', '掩体'], 过渡(0.16, '缓出')],
  ['跑', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['跑', ['翻越', '攀爬', '游泳', '上车', '驾驶', '乘车'], 过渡(0.22)],
  ['冲刺', ['待机', '走', '跑', '后退', '侧移', '蹲行'], 过渡(0.28)],
  ['冲刺', ['瞄准', '射击', '换弹', '近战左勾', '近战右勾', '近战踢', '掩体'], 过渡(0.18, '缓出')],
  ['冲刺', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['冲刺', ['翻越', '攀爬', '游泳', '上车', '驾驶', '乘车'], 过渡(0.24)],
  ['后退', ['待机', '走', '跑', '冲刺', '侧移', '蹲行'], 过渡(0.22)],
  ['后退', ['瞄准', '射击', '换弹', '近战左勾', '近战右勾', '近战踢', '掩体'], 过渡(0.16, '缓出')],
  ['后退', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['侧移', ['待机', '走', '跑', '冲刺', '后退', '蹲行'], 过渡(0.22)],
  ['侧移', ['瞄准', '射击', '换弹', '近战左勾', '近战右勾', '近战踢', '掩体'], 过渡(0.16, '缓出')],
  ['侧移', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['蹲行', ['待机', '走', '跑', '冲刺', '后退', '侧移'], 过渡(0.24)],
  ['蹲行', ['瞄准', '射击', '换弹', '近战左勾', '近战右勾', '近战踢', '掩体'], 过渡(0.16, '缓出')],
  ['蹲行', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['蹲行', ['翻越', '攀爬', '游泳'], 过渡(0.22)],
  ['待机', ['抓取', '追打', '推摔', '投掷'], 过渡(0.16, '缓出')],
  ['走', ['抓取', '追打', '推摔', '投掷'], 过渡(0.16, '缓出')],
  ['跑', ['抓取', '追打', '推摔', '投掷'], 过渡(0.16, '缓出')],
  ['冲刺', ['抓取', '追打', '推摔', '投掷'], 过渡(0.18, '缓出')],
  ['后退', ['抓取', '追打', '推摔', '投掷'], 过渡(0.16, '缓出')],
  ['侧移', ['抓取', '追打', '推摔', '投掷'], 过渡(0.16, '缓出')],
  ['蹲行', ['抓取', '追打', '推摔', '投掷'], 过渡(0.16, '缓出')],
  ['瞄准', ['抓取', '追打', '推摔', '投掷'], 过渡(0.12, '缓出')],
  ['抓取', ['待机', '瞄准', '走', '跑', '蹲行', '受击轻', '受击中', '受击重'], 过渡(0.18)],
  ['追打', ['待机', '瞄准', '走', '跑', '蹲行', '受击轻', '受击中', '受击重'], 过渡(0.18)],
  ['推摔', ['待机', '瞄准', '走', '跑', '蹲行', '受击轻', '受击中', '受击重'], 过渡(0.18)],
  ['投掷', ['待机', '瞄准', '走', '跑', '蹲行', '受击轻', '受击中', '受击重'], 过渡(0.18)],
  ['瞄准', ['待机', '走', '跑', '冲刺', '后退', '侧移', '蹲行'], 过渡(0.18)],
  ['瞄准', ['射击', '换弹', '近战左勾', '近战右勾', '近战踢'], 过渡(0.12, '缓出')],
  ['瞄准', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['瞄准', ['掩体'], 过渡(0.16)],
  ['射击', ['瞄准', '待机', '走', '跑', '冲刺', '蹲行'], 过渡(0.14)],
  ['射击', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['换弹', ['瞄准', '待机', '走', '跑', '冲刺', '蹲行'], 过渡(0.16)],
  ['换弹', ['射击', '受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['近战左勾', ['待机', '瞄准', '走', '跑', '蹲行'], 过渡(0.18)],
  ['近战右勾', ['待机', '瞄准', '走', '跑', '蹲行'], 过渡(0.18)],
  ['近战踢', ['待机', '瞄准', '走', '跑', '蹲行'], 过渡(0.2)],
  ['近战左勾', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['近战右勾', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['近战踢', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['受击轻', ['待机', '走', '跑', '冲刺', '蹲行', '瞄准'], 过渡(0.14, '缓出')],
  ['受击轻', ['受击中', '受击重', '倒地', '死亡布娃娃'], 过渡(0.1, '缓出')],
  ['受击中', ['待机', '走', '跑', '冲刺', '蹲行', '瞄准'], 过渡(0.18, '缓出')],
  ['受击中', ['受击轻', '受击重', '倒地', '死亡布娃娃'], 过渡(0.1, '缓出')],
  ['受击重', ['倒地'], 过渡(0.08, '缓出')],
  ['受击重', ['死亡布娃娃'], 过渡(0.06, '线性')],
  ['倒地', ['起身'], 过渡(0.24)],
  ['倒地', ['死亡布娃娃'], 过渡(0.12, '线性')],
  ['起身', ['待机', '走', '跑', '冲刺'], 过渡(0.2)],
  ['待机', ['跳跃'], 过渡(0.12, '缓出')],
  ['走', ['跳跃'], 过渡(0.12, '缓出')],
  ['跑', ['跳跃'], 过渡(0.12, '缓出')],
  ['冲刺', ['跳跃'], 过渡(0.12, '缓出')],
  ['蹲行', ['跳跃'], 过渡(0.12, '缓出')],
  ['跳跃', ['待机', '走', '跑', '冲刺'], 过渡(0.16)],
  ['跳跃', ['受击轻', '受击中', '受击重'], 过渡(0.1, '缓出')],
  ['翻越', ['待机', '走', '跑', '冲刺'], 过渡(0.22)],
  ['攀爬', ['待机', '走', '跑', '冲刺', '翻越'], 过渡(0.22)],
  ['游泳', ['漂浮', '待机', '走', '冲刺'], 过渡(0.3)],
  ['漂浮', ['游泳', '待机', '走'], 过渡(0.28)],
  ['上车', ['驾驶', '乘车'], 过渡(0.2)],
  ['下车', ['待机', '走'], 过渡(0.24)],
  ['驾驶', ['乘车', '下车'], 过渡(0.25)],
  ['乘车', ['驾驶', '下车'], 过渡(0.25)],
  ['掩体', ['待机', '蹲行', '走', '瞄准'], 过渡(0.2)],
  ['死亡布娃娃', [], 默认过渡]
];

const 转移表: Readonly<Record<动作状态名, Readonly<Record<string, 过渡定义>>>> = (() => {
  const 表 = {} as Record<动作状态名, Record<string, 过渡定义>>;
  for (const 名 of 状态名清单) 表[名] = {};
  for (const [从, 目标们, 定义] of 转移源表) {
    const 目标表 = 表[从];
    for (const 到 of 目标们) {
      if (Object.hasOwn(目标表, 到)) continue;
      目标表[到] = 定义;
    }
  }
  for (const 名 of 状态名清单) Object.freeze(表[名]);
  return Object.freeze(表);
})();

export function 可转移(从: 动作状态名, 到: 动作状态名): boolean {
  if (从 === 到) return true;
  if (!是动作状态(从) || !是动作状态(到)) return false;
  return Object.hasOwn(转移表[从], 到);
}

export function 取过渡(从: 动作状态名, 到: 动作状态名): 过渡定义 | null {
  if (从 === 到) return 默认过渡;
  if (!可转移(从, 到)) return null;
  return 转移表[从][到] ?? 默认过渡;
}

export function 转移目标(从: 动作状态名): readonly 动作状态名[] {
  return Object.freeze(Object.keys(转移表[从]) as 动作状态名[]);
}

export const 终结状态清单: readonly 动作状态名[] = Object.freeze(['死亡布娃娃']);

export function 缓动插值(缓动: 缓动名, 比例: number): number {
  const t = Math.max(0, Math.min(1, Number.isFinite(比例) ? 比例 : 0));
  if (缓动 === '线性') return t;
  if (缓动 === '缓入') return t * t;
  if (缓动 === '缓出') return 1 - (1 - t) * (1 - t);
  return t * t * (3 - 2 * t);
}

export function 步幅米(步态: 步态名): number {
  const 项 = 步态表[步态];
  return 项.基准速度 * 项.片段时长;
}

export function 步态播放速率(步态: 步态名, 速度: number): number {
  const 项 = 步态表[步态];
  const 速 = Math.abs(Number.isFinite(速度) ? 速度 : 0);
  return Math.max(播放速率上下限.下限, Math.min(播放速率上下限.上限, 速 / 项.基准速度));
}

export function 步态周期秒(步态: 步态名, 速度: number): number {
  return 步态表[步态].片段时长 / 步态播放速率(步态, 速度);
}

export function 步频赫兹(步态: 步态名, 速度: number): number {
  return 1 / 步态周期秒(步态, 速度);
}

export function 步态自洽(步态: 步态名, 速度: number): { 周期秒: number; 步幅米: number; 步频赫兹: number; 位移米: number; 误差米: number } {
  const 周期秒 = 步态周期秒(步态, 速度);
  const 步幅 = 步幅米(步态);
  const 步频 = 1 / 周期秒;
  const 速度值 = Math.abs(Number.isFinite(速度) ? 速度 : 0);
  return { 周期秒, 步幅米: 步幅, 步频赫兹: 步频, 位移米: 步幅, 误差米: Math.abs(步频 * 步幅 - 速度值) };
}

export function 播放速率(规则: 速率规则, 速度: number): number {
  if (!规则.随速度) return 规则.方向;
  const 速 = Math.abs(Number.isFinite(速度) ? 速度 : 0);
  const 比 = 速 / 规则.基准速度;
  return 规则.方向 * Math.max(规则.下限, Math.min(规则.上限, 比));
}

export const 步速阈值 = Object.freeze({ 走: 0.05, 跑: 4, 冲刺: 6 });

export function 速度取步态(速度: number, 选项: Readonly<{ 后退?: boolean; 侧移?: boolean; 蹲伏?: boolean }> = {}): 动作状态名 {
  const 速 = Math.abs(Number.isFinite(速度) ? 速度 : 0);
  if (选项.蹲伏) return 速 > 步速阈值.走 ? '蹲行' : '蹲行';
  if (选项.后退) return '后退';
  if (选项.侧移) return '侧移';
  if (速 <= 步速阈值.走) return '待机';
  if (速 >= 步速阈值.冲刺) return '冲刺';
  if (速 >= 步速阈值.跑) return '跑';
  return '走';
}

export const 步态相位偏移: Readonly<Record<步态名, number>> = Object.freeze({
  走: 0,
  跑: 0,
  冲刺: 0,
  蹲行: 0,
  后退: 0.5,
  侧移: 0.5
});

export function 归一化相位(相位: number): number {
  const 值 = Number.isFinite(相位) ? 相位 : 0;
  return ((值 % 1) + 1) % 1;
}

export function 对齐相位(源相位: number, 源偏移: number, 目标偏移: number): number {
  return 归一化相位(归一化相位(源相位) - 源偏移 + 目标偏移);
}

export function 步态切换相位(从: 步态名 | null, 到: 步态名, 源归一化时间: number): number {
  const 源偏移 = 从 ? 步态相位偏移[从] : 0;
  return 对齐相位(源归一化时间, 源偏移, 步态相位偏移[到]);
}

export type 分层权重值 = Readonly<{ 上半身覆盖: number; 上半身基础: number; 下半身: number }>;

const 覆盖状态权重: Readonly<Record<动作状态名, number>> = Object.freeze({
  待机: 0, 走: 0, 跑: 0, 冲刺: 0, 后退: 0, 侧移: 0, 蹲行: 0,
  瞄准: 0.82, 射击: 0.9, 换弹: 0.88,
  近战左勾: 0.92, 近战右勾: 0.92, 近战踢: 0.94,
  受击轻: 0.55, 受击中: 0.7, 受击重: 0,
  倒地: 0, 起身: 0, 跳跃: 0, 翻越: 0, 攀爬: 0, 游泳: 0, 漂浮: 0,
  上车: 0, 下车: 0, 驾驶: 0, 乘车: 0, 掩体: 0.66, 死亡布娃娃: 0,
  抓取: 0.9, 追打: 0, 推摔: 0, 投掷: 0
});

export function 分层权重(状态: 动作状态名): 分层权重值 {
  const 覆盖 = 是上半身覆盖状态(状态) ? 覆盖状态权重[状态] : 0;
  const 上限 = 1;
  const 覆盖值 = Math.max(0, Math.min(上限, 覆盖));
  return Object.freeze({ 上半身覆盖: 覆盖值, 上半身基础: 1 - 覆盖值, 下半身: 1 });
}

export const 权重趋近速率 = 7.5;

export const 转向对齐参数 = Object.freeze({
  躯干跟随比例: 0.55,
  躯干最大偏移: 0.6,
  头部最大偏移: 0.95,
  转向角速度: 6.5
});

export function 躯干朝向偏移(视线角差: number, 速度: number, 参数 = 转向对齐参数): number {
  const 差 = Math.max(-Math.PI, Math.min(Math.PI, Number.isFinite(视线角差) ? 视线角差 : 0));
  const 速 = Math.abs(Number.isFinite(速度) ? 速度 : 0);
  const 行进限制 = 1 - Math.min(0.7, 速 / 10);
  const 值 = 差 * 参数.躯干跟随比例 * 行进限制;
  return Math.max(-参数.躯干最大偏移, Math.min(参数.躯干最大偏移, 值));
}

export const 脚部IK参数 = Object.freeze({
  采样前距米: 0.3,
  采样后距米: 0.18,
  抬脚上限米: 0.14,
  下落吸附米: 0.06,
  膝弯下限弧度: 0.05,
  膝弯上限弧度: 1.75,
  髋高下限米: 0.86,
  髋高上限米: 1.02
});

export type 脚部IK结果 = Readonly<{ 目标高度: number; 抬脚: number; 陷入: number; 膝弯: number; 髋高: number }>;

export function 脚部贴地IK(采样高度: number, 当前脚高: number, 地面高度: number, 参数 = 脚部IK参数): 脚部IK结果 {
  const 地 = Number.isFinite(地面高度) ? 地面高度 : 0;
  const 脚 = Number.isFinite(当前脚高) ? 当前脚高 : 地;
  const 采样 = Number.isFinite(采样高度) ? 采样高度 : 地;
  const 表面 = Math.max(地, 采样);
  const 抬脚 = Math.max(0, Math.min(参数.抬脚上限米, 表面 - 脚));
  const 陷入 = Math.max(0, Math.min(参数.下落吸附米, 脚 - 表面));
  const 目标高度 = Math.max(表面, 脚 + 抬脚 - 陷入);
  const 坡度 = Math.max(-参数.抬脚上限米, Math.min(参数.抬脚上限米, 采样 - 地));
  const 膝弯 = Math.max(参数.膝弯下限弧度, Math.min(参数.膝弯上限弧度, 参数.膝弯下限弧度 + Math.abs(坡度) * 2.4 + 抬脚 * 1.6));
  const 髋高 = Math.max(参数.髋高下限米, Math.min(参数.髋高上限米, 参数.髋高上限米 - 抬脚 * 0.4));
  return Object.freeze({ 目标高度, 抬脚, 陷入, 膝弯, 髋高 });
}

export type 事件类型 = '脚步' | '命中' | '破门';

export type 事件判定 = Readonly<{ 脚步: boolean; 命中: boolean; 破门: boolean }>;

export function 取事件帧(状态: 动作状态名, 归一化时间: number): 事件判定 {
  const 定义项 = 状态表[状态];
  if (!定义项) return Object.freeze({ 脚步: false, 命中: false, 破门: false });
  const 时间 = 归一化相位(归一化时间);
  const 命中帧 = 定义项.事件帧.命中;
  const 破门帧 = 定义项.事件帧.破门;
  return Object.freeze({
    脚步: 定义项.事件帧.脚步.some(帧 => Math.abs(时间 - 帧) < 0.01),
    命中: 命中帧 !== null && Math.abs(时间 - 命中帧) < 0.01,
    破门: 破门帧 !== null && Math.abs(时间 - 破门帧) < 0.01
  });
}

export function 命中帧可复核(状态: 动作状态名, 毫秒: number): boolean {
  const 定义项 = 状态表[状态];
  if (!定义项) return false;
  const 时长 = 取片段时长毫秒(定义项.片段);
  if (时长 === null || 时长 <= 0 || !Number.isFinite(毫秒)) return false;
  return 取事件帧(状态, 毫秒 / 时长).命中 === true;
}

export function 事件跨越(状态: 动作状态名, 上次: number, 当前: number): 事件判定 {
  const 定义项 = 状态表[状态];
  if (!定义项) return Object.freeze({ 脚步: false, 命中: false, 破门: false });
  const 起 = 归一化相位(上次);
  const 止 = 归一化相位(当前);
  const 跨越 = (帧: number): boolean => {
    if (起 <= 止) return 起 < 帧 && 止 >= 帧;
    return 帧 > 起 || 帧 <= 止;
  };
  const 命中帧 = 定义项.事件帧.命中;
  const 破门帧 = 定义项.事件帧.破门;
  return Object.freeze({
    脚步: 定义项.事件帧.脚步.some(跨越),
    命中: 命中帧 !== null && 跨越(命中帧),
    破门: 破门帧 !== null && 跨越(破门帧)
  });
}

export type 命中部位 = '头' | '胸' | '腹' | '腿' | '臂';
export type 受击力度 = '轻' | '中' | '重';

export type 受击反应 = Readonly<{
  状态: 动作状态名;
  失衡毫秒: number;
  击退米: number;
  布娃娃: boolean;
  切布娃娃毫秒: number;
}>;

const 反应 = (状态: 动作状态名, 失衡毫秒: number, 击退米: number, 布娃娃 = false, 切布娃娃毫秒 = 0): 受击反应 =>
  Object.freeze({ 状态, 失衡毫秒, 击退米, 布娃娃, 切布娃娃毫秒 });

export const 受击反应表: Readonly<Record<命中部位, Readonly<Record<受击力度, 受击反应>>>> = Object.freeze({
  头: Object.freeze({ 轻: 反应('受击中', 280, 0.12), 中: 反应('受击中', 420, 0.2), 重: 反应('受击重', 620, 0.35, true, 90) }),
  胸: Object.freeze({ 轻: 反应('受击轻', 200, 0.1), 中: 反应('受击中', 360, 0.22), 重: 反应('受击重', 520, 0.3, true, 120) }),
  腹: Object.freeze({ 轻: 反应('受击轻', 260, 0.08), 中: 反应('受击中', 480, 0.18), 重: 反应('受击重', 600, 0.28, true, 130) }),
  腿: Object.freeze({ 轻: 反应('受击轻', 240, 0.06), 中: 反应('受击轻', 320, 0.1), 重: 反应('倒地', 560, 0.26, true, 150) }),
  臂: Object.freeze({ 轻: 反应('受击轻', 180, 0.05), 中: 反应('受击轻', 260, 0.09), 重: 反应('受击中', 380, 0.14) })
});

export const 命中部位清单: readonly 命中部位[] = Object.freeze(['头', '胸', '腹', '腿', '臂']);
export const 受击力度清单: readonly 受击力度[] = Object.freeze(['轻', '中', '重']);

export function 取受击反应(部位: 命中部位, 力度: 受击力度): 受击反应 {
  const 部位表 = 受击反应表[部位] ?? 受击反应表.胸;
  return 部位表[力度] ?? 部位表.中;
}

export const 布娃娃切出上限毫秒 = 200;

export const 受击冲量参数 = Object.freeze({ 冲量时间秒: 0.12, 最小速度: 0.35, 最大速度: 6 });

export function 击退速度(反应: 受击反应, 参数 = 受击冲量参数): number {
  const 速度 = 反应.击退米 / 参数.冲量时间秒;
  return Math.max(参数.最小速度, Math.min(参数.最大速度, 速度));
}

export const 布娃娃静止参数 = Object.freeze({
  线速度阈值: 0.12,
  静止保持秒: 0.6,
  位移阈值米: 0.05,
  骨盆头距阈值米: 0.05,
  最长倒地毫秒: 8000,
  起身前静止毫秒: 240,
  起身毫秒: 620
});

export function 判定布娃娃静止(线速度: number, 位移米: number, 参数 = 布娃娃静止参数): boolean {
  const 速 = Math.abs(Number.isFinite(线速度) ? 线速度 : Number.POSITIVE_INFINITY);
  const 移 = Math.abs(Number.isFinite(位移米) ? 位移米 : Number.POSITIVE_INFINITY);
  return 速 <= 参数.线速度阈值 && 移 <= 参数.位移阈值米;
}

export type 倒地阶段 = '受击' | '下落' | '静止' | '起身' | '完成';

export type 倒地结果 = Readonly<{ 阶段: 倒地阶段; 切出布娃娃: boolean; 完成: boolean }>;

export class 倒地时序 {
  readonly 反应: 受击反应;
  private 阶段值: 倒地阶段 = '受击';
  private 已过秒 = 0;
  private 静止秒 = 0;
  private 切出 = false;

  constructor(反应: 受击反应) {
    this.反应 = 反应;
  }

  get 阶段(): 倒地阶段 {
    return this.阶段值;
  }

  get 已切出(): boolean {
    return this.切出;
  }

  推进(dt秒: number, 静止判定: boolean, 参数 = 布娃娃静止参数): 倒地结果 {
    const 步 = Math.max(0, Number.isFinite(dt秒) ? dt秒 : 0);
    this.已过秒 += 步;
    let 本次切出 = false;
    if (this.阶段值 === '受击' && this.已过秒 * 1000 >= this.反应.切布娃娃毫秒) {
      this.阶段值 = '下落';
      this.已过秒 = 0;
      this.切出 = true;
      本次切出 = true;
    } else if (this.阶段值 === '下落') {
      if (静止判定) this.静止秒 += 步;
      else this.静止秒 = 0;
      if (this.静止秒 >= 参数.静止保持秒) {
        this.阶段值 = '静止';
        this.已过秒 = 0;
      }
    } else if (this.阶段值 === '静止') {
      if (this.已过秒 * 1000 >= 参数.起身前静止毫秒) {
        this.阶段值 = '起身';
        this.已过秒 = 0;
      }
    } else if (this.阶段值 === '起身') {
      if (this.已过秒 * 1000 >= 参数.起身毫秒) {
        this.阶段值 = '完成';
        this.已过秒 = 0;
      }
    }
    if (this.阶段值 !== '完成' && this.已过秒 * 1000 >= 参数.最长倒地毫秒) {
      this.阶段值 = '起身';
      this.已过秒 = 0;
    }
    return Object.freeze({ 阶段: this.阶段值, 切出布娃娃: 本次切出, 完成: this.阶段值 === '完成' });
  }
}

export type 翻越档 = '跨越' | '翻越' | '攀爬';

export type 翻越档定义 = Readonly<{
  档: 翻越档;
  最低米: number;
  最高米: number;
  状态: 动作状态名;
  支撑毫秒: number;
  时长毫秒: number;
}>;

export const 翻越分档表: readonly 翻越档定义[] = Object.freeze([
  Object.freeze({ 档: '跨越', 最低米: 0, 最高米: 0.9, 状态: '翻越', 支撑毫秒: 260, 时长毫秒: 720 }),
  Object.freeze({ 档: '翻越', 最低米: 0.9, 最高米: 1.6, 状态: '翻越', 支撑毫秒: 380, 时长毫秒: 940 }),
  Object.freeze({ 档: '攀爬', 最低米: 1.6, 最高米: 2.4, 状态: '攀爬', 支撑毫秒: 520, 时长毫秒: 1280 })
]);

export function 取翻越档(高度米: number): 翻越档定义 | null {
  const 高 = Number.isFinite(高度米) ? 高度米 : -1;
  if (高 < 0) return null;
  for (const 项 of 翻越分档表) if (高 <= 项.最高米) return 项;
  return null;
}

export type 上下车类型 = '上车' | '下车';

export type 上下车分段 = Readonly<{ 阶段: string; 毫秒: number }>;

export const 上下车分段表: Readonly<Record<上下车类型, readonly 上下车分段[]>> = Object.freeze({
  上车: Object.freeze([
    Object.freeze({ 阶段: '开门', 毫秒: 300 }),
    Object.freeze({ 阶段: '入座', 毫秒: 600 }),
    Object.freeze({ 阶段: '关门', 毫秒: 300 })
  ]),
  下车: Object.freeze([
    Object.freeze({ 阶段: '起身', 毫秒: 280 }),
    Object.freeze({ 阶段: '离座', 毫秒: 560 }),
    Object.freeze({ 阶段: '踏地', 毫秒: 360 })
  ])
});

export type 位置偏移 = Readonly<{ 侧移米: number; 前后米: number; 高度米: number }>;

export const 上下车位置: Readonly<{ 门外: 位置偏移; 座位: 位置偏移 }> = Object.freeze({
  门外: Object.freeze({ 侧移米: 0.85, 前后米: 0.15, 高度米: 0 }),
  座位: Object.freeze({ 侧移米: 0, 前后米: 0.05, 高度米: -0.28 })
});

export type 上下车进度 = Readonly<{
  阶段: string;
  阶段进度: number;
  总进度: number;
  侧移米: number;
  前后米: number;
  高度米: number;
  完成: boolean;
}>;

function 位置插值(起: 位置偏移, 止: 位置偏移, 比: number): 位置偏移 {
  const t = Math.max(0, Math.min(1, 比));
  return { 侧移米: 起.侧移米 + (止.侧移米 - 起.侧移米) * t, 前后米: 起.前后米 + (止.前后米 - 起.前后米) * t, 高度米: 起.高度米 + (止.高度米 - 起.高度米) * t };
}

export function 上下车进度(类型: 上下车类型, 已过毫秒: number): 上下车进度 {
  const 分段 = 上下车分段表[类型];
  const 总毫秒 = 分段.reduce((和, 项) => 和 + 项.毫秒, 0);
  const 过 = Math.max(0, Math.min(总毫秒, Number.isFinite(已过毫秒) ? 已过毫秒 : 0));
  let 剩余 = 过;
  let 阶段 = 分段[0].阶段;
  let 阶段进度 = 0;
  let 阶段序号 = 0;
  for (let i = 0; i < 分段.length; i++) {
    const 项 = 分段[i];
    if (剩余 <= 项.毫秒) {
      阶段 = 项.阶段;
      阶段进度 = 项.毫秒 > 0 ? 剩余 / 项.毫秒 : 1;
      阶段序号 = i;
      break;
    }
    剩余 -= 项.毫秒;
    阶段 = 项.阶段;
    阶段进度 = 1;
    阶段序号 = i;
  }
  const 总进度 = 过 / 总毫秒;
  const 从门外 = 类型 === '上车';
  let 位置: 位置偏移;
  if (从门外) {
    if (阶段序号 === 0) 位置 = { ...上下车位置.门外 };
    else if (阶段序号 === 1) 位置 = 位置插值(上下车位置.门外, 上下车位置.座位, 阶段进度);
    else 位置 = { ...上下车位置.座位 };
  } else if (阶段序号 === 0) 位置 = { ...上下车位置.座位 };
  else if (阶段序号 === 1) 位置 = 位置插值(上下车位置.座位, 上下车位置.门外, 阶段进度);
  else 位置 = { ...上下车位置.门外 };
  return Object.freeze({ 阶段, 阶段进度, 总进度, ...位置, 完成: 过 >= 总毫秒 });
}

export const 游泳参数 = Object.freeze({
  水面漂浮高度米: 0.16,
  划水周期秒: 1.1,
  漂浮容差米: 0.06,
  入水过渡秒: 0.35,
  划水幅度米: 0.12,
  浮沉幅度米: 0.04
});

export function 游泳漂浮高度(水面高度: number, 波高 = 0, 参数 = 游泳参数): number {
  const 面 = Number.isFinite(水面高度) ? 水面高度 : 0;
  const 波 = Number.isFinite(波高) ? 波高 : 0;
  const 偏 = Math.max(-参数.漂浮容差米, Math.min(参数.漂浮容差米, 波));
  return 面 + 参数.水面漂浮高度米 + 偏;
}

export function 游泳浮沉(已过秒: number, 参数 = 游泳参数): number {
  const 周期 = 参数.划水周期秒;
  const 比 = ((Number.isFinite(已过秒) ? 已过秒 : 0) % 周期) / 周期;
  return Math.sin(比 * Math.PI * 2) * 参数.浮沉幅度米;
}

export function 划水相位(已过秒: number, 参数 = 游泳参数): number {
  const 周期 = 参数.划水周期秒;
  return 归一化相位((Number.isFinite(已过秒) ? 已过秒 : 0) / 周期);
}

export const 掩体参数 = Object.freeze({
  贴墙距离米: 0.32,
  高掩体探身弧度: 0.62,
  低掩体探身弧度: 0.4,
  探头时长秒: 0.18,
  探头冷却秒: 0.2,
  蹲伏躯干弧度: 0.28,
  探头侧移米: 0.22
});

export type 掩体姿态值 = Readonly<{ 躯干扭转: number; 躯干前倾: number; 侧移米: number; 过渡秒: number }>;

export function 掩体姿态(高度类型: '高' | '低' | '无', 探头: boolean): 掩体姿态值 {
  const 高 = 高度类型 === '高';
  const 低 = 高度类型 === '低';
  const 基础扭转 = 高 ? 掩体参数.高掩体探身弧度 : 低 ? 掩体参数.低掩体探身弧度 : 0;
  const 扭转 = 探头 ? 基础扭转 : 基础扭转 * 0.25;
  const 侧移 = 探头 && (高 || 低) ? 掩体参数.探头侧移米 : 0;
  const 前倾 = 低 ? 掩体参数.蹲伏躯干弧度 : 高 ? 掩体参数.蹲伏躯干弧度 * 0.4 : 0;
  return Object.freeze({ 躯干扭转: 扭转, 躯干前倾: 前倾, 侧移米: 侧移, 过渡秒: 掩体参数.探头时长秒 });
}

export const 驾驶姿态参数 = Object.freeze({
  最大方向盘角弧度: 2.4,
  手部跟随比例: 0.9,
  身体前倾弧度: 0.18,
  身体扭转比例: 0.18,
  刹车前倾加成: 0.07,
  最大扭转弧度: 0.2
});

export type 驾驶姿态值 = Readonly<{ 手部角: number; 身体前倾: number; 身体扭转: number }>;

export function 驾驶姿态(方向盘角: number, 刹车强度 = 0, 参数 = 驾驶姿态参数): 驾驶姿态值 {
  const 角 = Math.max(-参数.最大方向盘角弧度, Math.min(参数.最大方向盘角弧度, Number.isFinite(方向盘角) ? 方向盘角 : 0));
  const 刹 = Math.max(0, Math.min(1, Number.isFinite(刹车强度) ? 刹车强度 : 0));
  const 手部角 = 角 * 参数.手部跟随比例;
  const 前倾 = 参数.身体前倾弧度 + 刹 * 参数.刹车前倾加成;
  const 扭转 = Math.max(-参数.最大扭转弧度, Math.min(参数.最大扭转弧度, 角 * 参数.身体扭转比例));
  return Object.freeze({ 手部角, 身体前倾: 前倾, 身体扭转: 扭转 });
}

export const 动画预算 = Object.freeze({ 每帧毫秒: 0.4, 单角色毫秒: 0.004, 采样角色数: 100 });

export const 动画LOD分档 = Object.freeze([
  Object.freeze({ 最大距离米: 22, 赫兹: 60 }),
  Object.freeze({ 最大距离米: 60, 赫兹: 10 }),
  Object.freeze({ 最大距离米: Number.POSITIVE_INFINITY, 赫兹: 5 })
]);

export function 取动画更新频率(距离米: number): number {
  const 距 = Math.abs(Number.isFinite(距离米) ? 距离米 : 0);
  for (const 档 of 动画LOD分档) if (距 <= 档.最大距离米) return 档.赫兹;
  return 动画LOD分档[动画LOD分档.length - 1].赫兹;
}

export type 动画步长结果 = Readonly<{ 应用步长: number; 剩余: number }>;

export function 累加动画步长(累积秒: number, 实际步长秒: number, 频率赫兹: number): 动画步长结果 {
  const 累积 = Math.max(0, Number.isFinite(累积秒) ? 累积秒 : 0) + Math.max(0, Number.isFinite(实际步长秒) ? 实际步长秒 : 0);
  const 频率 = Math.max(1, Number.isFinite(频率赫兹) ? 频率赫兹 : 60);
  const 间隔 = 1 / 频率;
  if (累积 + 1e-9 < 间隔) return Object.freeze({ 应用步长: 0, 剩余: 累积 });
  const 次数 = Math.floor((累积 + 1e-9) / 间隔);
  const 应用 = Math.min(累积, 次数 * 间隔);
  return Object.freeze({ 应用步长: 应用, 剩余: Math.max(0, 累积 - 应用) });
}

export function 动画CPU预算(角色数: number, 单角色毫秒: number = 动画预算.单角色毫秒): { 预算毫秒: number; 单角色毫秒: number; 通过: boolean } {
  const 数 = Math.max(0, Number.isFinite(角色数) ? 角色数 : 0);
  const 值 = Math.max(0, Number.isFinite(单角色毫秒) ? 单角色毫秒 : 动画预算.单角色毫秒);
  const 合计 = 数 * 值;
  return Object.freeze({ 预算毫秒: 动画预算.每帧毫秒, 单角色毫秒: 值, 通过: 合计 <= 动画预算.每帧毫秒 + 1e-9 });
}

export const 混合器池参数 = Object.freeze({ 每字符容量: 6, 空闲淘汰秒: 30 });

export function 池化取舍(空闲数: number, 容量 = 混合器池参数.每字符容量): boolean {
  return Number.isFinite(空闲数) && 空闲数 < 容量;
}
