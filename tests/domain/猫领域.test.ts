import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatState } from '../../shared/domain/猫领域.js';

test('猫_偷带猫车辆_触发扑击', () => {
  const cat = new CatState();
  cat.偷带猫车辆();
  assert.equal(cat.当前, 'pounce');
  assert.equal(cat.可抚摸, false);
});

test('猫_幽灵猫_设置引导目标', () => {
  const cat = new CatState();
  cat.设置幽灵猫('宠物公墓');
  assert.equal(cat.幽灵猫, true);
  assert.equal(cat.引导目标, '宠物公墓');
  assert.equal(cat.当前, 'walk');
});
