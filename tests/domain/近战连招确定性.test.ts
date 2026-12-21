import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 倒地参数, 判定命中, 轻击段表, 近战基础表, 新建近战状态 } from '../../shared/domain/近战领域.js';
import { 动作编排执行器, 建动作编排 } from '../../shared/domain/动作编排.js';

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
      for (const 项 of 房间.取出事件(id)) {
        if (!项.type.startsWith('combat:') && !项.type.startsWith('action:') && 项.type !== 'player:damaged') continue;
        事件.push(`${id}|${项.type}|${项.targetId ?? ''}|${JSON.stringify(项.payload ?? {})}`);
      }
    }
  };
  const 动作 = (id: string, 类型: string, 值: string | boolean) => {
    const 结果 = 房间.动作(id, 类型, 值 as never);
    记录();
    return 结果;
  };
  const 推进 = (毫秒: number) => {
    const 次数 = Math.max(1, Math.ceil(毫秒 / 50));
    for (let 序 = 0; 序 < 次数; 序 += 1) 房间.推进(0.05);
    记录();
  };

  assert.equal(动作('a', 'combat:melee', '轻击'), true);
  assert.equal(乙.health, 100, '起手帧只起编排，伤害在命中帧结算');
  推进(600);
  现在 += 700;
  assert.equal(动作('a', 'combat:melee', '轻击'), true);
  推进(600);
  现在 += 700;
  assert.equal(动作('a', 'combat:melee', '轻击'), true);
  推进(600);
  assert.equal(乙.health, 100 - 15 - 18 - 24);
  现在 += 800;
  assert.equal(动作('a', 'combat:melee', '轻击'), true, '倒地目标必须能被追击');
  推进(600);
  assert.equal(乙.health, 100 - 15 - 18 - 24 - 23);
  现在 += 2500;
  assert.equal(动作('b', 'combat:guard', true), true);
  现在 += 100;
  assert.equal(动作('a', 'combat:melee', '轻击'), true, '起手被接受，完美格挡在命中帧裁决');
  assert.equal(乙.health, 100 - 15 - 18 - 24 - 23, '起手帧不得掉血');
  推进(600);
  assert.equal(乙.health, 100 - 15 - 18 - 24 - 23, '完美格挡不得掉血');
  现在 += 300;
  assert.equal(动作('b', 'combat:melee', '轻击'), true, '反击窗口内必须能起手');
  推进(600);
  assert.equal(甲.health, 100 - 20);
  现在 += 800;
  assert.equal(动作('a', 'combat:dodge', '后'), true);
  现在 += 100;
  assert.equal(动作('b', 'combat:melee', '轻击'), true, '起手被接受，无敌帧在命中帧裁决');
  assert.equal(甲.health, 100 - 20, '起手帧不得掉血');
  推进(600);
  assert.equal(甲.health, 100 - 20);
  return { 甲血: 甲.health, 乙血: 乙.health, 事件 };
}

test('连招确定性_同一输入序列重放两次结果逐字节一致', () => {
  const 首 = 跑一遍();
  const 次 = 跑一遍();
  assert.deepEqual(次, 首, '同一序列两次的战斗事件与血量必须完全一致，随机世界事件不入账');
  assert.equal(首.甲血, 80);
  assert.equal(首.乙血, 20);
  assert.ok(首.事件.some(行 => 行.includes('combat:downed')), '第三段必须击倒');
  assert.ok(首.事件.some(行 => 行.includes('combat:perfectBlock')), '必须出现完美格挡');
  assert.ok(首.事件.some(行 => 行.includes('combat:dodge')), '必须出现闪避');
  assert.ok(首.事件.some(行 => 行.includes('"反击":true')), '必须出现反击');
});

test('连招确定性_编排层追打伤害与即时结算层的倒地追击一致', () => {
  const 编排结果 = 建动作编排({ 编排id: '编排-追打', 动作: '追打', 发起者: '甲', 目标: '乙' });
  assert.ok('编排' in 编排结果);
  const 编排 = 编排结果.编排;
  assert.equal(编排.体力消耗, 倒地参数.追击体力消耗);
  assert.equal(编排.伤害基值, Math.round(轻击段表[0].伤害 * 倒地参数.追击伤害倍率));
  const 执行器 = new 动作编排执行器(100);
  执行器.起手({ 编排, 现在: 0 });
  const 结算 = 执行器.结算({ 编排id: 编排.编排id, 结果: '命中', 现在: 编排.命中帧毫秒 ?? 0 });
  assert.equal(结算.接受, true);
  if (!结算.接受) return;
  const 倒地目标 = { ...新建近战状态(), 阶段: '倒地' as const, 倒地到: 4000 };
  const 即时 = 判定命中({
    现在: 1000,
    攻击者位置: { x: 0, z: 0 },
    攻击者朝向: 0,
    目标位置: { x: 0, z: 1.2 },
    距离上限米: 近战基础表.轻击.距离米,
    半角弧度: 近战基础表.轻击.半角弧度,
    伤害: 轻击段表[0].伤害,
    硬直毫秒: 轻击段表[0].硬直毫秒,
    击退米: 轻击段表[0].击退米,
    破防: false,
    击倒: false,
    目标状态: 倒地目标,
    目标持械格挡: false,
    目标体力: 100,
    强制命中: false
  });
  assert.equal(即时.伤害, 23);
  assert.equal(即时.伤害, 结算.伤害, '编排层与即时结算层的倒地追击伤害必须一致');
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
      for (let 步 = 0; 步 < 12; 步 += 1) 房间.推进(0.05);
      for (const 项 of 房间.取出事件('a')) if (项.type === 'combat:melee') 结果序列.push(`${项.payload?.段}/${项.payload?.结果}/${项.payload?.伤害}`);
      现在 += 700;
    }
    结果序列.push(String(乙.health));
    return 结果序列;
  };
  assert.deepEqual(跑(0), 跑(0));
  assert.deepEqual(跑(777), 跑(777));
  assert.deepEqual(跑(0), 跑(777), '时间戳整体平移不得改变连段结果');
  assert.equal(跑(0).at(-1), '43', '三段连击必须在命中帧结算出 57 点伤害');
});
