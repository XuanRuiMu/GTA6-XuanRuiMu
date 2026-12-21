import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  轨道层, 是覆盖动作, 是循环动作, 下层动作, 上层动作, 覆盖保持秒数, 归一化动作,
  角度差, 转身滞后, 转身最大偏移,
  坡地倾角, 坡地最大倾角, 落地冲击强度, 落地缓冲下降, 缓冲衰减,
  演出偏移, 去色衰减, 任务开始演出, 任务完成演出, 任务失败演出,
  惊呼概率, 闲聊间隔,
  覆盖动作清单, 循环动作清单, 上半身骨名, 下半身骨名
} from '../../shared/domain/动画分层.js';

test('骨骼分层_腿与髋归下半身_脊柱手臂归上半身', () => {
  for (const 骨 of ['Hips', 'UpperLeg_L', 'LowerLeg_R', 'Foot_L']) assert.equal(轨道层(`${骨}.quaternion`), '下半身', 骨);
  for (const 骨 of ['Spine', 'Chest', 'Neck', 'Head', 'UpperArm_R', 'LowerArm_L', 'Hand_R']) assert.equal(轨道层(`${骨}.quaternion`), '上半身', 骨);
});

test('骨骼分层_未知轨道与空输入返回空', () => {
  assert.equal(轨道层('UnknownBone.quaternion'), null);
  assert.equal(轨道层(''), null);
  assert.equal(轨道层(undefined as never), null);
});

test('骨骼分层_上下半身骨名不重叠且覆盖十七根主骨', () => {
  const 重叠 = 上半身骨名.filter(名 => 下半身骨名.includes(名));
  assert.deepEqual(重叠, []);
  const 主骨 = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'UpperArm_L', 'UpperArm_R', 'LowerArm_L', 'LowerArm_R', 'Hand_L', 'Hand_R', 'UpperLeg_L', 'UpperLeg_R', 'LowerLeg_L', 'LowerLeg_R', 'Foot_L', 'Foot_R'];
  for (const 骨 of 主骨) assert.ok(上半身骨名.includes(骨) || 下半身骨名.includes(骨), `未分层 ${骨}`);
});

test('覆盖动作_瞄准开火换弹挥手受击', () => {
  for (const 名 of ['aim', 'fire', 'reload', 'wave', 'hit']) assert.ok(是覆盖动作(名), 名);
  for (const 名 of ['idle', 'walk', 'run', 'sprint', 'jump', 'swim']) assert.ok(!是覆盖动作(名), 名);
  assert.deepEqual([...覆盖动作清单].sort(), ['aim', 'fire', 'hit', 'meleeKick', 'meleeLeft', 'meleeRight', 'reload', 'wave']);
});

test('覆盖动作_近战三片段入清单且保持落在零点二到零点三五秒', () => {
  for (const 名 of ['meleeLeft', 'meleeRight', 'meleeKick']) {
    assert.ok(是覆盖动作(名), 名);
    const 保持 = 覆盖保持秒数(名, 0.42);
    assert.ok(保持 >= 0.2 && 保持 <= 0.35, 名 + ' 保持 ' + 保持);
  }
  assert.equal(覆盖保持秒数('meleeKick', 0.55) <= 0.35, true);
  assert.equal(覆盖保持秒数('meleeLeft', 0.1), 0.2, '过短片段保底零点二秒');
  assert.equal(覆盖保持秒数('meleeLeft', 2), 0.35, '过长片段封顶零点三五秒');
});

test('循环动作_识别行走跑冲刺蹲泳', () => {
  for (const 名 of 循环动作清单) assert.ok(是循环动作(名), 名);
  for (const 名 of ['jump', 'fire', 'death', 'climb']) assert.ok(!是循环动作(名), 名);
});

test('下层动作_覆盖期间保持移动层不变', () => {
  assert.equal(下层动作('run', 'idle'), 'run');
  assert.equal(下层动作('walk', 'run'), 'walk');
  assert.equal(下层动作('fire', 'run'), 'run');
  assert.equal(下层动作('reload', ''), 'idle');
  assert.equal(下层动作('aim', 'sprint'), 'sprint');
});

test('上层动作_无覆盖时跟随下层', () => {
  assert.equal(上层动作('fire', 'run'), 'fire');
  assert.equal(上层动作('aim', 'walk'), 'aim');
  assert.equal(上层动作('run', 'run'), 'run');
  assert.equal(上层动作('idle', 'walk'), 'walk');
});

test('归一化动作_未知动作回退idle', () => {
  assert.equal(归一化动作('run'), 'run');
  assert.equal(归一化动作('fire'), 'fire');
  assert.equal(归一化动作('跳跃'), 'idle');
  assert.equal(归一化动作(''), 'idle');
  assert.equal(归一化动作('dance', ['dance', 'idle']), 'dance');
});

test('覆盖保持_开火短于换弹且都为正', () => {
  const 火 = 覆盖保持秒数('fire', 0.5);
  const 弹 = 覆盖保持秒数('reload', 1.2);
  const 击 = 覆盖保持秒数('hit', 0.6);
  assert.ok(火 > 0 && 火 <= 0.6);
  assert.ok(弹 > 火);
  assert.ok(击 > 0);
  assert.equal(覆盖保持秒数('aim', 1), 0);
  assert.equal(覆盖保持秒数('run', 1), 0);
});

test('角度差_跨域取最短路径', () => {
  assert.ok(Math.abs(角度差(0.1, 0.05) - 0.05) < 1e-9);
  assert.ok(Math.abs(角度差(-Math.PI + 0.1, Math.PI - 0.1) - 0.2) < 1e-9);
  assert.ok(Math.abs(角度差(Math.PI * 2 + 0.3, 0) - 0.3) < 1e-9);
  assert.equal(角度差(Number.NaN, 0), 0);
});

test('转身滞后_一百八十度转身不会一步到位', () => {
  let 偏移 = 0;
  偏移 = 转身滞后(偏移, Math.PI, 1 / 60);
  assert.ok(偏移 > Math.PI * 0.9 && 偏移 <= 转身最大偏移);
  let 已过 = 1 / 60;
  let 上次 = 偏移;
  while (已过 < 0.12) {
    偏移 = 转身滞后(偏移, 0, 1 / 60);
    已过 += 1 / 60;
    assert.ok(偏移 <= 上次 + 1e-12, '偏移出现反弹');
    上次 = 偏移;
  }
  assert.ok(偏移 > Math.PI * 0.1, '0.12 秒内衰减过快');
  for (let i = 0; i < 60; i++) 偏移 = 转身滞后(偏移, 0, 1 / 60);
  assert.ok(Math.abs(偏移) < 0.02, '一秒后仍未收敛');
});

test('转身滞后_偏移不超过上限', () => {
  let 偏移 = 0;
  偏移 = 转身滞后(偏移, Math.PI * 3, 1 / 60);
  assert.ok(偏移 <= 转身最大偏移 + 1e-9);
  偏移 = 转身滞后(偏移, -Math.PI * 3, 1 / 60);
  assert.ok(偏移 >= -转身最大偏移 - 1e-9);
});

test('坡地倾角_上坡为正_下坡为负_并夹取上限', () => {
  assert.ok(坡地倾角(1.4, 1.0, 1) > 0);
  assert.ok(坡地倾角(0.6, 1.0, 1) < 0);
  assert.equal(坡地倾角(1, 1, 1), 0);
  assert.ok(Math.abs(坡地倾角(80, -80, 1)) <= 坡地最大倾角 + 1e-9);
  assert.equal(坡地倾角(Number.NaN, Number.NaN, 0), 0);
});

test('落地缓冲_按冲击强度给出下蹲量并衰减', () => {
  assert.equal(落地缓冲下降(0), 0);
  assert.ok(落地缓冲下降(1) > 落地缓冲下降(0.5));
  assert.equal(落地冲击强度(0), 0);
  assert.equal(落地冲击强度(-12), 1);
  assert.ok(落地冲击强度(-4) > 0.3 && 落地冲击强度(-4) < 0.6);
  let 值 = 1;
  值 = 缓冲衰减(值, 1 / 60);
  assert.ok(值 < 1 && 值 > 0.7);
  for (let i = 0; i < 40; i++) 值 = 缓冲衰减(值, 1 / 60);
  assert.ok(值 < 0.05);
});

test('演出偏移_推近先增后归零_拉远保持符号', () => {
  const 开始峰值 = 演出偏移(任务开始演出, 任务开始演出.时长 * 0.28);
  assert.ok(开始峰值 < 0 && Math.abs(开始峰值 + 0.85) < 0.02);
  assert.equal(演出偏移(任务开始演出, 任务开始演出.时长 + 0.1), 0);
  const 完成峰值 = 演出偏移(任务完成演出, 任务完成演出.时长 * 0.28);
  assert.ok(完成峰值 > 1.3 && 完成峰值 <= 1.4);
  assert.ok(演出偏移(任务失败演出, 0) < 0.2);
});

test('去色_失败演出随时间回到零', () => {
  assert.ok(去色衰减(任务失败演出, 0) > 0.3);
  assert.ok(去色衰减(任务失败演出, 任务失败演出.时长 * 0.5) < 0.35);
  assert.equal(去色衰减(任务失败演出, 任务失败演出.时长 + 1), 0);
  assert.equal(去色衰减(任务开始演出, 0), 0);
});

test('惊呼概率_越近越容易惊呼_超距为零', () => {
  assert.ok(惊呼概率(2) > 惊呼概率(12));
  assert.ok(惊呼概率(12) > 惊呼概率(28));
  assert.equal(惊呼概率(40), 0);
  assert.ok(惊呼概率(0) <= 0.92);
});

test('闲聊间隔_警笛时更密_远离更疏', () => {
  assert.ok(闲聊间隔(2, false) < 闲聊间隔(12, false));
  assert.ok(闲聊间隔(8, true) < 闲聊间隔(8, false));
  assert.ok(闲聊间隔(0, false) >= 1.6);
  assert.ok(闲聊间隔(0, false) < 闲聊间隔(14, false) + 3.2);
});
