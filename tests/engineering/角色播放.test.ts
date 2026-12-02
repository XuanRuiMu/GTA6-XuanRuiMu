import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 角色资源实例 } from '../../client/gameplay/角色资源实例.js';

function 创建播放夹具() {
  const 实例 = Object.create(角色资源实例.prototype) as 角色资源实例;
  const 已播放: string[] = [];
  const 动作 = (名称: string) => ({ 名称, clampWhenFinished: false, reset() { return this; }, fadeIn() { return this; }, fadeOut() { return this; }, setEffectiveTimeScale() { return this; }, setEffectiveWeight() { return this; }, setLoop() { return this; }, play() { 已播放.push(名称); } });
  实例.mixer = { update() { return this; } } as unknown as import('three/webgpu').AnimationMixer;
  实例.actions = new Map([['idle', 动作('idle')], ['walk', 动作('walk')], ['run', 动作('run')]]);
  实例.current = '';
  实例.requested = '';
  实例.waveUntil = 0;
  实例.waveArm = null;
  实例.waveForearm = null;
  实例.追加的 = [];
  return { 实例, 已播放 };
}

test('角色播放_缺失动作回退后仍能恢复移动动画', () => {
  const { 实例, 已播放 } = 创建播放夹具();
  实例.播放('fire');
  assert.equal(实例.current, 'idle');
  实例.播放('walk');
  assert.equal(实例.current, 'walk');
  实例.播放('run');
  assert.equal(实例.current, 'run');
  assert.deepEqual(已播放, ['idle', 'walk', 'run']);
});

test('角色播放_服务端动作优先于位移速度', () => {
  const { 实例 } = 创建播放夹具();
  实例.更新(0.016, 8, 'aim');
  assert.equal(实例.current, 'idle');
  实例.更新(0.016, 8, 'run');
  assert.equal(实例.current, 'run');
  实例.更新(0.016, 0, '');
  assert.equal(实例.current, 'idle');
});
