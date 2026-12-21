import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 从存档创建玩家, 初始玩家存档, 导出玩家存档, 导出玩家快照字段 } from '../../shared/domain/玩家状态.js';
import { 规范化玩家设置 } from '../../shared/domain/存档.js';

test('存档往返_位置与朝向进入存档并在重建时恢复', () => {
  const 玩家 = 从存档创建玩家('往返甲', '测试', 初始玩家存档());
  玩家.position = { x: -1858.3, y: 0, z: -2986.6 };
  玩家.heading = 1.234;
  const 存档 = 导出玩家存档(玩家);
  assert.deepEqual(存档.位置, { x: -1858.3, y: 0, z: -2986.6 });
  assert.equal(存档.朝向, 1.234);
  const 重建 = 从存档创建玩家('往返甲', '测试', 存档);
  assert.deepEqual(重建.position, { x: -1858.3, y: 0, z: -2986.6 });
  assert.equal(重建.heading, 1.234);
});

test('存档往返_朝向按弧度归一且非法值回落到零', () => {
  const 甲 = 从存档创建玩家('朝向甲', '测试', { ...初始玩家存档(), 朝向: Math.PI * 2 + 0.5 });
  assert.ok(Math.abs(甲.heading - 0.5) < 1e-9);
  const 乙 = 从存档创建玩家('朝向乙', '测试', { ...初始玩家存档(), 朝向: 'east' });
  assert.equal(乙.heading, 0);
});

test('存档往返_在车上时载具座位进入存档', () => {
  const 玩家 = 从存档创建玩家('载具甲', '测试', 初始玩家存档());
  玩家.vehicleId = 'car-1';
  玩家.vehicleSeat = 'passenger';
  assert.deepEqual(导出玩家存档(玩家).载具座位, { 载具id: 'car-1', 座位: 'passenger' });
  玩家.vehicleId = null;
  assert.equal(导出玩家存档(玩家).载具座位, undefined);
});

test('设置存档_音频字幕键位画质声音都能往返', () => {
  const 玩家 = 从存档创建玩家('设置甲', '测试', 初始玩家存档());
  玩家.设置 = 规范化玩家设置({
    音频: { ambient: 0.6, events: 1, vehicles: 0.2, people: 0.4, music: 0.8 },
    字幕: { 时机: '全部', 大小: '大', 背景: '实心', 说话人名: true },
    键位: { 交互: ['KeyE'], 前进: ['KeyW', 'KeyZ'] },
    鼠标: { 鼠标灵敏度: 1.5, 反转Y: true, 指针锁: false },
    触屏: { 摇杆左手: true, 分屏控制: false },
    画质: { 档位: 'high', 帧率: 60, 开关: { 阴影: true, 反射: false, 环境光遮蔽: true, 泛光: false } },
    声音: false
  })!;
  const 存档 = 导出玩家存档(玩家);
  assert.deepEqual(存档.设置, 玩家.设置);
  const 重建 = 从存档创建玩家('设置甲', '测试', 存档);
  assert.deepEqual(重建.设置, 玩家.设置);
});

test('设置存档_非法值被丢弃而不是进入存档', () => {
  const 设置 = 规范化玩家设置({
    音频: { ambient: 5, events: -2, vehicles: 'loud', people: 0.3, music: 0.4 },
    字幕: { 时机: '有时候', 大小: '巨大', 背景: '彩虹', 说话人名: 'yes' },
    键位: { __proto__: ['KeyP'], 构造: ['KeyC'], 交互: ['KeyE', 7, ''] },
    鼠标: { 鼠标灵敏度: 1e9, 反转Y: 'maybe', 坏值: { nested: true } },
    触屏: { 摇杆左手: true },
    画质: { 档位: 'nightmare', 帧率: 9999, 开关: { shadows: 1, reflections: true, ao: false, bloom: true } },
    声音: 'off'
  })!;
  assert.deepEqual(设置.音频, { ambient: 1, events: 0, people: 0.3, music: 0.4 });
  assert.deepEqual(设置.字幕, undefined);
  assert.deepEqual(设置.键位, { 构造: ['KeyC'], 交互: ['KeyE'] });
  assert.deepEqual(设置.鼠标, { 鼠标灵敏度: 1e6 });
  assert.equal(设置.触屏?.摇杆左手, true);
  assert.deepEqual(设置.画质, { 帧率: 240, 开关: { 反射: true, 环境光遮蔽: false, 泛光: true } });
  assert.equal(设置.声音, undefined);
});

test('快照投影_位置朝向与设置随玩家状态进入快照字段', () => {
  const 玩家 = 从存档创建玩家('快照甲', '测试', 初始玩家存档());
  玩家.position = { x: -1858.3, y: 0, z: -2986.6 };
  玩家.heading = 1.234;
  玩家.设置 = 规范化玩家设置({ 音频: { ambient: 0.6 }, 画质: { 档位: 'high' }, 声音: false })!;
  const 字段 = 导出玩家快照字段(玩家);
  assert.deepEqual(字段.位置, { x: -1858.3, y: 0, z: -2986.6 });
  assert.equal(字段.朝向, 1.234);
  assert.deepEqual(字段.设置, 玩家.设置);
  assert.equal(字段.生命, 100);
  assert.equal(字段.现金, 500);
  assert.deepEqual(字段.物品栏.槽, []);
  assert.equal(字段.室内, null);
});

test('设置存档_空对象与超大载荷返回未定义', () => {
  assert.equal(规范化玩家设置({}), undefined);
  assert.equal(规范化玩家设置(null), undefined);
  assert.equal(规范化玩家设置([]), undefined);
  const 大键位: Record<string, string[]> = {};
  for (let i = 0; i < 200; i++) 大键位[`动作${i}`] = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyF'];
  assert.equal(规范化玩家设置({ 键位: 大键位 }), undefined);
});
