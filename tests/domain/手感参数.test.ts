import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  地面材质清单, 脚步材质参数表, 判定地面材质, 脚步参数,
  音量分组清单, 分组基础增益, 分组增益,
  事件种类清单, 事件音量表, 事件增益, 事件分组, type 事件种类,
  相机距离, 相机距离默认, 相机视野,
  抖动衰减, 抖动偏移, 遮挡距离, 电台风格, 音乐切换秒数, 音乐淡入,
  塑造车辆输入, 输入斜坡默认, 输入斜坡范围
} from '../../shared/domain/手感参数.js';

const 地面 = (覆盖: Partial<Parameters<typeof 判定地面材质>[0]> = {}) => 判定地面材质({
  在水面: false, 在室内: false, 公园: false,
  路面距离: 999, 路面半宽: 8, 人行道宽: 5, 海岸距离: 999, ...覆盖
});

test('音量分组_五组齐全且增益递减关系合理', () => {
  assert.deepEqual([...音量分组清单], ['环境', '事件', '引擎', '音乐', '对白']);
  for (const 组 of 音量分组清单) assert.ok(分组基础增益[组] > 0, `${组} 缺少基础增益`);
  assert.ok(分组基础增益.对白 >= 分组基础增益.事件);
  assert.ok(分组基础增益.事件 > 分组基础增益.引擎);
  assert.ok(分组基础增益.引擎 > 分组基础增益.音乐);
});

test('音量分组_用户音量线性缩放并夹取边界', () => {
  assert.equal(分组增益('音乐', 0), 0);
  assert.equal(分组增益('音乐', 1), 分组基础增益.音乐);
  assert.ok(Math.abs(分组增益('音乐', 0.5) - 分组基础增益.音乐 * 0.5) < 1e-12);
  assert.equal(分组增益('音乐', 4), 分组基础增益.音乐);
  assert.equal(分组增益('音乐', -1), 0);
  assert.equal(分组增益('音乐', Number.NaN), 分组基础增益.音乐);
});

test('音量分组_对话与引擎不被新增事件盖过', () => {
  assert.ok(事件增益('talk') > 事件增益('chatter'));
  assert.ok(事件增益('gunshot') > 事件增益('footstep'));
  assert.ok(事件增益('gunshot') > 事件增益('shell'));
  assert.ok(事件增益('mission') > 事件增益('pickup'));
  assert.ok(事件增益('sirenNear') > 事件增益('sirenFar'));
  assert.ok(事件增益('crash') < 分组基础增益.对白);
});

test('事件表_新增事件全部注册且分组正确', () => {
  const 新增: 事件种类[] = ['reload', 'shell', 'door', 'enterVehicle', 'exitVehicle', 'brake', 'sirenNear', 'sirenFar', 'chatter', 'mission', 'pickup'];
  for (const 种类 of 新增) {
    assert.ok(事件种类清单.includes(种类), `缺少事件 ${种类}`);
    assert.ok(事件音量表[种类].层级 > 0, `${种类} 层级为 0`);
    assert.ok(事件音量表[种类].最长 > 0, `${种类} 缺少最长时长`);
  }
  assert.equal(事件分组('chatter'), '对白');
  assert.equal(事件分组('shell'), '事件');
  assert.equal(事件分组('sirenFar'), '环境');
});

test('事件增益_强度夹取并线性缩放', () => {
  assert.equal(事件增益('gunshot', 0), 0);
  assert.equal(事件增益('gunshot', 1), 事件音量表.gunshot.层级);
  assert.ok(Math.abs(事件增益('gunshot', 0.5) - 事件音量表.gunshot.层级 * 0.5) < 1e-12);
  assert.equal(事件增益('gunshot', 9), 事件音量表.gunshot.层级);
});

test('地面材质_六种材质各有独立合成参数', () => {
  assert.deepEqual([...地面材质清单], ['水泥', '柏油', '草地', '沙地', '水面', '室内地板']);
  const 键集合 = new Set(地面材质清单.map(名 => {
    const 参 = 脚步材质参数表[名];
    return `${参.低频}/${参.中频}/${参.高频}/${参.衰减}`;
  }));
  assert.equal(键集合.size, 6, '材质参数出现重复组合');
  for (const 名 of 地面材质清单) {
    const 参 = 脚步材质参数表[名];
    assert.ok(参.低频 < 参.中频 && 参.中频 < 参.高频, `${名} 频段次序错误`);
    assert.ok(参.混响 >= 0 && 参.混响 <= 1, `${名} 混响越界`);
    assert.ok(参.音量 > 0 && 参.音量 <= 1, `${名} 音量越界`);
  }
});

test('地面材质_软质地比硬质地更松散更轻', () => {
  assert.ok(脚步材质参数表.沙地.衰减 < 脚步材质参数表.水泥.衰减);
  assert.ok(脚步材质参数表.草地.衰减 < 脚步材质参数表.柏油.衰减);
  assert.ok(脚步材质参数表.沙地.音量 < 脚步材质参数表.水泥.音量);
  assert.ok(脚步材质参数表.室内地板.混响 > 脚步材质参数表.草地.混响);
  assert.ok(脚步材质参数表.水面.混响 > 脚步材质参数表.柏油.混响);
});

test('地面判定_路面与两档硬地', () => {
  assert.equal(地面({ 路面距离: 3 }), '柏油');
  assert.equal(地面({ 路面距离: 8 }), '柏油');
  assert.equal(地面({ 路面距离: 10 }), '水泥');
  assert.equal(地面({ 路面距离: 13 }), '水泥');
  assert.equal(地面({ 路面距离: 40 }), '水泥');
});

test('地面判定_公园草地与近岸沙地', () => {
  assert.equal(地面({ 公园: true, 路面距离: 30 }), '草地');
  assert.equal(地面({ 公园: true, 路面距离: 30, 海岸距离: 6 }), '沙地');
  assert.equal(地面({ 路面距离: 30, 海岸距离: 5 }), '沙地');
  assert.equal(地面({ 路面距离: 30, 海岸距离: 40 }), '水泥');
});

test('地面判定_水面与室内优先于路网', () => {
  assert.equal(地面({ 在水面: true, 路面距离: 1 }), '水面');
  assert.equal(地面({ 在室内: true, 在水面: true }), '室内地板');
  assert.equal(地面({ 在室内: true, 公园: true, 海岸距离: 1 }), '室内地板');
});

test('地面判定_输入缺失回退到水泥', () => {
  assert.equal(判定地面材质({ 在水面: false, 在室内: false, 公园: false, 路面距离: Number.NaN, 路面半宽: Number.NaN, 人行道宽: Number.NaN, 海岸距离: Number.NaN }), '水泥');
  assert.equal(脚步参数('水泥').材质, '水泥');
});

test('脚步参数_未知材质回退水泥参数', () => {
  assert.deepEqual(脚步参数('花岗岩' as never), 脚步材质参数表.水泥);
});

test('相机距离_静止略近_步行回到基准', () => {
  const 基 = 4.3;
  assert.ok(Math.abs(相机距离(基, 0) - 基 * 0.96) < 1e-9);
  assert.ok(Math.abs(相机距离(基, 相机距离默认.步行速度) - 基) < 1e-9);
});

test('相机距离_速度越快拉得越远且有上限', () => {
  const 基 = 4.3;
  const 步行 = 相机距离(基, 2.4);
  const 冲刺 = 相机距离(基, 9);
  const 飞驰 = 相机距离(基, 30);
  const 极速 = 相机距离(基, 90);
  assert.ok(冲刺 > 步行);
  assert.ok(飞驰 > 冲刺);
  assert.ok(极速 <= 基 * (1 + 相机距离默认.最大增量) + 1e-9);
  assert.ok(极速 >= 基);
});

test('相机距离_单调不减且连续', () => {
  let 上一 = 相机距离(5.5, 0);
  for (let 速 = 0.5; 速 <= 60; 速 += 0.5) {
    const 当前 = 相机距离(5.5, 速);
    assert.ok(当前 >= 上一 - 1e-9, `速度 ${速} 距离回落`);
    assert.ok(当前 - 上一 < 0.3, `速度 ${速} 距离跳变`);
    上一 = 当前;
  }
  assert.ok(Math.abs(相机距离(5.5, -12) - 相机距离(5.5, 12)) < 1e-9);
});

test('视野_静止等于基准_增幅不超过八度', () => {
  assert.equal(相机视野(56, 0), 56);
  assert.equal(相机视野(56, 2), 56);
  assert.equal(相机视野(56, 120), 56 + 8);
  assert.equal(相机视野(56, 34), 56 + 8);
  for (const 速 of [0, 5, 12, 20, 28, 40, 80]) {
    const 值 = 相机视野(60, 速);
    assert.ok(值 >= 60 && 值 <= 68, `速度 ${速} 视野越界 ${值}`);
  }
});

test('视野_随速度单调增大', () => {
  let 上一 = 相机视野(56, 0);
  for (let 速 = 1; 速 <= 40; 速 += 1) {
    const 当前 = 相机视野(56, 速);
    assert.ok(当前 >= 上一 - 1e-9);
    上一 = 当前;
  }
  assert.ok(相机视野(56, 20) > 相机视野(56, 5));
});

test('抖动_三次衰减到零且单调下降', () => {
  const 峰 = 0.045, 时 = 0.26;
  assert.equal(抖动衰减(峰, 0, 时), 峰);
  assert.equal(抖动衰减(峰, 时, 时), 0);
  assert.equal(抖动衰减(峰, 时 + 1, 时), 0);
  let 上一 = 抖动衰减(峰, 0, 时);
  for (let 过 = 0.01; 过 <= 时; 过 += 0.01) {
    const 当前 = 抖动衰减(峰, 过, 时);
    assert.ok(当前 <= 上一 + 1e-12);
    上一 = 当前;
  }
  assert.ok(抖动衰减(峰, 时 * 0.5, 时) < 峰 * 0.25);
});

test('抖动_偏移在衰减包络内且相位错开', () => {
  for (let 过 = 0; 过 <= 0.26; 过 += 0.02) {
    const 值 = 抖动偏移(0.08, 过, 0.26, 18, 0.7);
    assert.ok(Math.abs(值) <= 抖动衰减(0.08, 过, 0.26) + 1e-12);
  }
  assert.equal(抖动偏移(0.08, 0.26, 0.26, 18, 0.7), 0);
  assert.notEqual(抖动偏移(0.08, 0.02, 0.26, 18, 0), 抖动偏移(0.08, 0.02, 0.26, 18, Math.PI));
});

test('遮挡_完全遮挡拉到最近_无遮挡保持期望', () => {
  assert.equal(遮挡距离(4.5, 0.9, 0), 4.5);
  assert.equal(遮挡距离(4.5, 0.9, 1), 0.9);
  assert.ok(遮挡距离(4.5, 0.9, 0.5) < 4.5 && 遮挡距离(4.5, 0.9, 0.5) > 0.9);
  assert.equal(遮挡距离(0.6, 0.9, 1), 0.9);
  assert.equal(遮挡距离(4.5, 0.9, 3), 0.9);
});

test('电台风格_深夜切换且淡入平滑', () => {
  assert.equal(电台风格('midnight'), '深夜');
  assert.equal(电台风格('golden'), '白天');
  assert.equal(电台风格('midday'), '白天');
  assert.ok(音乐切换秒数('深夜') > 音乐切换秒数('白天'));
  assert.equal(音乐淡入(0), 0);
  assert.equal(音乐淡入(1), 1);
  assert.ok(Math.abs(音乐淡入(0.5) - 0.5) < 1e-9);
  assert.ok(音乐淡入(0.2) < 0.2);
});

test('输入塑造_油门按升起速率积分且松脚比踩脚快', () => {
  const 步 = 1 / 60;
  let 输入 = null as null | ReturnType<typeof 塑造车辆输入>;
  let 到满 = -1;
  let 到零 = -1;
  for (let 帧 = 0; 帧 < 240; 帧 += 1) {
    输入 = 塑造车辆输入(输入, { 油门: 1 }, 步);
    if (到满 < 0 && 输入.油门 >= 1) 到满 = 帧 + 1;
  }
  for (let 帧 = 0; 帧 < 240; 帧 += 1) {
    输入 = 塑造车辆输入(输入, { 油门: 0 }, 步);
    if (到零 < 0 && 输入.油门 <= 0) 到零 = 帧 + 1;
  }
  assert.equal(到满, Math.ceil(1 / 输入斜坡默认.油门升起 / 步));
  assert.ok(到零 < 到满, `松油门 ${到零} 帧必须快于踩油门 ${到满} 帧`);
  assert.ok(输入斜坡范围.油门升起.最大 >= 输入斜坡默认.油门升起);
});

test('输入塑造_转向反向经过中位且刹车同样斜坡', () => {
  const 步 = 1 / 60;
  let 输入 = 塑造车辆输入(null, { 转向: 1, 刹车: 1 }, 步 * 60);
  assert.ok(Math.abs(输入.转向 - 1) < 1e-9, `一秒足够打满舵，实际 ${输入.转向}`);
  assert.ok(Math.abs(输入.刹车 - 1) < 1e-9, `一秒足够踩满刹车，实际 ${输入.刹车}`);
  let 上证前 = 输入.转向;
  let 近中位 = false;
  for (let 帧 = 0; 帧 < 120; 帧 += 1) {
    输入 = 塑造车辆输入(输入, { 转向: -1, 刹车: 0 }, 步);
    assert.ok(输入.转向 <= 上证前 + 1e-9, '反向打舵必须单调');
    if (Math.abs(输入.转向) <= 输入斜坡默认.转向回中 / 60 + 1e-9) 近中位 = true;
    上证前 = 输入.转向;
  }
  assert.ok(近中位, '反向打舵必须经过中位');
  assert.equal(输入.转向, -1);
  assert.equal(输入.刹车, 0);
});

test('输入塑造_非法间隔与非法值不推进且不产生 NaN', () => {
  const 前 = 塑造车辆输入(null, { 油门: 0.5, 转向: -0.25 }, Number.NaN);
  assert.equal(前.油门, 0, '首帧无间隔不得直接给量');
  const 结果 = 塑造车辆输入({ 油门: 0.4, 刹车: 0, 转向: 0.3, 手刹: false, 倒车: false }, { 油门: Number.NaN, 转向: Number.NaN }, 1 / 60);
  assert.ok(Number.isFinite(结果.油门) && Number.isFinite(结果.转向));
  assert.ok(结果.油门 >= 0 && 结果.油门 <= 0.4);
  const 布尔 = 塑造车辆输入(null, { 油门: 1, 手刹: true, 倒车: true }, 1 / 60);
  assert.equal(布尔.手刹, true, '手刹是开关量不走斜坡');
  assert.equal(布尔.倒车, true);
});
