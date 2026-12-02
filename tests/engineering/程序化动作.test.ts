import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { 角色资源实例 } from '../../client/gameplay/角色资源实例.js';
import { 追加程序化动作, 程序化动作清单, 程序化动作定义, 动作姿态, 是程序化动作, 取动画步长, 动画最大步长 } from '../../client/world/js/程序化动作.js';
import { 动作清单 } from '../../shared/domain/角色动作.js';

type 姿态项 = [string, string, number];
type 动作定义 = { 时长: number; 循环: boolean; 关键帧: Array<{ 时刻: number; 项:姿态项[] }> };
const 定义表 = 程序化动作定义 as unknown as Record<string, 动作定义>;

function 创建播放夹具(已有 = ['idle', 'walk', 'run']) {
  const 实例 = Object.create(角色资源实例.prototype) as 角色资源实例;
  const 已播放: string[] = [];
  const 循环表 = new Map<string, unknown>();
  const 动作 = (名称: string) => ({
    名称,
    reset() { return this; },
    fadeIn() { return this; },
    fadeOut() { return this; },
    setEffectiveTimeScale() { return this; },
    setEffectiveWeight() { return this; },
    setLoop(模式: unknown, 次数: unknown) { 循环表.set(名称, { 模式, 次数 }); return this; },
    play() { 已播放.push(名称); }
  });
  实例.mixer = { update() { return this; } } as unknown as import('three/webgpu').AnimationMixer;
  实例.actions = new Map(已有.map(名称 => [名称, 动作(名称)]));
  实例.current = '';
  实例.waveUntil = 0;
  实例.waveArm = null;
  实例.waveForearm = null;
  实例.追加的 = [];
  return { 实例, 已播放, 循环表 };
}

test('程序化动作_覆盖模型缺失的全部动作', () => {
  const 需要程序化 = 动作清单.filter(动作 => !['idle', 'walk', 'run', 'wave', 'vehicleDrive', 'vehiclePassenger'].includes(动作));
  for (const 动作 of 需要程序化) assert.ok(是程序化动作(动作), `${动作} 缺少程序化定义`);
});

test('程序化动作_姿态在首帧与末帧之间闭合', () => {
  for (const 名称 of 程序化动作清单) {
    const 定义 = 定义表[名称];
    const 首 = 动作姿态(名称, 0) as 姿态项[];
    const 末 = 动作姿态(名称, 1) as 姿态项[];
    assert.ok(首.length > 0, `${名称} 首帧为空`);
    assert.ok(末.length > 0, `${名称} 末帧为空`);
    if (定义.循环) {
      const 首表 = new Map<string, number>(首.map(项 => [`${项[0]}|${项[1]}`, 项[2]]));
      for (const 项 of 末) assert.ok(Math.abs((首表.get(`${项[0]}|${项[1]}`) ?? 0) - 项[2]) < 1e-6, `${名称} 循环首尾不闭合`);
    }
  }
});

test('程序化动作_骨角不超过安全范围', () => {
  for (const 名称 of 程序化动作清单) {
    for (let 步 = 0; 步 <= 20; 步++) {
      for (const 项 of 动作姿态(名称, 步 / 20)) assert.ok(Math.abs(项[2]) <= 180, `${名称} 骨 ${项[0]} 轴 ${项[1]} 角度越界`);
    }
  }
});

test('程序化动作_片段可挂到任意骨架并带循环标记', () => {
  const 骨骼 = new Map();
  for (const 名 of ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'UpperArm_L', 'LowerArm_L', 'UpperArm_R', 'LowerArm_R', 'UpperLeg_L', 'LowerLeg_L', 'Foot_L', 'UpperLeg_R', 'LowerLeg_R', 'Foot_R']) {
    const 骨 = new THREE.Bone();
    骨.name = 名;
    骨骼.set(名, 骨);
  }
  const 模型 = new THREE.Group();
  for (const 骨 of 骨骼.values()) 模型.add(骨);
  for (const 名称 of 程序化动作清单) {
    const 片段 = 追加程序化动作(new Map(), 模型, (片段: unknown) => 片段);
    assert.ok(片段.includes(名称), `${名称} 未生成片段`);
  }
  assert.deepEqual(追加程序化动作(new Map(), new THREE.Group()), []);
});

test('角色播放_缺失动作按类型回退而非一律回 idle', () => {
  const { 实例, 已播放 } = 创建播放夹具(['idle', 'walk', 'run']);
  实例.播放('sprint');
  assert.equal(实例.current, 'run');
  实例.播放('walk');
  assert.equal(实例.current, 'walk');
  实例.播放('fire');
  assert.equal(实例.current, 'idle');
  实例.播放('run');
  assert.equal(实例.current, 'run');
  assert.deepEqual(已播放, ['run', 'walk', 'idle', 'run']);
});

test('角色播放_程序化动作就位后不再回退', () => {
  const { 实例, 已播放 } = 创建播放夹具(['idle', 'walk', 'run', 'aim', 'fire', 'jump', 'sprint', 'crouch']);
  实例.播放('aim');
  assert.equal(实例.current, 'aim');
  实例.播放('fire');
  assert.equal(实例.current, 'fire');
  实例.播放('jump');
  assert.equal(实例.current, 'jump');
  实例.播放('sprint');
  assert.equal(实例.current, 'sprint');
  实例.播放('crouch');
  assert.equal(实例.current, 'crouch');
  assert.deepEqual(已播放, ['aim', 'fire', 'jump', 'sprint', 'crouch']);
});

test('角色播放_一次性动作不循环_循环动作无限循环', () => {
  const { 实例, 循环表 } = 创建播放夹具(['idle', 'aim', 'jump']);
  实例.播放('jump');
  assert.deepEqual(循环表.get('jump'), { 模式: THREE.LoopOnce, '次数': 1 });
  实例.播放('idle');
  实例.播放('aim');
  assert.deepEqual(循环表.get('aim'), { 模式: THREE.LoopRepeat, '次数': Infinity });
});

test('角色播放_服务端动作优先于位移速度', () => {
  const { 实例 } = 创建播放夹具(['idle', 'walk', 'run', 'aim']);
  实例.更新(0.016, 8, 'aim');
  assert.equal(实例.current, 'aim');
  实例.更新(0.016, 8, '');
  assert.equal(实例.current, 'run');
  实例.更新(0.016, 0, '');
  assert.equal(实例.current, 'idle');
});

test('程序化动作_补齐步行与跑步循环且节奏快于走路', () => {
  for (const 名 of ['walk', 'run', 'sprint']) {
    assert.ok(是程序化动作(名), `${名} 缺少程序化定义`);
    assert.equal(定义表[名].循环, true, `${名} 必须是循环动作`);
    assert.ok(定义表[名].关键帧.length >= 3, `${名} 关键帧不足`);
    assert.ok(动作姿态(名, 0.25).length > 0, `${名} 缺少骨骼姿态`);
  }
  assert.ok(定义表.walk.时长 > 定义表.run.时长, '跑步节奏应快于步行');
  assert.ok(定义表.run.时长 > 定义表.sprint.时长, '冲刺节奏应快于跑步');
  const 走路摆腿 = Math.abs(动作姿态('walk', 0).find((项: 姿态项) => 项[0] === 'UpperLeg_L')?.[2] ?? 0);
  const 跑步摆腿 = Math.abs(动作姿态('run', 0).find((项: 姿态项) => 项[0] === 'UpperLeg_L')?.[2] ?? 0);
  assert.ok(跑步摆腿 > 走路摆腿, '跑步摆幅应大于步行');
});


test('动画步长_按墙钟差推进并夹在上限内', () => {
  assert.equal(取动画步长(1000, 900), 0.1);
  assert.equal(取动画步长(1500, 1000), 0.5);
  assert.equal(取动画步长(9000, 1000), 动画最大步长);
  assert.equal(取动画步长(1000, 1000), 0);
  assert.equal(取动画步长(900, 1000), 0);
  assert.equal(取动画步长(Number.NaN, 1000), 0);
  assert.equal(取动画步长(1000, undefined as unknown as number), 0);
});

test('动画步长_远慢于物理步长时不再按帧率减速', () => {
  const 物理上限 = 0.05;
  const 实际帧间隔 = 0.38;
  const 一帧动画 = 取动画步长(1380, 1000);
  assert.equal(一帧动画, 实际帧间隔);
  assert.ok(一帧动画 > 物理上限 * 7, '慢帧下动画应接近真实时间，而不是被 50ms 上限拖慢');
});
