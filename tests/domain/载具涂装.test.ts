import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  街面涂装表,
  出租涂装,
  波罗出租涂装,
  警车涂装,
  车队构成,
  涂装码,
  商用涂装色,
  通道,
  是近白,
  是纯白无涂装,
  模拟车队分配,
  近白阈值
} from '../../shared/domain/载具涂装.js';

const 族们 = Object.keys(街面涂装表) as (keyof typeof 街面涂装表)[];

test('载具涂装_每个车族至少八条且五种以上漆色', () => {
  for (const 族 of 族们) {
    const 表 = 街面涂装表[族];
    assert.ok(表.length >= 8, `${族} 涂装条目只有 ${表.length} 条`);
    const 色 = new Set(表.map(项 => 项.漆色));
    assert.ok(色.size >= 5, `${族} 只有 ${色.size} 种漆色`);
  }
});

test('载具涂装_没有任何纯白且无涂装的条目', () => {
  const 违规: string[] = [];
  for (const 族 of 族们) {
    for (const 项 of 街面涂装表[族]) {
      if (是纯白无涂装(项)) 违规.push(`${族}:${项.漆色.toString(16)}`);
    }
  }
  for (const 项 of [...出租涂装, ...波罗出租涂装, ...警车涂装]) {
    if (是纯白无涂装(项)) 违规.push(`专车:${项.漆色.toString(16)}`);
  }
  assert.deepEqual(违规, [], `以下条目会渲染成纯白无涂装块：${违规.join(', ')}`);
});

test('载具涂装_近白漆色一律带涂装码', () => {
  const 全部 = [...族们.flatMap(族 => 街面涂装表[族]), ...出租涂装, ...波罗出租涂装, ...警车涂装];
  for (const 项 of 全部) {
    if (!是近白(项.漆色)) continue;
    assert.notEqual(项.涂装, 涂装码.无, `近白漆 ${项.漆色.toString(16)} 缺涂装码`);
  }
});

test('载具涂装_出租车带出租执照涂装且为黄色', () => {
  assert.ok(出租涂装.length >= 1);
  for (const 项 of 出租涂装) {
    assert.equal(项.涂装, 涂装码.出租执照);
    const [红, 绿, 蓝] = 通道(项.漆色);
    assert.ok(红 > 200 && 绿 > 150 && 蓝 < 80, `出租黄不成立：${项.漆色.toString(16)}`);
  }
});

test('载具涂装_警车带警用涂装且波罗出租带波罗涂装', () => {
  assert.equal(警车涂装.length, 1);
  assert.equal(警车涂装[0].涂装, 涂装码.警用);
  assert.equal(波罗出租涂装[0].涂装, 涂装码.波罗出租);
});

test('载具涂装_商用箱货以商用涂装为主且标识色够深', () => {
  const 箱货 = 街面涂装表.van;
  const 商用 = 箱货.filter(项 => 项.涂装 === 涂装码.商用);
  assert.ok(商用.length >= 4, `商用箱货只有 ${商用.length} 条`);
  for (const [名, 值] of Object.entries(商用涂装色)) {
    assert.ok(!是近白(值), `商用涂装标识色 ${名} 近白`);
    const [红, 绿, 蓝] = 通道(值);
    assert.ok(Math.max(红, 绿, 蓝) - Math.min(红, 绿, 蓝) > 30, `商用涂装标识色 ${名} 饱和度不足`);
  }
});

test('载具涂装_车队构成覆盖每个车族', () => {
  const 出现 = new Set(车队构成);
  for (const 族 of 族们) assert.ok(出现.has(族), `车队构成缺少 ${族}`);
  assert.ok(出现.has('taxi'), '车队构成缺少出租车');
});

test('载具涂装_两百辆街车没有纯白无涂装且抽样二十辆五种以上漆色', () => {
  const 车队 = 模拟车队分配(200);
  const 违规 = 车队.filter(项 => 项.涂装 === 涂装码.无 && Math.min(...通道(项.漆色)) >= 近白阈值);
  assert.equal(违规.length, 0, `纯白无涂装 ${违规.length} 辆：${违规.slice(0, 5).map(项 => 项.漆色.toString(16)).join(', ')}`);
  const 抽样 = 车队.slice(0, 20);
  const 主色 = new Set(抽样.map(项 => 项.漆色));
  assert.ok(主色.size >= 5, `抽样二十辆只有 ${主色.size} 种漆色`);
});

test('载具涂装_分配序列稳定且逐车不同涂装码合法', () => {
  const 甲 = 模拟车队分配(40);
  const 乙 = 模拟车队分配(40);
  assert.deepEqual(甲, 乙);
  const 合法 = new Set<number>(Object.values(涂装码));
  for (const 项 of 甲) assert.ok(合法.has(项.涂装), `非法涂装码 ${项.涂装}`);
});
