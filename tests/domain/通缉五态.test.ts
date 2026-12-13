import test from 'node:test';
import assert from 'node:assert/strict';
import { 通缉领域 } from '../../shared/domain/通缉领域.js';
import type { 玩家状态 } from '../../shared/domain/玩家状态.js';

function 建领域(星级: number): 通缉领域 {
  return new 通缉领域({ wantedLevel: 星级 } as unknown as 玩家状态);
}

test('通缉领域_星态是显式字段而不是UI猜测', () => {
  const 领域 = 建领域(1);
  领域.state = 'responding';
  assert.equal(领域.星态(), '警告');
  领域.state = 'searching';
  assert.equal(领域.星态(), '空心');
  领域.识别.描述.外貌 = 60;
  assert.equal(领域.星态(), '灰');
  领域.state = 'active';
  assert.equal(领域.星态(), '亮');
});

test('通缉领域_星态边界按星级夹住', () => {
  const 领域 = 建领域(0);
  领域.state = 'active';
  assert.equal(领域.星态(), '全灭');
  领域.state = 'searching';
  领域.识别.描述.监控 = 1;
  assert.equal(领域.星态(), '全灭');
  领域.state = 'responding';
  assert.equal(领域.星态(), '全灭');
});

test('通缉领域_警告只给一星响应态_多星响应是亮星', () => {
  const 领域 = 建领域(1);
  领域.state = 'responding';
  assert.equal(领域.星态(), '警告');
  const 多星 = 建领域(3);
  多星.state = 'responding';
  assert.equal(多星.星态(), '亮');
});
