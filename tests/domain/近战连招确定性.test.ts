import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';

type 结果 = { 甲血: number; 乙血: number; 事件: string[] };

function 跑一遍(): 结果 {
  let 现在 = 1_700_002_000_000;
  const 房间 = new 世界房间('连招确定性房', () => 现在);
  const 甲 = 房间.加入('a', '甲', null);
  const 乙 = 房间.加入('b', '乙', null);
  甲.position = { x: 0, y: 0, z: 0 };
  甲.heading = 0;
  乙.position = { x: 0, y: 0, z: 1.2 };
  乙.heading = Math.PI;
  const 事件: string[] = [];
  const 记录 = () => {
    for (const id of ['a', 'b']) {
      for (const 项 of 房间.取出事件(id)) 事件.push(`${id}|${项.type}|${项.targetId ?? ''}|${JSON.stringify(项.payload ?? {})}`);
    }
  };
  const 动作 = (id: string, 类型: string, 值: string | boolean) => {
    const 结果 = 房间.动作(id, 类型, 值 as never);
    记录();
    return 结果;
  };

  assert.equal(动作('a', 'combat:melee', '轻击'), true);
  现在 += 700;
  assert.equal(动作('a', 'combat:melee', '轻击'), true);
  现在 += 700;
  assert.equal(动作('a', 'combat:melee', '轻击'), true);
  assert.equal(乙.health, 100 - 15 - 18 - 24);
  现在 += 800;
  assert.equal(动作('a', 'combat:melee', '轻击'), true, '倒地目标必须能被追击');
  assert.equal(乙.health, 100 - 15 - 18 - 24 - 23);
  现在 += 2500;
  assert.equal(动作('b', 'combat:guard', true), true);
  现在 += 100;
  assert.equal(动作('a', 'combat:melee', '轻击'), false, '完美格挡必须判定攻击者失效');
  assert.equal(乙.health, 100 - 15 - 18 - 24 - 23, '完美格挡不得掉血');
  现在 += 300;
  assert.equal(动作('b', 'combat:melee', '轻击'), true, '反击窗口内必须能起手');
  assert.equal(甲.health, 100 - 20);
  现在 += 800;
  assert.equal(动作('a', 'combat:dodge', '后'), true);
  现在 += 100;
  assert.equal(动作('b', 'combat:melee', '轻击'), false, '无敌帧内近战不得命中');
  assert.equal(甲.health, 100 - 20);
  return { 甲血: 甲.health, 乙血: 乙.health, 事件 };
}

test('连招确定性_同一输入序列重放两次结果逐字节一致', () => {
  const 首 = 跑一遍();
  const 次 = 跑一遍();
  assert.deepEqual(次, 首, '同一序列两次结果必须完全一致');
  assert.equal(首.甲血, 80);
  assert.equal(首.乙血, 20);
  assert.ok(首.事件.some(行 => 行.includes('combat:downed')), '第三段必须击倒');
  assert.ok(首.事件.some(行 => 行.includes('combat:perfectBlock')), '必须出现完美格挡');
  assert.ok(首.事件.some(行 => 行.includes('combat:dodge')), '必须出现闪避');
  assert.ok(首.事件.some(行 => 行.includes('"反击":true')), '必须出现反击');
});

test('连招确定性_换一帧时间戳仍按窗口裁决而不是随机', () => {
  const 跑 = (偏移: number) => {
    let 现在 = 1_700_003_000_000 + 偏移;
    const 房间 = new 世界房间(`连招偏移房${偏移}`, () => 现在);
    const 甲 = 房间.加入('a', '甲', null);
    const 乙 = 房间.加入('b', '乙', null);
    甲.position = { x: 0, y: 0, z: 0 };
    甲.heading = 0;
    乙.position = { x: 0, y: 0, z: 1.2 };
    乙.heading = Math.PI;
    const 结果序列: string[] = [];
    for (let 序 = 0; 序 < 3; 序++) {
      结果序列.push(String(房间.动作('a', 'combat:melee', '轻击')));
      for (const 项 of 房间.取出事件('a')) if (项.type === 'combat:melee') 结果序列.push(`${项.payload?.段}/${项.payload?.结果}/${项.payload?.伤害}`);
      现在 += 700;
    }
    结果序列.push(String(乙.health));
    return 结果序列;
  };
  assert.deepEqual(跑(0), 跑(0));
  assert.deepEqual(跑(777), 跑(777));
  assert.deepEqual(跑(0), 跑(777), '时间戳整体平移不得改变连段结果');
});
