import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档, 导出玩家存档, 从存档创建玩家, 卡路里参数 } from '../../shared/domain/玩家状态.js';
import { 加入物品, 取数量, 已用格, 物品栏参数 } from '../../shared/domain/物品栏.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 校验和 } from '../../shared/domain/存档.js';

function 建房() {
  const 现在 = { 值: 4_000_000 };
  const 房间 = new 世界房间('物品操作房', () => 现在.值, () => 0.5, () => {});
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 5000 });
  return { 房间, 玩家, 现在 };
}

function 放(玩家: { 物品栏: { 槽: Array<{ 物品id: string; 数量: number }>; 修订: number } }, 物品id: string, 数量: number) {
  const 结果 = 加入物品(玩家.物品栏, 物品id, 数量);
  assert.ok(结果.ok, `放入 ${物品id} ×${数量}`);
  if (结果.ok) 玩家.物品栏 = 结果.栏;
}

function 塞满(玩家: { 物品栏: { 槽: Array<{ 物品id: string; 数量: number }>; 修订: number } }) {
  玩家.物品栏 = { 槽: Array.from({ length: 物品栏参数.格子上限 }, (_, 序) => ({ 物品id: `占位${序}`, 数量: 物品栏参数.单格件数上限 })), 修订: 0 };
}

function 掉落们(房间: 世界房间): Array<{ id: string; 物品id: string; 数量: number; x: number; z: number; 到期: number }> {
  const 房间快照 = 房间.快照('p1').room as { 掉落物?: Array<{ id: string; 物品id: string; 数量: number; x: number; z: number; 到期: number }> } | undefined;
  return 房间快照?.掉落物 ?? [];
}

function 空任务存档(): Record<string, unknown> {
  return { 版本: 1, 活动任务: null, 任务: {}, 已错过: [] };
}

test('使用_食物回血与卡路里并扣一件', () => {
  const { 房间, 玩家 } = 建房();
  放(玩家, 'food', 2);
  玩家.health = 40;
  玩家.卡路里 = 卡路里参数.初始;
  assert.equal(房间.动作('p1', 'item:use', 'food', 0), true);
  assert.equal(玩家.health, 65);
  assert.equal(玩家.卡路里, 卡路里参数.初始 + 卡路里参数.食物补给);
  assert.equal(取数量(玩家.物品栏, 'food'), 1);
  const 事件 = 房间.取出事件('p1');
  assert.ok(事件.some(项 => 项.type === 'item:used' && 项.payload?.物品id === 'food'));
  assert.equal(房间.物品拒绝('p1'), null);
});

test('使用_护甲加护甲值且鱼与赃物不可使用', () => {
  const { 房间, 玩家 } = 建房();
  放(玩家, 'armor', 1);
  玩家.armor = 10;
  assert.equal(房间.动作('p1', 'item:use', 'armor', 0), true);
  assert.equal(玩家.armor, 100);
  assert.equal(取数量(玩家.物品栏, 'armor'), 0);
  放(玩家, '银鲹', 1);
  assert.equal(房间.动作('p1', 'item:use', '银鲹', 0), false);
  assert.equal(房间.物品拒绝('p1'), '不可使用');
  assert.equal(取数量(玩家.物品栏, '银鲹'), 1);
  放(玩家, '赃物袋', 1);
  const 赃物槽 = 玩家.物品栏.槽.findIndex(槽 => 槽.物品id === '赃物袋');
  assert.equal(房间.动作('p1', 'item:use', '赃物袋', 赃物槽), false);
  assert.equal(房间.物品拒绝('p1'), '不可使用');
});

test('使用_不在背包与非法槽位被拒且给原因', () => {
  const { 房间, 玩家 } = 建房();
  assert.equal(房间.动作('p1', 'item:use', 'food', 0), false);
  assert.equal(房间.物品拒绝('p1'), '不在背包');
  放(玩家, 'food', 1);
  assert.equal(房间.动作('p1', 'item:use', 'food', 4), false);
  assert.equal(房间.物品拒绝('p1'), '不在背包');
  assert.equal(取数量(玩家.物品栏, 'food'), 1);
});

test('使用_死亡与潜水状态被拒', () => {
  const { 房间, 玩家 } = 建房();
  放(玩家, 'food', 2);
  玩家.alive = false;
  assert.equal(房间.动作('p1', 'item:use', 'food', 0), false);
  玩家.alive = true;
  玩家.本地模式 = 'diving';
  assert.equal(房间.动作('p1', 'item:use', 'food', 0), false);
  assert.equal(房间.物品拒绝('p1'), '状态不允许');
  玩家.本地模式 = 'person';
  assert.equal(房间.动作('p1', 'item:use', 'food', 0), true);
  assert.equal(房间.物品拒绝('p1'), null);
});

test('丢弃_落地记录随快照广播并六十秒消失', () => {
  const { 房间, 玩家, 现在 } = 建房();
  放(玩家, 'food', 3);
  assert.equal(房间.动作('p1', 'item:drop', 'food', 0, undefined, 2), true);
  assert.equal(取数量(玩家.物品栏, 'food'), 1);
  const 落地 = 掉落们(房间);
  assert.equal(落地.length, 1);
  assert.equal(落地[0].物品id, 'food');
  assert.equal(落地[0].数量, 2);
  const 事件 = 房间.取出事件('p1');
  assert.ok(事件.some(项 => 项.type === 'item:dropped' && 项.payload?.id === 落地[0].id));
  现在.值 += 世界房间.掉落持续毫秒 + 1;
  assert.deepEqual(掉落们(房间), []);
});

test('丢弃_数量超出与非法数量被拒', () => {
  const { 房间, 玩家 } = 建房();
  放(玩家, 'food', 2);
  assert.equal(房间.动作('p1', 'item:drop', 'food', 0, undefined, 3), false);
  assert.equal(房间.物品拒绝('p1'), '数量非法');
  assert.equal(房间.动作('p1', 'item:drop', 'food', 0, undefined, 0), false);
  assert.deepEqual(掉落们(房间), []);
  assert.equal(取数量(玩家.物品栏, 'food'), 2);
});

test('丢弃_不在背包槽位被拒且不落地', () => {
  const { 房间, 玩家 } = 建房();
  assert.equal(房间.动作('p1', 'item:drop', 'food', 0, undefined, 1), false);
  assert.equal(房间.物品拒绝('p1'), '不在背包');
  放(玩家, 'food', 1);
  assert.equal(房间.动作('p1', 'item:drop', 'fish', 0, undefined, 1), false);
  assert.equal(房间.物品拒绝('p1'), '不在背包');
  assert.deepEqual(掉落们(房间), []);
});

test('拾取_距离过远被拒_靠近可取回', () => {
  const { 房间, 玩家 } = 建房();
  放(玩家, 'food', 2);
  assert.equal(房间.动作('p1', 'item:drop', 'food', 0, undefined, 2), true);
  const 落地 = 掉落们(房间)[0];
  玩家.position = { x: 落地.x + 40, y: 0, z: 落地.z + 40 };
  assert.equal(房间.动作('p1', 'item:pickup', 落地.id), false);
  assert.equal(房间.物品拒绝('p1'), '距离过远');
  玩家.position = { x: 落地.x + 1, y: 0, z: 落地.z };
  assert.equal(房间.动作('p1', 'item:pickup', 落地.id), true);
  assert.equal(取数量(玩家.物品栏, 'food'), 2);
  assert.deepEqual(掉落们(房间), []);
  assert.ok(房间.取出事件('p1').some(项 => 项.type === 'item:picked' && 项.payload?.id === 落地.id));
});

test('拾取_过期与背包已满被拒', () => {
  const { 房间, 玩家, 现在 } = 建房();
  放(玩家, 'food', 1);
  assert.equal(房间.动作('p1', 'item:drop', 'food', 0, undefined, 1), true);
  const 落地 = 掉落们(房间)[0];
  塞满(玩家);
  assert.equal(房间.动作('p1', 'item:pickup', 落地.id), false);
  assert.equal(房间.物品拒绝('p1'), '背包已满');
  玩家.物品栏 = { 槽: [], 修订: 0 };
  现在.值 += 世界房间.掉落持续毫秒 + 1;
  assert.equal(房间.动作('p1', 'item:pickup', 落地.id), false);
  assert.equal(房间.物品拒绝('p1'), '掉落不存在');
});

test('拆分_同ID拆成两格且层数正确', () => {
  const { 房间, 玩家 } = 建房();
  放(玩家, 'food', 8);
  assert.equal(房间.动作('p1', 'item:split', 'food', 0, undefined, 3), true);
  const 栏 = 房间.快照('p1').self?.物品栏 as { 槽?: Array<[string, number]>; 总件数?: number; 已用格?: number } | undefined;
  assert.deepEqual(栏?.槽, [['food', 5], ['food', 3]]);
  assert.equal(栏?.总件数, 8);
  assert.equal(栏?.已用格, 2);
  assert.equal(已用格(玩家.物品栏), 2);
  assert.ok(房间.取出事件('p1').some(项 => 项.type === 'item:split'));
});

test('拆分_超量与占满六格被拒', () => {
  const { 房间, 玩家 } = 建房();
  放(玩家, 'food', 4);
  assert.equal(房间.动作('p1', 'item:split', 'food', 0, undefined, 4), false);
  assert.equal(房间.物品拒绝('p1'), '数量非法');
  assert.equal(房间.动作('p1', 'item:split', 'food', 0, undefined, 1), true);
  玩家.物品栏 = { 槽: Array.from({ length: 6 }, (_, 序) => ({ 物品id: 序 === 0 ? 'food' : `占位${序}`, 数量: 序 === 0 ? 6 : 1 })), 修订: 0 };
  assert.equal(房间.动作('p1', 'item:split', 'food', 0, undefined, 2), false);
  assert.equal(房间.物品拒绝('p1'), '格数已满');
});

test('合并_同ID两格合一并拒绝无伙伴', () => {
  const { 房间, 玩家 } = 建房();
  放(玩家, 'food', 8);
  assert.equal(房间.动作('p1', 'item:split', 'food', 0, undefined, 3), true);
  assert.equal(房间.动作('p1', 'item:merge', 'food', 1), true);
  const 栏 = 房间.快照('p1').self?.物品栏 as { 槽?: Array<[string, number]> } | undefined;
  assert.deepEqual(栏?.槽, [['food', 8]]);
  assert.equal(房间.动作('p1', 'item:merge', 'food', 0), false);
  assert.equal(房间.物品拒绝('p1'), '无法合并');
});

test('存档_拆分层随导出与重连一致恢复', () => {
  const { 房间, 玩家 } = 建房();
  放(玩家, 'food', 8);
  assert.equal(房间.动作('p1', 'item:split', 'food', 0, undefined, 3), true);
  const 存档 = 导出玩家存档(玩家);
  const 复生 = 从存档创建玩家('p2', '乙', 存档);
  assert.deepEqual(复生.物品栏.槽, [{ 物品id: 'food', 数量: 5 }, { 物品id: 'food', 数量: 3 }]);
  assert.equal(取数量(复生.物品栏, 'food'), 8);
});

test('存档_手动读档带回分层与丢弃后件数', () => {
  const { 房间, 玩家 } = 建房();
  放(玩家, 'food', 8);
  assert.equal(房间.动作('p1', 'item:split', 'food', 0, undefined, 3), true);
  assert.equal(房间.动作('p1', 'item:drop', 'food', 1, undefined, 3), true);
  assert.deepEqual(掉落们(房间).map(项 => 项.数量), [3]);
  const 内容 = {
    位置: { x: 120, y: 0, z: -340 },
    朝向: 0,
    现金: 100,
    武器: { fists: { magazine: 0, reserve: 0 } },
    收藏: [],
    原生任务存档: 空任务存档(),
    背包: [{ 物品: 'food', 数量: 6 }, { 物品: 'food', 数量: 2 }]
  };
  const 结果 = 房间.恢复存档('p1', { 版本: 1, 校验: 校验和(JSON.stringify(内容)), 内容 });
  assert.equal(结果.ok, true);
  if (!结果.ok) return;
  assert.ok(结果.回执.恢复.includes('物品栏'));
  assert.deepEqual(玩家.物品栏.槽, [{ 物品id: 'food', 数量: 6 }, { 物品id: 'food', 数量: 2 }]);
});

test('协议_解析物品消息并拒绝越界字段', () => {
  const 使用 = 解析客户端消息(JSON.stringify({ type: 'item:use', 物品id: 'food', 槽位: 0 }));
  assert.deepEqual(使用, { type: 'item:use', 物品id: 'food', 槽位: 0 });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'item:use', 物品id: 'food', 槽位: 99 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'item:drop', 物品id: 'food', 槽位: 0, 数量: 0 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'item:drop', 物品id: 'food', 槽位: 0, 数量: 73 })), null);
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'item:pickup', 掉落id: 'drop-1' })), { type: 'item:pickup', 掉落id: 'drop-1' });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'item:pickup' })), null);
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'item:merge', 物品id: 'food', 槽位: 1 })), { type: 'item:merge', 物品id: 'food', 槽位: 1 });
});
