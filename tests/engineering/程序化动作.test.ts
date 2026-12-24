import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { 概念车锚点, 默认站立髋高米 } from '../../shared/domain/载具锚点.js';
import { 角色资源实例 } from '../../client/gameplay/角色资源实例.js';
import { 追加程序化动作, 程序化动作清单, 程序化动作定义, 动作姿态, 是程序化动作, 取动画步长, 动画最大步长, 创建程序化动作片段, 采集骨架, 程序化循环, 片段基名, 座位坐姿片段 } from '../../client/world/js/程序化动作.js';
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

test('座位片段_座位名可循环且状态按基名归一', () => {
  for (const [座位, 取名] of 座位坐姿片段) {
    for (const 基 of ['vehicleDrive', 'vehiclePassenger']) {
      const 名 = 取名(基);
      assert.equal(片段基名(名), 基, `${名} 基名`);
      assert.equal(程序化循环(名), true, `${名} 必须循环，否则远端乘客 2 秒后冻结`);
    }
    assert.ok(座位 === 'passenger' || 座位 === 'left' || 座位 === 'rear');
  }
  assert.equal(程序化循环('vehicleDrive'), true);
  assert.equal(程序化循环('不存在的动作'), false);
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

function 造动作骨架(选项: { 父变换?: boolean } = {}) {
  const 模型 = new THREE.Group();
  const 父 = 选项.父变换 ? new THREE.Group() : 模型;
  if (选项.父变换) {
    父.rotation.y = Math.PI / 2;
    父.scale.setScalar(2);
    模型.add(父);
  }
  const 骨骼 = new Map<string, THREE.Bone>();
  const 建 = (名: string, 父节点: THREE.Object3D) => {
    const 骨 = new THREE.Bone();
    骨.name = 名;
    父节点.add(骨);
    骨骼.set(名, 骨);
    return 骨;
  };
  const Hips = 建('Hips', 父);
  Hips.position.set(0, 0.95, 0);
  const Spine = 建('Spine', Hips);
  const Chest = 建('Chest', Spine);
  const Neck = 建('Neck', Chest);
  建('Head', Neck);
  for (const 侧 of ['L', 'R']) {
    const 肩 = 建(`UpperArm_${侧}`, Chest);
    const 肘 = 建(`LowerArm_${侧}`, 肩);
    建(`Hand_${侧}`, 肘);
    const 髋 = 建(`UpperLeg_${侧}`, Hips);
    const 膝 = 建(`LowerLeg_${侧}`, 髋);
    建(`Foot_${侧}`, 膝);
  }
  模型.updateMatrixWorld(true);
  return { 模型, 骨骼 };
}

function 取轨道(片段: THREE.AnimationClip, 名: string) {
  return 片段.tracks.find(轨道 => 轨道.name === 名);
}

function 采样四元(轨道: THREE.KeyframeTrack, 秒: number) {
  const 时间 = 轨道.times;
  const 值 = 轨道.values;
  let 帧 = 0;
  while (帧 < 时间.length - 2 && 秒 > 时间[帧 + 1]) 帧++;
  const 跨 = Math.max(1e-9, 时间[帧 + 1] - 时间[帧]);
  const 比 = Math.max(0, Math.min(1, (秒 - 时间[帧]) / 跨));
  const 甲 = new THREE.Quaternion(值[帧 * 4], 值[帧 * 4 + 1], 值[帧 * 4 + 2], 值[帧 * 4 + 3]);
  const 乙 = new THREE.Quaternion(值[(帧 + 1) * 4], 值[(帧 + 1) * 4 + 1], 值[(帧 + 1) * 4 + 2], 值[(帧 + 1) * 4 + 3]);
  return 甲.slerp(乙, 比);
}

function 取姿态值(姿态: 姿态项[], 骨: string, 轴: string) {
  return 姿态.find(项 => 项[0] === 骨 && 项[1] === 轴)?.[2] ?? 0;
}

function 取片段(动作名: string, 选项: { 父变换?: boolean } = {}) {
  const { 模型 } = 造动作骨架(选项);
  const 骨骼 = 采集骨架(模型);
  const 片段 = 创建程序化动作片段(动作名, 骨骼);
  assert.ok(片段, `${动作名} 未生成片段`);
  return 片段 as THREE.AnimationClip;
}

test('程序化动作_上臂内收基准后不再外张', () => {
  for (const 动作名 of ['idle', 'walk', 'run', 'sprint', 'jump', 'crouch', 'aim']) {
    const 片段 = 取片段(动作名);
    for (const 侧 of ['L', 'R']) {
      const 静止方向 = new THREE.Vector3(侧 === 'L' ? 0.67 : -0.67, -0.74, 0.02).normalize();
      const 轨道 = 取轨道(片段, `UpperArm_${侧}.quaternion`);
      assert.ok(轨道, `${动作名} 缺 UpperArm_${侧} 轨道`);
      for (const 相位 of [0, 0.25, 0.5, 0.75]) {
        const 秒 = 相位 * 片段.duration;
        const 方向 = 静止方向.clone().applyQuaternion(采样四元(轨道!, 秒));
        assert.ok(Math.abs(方向.x) < 0.25, `${动作名} ${侧} 相位 ${相位} 上臂外张 x=${方向.x.toFixed(3)}`);
      }
    }
  }
});

test('程序化动作_所有片段都写Hips位置轨且走跑跳有起伏', () => {
  for (const 动作名 of 程序化动作清单) {
    const 片段 = 取片段(动作名);
    const 轨道 = 取轨道(片段, 'Hips.position');
    assert.ok(轨道, `${动作名} 缺 Hips.position 轨`);
    assert.ok(轨道!.times.length >= 2, `${动作名} Hips.position 帧数不足`);
  }
  const 起伏 = (动作名: string) => {
    const 片段 = 取片段(动作名);
    const 轨道 = 取轨道(片段, 'Hips.position')!;
    const 高们: number[] = [];
    const 侧们: number[] = [];
    for (let i = 0; i < 轨道.times.length; i++) {
      高们.push(轨道.values[i * 3 + 1] - 0.95);
      侧们.push(轨道.values[i * 3]);
    }
    return { 高们, 侧们 };
  };
  const 走 = 起伏('walk');
  assert.ok(Math.min(...走.高们) <= -0.045 && Math.min(...走.高们) >= -0.075, `walk 最低髋高 ${Math.min(...走.高们)}`);
  assert.ok(Math.max(...走.高们) <= 0 && Math.max(...走.高们) >= -0.02, `walk 最高髋高 ${Math.max(...走.高们)}`);
  assert.ok(Math.max(...走.侧们) >= 0.015 && Math.min(...走.侧们) <= -0.015, 'walk 应有左右重心侧移');
  const 跑 = 起伏('run');
  assert.ok(Math.min(...跑.高们) <= -0.07 && Math.max(...跑.高们) >= 0.015, `run 髋高范围 ${Math.min(...跑.高们)}..${Math.max(...跑.高们)}`);
  const 冲 = 起伏('sprint');
  assert.ok(Math.min(...冲.高们) <= -0.08 && Math.max(...冲.高们) >= 0.03, `sprint 髋高范围 ${Math.min(...冲.高们)}..${Math.max(...冲.高们)}`);
  const 跳 = 起伏('jump');
  assert.ok(Math.min(...跳.高们) <= -0.14 && Math.max(...跳.高们) >= 0.03, `jump 髋高范围 ${Math.min(...跳.高们)}..${Math.max(...跳.高们)}`);
});

test('程序化动作_Hips位移按父矩阵逆变换到局部', () => {
  const 片段 = 取片段('walk', { 父变换: true });
  const 轨道 = 取轨道(片段, 'Hips.position')!;
  const 高们: number[] = [];
  const 侧们: number[] = [];
  for (let i = 0; i < 轨道.times.length; i++) {
    高们.push(轨道.values[i * 3 + 1]);
    侧们.push(轨道.values[i * 3 + 2]);
  }
  assert.ok(Math.min(...高们) >= 0.925 && Math.min(...高们) <= 0.931, `旋转缩放父节点下最低局部髋高 ${Math.min(...高们)}`);
  assert.ok(Math.max(...高们) >= 0.947 && Math.max(...高们) <= 0.951, `旋转缩放父节点下最高局部髋高 ${Math.max(...高们)}`);
  assert.ok(Math.max(...侧们) >= 0.007 && Math.max(...侧们) <= 0.011, `世界侧移应经父矩阵逆转到局部 z：${Math.max(...侧们)}`);
  assert.ok(Math.min(...侧们) <= -0.007 && Math.min(...侧们) >= -0.011, `世界侧移应经父矩阵逆转到局部 z：${Math.min(...侧们)}`);
});

test('程序化动作_新增idle与坐姿片段且走跑冲刺时长对齐', () => {
  assert.ok(是程序化动作('idle'), '缺少 idle 程序化定义');
  assert.equal(定义表.idle.循环, true);
  assert.equal(定义表.idle.时长, 4);
  assert.ok(动作姿态('idle', 0.25).length > 0);
  assert.equal(定义表.walk.时长, 1.1);
  assert.equal(定义表.run.时长, 0.7);
  assert.equal(定义表.sprint.时长, 0.62);
  assert.equal(定义表.jump.时长, 0.8);
  for (const 名 of ['vehicleDrive', 'vehiclePassenger']) {
    assert.ok(是程序化动作(名), `缺少 ${名} 程序化定义`);
    assert.equal(定义表[名].循环, true);
    const 姿态 = 动作姿态(名, 0) as 姿态项[];
    assert.ok(取姿态值(姿态, 'Hips', '高度') <= -0.2, `${名} 应降低骨盆入座`);
    assert.ok(取姿态值(姿态, 'UpperLeg_L', '前后') <= -100, `${名} 大腿应前屈到水平以上（座椅低、地板高）`);
    const 小腿 = 取姿态值(姿态, 'LowerLeg_L', '前后');
    assert.ok(小腿 >= 50 && 小腿 <= 80, `${名} 小腿应下屈到脚落地板附近，实测 ${小腿}`);
  }
});

test('程序化动作_坐姿骨盆高与驾驶座椅一致且驾驶乘客手位不同', () => {
  const 默认髋偏移 = 概念车锚点.座位.骨盆高米 - 默认站立髋高米;
  for (const 名 of ['vehicleDrive', 'vehiclePassenger']) {
    const 姿态 = 动作姿态(名, 0) as 姿态项[];
    assert.ok(Math.abs(取姿态值(姿态, 'Hips', '高度') - 默认髋偏移) < 1e-6, `${名} 默认骨盆高应为 座位.骨盆高 − 默认站立髋高`);
  }
  const 驾驶 = 动作姿态('vehicleDrive', 0) as 姿态项[];
  const 乘客 = 动作姿态('vehiclePassenger', 0) as 姿态项[];
  assert.ok(取姿态值(驾驶, 'UpperArm_L', '前后') <= -40, '驾驶双手应前伸扶方向盘');
  assert.ok(Math.abs(取姿态值(乘客, 'UpperArm_L', '前后')) < Math.abs(取姿态值(驾驶, 'UpperArm_L', '前后')), '乘客手放膝上，不扶方向盘');
  const 后仰 = -(取姿态值(驾驶, 'Spine', '前后') + 取姿态值(驾驶, 'Chest', '前后')) * Math.PI / 180;
  const 低头 = (取姿态值(驾驶, 'Neck', '前后') + 取姿态值(驾驶, 'Head', '前后')) * Math.PI / 180;
  assert.ok(Math.abs(后仰 - 概念车锚点.座位.靠背后仰弧度) < 0.01, `坐姿后仰 ${后仰}`);
  assert.ok(Math.abs(低头 - 概念车锚点.座位.颈部前倾弧度) < 0.01, `坐姿低头 ${低头}`);
  for (const 名 of ['draggedOut', 'crouch', 'death']) {
    const 片段 = 取片段(名);
    const 轨道 = 取轨道(片段, 'Hips.position');
    assert.ok(轨道, `${名} 缺 Hips.position 轨`);
    const 最低 = Math.min(...Array.from({ length: 轨道!.times.length }, (_, i) => 轨道!.values[i * 3 + 1] - 0.95));
    assert.ok(最低 < -0.05, `${名} 应有骨盆下沉，最低 ${最低}`);
  }
  for (const 名 of ['enterVehicle', 'exitVehicle']) {
    const 片段 = 取片段(名);
    const 轨道 = 取轨道(片段, 'Hips.position')!;
    const 高度们 = Array.from({ length: 轨道.times.length }, (_, i) => 轨道.values[i * 3 + 1] - 0.95);
    assert.ok(高度们.every(高度 => 高度 <= 1e-6), `${名} 的骨盆升降由上下车路径承担，片段不得抬高骨盆`);
  }
  {
    const 片段 = 取片段('enterVehicle');
    const 轨道 = 取轨道(片段, 'Hips.position')!;
    const 高度们 = Array.from({ length: 轨道.times.length }, (_, i) => 轨道.values[i * 3 + 1] - 0.95);
    assert.ok(Math.min(...高度们) <= -0.12, `enterVehicle 开门应下蹲蓄力让双脚留在地面，最低 ${Math.min(...高度们)}`);
    assert.ok(Math.abs(高度们[高度们.length - 1]) < 1e-6, 'enterVehicle 入座后骨盆回到路径高度');
  }
});

test('程序化动作_坐姿骨盆按角色站立髋高落到座位锚点', () => {
  for (const 站立髋高 of [0.9273, 0.9361]) {
    const { 模型 } = 造动作骨架();
    const 髋 = 模型.getObjectByName('Hips') as THREE.Bone;
    模型.updateMatrixWorld(true);
    const 原世界 = 髋.getWorldPosition(new THREE.Vector3());
    髋.position.y += 站立髋高 - 原世界.y;
    模型.updateMatrixWorld(true);
    const 骨骼 = 采集骨架(模型);
    const 片段 = 创建程序化动作片段('vehicleDrive', 骨骼, { 站立髋高 });
    assert.ok(片段);
    const 轨道 = 片段!.tracks.find(t => t.name === 'Hips.position')!;
    const 骨盆高 = 轨道.values[1];
    assert.ok(Math.abs(骨盆高 - 概念车锚点.座位.骨盆高米) < 0.002, `骨盆高 ${骨盆高} 应落到座位锚点 ${概念车锚点.座位.骨盆高米}`);
  }
});

test('程序化动作_摆臂与腿反相且膝不反折', () => {
  for (const 名 of ['walk', 'run', 'sprint']) {
    for (const 相位 of [0, 0.5]) {
      const 姿态 = 动作姿态(名, 相位) as 姿态项[];
      const 左腿 = 取姿态值(姿态, 'UpperLeg_L', '前后');
      const 左臂 = 取姿态值(姿态, 'UpperArm_L', '前后');
      const 右臂 = 取姿态值(姿态, 'UpperArm_R', '前后');
      assert.ok(左腿 * 左臂 < 0, `${名} 相位 ${相位} 左臂应与左腿反相：腿=${左腿} 臂=${左臂}`);
      assert.ok(左臂 * 右臂 < 0, `${名} 相位 ${相位} 左右臂应反相`);
    }
    for (let 步 = 0; 步 <= 20; 步++) {
      const 姿态 = 动作姿态(名, 步 / 20) as 姿态项[];
      assert.ok(取姿态值(姿态, 'LowerLeg_L', '前后') >= 0, `${名} 左膝反折`);
      assert.ok(取姿态值(姿态, 'LowerLeg_R', '前后') >= 0, `${名} 右膝反折`);
    }
  }
  const 走 = 动作姿态('walk', 0) as 姿态项[];
  const 跑 = 动作姿态('run', 0) as 姿态项[];
  assert.ok(Math.abs(取姿态值(跑, 'UpperArm_L', '前后')) > Math.abs(取姿态值(走, 'UpperArm_L', '前后')), '跑步摆臂应大于走路');
  assert.ok(Math.abs(取姿态值(跑, 'UpperLeg_L', '前后')) > Math.abs(取姿态值(走, 'UpperLeg_L', '前后')), '跑步摆腿应大于走路');
});

test('程序化动作_跳跃四相位髋高变化', () => {
  const 高度 = (相位: number) => 取姿态值(动作姿态('jump', 相位) as 姿态项[], 'Hips', '高度');
  const 蓄力 = 高度(0.11);
  const 起跳 = 高度(0.28);
  const 腾空 = 高度(0.55);
  const 落地 = 高度(1);
  assert.ok(蓄力 <= -0.14, `蓄力髋高 ${蓄力}`);
  assert.ok(起跳 > 蓄力, '起跳应高于蓄力');
  assert.ok(腾空 >= 0.03, `腾空髋高 ${腾空}`);
  assert.ok(腾空 > 起跳, '腾空应高于起跳');
  assert.ok(落地 < 腾空 && 落地 <= -0.1, `落地缓冲髋高 ${落地}`);
});

test('程序化动作_追加时覆盖走跑并保留重定向idle', () => {
  const { 模型 } = 造动作骨架();
  const 原idle = { 名称: '原idle' };
  const 原走 = { 名称: '原走' };
  const 原跑 = { 名称: '原跑' };
  const 动作表 = new Map<string, unknown>([['idle', 原idle], ['walk', 原走], ['run', 原跑]]);
  const 追加 = 追加程序化动作(动作表, 模型, (片段: unknown) => 片段);
  assert.ok(追加.includes('walk') && 追加.includes('run'), '走跑应被程序化覆盖');
  assert.equal(动作表.get('idle'), 原idle, '重定向 idle 应保留');
  const 新走 = 动作表.get('walk') as THREE.AnimationClip;
  const 新跑 = 动作表.get('run') as THREE.AnimationClip;
  assert.equal(新走.userData?.程序化, true);
  assert.equal(新走.duration, 1.1);
  assert.equal(新跑.duration, 0.7);
  assert.ok(追加.includes('idle') === false, '已有 idle 时不应重复追加');
});
