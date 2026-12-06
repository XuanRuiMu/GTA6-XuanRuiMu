import test from 'node:test';
import assert from 'node:assert/strict';
import { 通缉梯队, 单位总数, 警察单位种类表, 特种警力种类表, 警察可见参数, 逮捕最高星级 } from '../../shared/domain/通缉领域.js';
import { 警力配置 } from '../../shared/domain/战斗领域.js';

test('梯队_一星只派巡逻警且不拔枪不致命', () => {
  const 一星 = 通缉梯队(1);
  assert.equal(一星.单位.步行, 警力配置(1).步行警员);
  assert.equal(一星.单位.巡逻车, 警力配置(1).巡逻车);
  assert.equal(一星.拔枪, false);
  assert.equal(一星.致命, false);
  assert.ok(一星.战术.includes('逮捕'));
  assert.ok(!一星.装备.includes('手枪'));
  for (const 种类 of 特种警力种类表) assert.equal(一星.单位[种类], 0, `一星不应有 ${种类}`);
});

test('梯队_步行与空中拦截数量以警力配置为唯一真源', () => {
  for (let 星 = 0; 星 <= 6; 星++) {
    const 梯队 = 通缉梯队(星);
    const 配置 = 警力配置(星);
    assert.equal(梯队.单位.步行, 配置.步行警员, `${星} 星步行`);
    assert.equal(梯队.单位.巡逻车, 配置.巡逻车, `${星} 星巡逻车`);
    assert.equal(梯队.单位.直升机, 配置.空中单位, `${星} 星空中`);
    assert.equal(梯队.单位.路障, 配置.拦截点, `${星} 星拦截点`);
  }
});

test('梯队_三星起致命并带直升机路障钉刺警犬警船', () => {
  const 三星 = 通缉梯队(3);
  assert.equal(三星.致命, true);
  assert.ok(三星.拔枪);
  assert.ok(三星.单位.直升机 >= 1);
  assert.ok(三星.单位.路障 >= 1);
  assert.ok(三星.单位.钉刺 >= 1);
  assert.ok(三星.单位.警犬 >= 1);
  assert.ok(三星.单位.警船 >= 1);
  assert.ok(三星.装备.includes('卡宾'));
});

test('梯队_四星两架直升机与SWAT垂降', () => {
  const 四星 = 通缉梯队(4);
  assert.equal(四星.单位.直升机, 2);
  assert.ok(四星.单位.SWAT >= 1);
  assert.ok(四星.战术.includes('垂降'));
  assert.ok(四星.战术.includes('路障'));
  assert.ok(四星.战术.includes('钉刺'));
});

test('梯队_五星NOOSE与屋顶狙击', () => {
  const 五星 = 通缉梯队(5);
  assert.ok(五星.单位.NOOSE >= 1);
  assert.ok(五星.单位.狙击手 >= 1);
  assert.ok(五星.战术.includes('屋顶狙击'));
});

test('梯队_六星全州通缉带坦克与军队且热区更宽', () => {
  const 五星 = 通缉梯队(5);
  const 六星 = 通缉梯队(6);
  assert.ok(六星.单位.坦克 >= 1);
  assert.ok(六星.单位.军队 >= 1);
  assert.ok(六星.战术.includes('装甲突击'));
  assert.ok(六星.热区半径米 > 五星.热区半径米);
  assert.ok(六星.退出冷却秒 > 五星.退出冷却秒);
});

test('梯队_单位总数随星级单调递增且一星与四星差距明显', () => {
  const 一星 = 单位总数(通缉梯队(1));
  const 四星 = 单位总数(通缉梯队(4));
  const 六星 = 单位总数(通缉梯队(6));
  assert.ok(四星 >= 一星 * 2);
  assert.ok(六星 > 四星);
  let 上次 = 0;
  for (let 星 = 0; 星 <= 6; 星++) {
    const 本次 = 单位总数(通缉梯队(星));
    assert.ok(本次 >= 上次);
    上次 = 本次;
  }
});

test('梯队_边界值夹紧且非法输入退回零星', () => {
  assert.deepEqual(通缉梯队(-3), 通缉梯队(0));
  assert.deepEqual(通缉梯队(9), 通缉梯队(6));
  assert.deepEqual(通缉梯队(Number.NaN), 通缉梯队(0));
  assert.equal(通缉梯队(0).单位.步行, 0);
  assert.equal(通缉梯队(0).装备.length, 0);
});

test('梯队_单位种类表覆盖全部字段', () => {
  for (let 星 = 0; 星 <= 6; 星++) {
    const 梯队 = 通缉梯队(星);
    for (const 种类 of 警察单位种类表) assert.equal(typeof 梯队.单位[种类], 'number');
    assert.ok(梯队.视距米 >= 0 && 梯队.听觉米 >= 0 && 梯队.射程米 >= 0 && 梯队.搜索秒 > 0);
  }
});

test('梯队_六星不提供走近逮捕的出口', () => {
  assert.equal(逮捕最高星级, 5);
  assert.ok(逮捕最高星级 < 6);
  assert.ok(警察可见参数.上限 > 0 && 警察可见参数.半径米 > 0);
});
