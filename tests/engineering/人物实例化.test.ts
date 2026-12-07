import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  人物实例化参数,
  实例槽位,
  取实例步态,
  实例动画时刻,
  实例可绘制,
  可合批行人,
  通用实例矩阵,
  变换点,
  混合骨骼矩阵,
  写实例骨骼,
  写实例姿态,
  实例世界位置
} from '../../client/world/js/人物实例化.js';
import { 行人LOD距离阈值米 } from '../../shared/domain/行人外观表.js';

const 读 = (路径: URL) => readFileSync(路径, 'utf8').split(String.fromCharCode(13)).join('');
const 源 = 读(new URL('../../client/world/js/人物实例化.js', import.meta.url));

function 近似(甲: number, 乙: number, 容差 = 1e-5) {
  assert.ok(Math.abs(甲 - 乙) <= 容差, `期望 ${乙}，实得 ${甲}`);
}

function 造行人(改 = {}) {
  return {
    type: 'pedestrian',
    placed: true,
    fall: null,
    index: 7,
    x: 3,
    z: -2,
    node: null,
    行为: '走路',
    rig: { female: false, yaw: 0.3, vx: 1.1, vz: 0 },
    ...改
  };
}

test('人物实例化_实例槽位越界返回负一', () => {
  assert.equal(实例槽位(0, 4), 0);
  assert.equal(实例槽位(3, 4), 3);
  assert.equal(实例槽位(4, 4), -1);
  assert.equal(实例槽位(-1, 4), -1);
  assert.equal(实例槽位(1.5, 4), -1);
  assert.equal(实例槽位(0, 0), -1);
});

test('人物实例化_实例姿态按步长乘四的浮点下标落位', () => {
  const 容量 = 4, 步长 = 6;
  const 缓冲 = new Float32Array(容量 * 步长 * 4);
  const 起 = 1 * 步长 * 4 + (步长 - 2) * 4;
  assert.equal(写实例姿态(缓冲, 1, 容量, 步长, 3, 4, 5, 1.2, Math.PI / 2), true);
  近似(缓冲[起], 3);
  近似(缓冲[起 + 1], 4);
  近似(缓冲[起 + 2], 5);
  近似(缓冲[起 + 3], 1.2);
  近似(缓冲[起 + 4], 1);
  近似(缓冲[起 + 5], 0);
  const 前一实例末位 = 0 * 步长 * 4 + (步长 - 2) * 4;
  for (let i = 0; i < 8; i++) 近似(缓冲[前一实例末位 + i], 0);
});

test('人物实例化_实例姿态与通用实例矩阵对同一点给出同一结果', () => {
  const 容量 = 2, 步长 = 5;
  const 缓冲 = new Float32Array(容量 * 步长 * 4);
  const x = 12.5, y = 0.22, z = -7.25, 缩放 = 1.03, 偏航 = 2.1;
  写实例姿态(缓冲, 0, 容量, 步长, x, y, z, 缩放, 偏航);
  const 起 = (步长 - 2) * 4;
  const 平移 = { x: 缓冲[起], y: 缓冲[起 + 1], z: 缓冲[起 + 2] };
  const 正弦 = 缓冲[起 + 4], 余弦 = 缓冲[起 + 5];
  const 点 = [0.37, 1.02, -0.21];
  const 旋转后 = [
    余弦 * 点[0] + 正弦 * 点[2],
    点[1],
    余弦 * 点[2] - 正弦 * 点[0]
  ];
  const 期望 = [
    旋转后[0] * 缩放 + 平移.x,
    旋转后[1] * 缩放 + 平移.y,
    旋转后[2] * 缩放 + 平移.z
  ];
  const 实得 = 变换点(通用实例矩阵(平移.x, 平移.y, 平移.z, 缩放, 偏航), 点);
  for (let i = 0; i < 3; i++) 近似(实得[i], 期望[i]);
});

test('人物实例化_实例骨骼越界写入不改缓冲', () => {
  const 容量 = 2, 步长 = 4, 骨骼数 = 1;
  const 缓冲 = new Float32Array(容量 * 步长 * 4);
  const 骨矩阵 = new Float32Array(16).fill(9);
  assert.equal(写实例骨骼(缓冲, 2, 容量, 步长, 骨骼数, 骨矩阵), false);
  assert.equal(写实例骨骼(缓冲, -1, 容量, 步长, 骨骼数, 骨矩阵), false);
  for (const 值 of 缓冲) 近似(值, 0);
});

test('人物实例化_实例骨骼只覆盖本实例的骨骼区不改位姿槽', () => {
  const 容量 = 2, 骨骼数 = 2, 步长 = 骨骼数 * 4 + 2;
  const 缓冲 = new Float32Array(容量 * 步长 * 4);
  写实例姿态(缓冲, 1, 容量, 步长, 8, 9, 10, 1, 0);
  const 骨矩阵 = new Float32Array(骨骼数 * 16);
  for (let i = 0; i < 骨矩阵.length; i++) 骨矩阵[i] = i + 1;
  assert.equal(写实例骨骼(缓冲, 1, 容量, 步长, 骨骼数, 骨矩阵), true);
  const 骨起 = 1 * 步长 * 4;
  for (let i = 0; i < 骨矩阵.length; i++) 近似(缓冲[骨起 + i], 骨矩阵[i]);
  const 位姿起 = 骨起 + (步长 - 2) * 4;
  近似(缓冲[位姿起], 8);
  近似(缓冲[位姿起 + 3], 1);
  for (let i = 0; i < 骨起; i++) 近似(缓冲[i], 0);
});

test('人物实例化_混合骨骼矩阵等于两骨骼按权重线性组合', () => {
  const 骨骼数 = 2;
  const 骨矩阵表 = new Float32Array(骨骼数 * 16);
  骨矩阵表[12] = 0;
  骨矩阵表[13] = 0;
  骨矩阵表[14] = 0;
  骨矩阵表[16 + 12] = 2;
  骨矩阵表[16 + 13] = 4;
  骨矩阵表[16 + 14] = 6;
  const 混合 = 混合骨骼矩阵(骨矩阵表, 骨骼数, [0, 1, 1, 0], [0.75, 0.25, 0, 0]);
  近似(混合[12], 0.5);
  近似(混合[13], 1);
  近似(混合[14], 1.5);
  const 单骨 = 混合骨骼矩阵(骨矩阵表, 骨骼数, [1, 0, 0, 0], [1, 0, 0, 0]);
  近似(单骨[12], 2);
  近似(单骨[13], 4);
});

test('人物实例化_混合骨骼矩阵忽略越界索引与零权重', () => {
  const 骨骼数 = 2;
  const 骨矩阵表 = new Float32Array(骨骼数 * 16);
  骨矩阵表[16 + 15] = 3;
  const 越界 = 混合骨骼矩阵(骨矩阵表, 骨骼数, [5, 9, -1, 0], [0.5, 0.5, 0.5, 0]);
  for (const 值 of 越界) 近似(值, 0);
  const 零权 = 混合骨骼矩阵(骨矩阵表, 骨骼数, [1, 0, 0, 0], [0, 1, 1, 1]);
  for (const 值 of 零权) 近似(值, 0);
  assert.equal(混合骨骼矩阵(null, 骨骼数, [0, 0, 0, 0], [1, 0, 0, 0]).length, 16);
});

test('人物实例化_步态按速度阈值三分支且阈值取自参数表', () => {
  assert.equal(取实例步态(0), 人物实例化参数.步态名.站);
  assert.equal(取实例步态(人物实例化参数.站定速度), 人物实例化参数.步态名.站);
  assert.equal(取实例步态(人物实例化参数.站定速度 * 2), 人物实例化参数.步态名.走);
  assert.equal(取实例步态(人物实例化参数.奔跑速度), 人物实例化参数.步态名.走);
  assert.equal(取实例步态(人物实例化参数.奔跑速度 + 0.01), 人物实例化参数.步态名.跑);
  assert.equal(取实例步态(-3), 人物实例化参数.步态名.跑);
  assert.equal(取实例步态(Number.NaN), 人物实例化参数.步态名.站);
});

test('人物实例化_动画时刻按时长回绕并保持同相位同步', () => {
  const 时长 = 1.6;
  近似(实例动画时刻(0.4, 0.2, 时长), 0.6);
  近似(实例动画时刻(3.7, 0, 时长), 3.7 % 时长);
  近似(实例动画时刻(1.0, 0.5, 时长), 实例动画时刻(1.0 + 3 * 时长, 0.5 + 4 * 时长, 时长));
  assert.ok(实例动画时刻(-0.5, 0, 时长) >= 0);
  assert.equal(实例动画时刻(2, 0, 0), 0);
  assert.equal(实例动画时刻(2, 0, Number.NaN), 0);
});

test('人物实例化_实例可绘制按远景阈值裁剪', () => {
  assert.equal(实例可绘制(0), true);
  assert.equal(实例可绘制(行人LOD距离阈值米.远景), true);
  assert.equal(实例可绘制(行人LOD距离阈值米.远景 + 0.01), false);
  assert.equal(实例可绘制(Number.NaN), false);
});

test('人物实例化_玩家与布娃娃不进合批', () => {
  assert.equal(可合批行人(造行人()), true);
  assert.equal(可合批行人(造行人({ 是玩家: true })), false);
  assert.equal(可合批行人(造行人({ type: 'person' })), false);
  assert.equal(可合批行人(造行人({ placed: false })), false);
  assert.equal(可合批行人(造行人({ fall: { 开始: 0 } })), false);
  assert.equal(可合批行人(造行人({ index: undefined })), false);
  assert.equal(可合批行人(造行人({ rig: null })), false);
  assert.equal(可合批行人(null), false);
});

test('人物实例化_实例世界位置把居中偏移绕偏航旋转', () => {
  const 偏移 = { x: -0.35, y: 0.02, z: 0.4 };
  const 偏航 = Math.PI / 2;
  const 位 = 实例世界位置(0.22, 偏移, 偏航, 10, -4);
  近似(位.x, 10 + 偏移.z);
  近似(位.y, 0.24);
  近似(位.z, -4 - 偏移.x);
  const 无偏航 = 实例世界位置(0, 偏移, 0, 0, 0);
  近似(无偏航.x, 偏移.x);
  近似(无偏航.z, 偏移.z);
});

test('人物实例化_参数表冻结且骨骼容量覆盖人群骨架', () => {
  assert.equal(Object.isFrozen(人物实例化参数), true);
  assert.ok(人物实例化参数.骨骼上限 >= 17);
  assert.ok(人物实例化参数.每角色容量 > 0);
  assert.ok(人物实例化参数.总实例上限 > 0);
  assert.ok(人物实例化参数.总实例上限 <= 人物实例化参数.每角色容量 * 2);
  assert.ok(人物实例化参数.站定速度 < 人物实例化参数.奔跑速度);
  assert.equal(Object.isFrozen(人物实例化参数.步态名), true);
  assert.equal(Object.isFrozen(人物实例化参数.静态行为), true);
});

test('人物实例化_部件材质不改源材质语义且源码无注释', () => {
  assert.ok(!/\/\/|\/\*/.test(源), '源码不得出现注释');
  assert.ok(源.includes('positionNode'), '必须自定义顶点节点完成蒙皮实例化');
  assert.ok(源.includes('normalNode'), '必须自定义法线节点');
  assert.ok(!/new THREE\.SkinnedMesh/.test(源), '不得退回逐人 SkinnedMesh');
  assert.ok(!/InstancedMesh/.test(源), '实例数走 storage 缓冲而非 InstancedMesh');
});
