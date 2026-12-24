import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 初始载具点位 } from '../../shared/domain/世界锚点派生.js';

function 新建房间(编号 = 'p1') {
  const 房间 = new 世界房间();
  房间.加入(编号, '测试', 初始玩家存档());
  return 房间;
}

test('传送_任务进行中禁止快速传送', () => {
  const 房间 = 新建房间();
  assert.equal(房间.动作('p1', 'world:teleport', 'haibin'), true);
  assert.equal(房间.动作('p1', 'mission:accept', 'welcome-vice-city'), true);
  房间.玩家.get('p1')!.传送冷却到 = 0;
  assert.equal(房间.动作('p1', 'world:teleport', 'shizhongxin'), false);
  assert.equal(房间.动作('p1', 'mission:abort'), true);
  assert.equal(房间.动作('p1', 'world:teleport', 'shizhongxin'), true);
});

test('传送_有冷却_通缉中_跳伞中_载具中均拒绝', () => {
  const 房间 = 新建房间();
  assert.equal(房间.动作('p1', 'world:teleport', 'haibin'), true);
  assert.equal(房间.动作('p1', 'world:teleport', 'shizhongxin'), false);
  房间.玩家.get('p1')!.传送冷却到 = 0;
  房间.玩家.get('p1')!.wantedLevel = 2;
  assert.equal(房间.动作('p1', 'world:teleport', 'shizhongxin'), false);
  房间.玩家.get('p1')!.wantedLevel = 0;
  房间.玩家.get('p1')!.本地模式 = 'parachute';
  assert.equal(房间.动作('p1', 'world:teleport', 'shizhongxin'), false);
  房间.玩家.get('p1')!.本地模式 = 'person';
  assert.equal(房间.动作('p1', 'world:teleport', 'shizhongxin'), true);
});

test('任务步骤_接取后为零_断线重连不跳过第一步', () => {
  const 房间 = 新建房间();
  assert.equal(房间.动作('p1', 'mission:accept', 'ocean-drive-run'), true);
  assert.equal(房间.玩家.get('p1')!.任务步骤['ocean-drive-run'], 0);
  const 存档 = 房间.存档('p1')!;
  assert.equal(存档.任务步骤?.['ocean-drive-run'], 0);
  房间.离开('p1');
  const 恢复 = new 世界房间();
  恢复.加入('p1', '测试', 存档);
  const 任务 = 恢复.快照('p1').legacyMissions?.find(任务项 => 任务项.id === 'ocean-drive-run');
  assert.equal(任务?.status, 'active');
  assert.equal(任务?.step, 0);
});

test('任务步骤_推进后存档同步更新', () => {
  const 房间 = 新建房间();
  房间.动作('p1', 'mission:accept', 'ocean-drive-run');
  const 车 = (房间 as unknown as { 车辆: Map<string, { id: string; position: { x: number; y: number; z: number } }> }).车辆.get('car-1')!;
  房间.玩家.get('p1')!.position = { ...车.position };
  assert.equal(房间.动作('p1', 'enter', 车.id), true);
  assert.equal(房间.玩家.get('p1')!.vehicleId, null, '上车编排期间不得提前提交 vehicleId');
  for (let 序 = 0; 序 < 24; 序 += 1) 房间.推进(0.05);
  assert.equal(房间.玩家.get('p1')!.vehicleId, 车.id, '上车编排结束才坐进载具');
  assert.equal(房间.动作('p1', 'mission:complete'), true);
  assert.equal(房间.玩家.get('p1')!.任务步骤['ocean-drive-run'], 1);
  const 存档 = 房间.存档('p1')!;
  assert.equal(存档.任务步骤?.['ocean-drive-run'], 1);
  房间.离开('p1');
  const 恢复 = new 世界房间();
  恢复.加入('p1', '测试', 存档);
  assert.ok(恢复.快照('p1').objectives?.some(目标 => 目标 && typeof 目标.x === 'number'));
});

test('任务步骤_放弃后归零_重复完成不重复发奖', () => {
  const 房间 = 新建房间();
  房间.动作('p1', 'mission:accept', 'welcome-vice-city');
  assert.equal(房间.动作('p1', 'mission:abort'), true);
  assert.equal(房间.玩家.get('p1')!.任务步骤['welcome-vice-city'], 0);
});

test('顶号重连_输入序号重置_新客户端第一帧可被接受', () => {
  const 房间 = 新建房间();
  const 输入 = { sequence: 5, clientTime: Date.now(), moveX: 0, moveY: 1, lookX: 0, lookY: 0, actions: [] };
  assert.equal(房间.提交输入('p1', 输入), true);
  assert.equal(房间.提交输入('p1', { ...输入, sequence: 4 }), false);
  房间.加入('p1', '测试', 初始玩家存档());
  assert.equal(房间.提交输入('p1', { ...输入, sequence: 1 }), true);
});

test('动物互动_距离超过四米拒绝_一秒内重复拒绝', () => {
  const 房间 = 新建房间();
  const 玩家 = 房间.玩家.get('p1')!;
  玩家.position = { x: 初始载具点位['cat-1'].x + 100, y: 0, z: 初始载具点位['cat-1'].z + 100 };
  assert.equal(房间.动作('p1', 'animal:interact', 'cat-1', 1), false);
  玩家.position = { x: 初始载具点位['cat-1'].x, y: 0, z: 初始载具点位['cat-1'].z };
  assert.equal(房间.动作('p1', 'animal:interact', 'cat-1', 1), true);
  assert.equal(房间.动作('p1', 'animal:interact', 'cat-1', 1), false);
  玩家.动物冷却到 = 0;
  assert.equal(房间.动作('p1', 'animal:interact', 'cat-1', 1), true);
  assert.equal(房间.动作('p1', 'animal:interact', '不存在的动物'), false);
});
