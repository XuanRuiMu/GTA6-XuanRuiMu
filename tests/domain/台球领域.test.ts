import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  台球桌参数,
  台球袋口表,
  建台球局面,
  放置白球,
  可击球,
  击球,
  推进台球,
  台球快照,
  台球结束,
  计算定组,
  判定八号,
  type 台球局面,
  type 台球球
} from '../../shared/domain/台球领域.js';

const 半径 = 台球桌参数.球半径;
const 半长 = 台球桌参数.长 / 2;
const 半宽 = 台球桌参数.宽 / 2;

function 造球(号: number, x: number, z: number): 台球球 {
  return { 号, x, z, vx: 0, vz: 0, 已落袋: false };
}

function 造局面(球: 台球球[], 覆盖: Partial<台球局面> = {}): 台球局面 {
  const 局面 = 建台球局面('练习', '', 0);
  局面.球 = 球;
  局面.自由球 = false;
  局面.开球 = false;
  局面.击球序号 = 1;
  return { ...局面, ...覆盖 };
}

function 固定抽样(): number {
  return 0.5;
}

const 直球目标 = { x: 1.1, z: 0.5 };
const 直球白球 = { x: 0.7085, z: 0.189 };
const 直球角度 = Math.atan2(直球目标.z - 直球白球.z, 直球目标.x - 直球白球.x);

function 直球局面(目标号: number, 覆盖: Partial<台球局面> = {}): 台球局面 {
  return 造局面([造球(0, 直球白球.x, 直球白球.z), 造球(目标号, 直球目标.x, 直球目标.z)], 覆盖);
}

test('台球_摆球十六颗且八号在第三排中心', () => {
  const 局面 = 建台球局面('练习', '', 0);
  assert.equal(局面.球.length, 16);
  assert.equal(局面.球[0].号, 0);
  assert.equal(局面.球[0].x, -0.635);
  const 八号 = 局面.球.find(球 => 球.号 === 8);
  assert.ok(八号);
  assert.ok(Math.abs(八号.x - (0.635 + 2 * 0.04949)) < 0.002);
  assert.ok(Math.abs(八号.z) < 1e-9);
  const 底排 = 局面.球.filter(球 => 球.x > 0.82 && 球.x < 0.85).sort((甲, 乙) => 甲.z - 乙.z);
  assert.equal(底排.length, 5);
  assert.equal(底排[0].号, 13);
  assert.equal(底排[4].号, 7);
  assert.equal(new Set(局面.球.map(球 => 球.号)).size, 16);
});

test('台球_开球白球限制在厨房内且不能压球', () => {
  const 局面 = 建台球局面('练习', '', 0);
  assert.equal(局面.自由球, true);
  assert.equal(放置白球(局面, 0, 0), false);
  assert.equal(放置白球(局面, -0.8, 0.2), true);
  assert.equal(局面.自由球, false);
  const 局二 = 造局面([造球(0, -0.8, 0), 造球(1, 0, 0)], { 自由球: true });
  assert.equal(放置白球(局二, 0, 0), false);
  assert.equal(放置白球(局二, -1.0, -0.4), true);
});

test('台球_正对袋口击球落袋并定组', () => {
  const 局面 = 直球局面(1);
  const 结果 = 击球(局面, 直球角度, 0.5, 1000);
  assert.ok(结果);
  assert.ok(结果.落袋.some(项 => 项.号 === 1 && 项.袋 === '右下'));
  assert.equal(结果.停球.some(球 => 球.号 === 1), false);
  assert.equal(局面.我方花色, '全色');
  assert.equal(局面.对手花色, '花色');
  assert.equal(结果.下一手, '我');
  assert.equal(结果.换手, false);
});

test('台球_库边反弹后白球留在台内', () => {
  const 局面 = 造局面([造球(0, 0, 0)]);
  const 结果 = 击球(局面, 0, 0.3, 1000);
  assert.ok(结果);
  assert.ok(结果.白球碰库次数 >= 1);
  const 白球 = 局面.球[0];
  assert.ok(白球.x >= -半长 + 半径 - 1e-6 && 白球.x <= 半长 - 半径 + 1e-6);
  assert.ok(白球.z >= -半宽 + 半径 - 1e-6 && 白球.z <= 半宽 - 半径 + 1e-6);
});

test('台球_等质量正碰后首碰为目标球', () => {
  const 局面 = 造局面([造球(0, -0.1, 0), 造球(1, 0, 0)]);
  const 结果 = 击球(局面, 0, 0.02, 1000);
  assert.ok(结果);
  assert.equal(结果.首碰, 1);
  assert.ok(局面.球[1].x > 0.05);
  assert.ok(局面.球[0].x < 局面.球[1].x);
});

test('台球_同一局面同一输入两次模拟逐位一致', () => {
  const 甲 = 直球局面(1);
  const 乙 = 直球局面(1);
  const 结果甲 = 击球(甲, 直球角度, 0.5, 1000);
  const 结果乙 = 击球(乙, 直球角度, 0.5, 1000);
  assert.ok(结果甲);
  assert.ok(结果乙);
  assert.deepEqual(结果甲, 结果乙);
  assert.deepEqual(甲.球, 乙.球);
});

test('台球_白球落袋判违例并给对手自由球', () => {
  const 局面 = 造局面([造球(0, 1.15, 0.48)], { 击球序号: 2 });
  const 角度 = Math.atan2(0.635 - 0.48, 1.27 - 1.15);
  const 结果 = 击球(局面, 角度, 0.5, 1000);
  assert.ok(结果);
  assert.equal(结果.白球落袋, true);
  assert.ok(结果.违例.includes('白球落袋'));
  assert.equal(局面.当前手, '对手');
  assert.equal(局面.自由球, true);
  assert.equal(局面.球[0].已落袋, false);
  assert.equal(局面.球[0].x, -0.635);
  assert.equal(局面.球[0].z, 0);
});

test('台球_未碰任何球判空杆违例', () => {
  const 局面 = 造局面([造球(0, 0, 0)]);
  const 结果 = 击球(局面, 0.5, 0.4, 1000);
  assert.ok(结果);
  assert.equal(结果.首碰, null);
  assert.ok(结果.违例.includes('空杆'));
  assert.equal(局面.当前手, '对手');
  assert.equal(局面.自由球, true);
});

test('台球_先碰对方球判违例', () => {
  const 局面 = 造局面([造球(0, -0.8, 0), 造球(9, 0.4, 0), 造球(1, -0.8, -0.5)], { 我方花色: '全色', 对手花色: '花色' });
  const 结果 = 击球(局面, 0, 0.4, 1000);
  assert.ok(结果);
  assert.equal(结果.首碰, 9);
  assert.ok(结果.违例.includes('先碰对方球'));
  assert.equal(局面.自由球, true);
});

test('台球_未清台先碰八号判违例', () => {
  const 局面 = 造局面([造球(0, -0.8, 0), 造球(8, 0.4, 0), 造球(1, -0.8, -0.5)], { 我方花色: '全色', 对手花色: '花色' });
  const 结果 = 击球(局面, 0, 0.4, 1000);
  assert.ok(结果);
  assert.equal(结果.首碰, 8);
  assert.ok(结果.违例.includes('先碰8号'));
});

test('台球_打进对方球只换手不给自由球', () => {
  const 局面 = 造局面([造球(0, 0.504, -0.045), 造球(1, 0.9, -0.35), 造球(9, 1.177, -0.5635)], { 我方花色: '全色', 对手花色: '花色' });
  const 角度 = Math.atan2(-0.35 + 0.045, 0.9 - 0.504);
  const 结果 = 击球(局面, 角度, 0.5, 1000);
  assert.ok(结果);
  assert.equal(结果.首碰, 1);
  assert.ok(结果.落袋.some(项 => 项.号 === 9));
  assert.equal(结果.打进对方球, true);
  assert.equal(结果.换手, true);
  assert.equal(结果.自由球, false);
  assert.equal(局面.当前手, '对手');
});

test('台球_合法进球后仍是我方回合', () => {
  const 局面 = 直球局面(1, { 我方花色: '全色', 对手花色: '花色' });
  const 结果 = 击球(局面, 直球角度, 0.5, 1000);
  assert.ok(结果);
  assert.equal(结果.下一手, '我');
  assert.equal(结果.换手, false);
});

test('台球_首次合法落袋决定花色', () => {
  const 局面 = 直球局面(9);
  const 结果 = 击球(局面, 直球角度, 0.5, 1000);
  assert.ok(结果);
  assert.equal(局面.我方花色, '花色');
  assert.equal(局面.对手花色, '全色');
});

test('台球_同杆落袋两组保持开放', () => {
  assert.equal(计算定组([1]), '全色');
  assert.equal(计算定组([9]), '花色');
  assert.equal(计算定组([1, 9]), '开放');
  assert.equal(计算定组([8]), '开放');
  assert.equal(计算定组([]), '开放');
});

test('台球_未清台打进八号判负', () => {
  const 局面 = 造局面([造球(0, 直球白球.x, 直球白球.z), 造球(8, 直球目标.x, 直球目标.z), 造球(1, -0.8, -0.5)], { 我方花色: '全色', 对手花色: '花色' });
  const 结果 = 击球(局面, 直球角度, 0.5, 1000);
  assert.ok(结果);
  assert.ok(结果.落袋.some(项 => 项.号 === 8));
  assert.equal(结果.胜负, '我方负');
  assert.equal(局面.结束, '我方负');
});

test('台球_清台后进八号判胜', () => {
  const 局面 = 造局面([造球(0, 直球白球.x, 直球白球.z), 造球(8, 直球目标.x, 直球目标.z)], { 我方花色: '全色', 对手花色: '花色' });
  const 结果 = 击球(局面, 直球角度, 0.5, 1000);
  assert.ok(结果);
  assert.equal(结果.胜负, '我方胜');
  assert.equal(局面.结束, '我方胜');
});

test('台球_八号与白球同杆判负', () => {
  assert.equal(判定八号(false, true, false, true), '我方负');
  assert.equal(判定八号(true, false, false, true), '我方负');
  assert.equal(判定八号(false, true, false, false), '我方胜');
  assert.equal(判定八号(false, false, true, false), '我方胜');
  assert.equal(判定八号(false, false, false, false), '我方负');
});

test('台球_开球杆八号落袋判胜', () => {
  const 局面 = 造局面([造球(0, 直球白球.x, 直球白球.z), 造球(8, 直球目标.x, 直球目标.z)], { 开球: true, 击球序号: 0, 自由球: false });
  const 结果 = 击球(局面, 直球角度, 0.5, 1000);
  assert.ok(结果);
  assert.equal(结果.胜负, '我方胜');
  assert.equal(局面.结束, '我方胜');
});

test('台球_连续三次犯规判负', () => {
  const 局面 = 造局面([造球(0, 0, 0)], { 我方连续犯规: 2 });
  const 结果 = 击球(局面, 0.5, 0.4, 1000);
  assert.ok(结果);
  assert.ok(结果.违例.includes('空杆'));
  assert.equal(结果.胜负, '我方负');
  assert.equal(局面.结束, '我方负');
});

test('台球_未到可击球时间拒绝击球', () => {
  const 局面 = 直球局面(1);
  const 第一 = 击球(局面, 直球角度, 0.5, 1000);
  assert.ok(第一);
  assert.equal(可击球(局面, 1500), false);
  assert.equal(击球(局面, 直球角度, 0.5, 1500), null);
  assert.equal(可击球(局面, 2300), true);
});

test('台球_我方超时记违例并换手', () => {
  const 局面 = 造局面([造球(0, 0, 0)], { 下次可击球毫秒: 1000 });
  const 事件 = 推进台球(局面, 32002, 固定抽样);
  assert.ok(事件);
  assert.equal(事件.类型, '我方超时');
  assert.equal(局面.当前手, '对手');
  assert.equal(局面.自由球, true);
  assert.equal(局面.我方犯规, 1);
});

test('台球_对手回合自动击球且首碰自己的球', () => {
  const 局面 = 造局面([造球(0, -1.0, 0), 造球(9, 0.4, 0), 造球(1, 0.4, -0.4)], { 我方花色: '全色', 对手花色: '花色', 当前手: '对手', 下次可击球毫秒: 0 });
  const 事件 = 推进台球(局面, 1000, 固定抽样);
  assert.ok(事件);
  assert.equal(事件.类型, '电脑击球');
  if (事件.类型 === '电脑击球') {
    assert.equal(事件.结果.首碰, 9);
    assert.ok(事件.结果.击球序号 >= 1);
  }
});

test('台球_结束后不再接受击球或推进', () => {
  const 局面 = 造局面([造球(0, 直球白球.x, 直球白球.z), 造球(8, 直球目标.x, 直球目标.z)], { 我方花色: '全色', 对手花色: '花色' });
  const 结果 = 击球(局面, 直球角度, 0.5, 1000);
  assert.ok(结果);
  assert.equal(局面.结束, '我方胜');
  assert.equal(击球(局面, 0, 0.5, 3000), null);
  assert.equal(推进台球(局面, 3000, 固定抽样), null);
  assert.equal(台球快照(局面, 3000).胜负, '我方胜');
  assert.equal(台球结束(局面), '我方胜');
});

test('台球_满力开球不挂起且所有球留在台内', () => {
  const 局面 = 建台球局面('练习', '', 0);
  assert.equal(放置白球(局面, -0.8, 0), true);
  const 开始 = Date.now();
  const 结果 = 击球(局面, 0, 1, 1000);
  const 耗时 = Date.now() - 开始;
  assert.ok(结果);
  assert.ok(耗时 < 500);
  for (const 球 of 局面.球) {
    if (球.已落袋) continue;
    assert.ok(Number.isFinite(球.x));
    assert.ok(Number.isFinite(球.z));
    assert.ok(球.x >= -半长 + 半径 - 0.01 && 球.x <= 半长 - 半径 + 0.01);
    assert.ok(球.z >= -半宽 + 半径 - 0.01 && 球.z <= 半宽 - 半径 + 0.01);
  }
});

test('台球_浅角度角袋仍能进球', () => {
  const 局面 = 造局面([造球(0, 0.16, 0.08), 造球(1, 0.9, 0.45)], { 我方花色: '开放' });
  const 角度 = Math.atan2(0.45 - 0.08, 0.9 - 0.16);
  const 结果 = 击球(局面, 角度, 0.6, 1000);
  assert.ok(结果);
  assert.ok(结果.落袋.some(项 => 项.号 === 1 && 项.袋 === '右下'));
});

test('台球_沿库边滚入中袋判白球落袋', () => {
  const 局面 = 造局面([造球(0, -0.5, 0.606)]);
  const 结果 = 击球(局面, 0, 0.2, 1000);
  assert.ok(结果);
  assert.equal(结果.白球落袋, true);
  assert.ok(结果.落袋.some(项 => 项.号 === 0 && 项.袋 === '下中'));
});

test('台球_袋口外的静止球不进袋', () => {
  const 局面 = 造局面([造球(0, -0.8, 0), 造球(1, 1.19, 0.6)]);
  const 快照 = 台球快照(局面, 1000);
  assert.ok(快照.球.some(球 => 球.号 === 1 && Math.abs(球.x - 1.19) < 0.001));
  const 结果 = 击球(局面, -Math.PI / 2, 0.3, 1000);
  assert.ok(结果);
  assert.equal(结果.落袋.some(项 => 项.号 === 1), false);
});

test('台球_自由球放置后恢复可击球', () => {
  const 局面 = 造局面([造球(0, -0.635, 0)], { 自由球: true, 下次可击球毫秒: 1000 });
  assert.equal(可击球(局面, 2000), false);
  assert.equal(放置白球(局面, 0, 0), true);
  assert.equal(可击球(局面, 2300), true);
  assert.equal(台球快照(局面, 2300).可击球, true);
});

test('台球_连续进球保持回合并累计进球', () => {
  const 局面 = 直球局面(1, { 我方花色: '全色', 对手花色: '花色' });
  const 第一 = 击球(局面, 直球角度, 0.5, 1000);
  assert.ok(第一);
  assert.equal(第一.下一手, '我');
  assert.equal(局面.我方进球, 1);
  局面.球 = [造球(0, 直球白球.x, 直球白球.z), 造球(2, 直球目标.x, 直球目标.z)];
  const 第二 = 击球(局面, 直球角度, 0.5, 3000);
  assert.ok(第二);
  assert.equal(第二.下一手, '我');
  assert.equal(局面.我方进球, 2);
});

test('台球_合法进球清零连续犯规', () => {
  const 局面 = 直球局面(1, { 我方花色: '全色', 对手花色: '花色', 我方连续犯规: 2 });
  const 结果 = 击球(局面, 直球角度, 0.5, 1000);
  assert.ok(结果);
  assert.equal(结果.违例.length, 0);
  assert.equal(局面.我方连续犯规, 0);
});

test('台球_对手连续三次犯规判我方胜', () => {
  const 局面 = 造局面([造球(0, -0.6, 0)], { 我方花色: '全色', 对手花色: '花色', 当前手: '对手', 对手连续犯规: 2, 下次可击球毫秒: 0 });
  const 事件 = 推进台球(局面, 1000, 固定抽样);
  assert.ok(事件);
  assert.equal(事件.类型, '电脑击球');
  if (事件.类型 === '电脑击球') assert.equal(事件.结果.胜负, '我方胜');
  assert.equal(局面.结束, '我方胜');
});

test('台球_对手清台后打八号并判我方负', () => {
  const 局面 = 造局面([造球(0, 直球白球.x, 直球白球.z), 造球(8, 直球目标.x, 直球目标.z)], { 我方花色: '全色', 对手花色: '花色', 当前手: '对手', 下次可击球毫秒: 0 });
  const 事件 = 推进台球(局面, 1000, 固定抽样);
  assert.ok(事件);
  assert.equal(事件.类型, '电脑击球');
  if (事件.类型 === '电脑击球') assert.equal(事件.结果.首碰, 8);
  assert.equal(局面.结束, '我方负');
});

test('台球_对赌局面快照给对手编号与开球状态', () => {
  const 局面 = 建台球局面('对赌', '台球-对赌-1', 500);
  const 快照 = 台球快照(局面, 1000);
  assert.equal(快照.球.length, 16);
  assert.equal(快照.当前手, '我');
  assert.equal(快照.自由球, true);
  assert.equal(快照.可击球, false);
  assert.equal(快照.对手编号, '台球-对赌-1');
  assert.equal(快照.开球, true);
  assert.equal(放置白球(局面, -0.8, 0), true);
  assert.equal(台球快照(局面, 1000).可击球, true);
});

test('台球_袋口表六个袋口位置正确', () => {
  assert.equal(台球袋口表.length, 6);
  assert.ok(台球袋口表.some(袋 => 袋.名称 === '上中' && 袋.x === 0 && 袋.z === -0.635));
  assert.ok(台球袋口表.some(袋 => 袋.名称 === '右下' && 袋.x === 1.27 && 袋.z === 0.635));
});
