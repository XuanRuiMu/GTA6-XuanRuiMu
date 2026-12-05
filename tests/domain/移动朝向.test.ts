import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 按键到移动方向, 相机水平前向, 朝向跟随移动, 归一化角, 点积, 推进偏航, 推进移动 } from '../../client/world/js/移动朝向.js';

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

test('移动朝向_按住 W 六秒航向变化小于五度且位移不低于二十三米', () => {
  const 初 = 走一段(0, 0.8);
  const 终 = 走一段(0, 6, 初);
  const 航向变化 = Math.abs(归一化角(终.朝向 - 初.朝向)) * 180 / Math.PI;
  assert.ok(航向变化 < 5, `六秒内航向变化 ${航向变化}`);
  const 位移 = Math.hypot(终.x - 初.x, 终.z - 初.z);
  assert.ok(位移 >= 23, `六秒位移 ${位移}`);
  assert.ok(Math.hypot(终.x, 终.z) >= 23);
  const 直行度 = 位移 / Math.hypot(初.速度x, 初.速度z) / 6;
  assert.ok(Math.abs(直行度 - 1) < 0.05, `稳态位移与匀速直行比 ${直行度}`);
});

test('移动朝向_只转视角不按前进时人物不动', () => {
  let 相机偏航 = 0;
  const 原状态 = { x: 1.25, z: -3.5, 朝向: 0.4, 速度x: 0, 速度z: 0 };
  let 状态 = { ...原状态 };
  for (let 帧 = 0; 帧 < 90; 帧++) {
    相机偏航 -= 0.017;
    const 推进 = 推进移动({ dt: 帧长, 速度: { x: 状态.速度x, z: 状态.速度z }, 朝向: 状态.朝向, 输入: { 前进: 0, 后退: 0, 左移: 0, 右移: 0 }, 相机偏航, ...步行参数 });
    状态 = { ...状态, x: 状态.x + 推进.速度x * 帧长, z: 状态.z + 推进.速度z * 帧长, 朝向: 推进.朝向, 速度x: 推进.速度x, 速度z: 推进.速度z };
  }
  assert.ok(Math.abs(状态.x - 原状态.x) < 1e-9 && Math.abs(状态.z - 原状态.z) < 1e-9, `位置 ${状态.x},${状态.z}`);
  assert.ok(Math.abs(归一化角(状态.朝向 - 原状态.朝向)) < 1e-9, `朝向 ${状态.朝向}`);
  assert.ok(Math.abs(归一化角(相机偏航 + 90 * 0.017)) < 0.02, `相机偏航 ${相机偏航}`);
});

test('移动朝向_按住移动键时移动方向逐帧等于当前相机偏航而不是冻结基准', () => {
  let 状态 = { 速度x: 0, 速度z: 0, 朝向: 0, x: 0, z: 0 };
  const 偏航序列 = [0.3, 1.1, -0.9, 2.1, -2.6, 3.0];
  let 上帧方向 = null;
  for (const 相机偏航 of 偏航序列) {
    for (let 帧 = 0; 帧 < 90; 帧++) {
      const 推进 = 推进移动({ dt: 帧长, 速度: { x: 状态.速度x, z: 状态.速度z }, 朝向: 状态.朝向, 输入: { 前进: 1, 后退: 0, 左移: 0, 右移: 0 }, 相机偏航, ...步行参数 });
      状态 = { x: 状态.x + 推进.速度x * 帧长, z: 状态.z + 推进.速度z * 帧长, 朝向: 推进.朝向, 速度x: 推进.速度x, 速度z: 推进.速度z };
    }
    const 方向 = Math.atan2(状态.速度x, 状态.速度z);
    assert.ok(Math.abs(归一化角(方向 - 相机偏航)) < 1e-6, `相机偏航 ${相机偏航} 时速度方向 ${方向}`);
    assert.ok(Math.abs(归一化角(状态.朝向 - 相机偏航)) < 1e-6, `相机偏航 ${相机偏航} 时朝向 ${状态.朝向}`);
    if (上帧方向 !== null) assert.ok(Math.abs(归一化角(方向 - 上帧方向)) > 1e-3, '方向应当随相机改变');
    上帧方向 = 方向;
  }
});

test('移动朝向_按住 W 时匀速把镜头转九十度，轨迹为圆弧且每帧方向跟随镜头', () => {
  let 状态 = { x: 0, z: 0, 朝向: 0, 速度x: 0, 速度z: 0 };
  const 转过秒 = 1.2;
  const 总转角 = Math.PI / 2;
  const 每帧转角 = 总转角 / 转过秒 * 帧长;
  const 方向表: number[] = [];
  const 偏航表: number[] = [];
  const 点表: Array<{ x: number; z: number }> = [{ x: 0, z: 0 }];
  let 相机偏航 = 0;
  for (let 帧 = 0; 帧 < Math.round(4 / 帧长); 帧++) {
    if (帧 < Math.round(转过秒 / 帧长)) 相机偏航 += 每帧转角;
    const 推进 = 推进移动({ dt: 帧长, 速度: { x: 状态.速度x, z: 状态.速度z }, 朝向: 状态.朝向, 输入: { 前进: 1, 后退: 0, 左移: 0, 右移: 0 }, 相机偏航, ...步行参数 });
    状态 = { x: 状态.x + 推进.速度x * 帧长, z: 状态.z + 推进.速度z * 帧长, 朝向: 推进.朝向, 速度x: 推进.速度x, 速度z: 推进.速度z };
    方向表.push(Math.atan2(状态.速度x, 状态.速度z));
    偏航表.push(相机偏航);
    点表.push({ x: 状态.x, z: 状态.z });
  }
  const 起序 = Math.round(2 / 帧长);
  for (let 序 = 起序; 序 < 方向表.length; 序++) {
    assert.ok(Math.abs(归一化角(方向表[序] - 偏航表[序])) < 1e-6, `第 ${序} 帧方向 ${方向表[序]} 与相机 ${偏航表[序]}`);
  }
  const 逐帧差 = 方向表.slice(1).map((角, 序) => 归一化角(角 - 方向表[序]));
  assert.ok(逐帧差.slice(10).every((差) => 差 >= -1e-9), '镜头转到底后移动方向不再继续旋转');
  const 最大步 = Math.max(...逐帧差.map(Math.abs)) * 180 / Math.PI;
  assert.ok(最大步 <= 每帧转角 * 180 / Math.PI + 1e-3, `单帧最大方向变化 ${最大步} 度`);
  const 末 = 状态;
  const 直角度 = Math.atan2(末.x, 末.z) * 180 / Math.PI;
  assert.ok(直角度 > 5 && 直角度 < 85, `弧线使得位移方向介于直行与转后之间：${直角度}`);
  assert.ok(Math.abs(归一化角(末.朝向 - 总转角)) < 1e-6, `末朝向 ${末.朝向}`);
  const 最大偏移 = Math.max(...点表.map((点) => Math.abs(点.x)));
  assert.ok(最大偏移 > 0.5, `圆弧最大侧向偏移 ${最大偏移}`);
});

test('移动朝向_圆弧后位移方向为四十五度左右的弦而不是持续旋转', () => {
  const 弧 = 走一段(0, 0.6);
  const 直 = 走一段(Math.PI / 2, 3, 弧);
  const 弦角 = Math.atan2(直.x, 直.z) * 180 / Math.PI;
  assert.ok(弦角 > 5 && 弦角 < 85, `弦方向 ${弦角}`);
  assert.ok(Math.abs(归一化角(直.朝向 - Math.PI / 2)) < 1e-6);
  const 稳态方向 = Math.atan2(直.速度x, 直.速度z);
  assert.ok(Math.abs(归一化角(稳态方向 - Math.PI / 2)) < 1e-6);
});

test('移动朝向_推进偏航走最短角差且不越过目标', () => {
  const 近派 = Math.PI - 0.1;
  const 负近派 = -Math.PI + 0.1;
  const 一步 = 推进偏航(近派, 负近派, 1 / 60, 1.2);
  const 跨差 = 归一化角(一步 - 近派);
  assert.ok(跨差 > 0 && 跨差 < 0.021, `应跨过正负派走短边正向挪一步：${跨差}`);
  const 步步 = [近派];
  for (let 帧 = 0; 帧 < 60; 帧++) 步步.push(推进偏航(步步[步步.length - 1], 负近派, 1 / 60, 1.2));
  assert.ok(Math.abs(归一化角(步步[步步.length - 1] - 负近派)) < 1e-9, `一秒内应逼到目标：${步步[步步.length - 1]}`);
  assert.ok(步步.every((角, 序) => 序 === 0 || Math.abs(归一化角(角 - 步步[序 - 1])) <= 0.021), '每步都不越过正负派');
  assert.equal(推进偏航(0.3, 0.3, 1 / 60, 1.2), 0.3);
  const 半 = 推进偏航(0, Math.PI / 2, 1 / 2, 1.2);
  assert.ok(Math.abs(半 - 0.6) < 1e-9, `1.2 弧度每秒半秒应转 0.6：${半}`);
  const 收 = 推进偏航(0, Math.PI / 2, 10, 1.2);
  assert.ok(Math.abs(收 - Math.PI / 2) < 1e-9, `足够长时间应收敛到目标：${收}`);
  assert.equal(推进偏航(0, Math.PI / 2, 0, 1.2), 0);
  assert.equal(推进偏航(Number.NaN, 0.5, 1 / 60, 1.2), 0.02);
  assert.equal(推进偏航(0, Number.NaN, 1 / 60, 1.2), 0);
  assert.equal(推进偏航(0, 1, 1, 0), 0);
  for (const [起, 目] of [[2.9, -2.9], [-2.9, 2.9], [1.57, -3.0], [0, Math.PI]] as const) {
    const 下一 = 推进偏航(起, 目, 1 / 60, 1.2);
    assert.ok(Math.abs(归一化角(下一 - 起)) <= 0.02 + 1e-9, `${起}→${目} 单帧转角 ${下一 - 起}`);
  }
});
