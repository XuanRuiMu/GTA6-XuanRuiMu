import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档, type 玩家状态 } from '../../shared/domain/玩家状态.js';
import { 口袋现金上限 } from '../../shared/domain/经济领域.js';
import { 商店表 } from '../../shared/domain/商店实体.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';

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
  const { 房间, 玩家 } = 建房({ 现金: 9500 });
  assert.equal(房间.动作('a', 'mission:accept', 'welcome-vice-city'), true);
  玩家.position = { x: -1858.3, y: 0, z: -2986.6 };
  assert.equal(房间.动作('a', 'mission:complete'), true);
  玩家.position = { x: -1853, y: 0, z: -2991 };
  assert.equal(房间.动作('a', 'mission:complete'), true);
  assert.equal(总额(玩家), 10250);
  assert.equal(玩家.cash, 口袋现金上限);
  assert.equal(玩家.bank, 10250 - 口袋现金上限);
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

test('分层房间_取款不得让口袋超过口袋上限', () => {
  const { 房间, 玩家 } = 建房({ 现金: 400, 银行: 20000 });
  玩家.position = { x: 商店表['BianLiDian'].x, y: 0, z: 商店表['BianLiDian'].z };
  assert.equal(房间.动作('a', 'bank:withdraw', 9599), true);
  assert.equal(玩家.cash, 9999);
  assert.equal(玩家.bank, 20000 - 9599);
  assert.equal(房间.动作('a', 'bank:withdraw', 1), false, '口袋已满不能再取');
  assert.equal(玩家.cash, 9999);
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

test('分层房间_玩法场地费现金不足时回退BuckMe', () => {
  const { 房间, 玩家 } = 建房({ 现金: 0, 银行: 5000 });
  const 场地 = 玩法定义表['台球'].场地.find(项 => 项.id === '台球-对赌-1');
  assert.ok(场地 && 场地.价格 > 0);
  玩家.position = { x: 场地.x, y: 0, z: 场地.z };
  assert.equal(房间.动作('a', 'play:start', `台球|${场地.id}:`), true);
  assert.equal(玩家.cash, 0);
  assert.equal(玩家.bank, 5000 - 场地.价格);
  assert.equal(总额(玩家), 5000 - 场地.价格);
});

test('分层房间_购买筹码只扣口袋现金不动BuckMe', () => {
  const { 房间, 玩家 } = 建房({ 现金: 900, 银行: 5000 });
  玩家.position = { x: 4, y: 0, z: 480 };
  assert.equal(房间.动作('a', 'casino:buy', 100), true);
  assert.equal(玩家.cash, 800);
  assert.equal(玩家.bank, 5000);
  assert.equal(房间.快照('a').self?.casinoChips, 100);
  assert.equal(房间.动作('a', 'casino:buy', 900), false, '不得动用BuckMe买筹码');
  assert.equal(玩家.cash, 800);
});

test('分层房间_转账只动BuckMe不动口袋现金', () => {
  const { 房间, 玩家 } = 建房({ 现金: 500, 银行: 10000 });
  const 收款人 = 房间.加入('b', '乙', { ...初始玩家存档(), cash: 0, bank: 0 });
  const 转账 = (房间 as unknown as { 玩家转账(付款人: 玩家状态, 收款人id: string, 金额: number, 请求id: string): boolean }).玩家转账.bind(房间);
  assert.equal(转账(玩家, 收款人.id, 1000, 'req-1'), true);
  assert.equal(玩家.cash, 500);
  assert.equal(玩家.bank, 8950);
  assert.equal(收款人.cash, 0);
  assert.equal(收款人.bank, 1000);
});

test('分层房间_六星被警察击毙同样按比例掉落且不动BuckMe', () => {
  const { 房间, 玩家 } = 建房({ 现金: 500, 银行: 2000 });
  玩家.wantedLevel = 6;
  玩家.wantedHeat = 100;
  (房间 as unknown as { 死亡(id: string, 原因: 'player' | 'police'): void }).死亡('a', 'police');
  assert.equal(玩家.cash, 450);
  assert.equal(玩家.bank, 2000);
  assert.equal(玩家.wantedLevel, 0);
});
