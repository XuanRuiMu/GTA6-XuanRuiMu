import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 拆分片段表, 分层播放器 } from '../../client/world/js/动作分层.js';
import { 角色资源实例, 取池化条目, 归还池化条目, 清空模型池, 模型池规模 } from '../../client/gameplay/角色资源实例.js';
import { 分层权重, 步态表, 取过渡 } from '../../shared/domain/动画过渡.js';
import { 混合器池参数 } from '../../shared/domain/动画过渡.js';

type 假动作 = {
  名称: string;
  time: number;
  权重: number;
  速率: number;
  播放中: boolean;
  循环模式: unknown;
  clampWhenFinished: boolean;
  reset(): 假动作;
  setLoop(模式: unknown, 次数: unknown): 假动作;
  setEffectiveWeight(值: number): 假动作;
  setEffectiveTimeScale(值: number): 假动作;
  play(): 假动作;
  stop(): 假动作;
  fadeIn(秒: number): 假动作;
  fadeOut(秒: number): 假动作;
  getClip(): { duration: number };
};

function 造动作(名称: string, 时长: number): 假动作 {
  const 动作: 假动作 = {
    名称,
    time: 0,
    权重: 1,
    速率: 1,
    播放中: false,
    循环模式: null,
    clampWhenFinished: false,
    reset() { 动作.time = 0; 动作.权重 = 1; return 动作; },
    setLoop(模式: unknown) { 动作.循环模式 = 模式; return 动作; },
    setEffectiveWeight(值: number) { 动作.权重 = 值; return 动作; },
    setEffectiveTimeScale(值: number) { 动作.速率 = 值; return 动作; },
    play() { 动作.播放中 = true; return 动作; },
    stop() { 动作.播放中 = false; return 动作; },
    fadeIn() { return 动作; },
    fadeOut() { return 动作; },
    getClip() { return { duration: 时长 }; }
  };
  return 动作;
}

function 造混合器(时长表: Map<string, number>) {
  const 动作表 = new Map<string, 假动作>();
  for (const [名, 时长] of 时长表) 动作表.set(名, 造动作(名, 时长));
  return {
    动作表,
    stopAllAction() { for (const 动作 of 动作表.values()) 动作.播放中 = false; },
    update() { return 动作表.size; },
    clipAction(片段: { name: string; duration: number }) {
      const 已存在 = 动作表.get(片段.name);
      if (已存在) return 已存在;
      const 动作 = 造动作(片段.name, 片段.duration);
      动作表.set(片段.name, 动作);
      return 动作;
    }
  };
}

function 造片段(名称: string, 时长: number) {
  return {
    名称,
    时长,
    片段: { name: 名称, duration: 时长, tracks: [{ name: 'Hips.quaternion' }, { name: 'Spine.quaternion' }] }
  };
}

function 创建分层夹具() {
  const 原始 = ['idle', 'walk', 'run', 'sprint', 'aim', 'hit', 'death', 'crouch', 'jump'];
  const 时长表 = new Map(原始.map(名 => [名, 名 === 'run' ? 0.72 : 名 === 'sprint' ? 0.62 : 名 === 'hit' ? 0.32 : 名 === 'death' ? 1.1 : 名 === 'jump' ? 0.8 : 1]));
  const 片段表 = new Map([...时长表].map(([名, 时长]) => [名, 造片段(名, 时长).片段]));
  const 分层 = 拆分片段表(片段表);
  const 混合器 = 造混合器(new Map([
    ['idle:上层', 1], ['idle:下层', 1], ['walk:上层', 1], ['walk:下层', 1],
    ['run:上层', 0.72], ['run:下层', 0.72], ['sprint:上层', 0.62], ['sprint:下层', 0.62],
    ['aim:上层', 1], ['aim:下层', 1], ['hit:上层', 0.32], ['hit:下层', 0.32],
    ['death:上层', 1.1], ['death:下层', 1.1], ['crouch:上层', 1], ['crouch:下层', 1],
    ['jump:上层', 0.8], ['jump:下层', 0.8]
  ]));
  const 播放器 = new 分层播放器(混合器 as unknown as never, 分层.上半身 as never, 分层.下半身 as never);
  return { 播放器, 混合器 };
}

function 推进(播放器: any, 帧数: number, 上下文: Record<string, unknown> | null = null, dt = 0.016) {
  for (let i = 0; i < 帧数; i++) 播放器.更新(dt, 播放器.时钟 + dt, 上下文);
}

test('动作分层_走跑切换经过交叉淡入而非硬切', () => {
  const { 播放器 } = 创建分层夹具();
  推进(播放器, 20);
  assert.equal(播放器.当前状态().状态, '待机');
  播放器.播放('walk');
  推进(播放器, 1);
  const 槽们 = 播放器.通道.下层.槽;
  assert.ok(槽们.length >= 2, '切换应同时存在新旧两个动作槽');
  const 新槽 = 槽们[槽们.length - 1];
  const 旧槽 = 槽们[0];
  assert.ok(新槽.当前 > 0 && 新槽.当前 < 1, `新动作权重应渐变：${新槽.当前}`);
  assert.ok(旧槽.当前 > 0 && 旧槽.当前 < 1, `旧动作权重应渐变：${旧槽.当前}`);
  assert.ok(Math.abs(新槽.当前 + 旧槽.当前 - 1) < 0.05, '交叉淡入期间权重和应保持一');
  推进(播放器, 30);
  assert.ok(Math.abs(播放器.通道.下层.权重合计() - 1) < 0.02, '淡入结束权重和应回到一');
  assert.equal(播放器.通道.下层.当前片段(), 'walk');
});

test('动作分层_走跑切换按相位对齐继承脚步相位', () => {
  const { 播放器 } = 创建分层夹具();
  播放器.播放('walk');
  推进(播放器, 30);
  const 走动作 = 播放器.通道.下层.活动槽();
  assert.ok(走动作);
  走动作!.动作.time = 0.5;
  播放器.播放('run');
  推进(播放器, 1);
  const 跑槽 = 播放器.通道.下层.槽.find(槽 => 槽.名称 === 'run');
  assert.ok(跑槽, '应切到跑');
  assert.ok(Math.abs(跑槽!.动作.time - 0.5 * 0.72) < 1e-6, `相位未对齐：${跑槽!.动作.time}`);
});

test('动作分层_上层瞄准不打断下层跑动', () => {
  const { 播放器 } = 创建分层夹具();
  播放器.播放('run');
  推进(播放器, 30);
  播放器.播放('aim');
  推进(播放器, 30);
  assert.equal(播放器.当前状态().状态, '跑');
  assert.equal(播放器.当前状态().覆盖状态, '瞄准');
  assert.equal(播放器.通道.下层.当前片段(), 'run');
  assert.equal(播放器.通道.上层覆盖.当前片段(), 'aim');
  const 期望 = 分层权重('瞄准');
  assert.ok(Math.abs(播放器.层权重.上半身覆盖 - 期望.上半身覆盖) < 0.02, `覆盖权重 ${播放器.层权重.上半身覆盖}`);
  assert.ok(Math.abs(播放器.层权重.上半身覆盖 + 播放器.层权重.上半身基础 - 1) < 1e-9, '上下半身权重和为一');
  assert.ok(播放器.通道.上层覆盖.权重合计() > 0.9);
});

test('动作分层_瞄准结束后上层淡回基础层', () => {
  const { 播放器 } = 创建分层夹具();
  播放器.播放('aim');
  推进(播放器, 30);
  assert.equal(播放器.当前状态().覆盖状态, '瞄准');
  播放器.播放('idle');
  推进(播放器, 40);
  assert.equal(播放器.当前状态().覆盖状态, '');
  assert.ok(播放器.层权重.上半身覆盖 < 0.05, `覆盖权重未淡出：${播放器.层权重.上半身覆盖}`);
  assert.equal(播放器.通道.上层基础.当前片段(), 'idle');
});

test('动作分层_死亡后禁止回到动作图', () => {
  const { 播放器 } = 创建分层夹具();
  播放器.播放('受击重');
  推进(播放器, 30);
  播放器.播放('death');
  推进(播放器, 30);
  assert.equal(播放器.当前状态().状态, '死亡布娃娃');
  播放器.播放('walk');
  推进(播放器, 30);
  assert.equal(播放器.当前状态().状态, '死亡布娃娃');
  assert.equal(播放器.通道.下层.当前片段(), 'death');
});

test('动作分层_速度阈值驱动走跑冲刺且播放速率随速度', () => {
  const { 播放器 } = 创建分层夹具();
  推进(播放器, 30, { 速度: 1.5 });
  assert.equal(播放器.当前状态().状态, '走');
  const 走槽 = 播放器.通道.下层.活动槽();
  assert.ok(走槽);
  assert.ok(Math.abs(走槽!.动作.速率 - 1.5 / 步态表.走.基准速度) < 1e-6, `走速率 ${走槽!.动作.速率}`);
  推进(播放器, 30, { 速度: 4.5 });
  assert.equal(播放器.当前状态().状态, '跑');
  const 跑槽 = 播放器.通道.下层.活动槽();
  assert.ok(跑槽);
  assert.ok(Math.abs(跑槽!.动作.速率 - 4.5 / 步态表.跑.基准速度) < 1e-6, `跑速率 ${跑槽!.动作.速率}`);
  推进(播放器, 30, { 速度: 7 });
  assert.equal(播放器.当前状态().状态, '冲刺');
});

test('动作分层_事件帧在脚步相位上触发', () => {
  const { 播放器 } = 创建分层夹具();
  const 事件: string[] = [];
  播放器.事件回调 = (事件项: { 状态: string }) => 事件.push(事件项.状态);
  播放器.播放('walk');
  推进(播放器, 30);
  const 槽 = 播放器.通道.下层.活动槽();
  assert.ok(槽);
  for (const 时刻 of [0.49, 0.51, 0.99, 0.02]) {
    槽!.动作.time = 时刻;
    推进(播放器, 1);
  }
  assert.ok(事件.length >= 2, `脚步事件过少：${事件.length}`);
});

function 创建资源夹具(动作名们: string[]) {
  const 实例 = Object.create(角色资源实例.prototype) as 角色资源实例 & Record<string, unknown>;
  const 已播放: string[] = [];
  const 更新步长: number[] = [];
  const 动作 = (名称: string) => ({
    名称,
    time: 0,
    reset() { return this; },
    fadeIn() { return this; },
    fadeOut() { return this; },
    setEffectiveTimeScale() { return this; },
    setEffectiveWeight() { return this; },
    setLoop() { return this; },
    play() { 已播放.push(名称); return this; },
    getClip() { return { duration: 1 }; }
  });
  实例.mixer = { update(步: number) { 更新步长.push(步); } } as unknown as never;
  实例.actions = new Map(动作名们.map(名称 => [名称, 动作(名称)])) as never;
  实例.current = '';
  实例.状态 = '待机';
  实例.waveUntil = 0;
  实例.waveArm = null;
  实例.waveForearm = null;
  实例.追加的 = [];
  实例.条目 = null;
  实例.更新频率 = 60;
  实例.待更新秒 = 0;
  实例.已更新过 = false;
  实例.兜底动画 = '';
  return { 实例, 已播放, 更新步长 };
}

test('角色资源实例_降频更新位移积分与逐帧一致', () => {
  const 高频 = 创建资源夹具(['idle', 'walk', 'run']);
  for (let i = 0; i < 180; i++) 高频.实例.更新(1 / 60, 4, 'run');
  const 高频合计 = 高频.更新步长.reduce((和, 步) => 和 + 步, 0);
  const 低频 = 创建资源夹具(['idle', 'walk', 'run']);
  低频.实例.设置距离(80);
  assert.equal(低频.实例.更新频率, 5);
  for (let i = 0; i < 180; i++) 低频.实例.更新(1 / 60, 4, 'run');
  const 低频合计 = 低频.更新步长.reduce((和, 步) => 和 + 步, 0);
  assert.ok(低频.更新步长.length < 高频.更新步长.length / 5, '远处角色应降频');
  assert.ok(Math.abs(高频合计 - 低频合计) <= 1 / 5 + 1e-9, `积分不一致：${高频合计} vs ${低频合计}`);
  assert.ok(Math.abs(高频合计 - 3) <= 1 / 60 + 1e-9, `高频积分误差 ${高频合计}`);
});

test('角色资源实例_受击映射到状态图并保留回退', () => {
  const { 实例, 已播放 } = 创建资源夹具(['idle', 'walk', 'run']);
  const 反应 = 实例.受击('头', '重');
  assert.equal(反应.布娃娃, true);
  assert.ok(已播放.includes('idle'), '缺失受击片段时应回退到 idle');
});

test('模型池_复用条目且有容量上限', () => {
  清空模型池();
  assert.equal(取池化条目('lucia'), null);
  const 条目 = { mixer: { stopAllAction() {} }, 动作表: new Map(), 模型: {}, 追加的: [], waveArm: null, waveForearm: null };
  assert.equal(归还池化条目('lucia', 条目), true);
  assert.equal(模型池规模('lucia'), 1);
  assert.equal(取池化条目('lucia'), 条目);
  assert.equal(模型池规模('lucia'), 0);
  for (let i = 0; i < 混合器池参数.每字符容量; i++) assert.equal(归还池化条目('jason', { ...条目, 序号: i }), true);
  assert.equal(模型池规模('jason'), 混合器池参数.每字符容量);
  assert.equal(归还池化条目('jason', 条目), false);
  清空模型池();
  assert.equal(模型池规模('jason'), 0);
});

test('模型池_取回后保持同一混合器与动作表', () => {
  清空模型池();
  const 动作表 = new Map([['idle', 造动作('idle', 1)]]);
  const 条目 = { mixer: { stopAllAction() {} }, 动作表, 模型: {}, 追加的: [], waveArm: null, waveForearm: null };
  归还池化条目('lucia', 条目);
  const 取回 = 取池化条目('lucia');
  assert.ok(取回);
  assert.equal(取回!.mixer, 条目.mixer);
  assert.equal(取回!.动作表, 动作表);
  清空模型池();
});

test('过渡查询_走与跑之间均有合法缓冲时长', () => {
  const 正 = 取过渡('走', '跑');
  const 反 = 取过渡('跑', '走');
  assert.ok(正 && 反);
  assert.ok(正!.秒 > 0.1 && 正!.秒 < 0.35);
  assert.ok(反!.秒 > 0.1 && 反!.秒 < 0.35);
});

test('动作分层_战斗层权重按 dt 逐步趋近规划值', () => {
  const { 播放器 } = 创建分层夹具();
  const 上下文 = { 战斗姿态: { 持枪类型: '手枪' }, 运动状态: '待机' };
  推进(播放器, 1, 上下文);
  const 首帧 = 播放器.取权重().战斗.权重;
  assert.equal(播放器.取权重().战斗.动作, 'idle');
  assert.ok(首帧 < 0.95 && 首帧 > 0.78, `首帧应只推进一小步：${首帧}`);
  推进(播放器, 60, 上下文);
  const 收敛 = 播放器.取权重().战斗.权重;
  assert.ok(Math.abs(收敛 - 0.78) < 0.005, `战斗层权重应收敛到规划值：${收敛}`);
});

test('动作分层_无战斗上下文时战斗层权重不被推进', () => {
  const { 播放器 } = 创建分层夹具();
  推进(播放器, 30, { 速度: 3 });
  assert.equal(播放器.取权重().战斗.权重, 1);
  assert.equal(播放器.取权重().战斗.动作, '');
});

function 创建编排夹具() {
  const 片段表 = new Map([['idle', 造片段('idle', 1).片段], ['meleeLeft', 造片段('meleeLeft', 0.42).片段]]);
  const 分层 = 拆分片段表(片段表);
  const 混合器 = 造混合器(new Map([['idle:上层', 1], ['idle:下层', 1], ['meleeLeft:上层', 0.42], ['meleeLeft:下层', 0.42]]));
  return { 播放器: new 分层播放器(混合器 as unknown as never, 分层.上半身 as never, 分层.下半身 as never), 混合器 };
}

test('动作分层_编排事件相位把片段 seek 到事件时刻', () => {
  const { 播放器, 混合器 } = 创建编排夹具();
  推进(播放器 as never, 3);
  播放器.播放('meleeLeft', 0.45);
  播放器.更新(0.016, 播放器.时钟 + 0.016);
  const 动作 = 混合器.动作表.get('meleeLeft:上层');
  assert.ok(动作);
  assert.ok(Math.abs(动作.time - 0.45 * 0.42) < 1e-6, `相位应为事件相位，实际 ${动作.time}`);
  播放器.播放('meleeLeft');
  播放器.更新(0.016, 播放器.时钟 + 0.016);
  assert.ok(Math.abs(动作.time - 0.45 * 0.42) < 1e-6, '无相位时不得重播或回零');
});

test('动作分层_相位只作用于请求的那个状态', () => {
  const { 播放器, 混合器 } = 创建编排夹具();
  播放器.播放('meleeLeft', 0.5);
  推进(播放器 as never, 1);
  const 首帧 = 混合器.动作表.get('meleeLeft:上层')?.time ?? 0;
  assert.ok(首帧 > 0);
  播放器.播放('idle', 0.5);
  推进(播放器 as never, 2);
  const idle = 混合器.动作表.get('idle:上层');
  assert.ok(idle);
  assert.equal(idle.time, 0, '相位标记只归属请求状态，不得漏给基础层');
});

test('动作分层_缺边回退默认过渡而不卡死', () => {
  const { 播放器 } = 创建分层夹具();
  播放器.播放('倒地');
  推进(播放器, 30);
  assert.equal(播放器.当前状态().状态, '倒地');
  播放器.播放('walk');
  推进(播放器, 30);
  assert.equal(播放器.当前状态().状态, '走');
  assert.equal(播放器.通道.下层.当前片段(), 'walk');
});

test('动作分层_跳跃中切蹲行不再卡死', () => {
  const { 播放器 } = 创建分层夹具();
  播放器.播放('jump');
  推进(播放器, 2);
  assert.equal(播放器.当前状态().状态, '跳跃');
  播放器.播放('crouch');
  推进(播放器, 40, { 速度: 0, 蹲伏: true });
  assert.equal(播放器.当前状态().状态, '蹲行');
  assert.equal(播放器.通道.下层.当前片段(), 'crouch');
});

test('动作分层_上下文蹲伏后退侧移驱动步态', () => {
  const { 播放器 } = 创建分层夹具();
  推进(播放器, 30, { 速度: 0, 蹲伏: true });
  assert.equal(播放器.当前状态().状态, '蹲行');
  assert.equal(播放器.通道.下层.当前片段(), 'crouch');
  推进(播放器, 30, { 速度: 2.2, 蹲伏: false });
  assert.equal(播放器.当前状态().状态, '走');
  推进(播放器, 30, { 速度: 2.2, 后退: true });
  assert.equal(播放器.当前状态().状态, '后退');
  推进(播放器, 30, { 速度: 2.2, 侧移: true });
  assert.equal(播放器.当前状态().状态, '侧移');
});
