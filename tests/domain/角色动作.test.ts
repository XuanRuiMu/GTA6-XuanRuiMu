import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  角色动作状态机, 解析角色动作输入,
  动作清单, 白名单动作, 一次性动作清单, 状态覆盖动作,
  动作时长毫秒, 动作优先级, 状态互斥组, 播放映射,
  步行速度阈值, 潜行速度, 上限速度, 角色清单, 取地面速度档, 地面速度上限, 创建动作状态, 求解角色动作, type 角色动作,
} from '../../shared/domain/角色动作.js';

const 时钟造 = (起始 = 1_000_000) => {
  let t = 起始;
  return { now: () => t, 前进: (毫秒: number) => { t += 毫秒; } };
};

test('基础移动_速度与冲刺_返回对应移动动作', () => {
  const 机 = new 角色动作状态机('lucia');
  机.推进(解析角色动作输入({ 移动: true, 冲刺: false }), 50);
  assert.equal(机.当前状态().动作, 'walk');
  机.推进(解析角色动作输入({ 移动: true, 冲刺: false }), 50);
  机.推进(解析角色动作输入({ 移动: true, 冲刺: true }), 50);
  assert.equal(机.当前状态().动作, 'sprint');
  机.推进(解析角色动作输入({ 移动: false }), 50);
  assert.equal(机.当前状态().动作, 'idle');
});

test('角色参数_非双主角_回退为lucia', () => {
  const 机 = new 角色动作状态机('monkey');
  assert.equal(机.当前状态().角色, 'lucia');
});

test('动作清单_至少包含D02列出的全部基础动作', () => {
  for (const 名 of ['idle', 'walk', 'run', 'sprint', 'jump', 'crouch', 'aim', 'fire', 'reload', 'hit', 'death', 'enterVehicle', 'exitVehicle', 'swim', 'climb', 'wave', 'vehicleDrive', 'vehiclePassenger']) {
    const 动作名 = 名 as 角色动作;
    assert.ok(白名单动作.has(名), `缺少动作 ${名}`);
    assert.ok(动作清单.includes(动作名), `清单缺少 ${名}`);
    assert.ok(typeof 播放映射[动作名] === 'string' && 播放映射[动作名].length > 0, `缺少播放映射 ${名}`);
  }
});

test('移动速度档_冲刺/跑步/步行分级', () => {
  const 机 = new 角色动作状态机('jason');
  机.推进(解析角色动作输入({ 移动: true, speed: 步行速度阈值.sprinting }), 16);
  assert.equal(机.当前状态().动作, 'sprint');
  机.推进(解析角色动作输入({ 移动: true, speed: 步行速度阈值.running }), 16);
  assert.equal(机.当前状态().动作, 'run');
  机.推进(解析角色动作输入({ 移动: true, speed: 0.5 }), 16);
  assert.equal(机.当前状态().动作, 'walk');
});

test('跳跃_一次性动作_期间不被走路打断', () => {
  const 钟 = 时钟造();
  const 机 = new 角色动作状态机('lucia', 钟.now);
  机.推进(解析角色动作输入({ actions: ['jump'] }), 16);
  assert.equal(机.当前状态().动作, 'jump');
  钟.前进(100);
  机.推进(解析角色动作输入({ 移动: true }), 16);
  assert.equal(机.当前状态().动作, 'jump');
  钟.前进(动作时长毫秒.jump ?? 0);
  机.推进(解析角色动作输入({ 移动: true }), 16);
  assert.equal(机.当前状态().动作, 'walk');
});

test('蹲伏与瞄准_持续动作_输入消失即回退', () => {
  const 机 = new 角色动作状态机('lucia');
  机.推进(解析角色动作输入({ actions: ['crouch'] }), 16);
  assert.equal(机.当前状态().动作, 'crouch');
  机.推进(解析角色动作输入({ actions: ['aim'] }), 16);
  assert.equal(机.当前状态().动作, 'aim');
  机.推进(解析角色动作输入({}), 16);
  assert.equal(机.当前状态().动作, 'idle');
});

test('挥手_一次性_时长后自动结束', () => {
  const 钟 = 时钟造();
  const 机 = new 角色动作状态机('lucia', 钟.now);
  机.推进(解析角色动作输入({ actions: ['wave'] }), 16);
  assert.equal(机.当前状态().动作, 'wave');
  钟.前进(动作时长毫秒.wave ?? 0);
  机.推进(解析角色动作输入({}), 16);
  assert.equal(机.当前状态().动作, 'idle');
});

test('受击_一次性硬直_锁定期满恢复站立', () => {
  const 钟 = 时钟造();
  const 机 = new 角色动作状态机('jason', 钟.now);
  机.推进(解析角色动作输入({ actions: ['hit'] }), 16);
  assert.equal(机.当前状态().动作, 'hit');
  钟.前进(动作时长毫秒.hit ?? 0);
  机.推进(解析角色动作输入({}), 16);
  assert.equal(机.当前状态().动作, 'idle');
});

test('优先级表_死亡最高_载具覆盖步态', () => {
  assert.ok(动作优先级.death > 动作优先级.enterVehicle);
  assert.ok(动作优先级.enterVehicle > 动作优先级.vehicleDrive);
  assert.ok(动作优先级.vehicleDrive > 动作优先级.swim);
  assert.ok(动作优先级.swim > 动作优先级.sprint);
  assert.ok(动作优先级.fire > 动作优先级.sprint);
  assert.ok(动作优先级.reload > 动作优先级.aim);
  assert.ok(动作优先级.sprint > 动作优先级.run);
  assert.ok(动作优先级.run > 动作优先级.walk);
  assert.ok(动作优先级.walk > 动作优先级.idle);
});

test('互斥组_标签完整且成员皆在清单', () => {
  const 标签集 = new Set(状态互斥组.map(组 => 组.标签));
  assert.ok(标签集.has('lock'));
  assert.ok(标签集.has('vehicle'));
  assert.ok(标签集.has('gait'));
  for (const 组 of 状态互斥组) for (const 名 of 组.成员) assert.ok(白名单动作.has(名));
});

test('一次性动作清单_成员都有时长定义', () => {
  for (const 名 of 一次性动作清单) {
    const 动作名 = 名 as 角色动作;
    assert.ok(白名单动作.has(名));
    assert.ok(typeof 动作时长毫秒[动作名] === 'number' && (动作时长毫秒[动作名] ?? 0) > 0, `${名} 缺时长`);
  }
});

test('状态覆盖动作_载具游泳攀爬死亡入列', () => {
  for (const 名 of ['death', 'enterVehicle', 'exitVehicle', 'vehicleDrive', 'vehiclePassenger', 'swim', 'climb']) {
    assert.ok(状态覆盖动作.has(名));
  }
});

test('步行速度阈值单调', () => {
  assert.ok(步行速度阈值.walking < 步行速度阈值.running);
  assert.ok(步行速度阈值.running < 步行速度阈值.sprinting);
  assert.ok(步行速度阈值.sprinting < 上限速度);
});

test('角色清单_恰为双主角', () => {
  assert.deepEqual([...角色清单].sort(), ['jason', 'lucia']);
});

test('载具动作_以服务端车辆标识和实际移动判定驾驶', () => {
  const 机 = new 角色动作状态机('lucia');
  机.推进(解析角色动作输入({ vehicleMode: 'car', speed: 20 }), 16);
  assert.equal(机.当前状态().动作, 'vehiclePassenger');
  机.推进(解析角色动作输入({ vehicleId: 'car-1', vehicleMode: 'car', speed: 20 }), 16);
  assert.equal(机.当前状态().动作, 'vehicleDrive');
  机.推进(解析角色动作输入({ vehicleId: 'car-1', vehicleMode: 'car' }), 16);
  assert.equal(机.当前状态().动作, 'vehiclePassenger');
});

test('游泳退出_独立动作且不触发下车', () => {
  const 机 = new 角色动作状态机('jason');
  机.推进(解析角色动作输入({ actions: ['swim'] }), 16);
  assert.equal(机.当前状态().动作, 'swim');
  机.推进(解析角色动作输入({ actions: ['exitSwim'] }), 16);
  assert.equal(机.当前状态().动作, 'idle');
});

test('近战动作_进白名单与播放映射并互为一组', () => {
  for (const 名 of ['meleeLeft', 'meleeRight', 'meleeKick'] as const) {
    assert.ok(白名单动作.has(名), 名);
    assert.ok(动作清单.includes(名), 名);
    assert.equal(播放映射[名], 名);
    assert.ok((动作时长毫秒[名] ?? 0) > 0, 名 + ' 缺时长');
    assert.ok(一次性动作清单.has(名), 名 + ' 应为一次性动作');
  }
  const 近战组 = 状态互斥组.find(组 => 组.标签 === 'melee');
  assert.ok(近战组, '缺近战互斥组');
  assert.deepEqual([...近战组.成员].sort(), ['meleeKick', 'meleeLeft', 'meleeRight']);
});

test('近战动作_一次性且期间不被走路打断', () => {
  const 钟 = 时钟造();
  const 机 = new 角色动作状态机('lucia', 钟.now);
  机.推进(解析角色动作输入({ actions: ['meleeLeft'] }), 16);
  assert.equal(机.当前状态().动作, 'meleeLeft');
  钟.前进(100);
  机.推进(解析角色动作输入({ 移动: true }), 16);
  assert.equal(机.当前状态().动作, 'meleeLeft', '近战期间不得被走路打断');
  钟.前进(动作时长毫秒.meleeLeft ?? 0);
  机.推进(解析角色动作输入({ 移动: true }), 16);
  assert.equal(机.当前状态().动作, 'walk');
});

test('地面速度_潜行与走跑冲刺档_伪造高速按冲刺夹取', () => {
  assert.equal(取地面速度档(1.5), 潜行速度);
  assert.equal(取地面速度档(1.4), 潜行速度);
  assert.equal(取地面速度档(2), 潜行速度);
  assert.equal(取地面速度档(4), 步行速度阈值.running);
  assert.equal(取地面速度档(3.6), 步行速度阈值.running);
  assert.equal(取地面速度档(6), 步行速度阈值.sprinting);
  assert.equal(取地面速度档(52), 地面速度上限);
  assert.equal(取地面速度档(Number.NaN), 步行速度阈值.walking);
  assert.equal(取地面速度档(-3), 0);
  const 状态 = 创建动作状态();
  assert.equal(求解角色动作({ ...解析角色动作输入({ 移动: true, speed: 取地面速度档(52) }), speed: 取地面速度档(52) }, 状态, 0).动作, 'sprint');
  assert.equal(求解角色动作({ ...解析角色动作输入({ 移动: true, speed: 取地面速度档(4) }), speed: 取地面速度档(4) }, 状态, 0).动作, 'run');
  assert.equal(求解角色动作({ ...解析角色动作输入({ 移动: true, speed: 取地面速度档(1.5) }), speed: 取地面速度档(1.5) }, 状态, 0).动作, 'walk');
  assert.equal(求解角色动作({ ...解析角色动作输入({ 移动: true, speed: 取地面速度档(1.5), actions: ['crouch'] }), speed: 取地面速度档(1.5) }, 状态, 0).动作, 'crouch');
});

test('步行速度阈值_普通步行为二点二且三档求解对齐', () => {
  assert.equal(潜行速度, 1.5);
  assert.equal(步行速度阈值.walking, 2.2);
  assert.equal(步行速度阈值.running, 4);
  assert.equal(步行速度阈值.sprinting, 6);
  assert.equal(取地面速度档(1.5), 潜行速度);
  assert.equal(取地面速度档(2), 潜行速度);
  assert.equal(取地面速度档(2.2), 2.2);
  assert.equal(取地面速度档(4.5), 4);
  assert.equal(动作时长毫秒.jump, 800);
  const 状态 = 创建动作状态();
  const 求 = (speed: number) => 求解角色动作({ ...解析角色动作输入({ 移动: true, speed }), speed }, 状态, 0).动作;
  assert.equal(求(2.2), 'walk');
  assert.equal(求(4.5), 'run');
  assert.equal(求(6), 'sprint');
});
