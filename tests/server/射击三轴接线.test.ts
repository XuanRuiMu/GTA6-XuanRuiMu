import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 武器表, 射击间隔 } from '../../shared/domain/武器定义.js';
import { 射击命中伤害 } from '../../shared/domain/战斗领域.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';

function 建房间(名称: string, 武器: 'pistol' | 'smg', 抽样 = () => 0.5) {
  const 时钟 = { 现在: 1_700_000_000_000 };
  const 房间 = new 世界房间(名称, () => 时钟.现在, 抽样);
  const 甲 = 房间.加入('a', '甲', { ...初始玩家存档(), weapons: { fists: { magazine: 0, reserve: 0 }, [武器]: { magazine: 60, reserve: 60 } }, currentWeapon: 武器 });
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  乙.position = { x: 0, y: 0, z: 10 };
  乙.armor = 0;
  return { 时钟, 房间, 甲, 乙 };
}

test('射击接线_按住走连发档按射速放行_松手点射按半速拦下', () => {
  const 按住 = 建房间('射击-连发', 'smg', () => 0);
  按住.乙.position = { x: 0, y: 0, z: 3 };
  const 间隔毫秒 = 射击间隔(武器表.smg) * 1000;
  assert.equal(按住.房间.动作('a', 'combat:shoot', true), true);
  按住.时钟.现在 += 间隔毫秒 * 1.05;
  assert.equal(按住.房间.动作('a', 'combat:shoot', true), true, '连发档按表定射速应放行');

  const 松手 = 建房间('射击-点射', 'smg', () => 0);
  松手.乙.position = { x: 0, y: 0, z: 3 };
  assert.equal(松手.房间.动作('a', 'combat:shoot', false), true);
  松手.时钟.现在 += 间隔毫秒 * 1.05;
  assert.equal(松手.房间.动作('a', 'combat:shoot', false), false, '点射档射速只有 35%，同一间隔必须被拦');
  松手.时钟.现在 += 间隔毫秒 * 2.2;
  assert.equal(松手.房间.动作('a', 'combat:shoot', false), true, '等够点射档间隔后放行');
});

test('射击接线_瞄准上报走精准档_射速与伤害都按档位表', () => {
  const { 房间, 甲, 乙, 时钟 } = 建房间('射击-精准', 'pistol', () => 0);
  甲.weapons.pistol = { magazine: 60, reserve: 60 };
  时钟.现在 += 1000;
  assert.equal(房间.动作('a', 'combat:shoot', false, true), true);
  const 期望精准 = 射击命中伤害({ 基础伤害: 武器表.pistol.damage, 部位: '躯干', 武器: 'pistol', 档位: '精准', 连发序号: 0 });
  assert.equal(100 - 乙.health, 期望精准, `瞄准射击伤害必须等于精准档 ${期望精准}`);

  const 基准 = 建房间('射击-腰射', 'pistol', () => 0);
  基准.时钟.现在 += 1000;
  assert.equal(基准.房间.动作('a', 'combat:shoot', false), true);
  const 期望点射 = 射击命中伤害({ 基础伤害: 武器表.pistol.damage, 部位: '躯干', 武器: 'pistol', 档位: '点射', 连发序号: 0 });
  assert.equal(100 - 基准.乙.health, 期望点射, `腰射伤害必须等于点射档 ${期望点射}`);
  assert.ok(期望精准 > 期望点射, '精准档伤害倍率必须高于点射档');

  const 间隔毫秒 = 射击间隔(武器表.pistol) * 1000;
  时钟.现在 += 间隔毫秒 * 1.05;
  assert.equal(房间.动作('a', 'combat:shoot', false, true), false, '精准档射速只有 40%，同一间隔必须被拦');
});

test('射击接线_输入总线瞄准同样切精准档', () => {
  const { 房间, 乙, 时钟 } = 建房间('射击-姿态瞄准', 'pistol', () => 0);
  时钟.现在 += 1000;
  房间.提交输入('a', { sequence: 1, clientTime: 1, moveX: 0, moveY: 0, lookX: 0, lookY: 0, actions: ['aim'], speed: 0, vehicleMode: 'person' });
  assert.equal(房间.动作('a', 'combat:shoot', false), true);
  const 期望精准 = 射击命中伤害({ 基础伤害: 武器表.pistol.damage, 部位: '躯干', 武器: 'pistol', 档位: '精准', 连发序号: 0 });
  assert.equal(100 - 乙.health, 期望精准, '输入里的 aim 必须让服务端走精准档');
});

test('射击接线_真实弹道吃扩散_同距离同一目标可打偏', () => {
  const 命中房 = 建房间('射击-扩散-中', 'pistol', () => 0);
  命中房.乙.position = { x: 0, y: 0, z: 55 };
  命中房.时钟.现在 += 1000;
  assert.equal(命中房.房间.动作('a', 'combat:shoot', false), true, '零扩散随机值时 55 米必须命中');

  const 偏移房 = 建房间('射击-扩散-偏', 'pistol', () => 0.999);
  偏移房.乙.position = { x: 0, y: 0, z: 55 };
  偏移房.时钟.现在 += 1000;
  assert.equal(偏移房.房间.动作('a', 'combat:shoot', false), false, '扩散拉满时 55 米必须打偏');
  assert.equal(偏移房.乙.health, 100, '打偏不得扣血');
});
