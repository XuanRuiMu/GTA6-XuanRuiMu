import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CatState, type 猫状态 } from '../../shared/domain/猫领域.js';
import { 动物领域 } from '../../shared/domain/动物领域.js';

test('猫_两次表扬后_坐下并允许抚摸', () => {
  const cat = new CatState();
  cat.玩家靠近('focus');
  assert.equal(cat.当前, 'curious');
  cat.表扬(); assert.equal(cat.可抚摸, false);
  cat.表扬(); assert.equal(cat.当前, 'sit'); assert.equal(cat.可抚摸, true);
  cat.抚摸(); assert.equal(cat.当前, 'petted');
});

test('猫_枪声和车辆碰撞_进入逃跑并取消抚摸', () => {
  for (const trigger of ['听枪声', '车辆碰撞'] as const) {
    const cat = new CatState(); cat.表扬(); cat.表扬(); cat[trigger]();
    assert.equal(cat.当前, 'flee'); assert.equal(cat.可抚摸, false);
  }
});

test('猫_喂食上限为二_状态反馈明确', () => {
  const cat = new CatState();
  assert.equal(cat.喂食(), true); assert.equal(cat.喂食(), true); assert.equal(cat.喂食(), false);
  assert.equal(cat.喂食次数, 2);
});

test('猫_时间推进_从受惊状态恢复闲逛', () => {
  const cat = new CatState(); cat.听枪声(); cat.推进(3);
  assert.equal(cat.当前, 'idle');
});

test('猫_非法状态与空引导目标_不污染状态', () => {
  const cat = new CatState();
  cat.设置幽灵猫('');
  assert.equal(cat.幽灵猫, false);
  cat.设置状态('invalid' as 猫状态);
  assert.equal(cat.当前, 'idle');
});

test('猫_状态快照_只包含可同步字段', () => {
  const cat = new CatState(); cat.表扬(); cat.表扬();
  const snapshot = cat.快照();
  assert.deepEqual(snapshot, { 当前: 'sit', 可抚摸: true, 表扬次数: 2, 喂食次数: 0, 品种: 'tabby', 幽灵猫: false, 引导目标: null });
});

test('动物_多人共享猫_互动奖励与枪声范围正确', () => {
  const animals = new 动物领域();
  animals.创建('cat-1', { x: 0, y: 0, z: 0 });
  animals.创建('cat-2', { x: 200, y: 0, z: 0 });
  assert.equal(animals.互动('cat-1', 'pet').ok, false);
  assert.equal(animals.互动('cat-1', 'praise').ok, true);
  assert.equal(animals.互动('cat-1', 'praise').ok, true);
  assert.equal(animals.互动('cat-1', 'pet').focusReward, 10);
  assert.equal(animals.互动('cat-1', 'feed', false).ok, false);
  assert.deepEqual(animals.枪声({ x: 0, y: 0, z: 0 }), ['cat-1']);
  assert.equal(animals.快照().find(item => item.id === 'cat-2')?.当前, 'idle');
});
