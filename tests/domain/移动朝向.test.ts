import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 按键到移动方向, 相机水平前向, 朝向跟随移动, 归一化角, 点积, 推进移动, 推进移动基准 } from '../../client/world/js/移动朝向.js';

test('移动朝向_按 W 的移动方向与相机水平前向点积为一', () => {
  for (const 偏航 of [0, Math.PI / 4, Math.PI / 2, Math.PI, -Math.PI / 3, Math.PI * 1.5]) {
    const 前向 = 相机水平前向(偏航);
    const 移动 = 按键到移动方向(偏航, 1);
    assert.ok(Math.abs(点积(移动, 前向) - 1) < 1e-9, `偏航 ${偏航} 时点积应为 1`);
    assert.ok(Math.abs(Math.hypot(移动.x, 移动.z) - 1) < 1e-9);
  }
});

test('移动朝向_相机转九十度后按 W 的移动方向跟着转九十度', () => {
  const 原 = 按键到移动方向(0, 1);
  const 转 = 按键到移动方向(Math.PI / 2, 1);
  assert.ok(Math.abs(原.x) < 1e-9 && Math.abs(原.z - 1) < 1e-9);
  assert.ok(Math.abs(转.x - 1) < 1e-9 && Math.abs(转.z) < 1e-9);
  assert.ok(Math.abs(点积(原, 转)) < 1e-9);
});

test('移动朝向_实体朝向随后跟上相机给出的移动方向', () => {
  const 移动 = 按键到移动方向(Math.PI / 3, 1);
  assert.ok(Math.abs(朝向跟随移动(移动) - Math.PI / 3) < 1e-9);
  assert.equal(朝向跟随移动({ x: 0, z: 0 }, 1.25), 1.25);
});

test('移动朝向_按 S 的移动方向与相机后向点积为一', () => {
  const 偏航 = Math.PI / 5;
  const 后向 = { x: -Math.sin(偏航), z: -Math.cos(偏航) };
  const 移动 = 按键到移动方向(偏航, -1);
  assert.ok(Math.abs(点积(移动, 后向) - 1) < 1e-9);
});

test('移动朝向_贴墙时按 S 的位移方向仍是相机后向', () => {
  const 偏航 = Math.PI * 0.75;
  const 移动 = 按键到移动方向(偏航, -1);
  const 后向 = { x: -Math.sin(偏航), z: -Math.cos(偏航) };
  assert.ok(点积(移动, 后向) > 0.99);
  assert.ok(Math.abs(点积(移动, 相机水平前向(偏航))) > 0.99);
});

test('移动朝向_角度归一化到正负派之间', () => {
  assert.ok(Math.abs(归一化角(Math.PI * 3) - Math.PI) < 1e-9 || Math.abs(归一化角(Math.PI * 3) + Math.PI) < 1e-9);
  assert.ok(Math.abs(归一化角(-Math.PI * 1.5) - Math.PI / 2) < 1e-9);
  assert.equal(归一化角(Number.NaN), 0);
});

const 帧长 = 1 / 60;
const 步行参数 = { 速度上限: 4, 加速度: 40, 摩擦: 40, 转身速率: 2.6 };

function 走一段(偏航: number, 秒数: number, 起始: { x: number; z: number; 朝向: number; 速度x: number; 速度z: number } = { x: 0, z: 0, 朝向: 0, 速度x: 0, 速度z: 0 }) {
  let 状态 = { ...起始 };
  const 帧数 = Math.round(秒数 / 帧长);
  for (let 帧 = 0; 帧 < 帧数; 帧++) {
    const 推进 = 推进移动({
      dt: 帧长,
      速度: { x: 状态.速度x, z: 状态.速度z },
      朝向: 状态.朝向,
      输入: { 前进: 1, 后退: 0, 左移: 0, 右移: 0 },
      相机偏航: 偏航,
      ...步行参数
    });
    状态 = {
      x: 状态.x + 推进.速度x * 帧长,
      z: 状态.z + 推进.速度z * 帧长,
      朝向: 推进.朝向,
      速度x: 推进.速度x,
      速度z: 推进.速度z
    };
  }
  return 状态;
}

test('移动朝向_按 W 一点五秒位移不低于五点五米', () => {
  const 终 = 走一段(0, 1.5);
  const 位移 = Math.hypot(终.x, 终.z);
  assert.ok(位移 >= 5.5, `位移 ${位移}`);
});

test('移动朝向_转视角九十度后按 W 的位移向量与直行夹角九十度上下十度且不低于五点五米', () => {
  const 直行 = 走一段(0, 1.5);
  const 转向 = 走一段(-Math.PI / 2, 1.5);
  const 直角度 = Math.atan2(直行.x, 直行.z);
  const 转角度 = Math.atan2(转向.x, 转向.z);
  const 夹角 = Math.abs(归一化角(转角度 - 直角度)) * 180 / Math.PI;
  assert.ok(Math.abs(夹角 - 90) <= 10, `夹角 ${夹角}`);
  assert.ok(Math.hypot(转向.x, 转向.z) >= 5.5, `位移 ${Math.hypot(转向.x, 转向.z)}`);
});

test('移动朝向_按住 W 六秒基准不变且航向变化小于五度', () => {
  let 基准状态 = { 基准偏航: 0, 累计拖拽: 0, 上帧有输入: false };
  基准状态 = 推进移动基准(基准状态, { 相机偏航: -Math.PI / 2, 有输入: true, 拖拽量: 0, 阈值: 12 });
  assert.equal(基准状态.基准偏航, -Math.PI / 2);
  for (let 帧 = 0; 帧 < 360; 帧++) {
    基准状态 = 推进移动基准(基准状态, { 相机偏航: 0, 有输入: true, 拖拽量: 0, 阈值: 12 });
  }
  assert.equal(基准状态.基准偏航, -Math.PI / 2);
  const 初 = 走一段(基准状态.基准偏航, 0.8);
  const 终 = 走一段(基准状态.基准偏航, 6, 初);
  const 航向变化 = Math.abs(归一化角(终.朝向 - 初.朝向)) * 180 / Math.PI;
  assert.ok(航向变化 < 5, `六秒内航向变化 ${航向变化}`);
  const 直行度 = Math.hypot(终.x - 初.x, 终.z - 初.z) / Math.hypot(初.速度x, 初.速度z) / 6;
  assert.ok(Math.abs(直行度 - 1) < 0.05, `稳态位移与匀速直行比 ${直行度}`);
});

test('移动朝向_只转视角不按前进时人物不动', () => {
  let 基准状态 = { 基准偏航: 0, 累计拖拽: 0, 上帧有输入: false };
  const 原状态 = { x: 1.25, z: -3.5, 朝向: 0.4, 速度x: 0, 速度z: 0 };
  let 状态 = { ...原状态 };
  for (let 帧 = 0; 帧 < 90; 帧++) {
    基准状态 = 推进移动基准(基准状态, { 相机偏航: 基准状态.基准偏航 - 0.017, 有输入: false, 拖拽量: 0.017, 阈值: 12 });
    const 推进 = 推进移动({ dt: 帧长, 速度: { x: 状态.速度x, z: 状态.速度z }, 朝向: 状态.朝向, 输入: { 前进: 0, 后退: 0, 左移: 0, 右移: 0 }, 相机偏航: 基准状态.基准偏航, ...步行参数 });
    状态 = { ...状态, x: 状态.x + 推进.速度x * 帧长, z: 状态.z + 推进.速度z * 帧长, 朝向: 推进.朝向, 速度x: 推进.速度x, 速度z: 推进.速度z };
  }
  assert.ok(Math.abs(状态.x - 原状态.x) < 1e-9 && Math.abs(状态.z - 原状态.z) < 1e-9, `位置 ${状态.x},${状态.z}`);
  assert.ok(Math.abs(归一化角(状态.朝向 - 原状态.朝向)) < 1e-9, `朝向 ${状态.朝向}`);
  assert.ok(Math.abs(归一化角(基准状态.基准偏航 + 90 * 0.017)) < 0.02, `基准 ${基准状态.基准偏航}`);
});

test('移动朝向_按下瞬间取基准并在按住期间保持', () => {
  let 状态 = { 基准偏航: 0, 累计拖拽: 0, 上帧有输入: false };
  状态 = 推进移动基准(状态, { 相机偏航: 1.1, 有输入: false, 拖拽量: 0, 阈值: 12 });
  assert.equal(状态.基准偏航, 1.1);
  状态 = 推进移动基准(状态, { 相机偏航: 2.4, 有输入: true, 拖拽量: 0, 阈值: 12 });
  assert.equal(状态.基准偏航, 2.4);
  状态 = 推进移动基准(状态, { 相机偏航: -0.7, 有输入: true, 拖拽量: 0, 阈值: 12 });
  assert.equal(状态.基准偏航, 2.4);
  状态 = 推进移动基准(状态, { 相机偏航: 0.2, 有输入: false, 拖拽量: 0, 阈值: 12 });
  assert.equal(状态.基准偏航, 0.2);
});

test('移动朝向_按住期间累计拖拽超过阈值才更新基准', () => {
  let 状态 = { 基准偏航: 0, 累计拖拽: 0, 上帧有输入: false };
  状态 = 推进移动基准(状态, { 相机偏航: 0.5, 有输入: true, 拖拽量: 0, 阈值: 12 });
  assert.equal(状态.基准偏航, 0.5);
  状态 = 推进移动基准(状态, { 相机偏航: 0.6, 有输入: true, 拖拽量: 11.9, 阈值: 12 });
  assert.equal(状态.基准偏航, 0.5);
  assert.ok(Math.abs(状态.累计拖拽 - 11.9) < 1e-9);
  状态 = 推进移动基准(状态, { 相机偏航: 0.7, 有输入: true, 拖拽量: 0.1, 阈值: 12 });
  assert.equal(状态.基准偏航, 0.7);
  assert.equal(状态.累计拖拽, 0);
  状态 = 推进移动基准(状态, { 相机偏航: 0.8, 有输入: true, 拖拽量: 12, 阈值: 12 });
  assert.equal(状态.基准偏航, 0.8);
});
