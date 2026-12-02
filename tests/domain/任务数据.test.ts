import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  原生任务表,
  原生任务索引,
  原型规格表,
  原型覆盖统计,
  原型集说明,
  type 原生任务定义,
  设施类型表,
  type 任务地点,
  type 原型参数,
} from '../../shared/domain/任务数据.js';

const 章节数 = [23, 18, 27, 27, 8];
const 禁用坐标键 = new Set(['x', 'y', 'z', 'X', 'Y', 'Z', '坐标', '位置', 'position', 'coord', 'coords', 'coordinates', '经度', '纬度', '世界坐标', '地图坐标', '地图位置']);

function 生成标识(英文名: string): string {
  return 英文名
    .replace(/['’]/g, '')
    .replace(/[^A-Za-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((值, 序) => (序 === 0 ? 值.toLowerCase() : 值.charAt(0).toUpperCase() + 值.slice(1)))
    .join('');
}

function 遍历键(值: unknown, 路径: string, 命中: string[]): void {
  if (值 === null || typeof 值 !== 'object') return;
  if (Array.isArray(值)) {
    值.forEach((项, 序) => 遍历键(项, `${路径}[${序}]`, 命中));
    return;
  }
  for (const [键, 子值] of Object.entries(值)) {
    if (禁用坐标键.has(键)) 命中.push(`${路径}.${键}`);
    遍历键(子值, `${路径}.${键}`, 命中);
  }
}

function 断言地点(地点: 任务地点, 位置: string): void {
  assert.deepEqual(Object.keys(地点).sort(), ['区域', '设施'], `${位置} 必须只有设施与区域两个字段`);
  assert.ok(地点.设施.trim().length > 0, `${位置} 设施不能为空`);
  assert.ok(地点.区域.trim().length > 0, `${位置} 区域不能为空`);
}

test('原生任务表_总数为103且章节分布符合IGN口径', () => {
  assert.equal(原生任务表.length, 103);
  for (let 章 = 1; 章 <= 5; 章++) {
    assert.equal(原生任务表.filter((任务) => 任务.章节 === 章).length, 章节数[章 - 1], `第 ${章} 章条数`);
  }
  assert.equal(原生任务表.reduce((和, 任务) => 和 + 任务.步骤.length, 0), 488);
});

test('原生任务表_id唯一且符合统一驼峰命名规则', () => {
  const 已见 = new Set<string>();
  for (const 任务 of 原生任务表) {
    assert.ok(任务.id.length > 0, `${任务.英文原名} 的 id 不能为空`);
    assert.match(任务.id, /^[a-z][a-zA-Z0-9]*$/, `${任务.id} 必须是英文驼峰`);
    assert.equal(任务.id, 生成标识(任务.英文原名), `${任务.id} 与英文原名转写规则不一致`);
    assert.ok(!已见.has(任务.id), `${任务.id} 重复`);
    已见.add(任务.id);
  }
});

test('原生任务表_基本字段完整', () => {
  for (const 任务 of 原生任务表) {
    assert.ok(任务.英文原名.trim().length > 0, '英文原名不能为空');
    assert.ok(任务.中文译名.trim().length > 0, `${任务.id} 中文译名不能为空`);
    assert.ok(任务.发布者.trim().length > 0, `${任务.id} 发布者不能为空`);
    assert.ok(Number.isInteger(任务.章内顺序) && 任务.章内顺序 >= 1, `${任务.id} 章内顺序必须从 1 开始`);
    断言地点(任务.接取地点, `${任务.id}.接取地点`);
    assert.ok(任务.数据可信度 === '有来源' || 任务.数据可信度 === '待补充', `${任务.id} 数据可信度非法`);
  }
});

test('原生任务表_章内顺序连续且不重复', () => {
  for (let 章 = 1; 章 <= 5; 章++) {
    const 顺序 = 原生任务表.filter((任务) => 任务.章节 === 章).map((任务) => 任务.章内顺序).sort((左, 右) => 左 - 右);
    assert.deepEqual(顺序, 顺序.map((_, 序) => 序 + 1), `第 ${章} 章顺序应连续`);
  }
});

test('原生任务表_前置任务存在且章节不晚于自己', () => {
  const 索引 = new Map(原生任务表.map((任务) => [任务.id, 任务]));
  for (const 任务 of 原生任务表) {
    assert.equal(new Set(任务.前置).size, 任务.前置.length, `${任务.id} 前置重复`);
    for (const 前置id of 任务.前置) {
      const 前置 = 索引.get(前置id);
      assert.ok(前置, `${任务.id} 的前置 ${前置id} 不在表里`);
      assert.notEqual(前置id, 任务.id, `${任务.id} 不能前置自己`);
      assert.ok(前置.章节 <= 任务.章节, `${任务.id} 的前置 ${前置id} 章节更晚`);
    }
  }
});

test('原生任务表_每条至少一个步骤且原型在集合内', () => {
  const 原型 = new Set(原型规格表.map((规格) => 规格.原型));
  assert.equal(原型.size, 原型规格表.length, '原型标识不能重复');
  for (const 任务 of 原生任务表) {
    assert.ok(任务.步骤.length >= 1, `${任务.id} 至少需要一个步骤`);
    for (const [序, 步] of 任务.步骤.entries()) {
      assert.ok(原型.has(步.原型), `${任务.id} 第 ${序 + 1} 步原型 ${步.原型} 不在集合里`);
      assert.ok(步.描述.trim().length > 0, `${任务.id} 第 ${序 + 1} 步描述不能为空`);
    }
  }
});

test('原生任务表_每个步骤的必需参数齐全', () => {
  const 规格表 = new Map(原型规格表.map((规格) => [规格.原型, 规格]));
  for (const 任务 of 原生任务表) {
    for (const [序, 步] of 任务.步骤.entries()) {
      const 规格 = 规格表.get(步.原型);
      assert.ok(规格, `${任务.id} 第 ${序 + 1} 步缺少原型规格`);
      for (const 键 of 规格.必需参数) {
        assert.notEqual((步.参数 as Record<string, unknown>)[键], undefined, `${任务.id} 第 ${序 + 1} 步缺少必需参数 ${键}`);
      }
      if (步.参数.地点) 断言地点(步.参数.地点, `${任务.id} 第 ${序 + 1} 步地点`);
      if (步.参数.目的地) 断言地点(步.参数.目的地, `${任务.id} 第 ${序 + 1} 步目的地`);
    }
  }
});

test('原生任务表_地点设施均在设施类型表内', () => {
  const 设施 = new Set(设施类型表);
  assert.equal(设施.size, 设施类型表.length, '设施类型表不能重复');
  for (const 任务 of 原生任务表) {
    assert.ok(设施.has(任务.接取地点.设施), `${任务.id} 接取地点设施 ${任务.接取地点.设施} 不在设施类型表`);
    for (const [序, 步] of 任务.步骤.entries()) {
      if (步.参数.地点) assert.ok(设施.has(步.参数.地点.设施), `${任务.id} 第 ${序 + 1} 步地点设施不在表内`);
      if (步.参数.目的地) assert.ok(设施.has(步.参数.目的地.设施), `${任务.id} 第 ${序 + 1} 步目的地设施不在表内`);
    }
  }
});

test('原型规格表_每个原型写明参数判定与成败条件', () => {
  for (const 规格 of 原型规格表) {
    assert.ok(规格.参数.trim().length > 0, `${规格.原型} 缺少参数说明`);
    assert.ok(规格.判定.trim().length > 0, `${规格.原型} 缺少判定说明`);
    assert.ok(规格.成功条件.trim().length > 0, `${规格.原型} 缺少成功条件`);
    assert.ok(规格.失败条件.trim().length > 0, `${规格.原型} 缺少失败条件`);
    assert.ok(规格.必需参数.length > 0, `${规格.原型} 缺少必需参数`);
    assert.ok(规格.判定.includes('服务端'), `${规格.原型} 判定必须写明服务端权威`);
  }
});

test('原生任务表_每条都有IGN来源URL', () => {
  for (const 任务 of 原生任务表) {
    assert.match(任务.来源, /^https:\/\/www\.ign\.com\/wikis\/gta-6\/.+_Walkthrough$/, `${任务.id} 来源不是 IGN 任务页`);
  }
  assert.equal(new Set(原生任务表.map((任务) => 任务.来源)).size, 103, '来源 URL 不应重复');
});

test('原生任务表_奖励结构完整且只有CreditCheck待补充', () => {
  for (const 任务 of 原生任务表) {
    const { 有奖励, 现金, 其他, 待补充 } = 任务.奖励;
    assert.equal(有奖励, 现金 !== null || 其他.length > 0, `${任务.id} 有奖励与具体奖励不一致`);
    if (有奖励) assert.ok((现金 !== null && 现金 > 0) || 其他.every((项) => 项.trim().length > 0), `${任务.id} 奖励内容为空`);
    if (待补充) {
      assert.equal(任务.id, 'creditCheck');
      assert.equal(任务.数据可信度, '待补充');
      assert.equal(有奖励, false, '待补充任务不应同时给出奖励');
      assert.equal(现金, null);
      assert.deepEqual(其他, []);
    } else {
      assert.equal(任务.数据可信度, '有来源', `${任务.id} 有奖励却标为待补充`);
    }
  }
  assert.equal(原生任务表.filter((任务) => 任务.奖励.待补充).length, 1);
});

test('原生任务表_失败条件与未单列标注一致', () => {
  for (const 任务 of 原生任务表) {
    const { 条目, 注明 } = 任务.失败条件;
    if (条目.length === 0) {
      assert.ok(注明.startsWith('未单列'), `${任务.id} 空失败条件必须注明未单列`);
    } else {
      assert.ok(!注明.startsWith('未单列'), `${任务.id} 有失败条件却被标成未单列`);
      assert.ok(条目.every((项) => 项.trim().length > 0), `${任务.id} 失败条件条目不能为空`);
    }
  }
  assert.equal(原生任务表.filter((任务) => 任务.失败条件.条目.length > 0).length, 3);
});

test('原生任务表_不含任何坐标字段', () => {
  const 命中: string[] = [];
  for (const 任务 of 原生任务表) 遍历键(任务, 任务.id, 命中);
  assert.deepEqual(命中, [], '任务数据不允许出现坐标字段');
});

test('原生任务表_每个原型至少被一条任务使用', () => {
  for (const 规格 of 原型规格表) {
    const 用到 = 原生任务表.filter((任务) => 任务.步骤.some((步) => 步.原型 === 规格.原型));
    assert.ok(用到.length >= 1, `原型 ${规格.原型} 没有被任何任务使用`);
  }
});

test('原型覆盖统计_与数据实际使用一致', () => {
  assert.equal(原型覆盖统计.length, 原型规格表.length);
  const 声明 = new Map(原型覆盖统计.map((项) => [项.原型, 项]));
  for (const 规格 of 原型规格表) {
    const 用到 = 原生任务表.filter((任务) => 任务.步骤.some((步) => 步.原型 === 规格.原型));
    const 步数 = 原生任务表.reduce((和, 任务) => 和 + 任务.步骤.filter((步) => 步.原型 === 规格.原型).length, 0);
    const 项 = 声明.get(规格.原型);
    assert.ok(项, `覆盖统计缺少 ${规格.原型}`);
    assert.equal(项.任务数, 用到.length, `${规格.原型} 任务数不符`);
    assert.equal(项.步数, 步数, `${规格.原型} 步数不符`);
  }
  assert.equal(原型覆盖统计.reduce((和, 项) => 和 + 项.步数, 0), 原生任务表.reduce((和, 任务) => 和 + 任务.步骤.length, 0));
});

test('原型集说明_写明原型数量与每个原型的覆盖条数', () => {
  assert.match(原型集说明, /103 条任务/);
  assert.match(原型集说明, /原型集合共 25 个/);
  for (const 项 of 原型覆盖统计) {
    assert.ok(原型集说明.includes(`「${项.原型}」${项.任务数} 条任务 / ${项.步数} 步`), `说明缺少 ${项.原型} 的覆盖统计`);
  }
});

test('原生任务索引_可按id查询全部任务', () => {
  assert.equal(Object.keys(原生任务索引).length, 103);
  for (const 任务 of 原生任务表) assert.equal(原生任务索引[任务.id], 任务);
});

test('原生任务表_步骤参数不写具体坐标', () => {
  for (const 任务 of 原生任务表) {
    for (const [序, 步] of 任务.步骤.entries()) {
      for (const 键 of ['地点', '目的地'] as const) {
        const 地点 = 步.参数[键];
        if (!地点) continue;
        const 文本 = `${地点.设施}${地点.区域}`;
        assert.ok(!/-?\d+(\.\d+)?\s*[,，]\s*-?\d+(\.\d+)?/.test(文本), `${任务.id} 第 ${序 + 1} 步${键}疑似坐标`);
        assert.ok(!/坐标|经纬度/.test(文本), `${任务.id} 第 ${序 + 1} 步${键}含坐标字样`);
      }
    }
  }
});

test('原生任务定义_类型可用于组装步骤', () => {
  const 任务: 原生任务定义 = 原生任务表[0];
  const 参数: 原型参数 = { 场景: '测试' };
  assert.equal(typeof 任务.id, 'string');
  assert.equal(参数.场景, '测试');
});
