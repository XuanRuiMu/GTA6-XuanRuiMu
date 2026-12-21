import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 创建战斗输入总线, 合并战斗输入, 扳机判定开火, 武器可连发, 武器连发间隔毫秒, 开火事件名, 是枪械武器, 战斗视角灵敏度, 开火扳机阈值, 瞄准续命毫秒, 近战长按阈值毫秒, type 战斗派发事件 } from '../../client/ui/战斗输入.js';
import { 默认手柄参数 } from '../../client/ui/手柄参数.js';

function 建总线(武器 = 'smg', 事件: 战斗派发事件[] = [], 取弹药?: () => unknown) {
  let 时刻 = 0;
  const 总线 = 创建战斗输入总线({
    派发: (事: 战斗派发事件) => 事件.push(事),
    现在: () => 时刻,
    取武器: () => 武器,
    ...(取弹药 ? { 取弹药 } : {})
  });
  return { 总线, 事件, 走: (毫秒: number) => { 时刻 += 毫秒; return 时刻; } };
}

test('战斗输入_手柄扳机过阈值触发开火', () => {
  const { 总线, 事件 } = 建总线('smg');
  总线.设置手柄({ 扳机量: 开火扳机阈值 - 0.05 });
  assert.equal(事件.length, 0);
  总线.设置手柄({ 扳机量: 0.6 });
  assert.equal(事件.length, 1);
  assert.deepEqual(事件[0], { 类型: '开火', 来源: '手柄', held: true });
  assert.equal(总线.取状态().射击, true);
});

test('战斗输入_扳机阈值判据单独成立', () => {
  assert.equal(扳机判定开火(0.34), false);
  assert.equal(扳机判定开火(0.35), true);
  assert.equal(扳机判定开火(1.8), true);
  assert.equal(扳机判定开火(-1), false);
  assert.equal(扳机判定开火('0.5'), true);
  assert.equal(扳机判定开火(NaN), false);
});

test('战斗输入_手柄瞄准键进瞄准并切低档灵敏度', () => {
  const { 总线, 事件 } = 建总线('pistol');
  总线.设置手柄({ 瞄准: true });
  assert.equal(总线.取状态().瞄准, true);
  assert.deepEqual(事件[0], { 类型: '瞄准', 来源: '手柄' });
  assert.equal(战斗视角灵敏度(默认手柄参数, 总线.取状态()), 默认手柄参数.瞄准灵敏度);
  assert.equal(战斗视角灵敏度(默认手柄参数, { 射击: false, 瞄准: false, 扳机量: 0 }), 默认手柄参数.视角灵敏度);
});

test('战斗输入_键鼠与手柄同时按下只开一枪', () => {
  const { 总线, 事件 } = 建总线('pistol');
  总线.设置键鼠({ 射击: true });
  总线.设置手柄({ 扳机量: 0.9 });
  const 开火 = 事件.filter(事 => 事.类型 === '开火');
  assert.equal(开火.length, 1);
  assert.equal(开火[0].来源, '键鼠');
  assert.equal(总线.取状态().射击, true);
});

test('战斗输入_两个来源的换弹在冷却内只触发一次', () => {
  const { 总线, 事件 } = 建总线('pistol');
  assert.equal(总线.换弹('键鼠'), true);
  assert.equal(总线.换弹('手柄'), false);
  assert.equal(事件.filter(事 => 事.类型 === '换弹').length, 1);
});

test('战斗输入_松开后状态归位并能再次开火', () => {
  const { 总线, 事件 } = 建总线('pistol');
  总线.设置键鼠({ 射击: true, 瞄准: true });
  总线.设置手柄({ 扳机量: 0.7 });
  总线.设置键鼠({ 射击: false, 瞄准: false });
  总线.设置手柄({ 扳机量: 0, 瞄准: false });
  assert.deepEqual(总线.取状态(), { 射击: false, 瞄准: false, 扳机量: 0 });
  总线.设置键鼠({ 射击: true });
  assert.equal(事件.filter(事 => 事.类型 === '开火').length, 2);
});

test('战斗输入_非连发武器按住只打一发', () => {
  const { 总线, 事件, 走 } = 建总线('pistol');
  总线.设置键鼠({ 射击: true });
  for (let 次 = 0; 次 < 20; 次++) { 走(16); 总线.每帧(); }
  assert.equal(事件.filter(事 => 事.类型 === '开火').length, 1);
});

test('战斗输入_连发武器按住按射速补发', () => {
  const { 总线, 事件, 走 } = 建总线('rifle');
  assert.equal(武器连发间隔毫秒('rifle'), 100);
  总线.设置手柄({ 扳机量: 1 });
  for (let 次 = 0; 次 < 50; 次++) { 走(10); 总线.每帧(); }
  const 开火 = 事件.filter(事 => 事.类型 === '开火');
  assert.ok(开火.length >= 4 && 开火.length <= 6, `射速补发次数 ${开火.length} 不在 4-6`);
  assert.ok(开火.every(事 => 事.held === true));
});

test('战斗输入_非连发武器首枪带 held 假', () => {
  const { 总线, 事件 } = 建总线('pistol');
  总线.设置手柄({ 扳机量: 1 });
  const 首条 = 事件[0];
  assert.equal(首条.类型, '开火');
  assert.equal(首条.类型 === '开火' ? 首条.held : null, false);
  assert.equal(武器可连发('pistol'), false);
  assert.equal(武器可连发('smg'), true);
  assert.equal(武器可连发('不存在的枪'), false);
});

test('战斗输入_瞄准按住只按续命间隔续期', () => {
  const { 总线, 事件, 走 } = 建总线('pistol');
  总线.设置手柄({ 瞄准: true });
  for (let 次 = 0; 次 < 10; 次++) { 走(10); 总线.每帧(); }
  const 瞄准 = 事件.filter(事 => 事.类型 === '瞄准');
  assert.equal(瞄准.length, Math.floor(100 / 瞄准续命毫秒) + 1);
});

test('战斗输入_合并取并集与扳机最大值', () => {
  assert.deepEqual(
    合并战斗输入({ 射击: false, 瞄准: false, 扳机量: 0.2 }, { 射击: true, 瞄准: true, 扳机量: 0.8 }),
    { 射击: true, 瞄准: true, 扳机量: 0.8 }
  );
  assert.deepEqual(合并战斗输入({ 射击: true, 瞄准: true, 扳机量: 2 }, { 射击: false, 瞄准: false, 扳机量: -3 }), { 射击: true, 瞄准: true, 扳机量: 1 });
});

test('战斗输入_销毁后不再派发', () => {
  const { 总线, 事件 } = 建总线('smg');
  总线.设置键鼠({ 射击: true });
  总线.销毁();
  总线.设置键鼠({ 射击: true });
  总线.每帧(1000);
  assert.equal(事件.filter(事 => 事.类型 === '开火').length, 1);
});

test('战斗输入_空手开火走挥拳事件，持械才发枪声事件', () => {
  assert.equal(开火事件名('fists'), 'leonida:punch');
  assert.equal(开火事件名('pistol'), 'leonida:fire');
  assert.equal(开火事件名('smg'), 'leonida:fire');
  assert.equal(开火事件名('grenade'), 'leonida:fire');
});

test('战斗输入_武器编号缺省或非法时不开火也不挥拳', () => {
  assert.equal(开火事件名(undefined), null);
  assert.equal(开火事件名(null), null);
  assert.equal(开火事件名(''), null);
  assert.equal(开火事件名('rocket'), null);
  assert.equal(开火事件名(0), null);
  assert.equal(是枪械武器('fists'), false);
  assert.equal(是枪械武器('pistol'), true);
});

function 假战斗环境() {
  const 监听 = new Map<string, Array<(事件?: unknown) => void>>();
  const 记录 = (类型: string, 函数: (事件?: unknown) => void) => {
    const 列表 = 监听.get(类型) ?? [];
    列表.push(函数);
    监听.set(类型, 列表);
  };
  const 文档 = { body: { classList: { contains: () => false, toggle() {}, add() {}, remove() {} } }, getElementById: () => null, pointerLockElement: null, addEventListener: 记录, removeEventListener() {} };
  const 窗口 = { addEventListener: 记录, removeEventListener() {} };
  const 画布 = { tagName: 'CANVAS', 请求次数: 0, requestPointerLock(this: { 请求次数: number }) { this.请求次数 += 1; } };
  const 派发 = (类型: string, 事件: unknown) => { for (const 函数 of 监听.get(类型) ?? []) 函数(事件); };
  return { 文档, 窗口, 画布, 派发 };
}

test('战斗输入_指针锁未降级时点击只请求锁定不开火', async () => {
  const { 安装键鼠战斗输入 } = await import('../../client/ui/战斗输入.js');
  const 环境 = 假战斗环境();
  const 事件: 战斗派发事件[] = [];
  const 总线 = 创建战斗输入总线({ 派发: (事: 战斗派发事件) => 事件.push(事), 现在: () => 0, 取武器: () => 'pistol' });
  const 手柄 = 安装键鼠战斗输入({ 总线, 文档: 环境.文档 as unknown as Document, 窗口: 环境.窗口 as unknown as Window, 取指针降级: () => false });
  环境.派发('pointerdown', { type: 'pointerdown', button: 0, target: 环境.画布, timeStamp: 10 });
  assert.equal(总线.取状态().射击, false, '这次点击只用来请求锁定');
  assert.equal(事件.filter(事 => 事.类型 === '开火').length, 0);
  手柄.销毁();
});

test('战斗输入_指针锁降级后点击直接开火并可瞄准', async () => {
  const { 安装键鼠战斗输入, 指针锁已降级 } = await import('../../client/ui/战斗输入.js');
  const 环境 = 假战斗环境();
  const 事件: 战斗派发事件[] = [];
  const 总线 = 创建战斗输入总线({ 派发: (事: 战斗派发事件) => 事件.push(事), 现在: () => 0, 取武器: () => 'pistol' });
  const 手柄 = 安装键鼠战斗输入({ 总线, 文档: 环境.文档 as unknown as Document, 窗口: 环境.窗口 as unknown as Window, 取指针降级: () => true });
  const { 注册上下文 } = await import('../../client/input/意图.js');
  const 注销上下文 = 注册上下文(() => ['战斗']);
  环境.派发('pointerdown', { type: 'pointerdown', button: 0, target: 环境.画布, timeStamp: 20 });
  assert.equal(总线.取状态().射击, true, '降级后左键必须开火');
  assert.equal(事件.filter(事 => 事.类型 === '开火').length, 1);
  环境.派发('pointerdown', { type: 'pointerdown', button: 2, target: 环境.画布, timeStamp: 21 });
  assert.equal(总线.取状态().瞄准, true, '降级后右键必须能瞄准');
  环境.派发('pointerup', { type: 'pointerup', button: 0, target: 环境.画布, timeStamp: 22 });
  assert.equal(总线.取状态().射击, false);
  注销上下文();
  手柄.销毁();
  assert.equal(指针锁已降级({ __game: { cameraSystem: { 取指针降级: () => true } } }), true);
  assert.equal(指针锁已降级({ __leonida鼠标输入: { 已降级: () => true } }), true);
  assert.equal(指针锁已降级({}), false);
});

test('战斗输入_首发 held 语义按武器是否连发决定（触屏四种武器）', () => {
  for (const 武器 of ['pistol', 'shotgun', 'sniper']) {
    const { 总线, 事件 } = 建总线(武器);
    总线.设置键鼠({ 射击: true });
    const 开火 = 事件.filter(事 => 事.类型 === '开火');
    assert.equal(开火.length, 1, `${武器} 单击只发一次`);
    assert.equal(开火[0]?.held, false, `${武器} 非自动武器必须以单击语义开火`);
  }
  const { 总线, 事件, 走 } = 建总线('rifle');
  总线.设置键鼠({ 射击: true });
  const 开火 = 事件.filter(事 => 事.类型 === '开火');
  assert.equal(开火[0]?.held, true, '自动武器按下就发连发语义');
  走(200);
  总线.每帧();
  assert.ok(事件.filter(事 => 事.类型 === '开火').length > 开火.length, '自动武器按住必须按射速补发');
  assert.ok(事件.filter(事 => 事.类型 === '开火').every(事 => 事.held === true));
});

test('战斗输入_空弹匣只发干响候选不派发开火', () => {
  const { 总线, 事件, 走 } = 建总线('pistol', [], () => 0);
  总线.设置键鼠({ 射击: true });
  for (let 次 = 0; 次 < 10; 次++) { 走(40); 总线.每帧(); }
  assert.equal(事件.filter(事 => 事.类型 === '开火').length, 0);
  assert.equal(事件.filter(事 => 事.类型 === '空弹匣').length, 1);
  assert.deepEqual(事件[0], { 类型: '空弹匣', 来源: '键鼠' });
});

test('战斗输入_空弹匣连发武器不补发开火', () => {
  const { 总线, 事件, 走 } = 建总线('rifle', [], () => 0);
  总线.设置手柄({ 扳机量: 1 });
  for (let 次 = 0; 次 < 60; 次++) { 走(10); 总线.每帧(); }
  assert.equal(事件.filter(事 => 事.类型 === '开火').length, 0);
  assert.equal(事件.filter(事 => 事.类型 === '空弹匣').length, 1);
});

test('战斗输入_弹匣有余量或弹药未知时正常开火', () => {
  const 有弹 = 建总线('pistol', [], () => 3);
  有弹.总线.设置键鼠({ 射击: true });
  assert.equal(有弹.事件[0]?.类型, '开火');
  const 未知 = 建总线('pistol', [], () => null);
  未知.总线.设置键鼠({ 射击: true });
  assert.equal(未知.事件[0]?.类型, '开火');
  const 无取值 = 建总线('pistol');
  无取值.总线.设置键鼠({ 射击: true });
  assert.equal(无取值.事件[0]?.类型, '开火');
});

test('战斗输入_空弹匣松开再按可再次干响且始终不出枪', () => {
  let 弹匣: number | null = 0;
  const { 总线, 事件 } = 建总线('pistol', [], () => 弹匣);
  总线.设置键鼠({ 射击: true });
  总线.设置键鼠({ 射击: false });
  弹匣 = 2;
  总线.设置键鼠({ 射击: true });
  assert.deepEqual(事件.map(事 => 事.类型), ['空弹匣', '开火']);
});

test('战斗输入_瞄准模式按住与切换两态都按设置生效', async () => {
  const { 安装键鼠战斗输入 } = await import('../../client/ui/战斗输入.js');
  const { 注册上下文 } = await import('../../client/input/意图.js');
  const 环境 = 假战斗环境();
  const 总线 = 创建战斗输入总线({ 派发: () => {}, 现在: () => 0, 取武器: () => 'pistol' });
  const 注销 = 注册上下文(() => ['战斗']);
  const 按下 = (时间: number) => 环境.派发('pointerdown', { type: 'pointerdown', button: 2, target: 环境.画布, timeStamp: 时间 });
  const 松开 = (时间: number) => 环境.派发('pointerup', { type: 'pointerup', button: 2, target: 环境.画布, timeStamp: 时间 });
  let 模式 = '按住';
  try {
    const 手柄 = 安装键鼠战斗输入({ 总线, 文档: 环境.文档 as unknown as Document, 窗口: 环境.窗口 as unknown as Window, 取指针降级: () => true, 取瞄准模式: () => 模式 });
    按下(1);
    assert.equal(总线.取状态().瞄准, true, '按住模式：按下即开镜');
    松开(2);
    assert.equal(总线.取状态().瞄准, false, '按住模式：松手收镜');

    模式 = '切换';
    按下(3);
    assert.equal(总线.取状态().瞄准, true, '切换模式：点一次持续瞄准');
    松开(4);
    assert.equal(总线.取状态().瞄准, true, '切换模式：抬手不解除');
    按下(5);
    assert.equal(总线.取状态().瞄准, false, '切换模式：再点一次解除');
    松开(6);
    assert.equal(总线.取状态().瞄准, false);
    手柄.销毁();
  } finally {
    注销();
  }
});

test('战斗输入_瞄准模式缺省为按住且非法值回落到按住', async () => {
  const 参数 = await import('../../client/input/输入参数.js');
  assert.equal(参数.默认鼠标参数.瞄准模式, '按住');
  assert.equal(参数.归一化鼠标参数({}).瞄准模式, '按住');
  assert.equal(参数.归一化鼠标参数({ 瞄准模式: '切换' }).瞄准模式, '切换');
  assert.equal(参数.归一化鼠标参数({ 瞄准模式: '胡说' }).瞄准模式, '按住');
  assert.equal(参数.归一化触屏参数({}).瞄准按钮语义, '混合');
  assert.equal(参数.归一化触屏参数({ 瞄准按钮语义: '点击切换' }).瞄准按钮语义, '点击切换');
  assert.equal(参数.归一化触屏参数({ 瞄准按钮语义: '胡说' }).瞄准按钮语义, '混合');
  assert.equal(参数.归一化触屏参数({}).显示瞄准按钮, true);
  assert.equal(参数.归一化触屏参数({}).一键开镜开火, false);
  assert.equal(参数.归一化触屏参数({}).显示交互按钮, true);
  assert.equal(参数.归一化触屏参数({}).瞄准长按毫秒, 180);
});

test('战斗输入_空手按住给出蓄力环所需的按住毫秒', () => {
  const { 总线, 走 } = 建总线('fists');
  assert.deepEqual(总线.取近战蓄力(), { 按住: false, 按住毫秒: 0 });
  总线.设置键鼠({ 射击: true });
  assert.deepEqual(总线.取近战蓄力(), { 按住: true, 按住毫秒: 0 });
  走(110);
  assert.deepEqual(总线.取近战蓄力(), { 按住: true, 按住毫秒: 110 });
  走(110);
  assert.deepEqual(总线.取近战蓄力(), { 按住: true, 按住毫秒: 220 });
  总线.设置键鼠({ 射击: false });
  assert.deepEqual(总线.取近战蓄力(), { 按住: false, 按住毫秒: 0 }, '抬手即收环');
});

test('战斗输入_蓄力到点先出重击再收环且不补轻击', () => {
  const { 总线, 事件, 走 } = 建总线('fists');
  总线.设置键鼠({ 射击: true });
  走(近战长按阈值毫秒 - 1);
  总线.每帧();
  assert.equal(事件.filter(事 => 事.类型 === '近战').length, 0);
  走(1);
  总线.每帧();
  assert.deepEqual(事件.filter(事 => 事.类型 === '近战'), [{ 类型: '近战', 来源: '键鼠', 招式: '重击' }]);
  总线.设置键鼠({ 射击: false });
  assert.equal(事件.filter(事 => 事.类型 === '近战').length, 1, '重击后抬手不得补轻击');
  assert.deepEqual(总线.取近战蓄力(), { 按住: false, 按住毫秒: 0 });
});

test('战斗输入_短按只出轻击且蓄力窗口随销毁归零', () => {
  const { 总线, 事件, 走 } = 建总线('fists');
  总线.设置键鼠({ 射击: true });
  走(近战长按阈值毫秒 - 60);
  总线.设置键鼠({ 射击: false });
  assert.deepEqual(事件.filter(事 => 事.类型 === '近战'), [{ 类型: '近战', 来源: '键鼠', 招式: '轻击' }]);
  assert.deepEqual(总线.取近战蓄力(), { 按住: false, 按住毫秒: 0 });
  总线.设置键鼠({ 射击: true });
  走(30);
  总线.销毁();
  assert.deepEqual(总线.取近战蓄力(), { 按住: false, 按住毫秒: 0 });
});

test('战斗输入_持枪按枪械计时不进入近战蓄力', () => {
  const { 总线, 事件, 走 } = 建总线('pistol');
  总线.设置键鼠({ 射击: true });
  走(近战长按阈值毫秒 + 40);
  总线.每帧();
  assert.equal(事件.filter(事 => 事.类型 === '近战').length, 0);
  assert.deepEqual(总线.取近战蓄力(), { 按住: false, 按住毫秒: 0 });
});
