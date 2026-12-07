import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档, type 玩家状态 } from '../../shared/domain/玩家状态.js';
import { 口袋现金上限 } from '../../shared/domain/经济领域.js';
import { 商店表 } from '../../shared/domain/商店实体.js';

function 建房(参数: { 现金?: number; 银行?: number } = {}): { 房间: 世界房间; 玩家: 玩家状态 } {
  const 房间 = new 世界房间('现金分层房', () => 1_700_000_000_000);
  const 玩家 = 房间.加入('a', '甲', { ...初始玩家存档(), cash: 参数.现金 ?? 0, bank: 参数.银行 ?? 0 });
  玩家.position = { x: 0, y: 0, z: 0 };
  return { 房间, 玩家 };
}

function 总额(玩家: 玩家状态): number {
  return 玩家.cash + 玩家.bank;
}

test('分层房间_任务奖励超过口袋上限自动进入BuckMe', () => {
  const { 房间, 玩家 } = 建房({ 现金: 500 });
  assert.equal(房间.动作('a', 'mission:accept', 'welcome-vice-city'), true);
  玩家.position = { x: -1858.3, y: 0, z: -2986.6 };
  assert.equal(房间.动作('a', 'mission:complete'), true);
  玩家.position = { x: -1853, y: 0, z: -2991 };
  assert.equal(房间.动作('a', 'mission:complete'), true);
  assert.equal(总额(玩家), 1250);
  assert.equal(玩家.cash, 口袋现金上限);
  assert.equal(玩家.bank, 1250 - 口袋现金上限);
  const 快照 = 房间.快照('a').self!;
  assert.equal(快照.cash, 玩家.cash);
  assert.equal(快照.bank, 玩家.bank);
});

test('分层房间_购买先扣口袋再扣BuckMe且总额准确', () => {
  const { 房间, 玩家 } = 建房({ 现金: 100, 银行: 5000 });
  assert.equal(房间.动作('a', 'store:buy', 'pistol'), true);
  assert.equal(玩家.cash, 0);
  assert.equal(玩家.bank, 4600);
  assert.equal(总额(玩家), 4600);
});

test('分层房间_卖出回款先进口袋且超出口袋进BuckMe', () => {
  const { 房间, 玩家 } = 建房({ 现金: 900, 银行: 0 });
  assert.equal(房间.动作('a', 'store:buy', 'pistol'), true);
  assert.equal(玩家.cash, 400);
  assert.equal(房间.动作('a', 'store:sell', 'pistol'), true);
  assert.equal(玩家.cash, 650);
  assert.equal(玩家.bank, 0);
  玩家.cash = 990;
  assert.equal(房间.动作('a', 'store:buy', 'pistol'), true);
  assert.equal(房间.动作('a', 'store:sell', 'pistol'), true);
  assert.equal(玩家.cash, 740);
  assert.equal(玩家.bank, 0);
});

test('分层房间_存款只接受口袋现金并进入BuckMe', () => {
  const { 房间, 玩家 } = 建房({ 现金: 900 });
  玩家.position = { x: 商店表['BianLiDian'].x, y: 0, z: 商店表['BianLiDian'].z };
  assert.equal(房间.动作('a', 'bank:deposit', 500), true);
  assert.equal(玩家.cash, 400);
  assert.equal(玩家.bank, 500);
  assert.equal(房间.动作('a', 'bank:deposit', 500), false, '不能存出口袋里的钱');
  assert.equal(玩家.cash, 400);
});

test('分层房间_取款不得让口袋超过999', () => {
  const { 房间, 玩家 } = 建房({ 现金: 400, 银行: 5000 });
  玩家.position = { x: 商店表['BianLiDian'].x, y: 0, z: 商店表['BianLiDian'].z };
  assert.equal(房间.动作('a', 'bank:withdraw', 599), true);
  assert.equal(玩家.cash, 999);
  assert.equal(玩家.bank, 5000 - 599);
  assert.equal(房间.动作('a', 'bank:withdraw', 1), false, '口袋已满不能再取');
  assert.equal(玩家.cash, 999);
});

test('分层房间_六星死亡按比例掉落口袋且不动BuckMe', () => {
  const { 房间, 玩家 } = 建房({ 现金: 760, 银行: 4000 });
  玩家.wantedLevel = 6;
  玩家.wantedHeat = 100;
  玩家.health = 4;
  (房间 as unknown as { 死亡(id: string, 原因: 'player' | 'police'): void }).死亡('a', 'player');
  assert.equal(玩家.cash, 684);
  assert.equal(玩家.bank, 4000);
  const 罚 = 房间.取出事件('a').find(项 => 项.type === 'police:fine');
  assert.equal(罚?.payload?.现金, 76);
});

test('分层房间_逮捕只清口袋现金不影响BuckMe', () => {
  const { 房间, 玩家 } = 建房({ 现金: 800, 银行: 3500 });
  玩家.wantedLevel = 2;
  assert.equal((房间 as unknown as { 逮捕玩家(玩家: 玩家状态): boolean }).逮捕玩家(玩家), true);
  assert.equal(玩家.cash, 0);
  assert.equal(玩家.bank, 3500);
  assert.equal(房间.快照('a').self?.bank, 3500);
});

test('分层房间_快照带通缉识别并从犯罪事件写入', () => {
  const { 房间, 玩家 } = 建房({ 现金: 500 });
  玩家.weapons = { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 12, reserve: 12 } };
  玩家.weapon = 'pistol';
  assert.equal(房间.动作('a', 'fire', false), true);
  const 识别 = 房间.快照('a').self?.通缉识别;
  assert.ok(识别);
  assert.ok(识别!.武器 > 0);
  assert.ok(识别!.外貌 > 0);
});
