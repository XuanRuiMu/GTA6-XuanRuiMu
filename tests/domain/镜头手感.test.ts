import test from 'node:test';
import assert from 'node:assert/strict';
import {
  肩位符号, 切换肩位, 肩位幅度, 肩位横移量, 平滑曲线,
  瞄准过渡, 瞄准视野, 瞄准距离缩放,
  跟随速率, 高度跟随, 贴地相机高度,
  扇面遮挡比例, 遮挡逼近, 遮挡参数默认,
  分级震动, 震动叠加, 震动种类清单, 震动分级表,
  回中权重, 回中逼近, 回中参数默认,
  瞄准参数默认
} from '../../client/world/js/镜头手感.js';
import { 遮挡距离 } from '../../shared/domain/手感参数.js';

const 近 = (甲: number, 乙: number, 误差 = 1e-9) => Math.abs(甲 - 乙) <= 误差;

test('肩位_左右符号相反_中位为零_未知回退右肩', () => {
  assert.equal(肩位符号('左'), -1);
  assert.equal(肩位符号('右'), 1);
  assert.equal(肩位符号('中'), 0);
  assert.equal(肩位符号('乱七八糟'), 1);
});

test('肩位_切换两次回到原位', () => {
  assert.equal(切换肩位('右'), '左');
  assert.equal(切换肩位(切换肩位('右')), '右');
  assert.equal(切换肩位(undefined), '左');
});

test('肩位_瞄准时横移幅度更大且左右反向', () => {
  const 常规 = 肩位横移量('右', 肩位幅度(0));
  const 瞄准 = 肩位横移量('右', 肩位幅度(1));
  assert.ok(瞄准 > 常规);
  assert.ok(近(肩位横移量('左', 肩位幅度(1)), -瞄准));
  assert.equal(肩位横移量('中', 肩位幅度(1)), 0);
  assert.equal(肩位横移量('左', 肩位幅度(0)) < 0, true);
});

test('肩位_幅度随瞄准进度单调递增', () => {
  let 上一点 = -Infinity;
  for (let i = 0; i <= 10; i++) {
    const 值 = 肩位幅度(i / 10);
    assert.ok(值 >= 上一点);
    上一点 = 值;
  }
  assert.ok(近(肩位幅度(0), 瞄准参数默认.肩位常规));
  assert.ok(近(肩位幅度(1), 瞄准参数默认.肩位瞄准));
});

test('平滑曲线_两端为0和1_中点0.5_越界夹取', () => {
  assert.equal(平滑曲线(0), 0);
  assert.equal(平滑曲线(1), 1);
  assert.equal(平滑曲线(0.5), 0.5);
  assert.equal(平滑曲线(-3), 0);
  assert.equal(平滑曲线(9), 1);
  assert.equal(平滑曲线(Number.NaN), 0);
});

test('瞄准过渡_单帧不瞬移_按过渡秒逐帧到位', () => {
  const 首帧 = 瞄准过渡(0, true, 1 / 60);
  assert.ok(首帧 > 0 && 首帧 < 0.5);
  let 进度 = 0;
  let 帧数 = 0;
  while (进度 < 1 && 帧数 < 120) {
    进度 = 瞄准过渡(进度, true, 1 / 60);
    帧数 += 1;
  }
  assert.equal(进度, 1);
  assert.ok(帧数 > 10);
  assert.ok(Math.abs(帧数 / 60 - 瞄准参数默认.过渡秒) < 0.05);
});

test('瞄准过渡_退出同样非瞬时且不冲过零点', () => {
  const 一帧 = 瞄准过渡(1, false, 1 / 60);
  assert.ok(一帧 < 1 && 一帧 > 0.5);
  let 进度 = 1;
  for (let i = 0; i < 200; i++) 进度 = 瞄准过渡(进度, false, 1 / 60);
  assert.equal(进度, 0);
});

test('瞄准过渡_帧率无关_时间到即到位', () => {
  const 细分 = 240;
  for (let i = 0; i < 细分; i++) 瞄准过渡(0, true, 1 / 240);
  let 慢速 = 0;
  for (let i = 0; i < 30; i++) 慢速 = 瞄准过渡(慢速, true, 1 / 30);
  let 快速 = 0;
  for (let i = 0; i < 144; i++) 快速 = 瞄准过渡(快速, true, 1 / 144);
  assert.equal(慢速, 1);
  assert.equal(快速, 1);
});

test('瞄准视野_收窄单调且到位差值等于收窄量', () => {
  const 基 = 62;
  assert.ok(近(瞄准视野(基, 0), 基));
  assert.ok(近(瞄准视野(基, 1), 基 - 瞄准参数默认.视野收窄));
  let 上一点 = Infinity;
  for (let i = 0; i <= 10; i++) {
    const 值 = 瞄准视野(基, i / 10);
    assert.ok(值 <= 上一点);
    上一点 = 值;
  }
  assert.ok(瞄准视野(基, 1) >= 20);
});

test('瞄准距离_进瞄准拉近但保留七成以上', () => {
  assert.ok(近(瞄准距离缩放(0), 1));
  const 缩放 = 瞄准距离缩放(1);
  assert.ok(缩放 < 1 && 缩放 >= 0.7);
  assert.equal(瞄准距离缩放(0.5) < 1, true);
});

test('跟随速率_静止最高_转向越快越低', () => {
  const 静止 = 跟随速率(0, 0);
  const 直行 = 跟随速率(26, 0);
  const 微转 = 跟随速率(26, 0.6);
  const 急转 = 跟随速率(26, 2.4);
  assert.equal(静止, 9);
  assert.ok(直行 < 静止);
  assert.ok(微转 < 直行);
  assert.ok(急转 < 微转);
  assert.ok(急转 >= 4.2 - 1e-9);
});

test('跟随速率_高速直行仍然比高速急转跟得紧', () => {
  assert.ok(跟随速率(28, 0) > 跟随速率(10, 1.7));
  assert.ok(跟随速率(0, 0) > 跟随速率(28, 0));
});

test('高度跟随_上坡升得快_下坡降得慢_不过冲', () => {
  const 上坡 = 高度跟随(0, 10, 1 / 60);
  const 下坡 = 1 - (高度跟随(10, 0, 1 / 60) / 10);
  assert.ok(上坡 > 10 * 下坡);
  assert.ok(上坡 < 10);
  let 高度 = 0;
  for (let i = 0; i < 600; i++) 高度 = 高度跟随(高度, 10, 1 / 60);
  assert.ok(高度 <= 10 && 高度 > 9.99);
});

test('高度跟随_目标缺失时保持不动', () => {
  assert.equal(高度跟随(3, Number.NaN, 1 / 60), 3);
  assert.equal(高度跟随(3, 3, 1 / 60), 3);
  assert.equal(高度跟随(3, 9, 0), 3);
});

test('贴地高度_不穿地也不额外抬高', () => {
  assert.equal(贴地相机高度(0.4, 2, 0.55), 2.55);
  assert.equal(贴地相机高度(9, 2, 0.55), 9);
  assert.equal(贴地相机高度(Number.NaN, 1), 1.55);
});

test('遮挡_正前方无墙时比例为零', () => {
  const 起点 = { x: 0, y: 1.5, z: 0 };
  const 终点 = { x: 0, y: 2.5, z: 4.3 };
  assert.equal(扇面遮挡比例(起点, 终点, () => false), 0);
  assert.equal(扇面遮挡比例(起点, 终点, null), 0);
});

test('遮挡_命中点越靠近玩家比例越大', () => {
  const 起点 = { x: 0, y: 1.5, z: 0 };
  const 终点 = { x: 0, y: 2.5, z: 4.3 };
  const 近墙 = 扇面遮挡比例(起点, 终点, (_x: number, _y: number, z: number) => z > 1.0);
  const 远墙 = 扇面遮挡比例(起点, 终点, (_x: number, _y: number, z: number) => z > 3.5);
  assert.ok(近墙 > 远墙);
  assert.ok(近墙 <= 1 && 远墙 > 0);
});

test('遮挡_中心无墙但侧边有墙时扇面能测到', () => {
  const 起点 = { x: 0, y: 1.5, z: 0 };
  const 终点 = { x: 0, y: 2.5, z: 4.3 };
  const 侧墙 = (x: number) => Math.abs(x) > 0.3;
  const 中心 = 扇面遮挡比例(起点, 终点, (x: number, _y: number, z: number) => 侧墙(x) && z > 3.0, { 侧向偏移: [0] });
  const 扇面 = 扇面遮挡比例(起点, 终点, (x: number, _y: number, z: number) => 侧墙(x) && z > 3.0, { 侧向偏移: [0, 0.9, -0.9] });
  assert.equal(中心, 0);
  assert.ok(扇面 > 0);
});

test('遮挡逼近_进入比退出快且都不瞬时', () => {
  const 进入一帧 = 遮挡逼近(0, 1, 1 / 60);
  const 退出一帧 = 1 - 遮挡逼近(1, 0, 1 / 60);
  assert.ok(进入一帧 > 0 && 进入一帧 < 1);
  assert.ok(进入一帧 > 退出一帧);
  let 退出 = 1;
  let 帧 = 0;
  while (退出 > 0.01 && 帧 < 600) {
    退出 = 遮挡逼近(退出, 0, 1 / 60);
    帧 += 1;
  }
  assert.ok(帧 > 60);
});

test('遮挡拉近_被挡时距离变小_完全遮挡压到最小距离', () => {
  const 期望 = 4.3;
  const 无挡 = 遮挡距离(期望, 遮挡参数默认.最小距离, 0);
  const 半挡 = 遮挡距离(期望, 遮挡参数默认.最小距离, 0.5);
  const 全挡 = 遮挡距离(期望, 遮挡参数默认.最小距离, 1);
  assert.equal(无挡, 期望);
  assert.ok(半挡 < 无挡 && 半挡 > 全挡);
  assert.equal(全挡, 遮挡参数默认.最小距离);
});

test('震动分级_五档峰值递增_强度线性缩放', () => {
  assert.equal(震动种类清单.length, 5);
  const 峰值表 = 震动种类清单.map(种类 => 震动分级表[种类 as keyof typeof 震动分级表].峰值);
  for (let i = 1; i < 峰值表.length; i++) assert.ok(峰值表[i] > 峰值表[i - 1]);
  assert.equal(分级震动('碰撞', 0).峰值, 0);
  assert.equal(分级震动('碰撞', 0.5).峰值, 0.08);
  assert.equal(分级震动('爆炸', 1).峰值, 0.3);
  assert.ok(分级震动('爆炸', 1).时长 > 分级震动('开枪', 1).时长);
});

test('震动分级_未知种类回退碰撞_强度越界夹取', () => {
  assert.deepEqual(分级震动('不存在', 1), { 峰值: 0.16, 时长: 0.38 });
  assert.equal(分级震动('碰撞', 5).峰值, 0.16);
  assert.equal(分级震动('碰撞', -2).峰值, 0);
});

test('震动叠加_取较大值不累加且封顶', () => {
  assert.equal(震动叠加(0.05, 0.12), 0.12);
  assert.equal(震动叠加(0.12, 0.05), 0.12);
  assert.equal(震动叠加(0.3, 0.3), 0.3);
  assert.equal(震动叠加(0.9, 0.9), 0.35);
});

test('回中_起算前不干预_之后权重单调到一', () => {
  assert.equal(回中权重(0), 0);
  assert.equal(回中权重(回中参数默认.静止起算秒), 0);
  assert.ok(回中权重(回中参数默认.静止起算秒 + 0.6) > 0);
  assert.equal(回中权重(99), 1);
  let 上一点 = -1;
  for (let 秒 = 0; 秒 <= 5; 秒 += 0.25) {
    const 值 = 回中权重(秒);
    assert.ok(值 >= 上一点);
    上一点 = 值;
  }
});

test('回中逼近_逐步收敛且不越过目标', () => {
  let 偏航 = 0.4;
  for (let i = 0; i < 900; i++) {
    偏航 = 回中逼近(偏航, 0, 1 / 60, 回中参数默认.回中速率);
    assert.ok(偏航 >= 0);
  }
  assert.ok(偏航 < 0.001);
  const 俯仰 = 回中逼近(0.6, 回中参数默认.俯仰目标, 1 / 60, 1.35);
  assert.ok(俯仰 < 0.6 && 俯仰 > 回中参数默认.俯仰目标);
});
