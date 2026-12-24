import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 区块列行, 取地标 } from '../../shared/domain/世界骨架.js';
import { 按编号取世界锚点 } from '../../shared/domain/世界锚点表.js';
import { 是水域坐标 } from '../../shared/domain/罪恶都市世界.js';
import { 取区块数据, 取区块建筑, 全部锚点楼栋 } from '../../client/world/js/世界区块构建.js';
import {
  校验世界底座,
  校验数量守恒,
  校验区域覆盖,
  校验可达性,
  校验距离阈值,
  校验绑定语义,
  校验渲染一致性,
  校验性能基线,
  校验类别名称,
  type 区块数据源,
  type 校验项
} from '../../shared/domain/世界锚点校验.js';

const 数据源: 区块数据源 = {
  区块列行,
  取区块数据: 取区块数据 as 区块数据源['取区块数据'],
  取区块建筑: 取区块建筑 as 区块数据源['取区块建筑'],
  全部锚点楼栋: 全部锚点楼栋 as 区块数据源['全部锚点楼栋']
};

function 断言全通过(项们: readonly 校验项[]): void {
  assert.ok(项们.length > 0, '校验项为空');
  const 失败 = 项们.filter((项) => !项.通过);
  assert.deepEqual(失败.map((项) => `${项.名称}：${项.详情}`), []);
}

function 取项(项们: readonly 校验项[], 名称: string): 校验项 {
  const 命中 = 项们.find((项) => 项.名称 === 名称);
  assert.ok(命中, `缺少校验项：${名称}`);
  return 命中!;
}

test('世界锚点校验_一类数量守恒', () => {
  const 项们 = 校验数量守恒();
  断言全通过(项们);
  assert.equal(项们.every((项) => 项.类别 === 1), true);
  assert.equal(项们.length, 15);
  assert.equal(取项(项们, '发现').详情, '发现 33 / 分布 {"雷奥尼达群岛":22,"罪恶都市":8,"草河":2,"卡拉加山":1}');
  assert.equal(取项(项们, '彩蛋与变电站').详情, '彩蛋 7 / 变电站 12 / 每区两座 true');
});

test('世界锚点校验_二类区域覆盖', () => {
  const 项们 = 校验区域覆盖(数据源);
  断言全通过(项们);
  assert.equal(项们.length, 5);
});

test('世界锚点校验_三类可达性', () => {
  const 项们 = 校验可达性(数据源);
  断言全通过(项们);
  assert.equal(项们.length, 8);
  assert.equal(取项(项们, '锚点距路网 ≤40m').详情, '全部 159 个非水域锚点距路 ≤40m');
  assert.equal(取项(项们, '岸边锚点贴岸 ≤40m').详情, '岸边锚点 9 个（码头/海岸警卫队基地/船厂/钓点）');
  assert.equal(取项(项们, '强制发现点在水且离岸 ≤30m').详情, '强制发现点 9 个');
});

test('世界锚点校验_四类距离阈值', () => {
  const 项们 = 校验距离阈值(数据源);
  断言全通过(项们);
  assert.equal(项们.length, 5);
  assert.equal(取项(项们, '岸边锚点距发现点 ≤30m').详情, '岸边 9 / 强制发现点 9 / 超 30m 0');
  assert.equal(取项(项们, '锚点区域归属').详情, '全部锚点落在唯一区域，同类派生跨区不例外（跨区同类近 0）');
});

test('世界锚点校验_五类绑定语义', () => {
  const 项们 = 校验绑定语义();
  断言全通过(项们);
  assert.equal(项们.length, 7);
  assert.equal(取项(项们, '绑定锚点区域等于词表区域').详情, '越区 22 条 = 无候选 8 + 同区已用尽 14');
});

test('世界锚点校验_六类渲染一致性', () => {
  const 项们 = 校验渲染一致性(数据源);
  断言全通过(项们);
  assert.equal(项们.length, 5);
});

test('世界锚点校验_七类性能基线', () => {
  校验性能基线(数据源);
  let 项们: readonly 校验项[] = [];
  let 中位数 = Infinity;
  for (let 轮 = 0; 轮 < 3; 轮++) {
    const 当前 = 校验性能基线(数据源);
    const 耗时项 = 当前.find((项) => 项.名称.includes('单区块生成耗时中位'));
    const 中位 = Number(耗时项?.详情.match(/中位 ([0-9.]+)ms/)?.[1] ?? Infinity);
    if (中位 < 中位数) {
      中位数 = 中位;
      项们 = 当前;
    }
  }
  断言全通过(项们);
  assert.equal(项们.length, 4);
  assert.ok(中位数 <= 2, `三轮最优中位 ${中位数.toFixed(3)}ms`);
});

test('世界锚点校验_七类合并汇总全通过', () => {
  const 结果 = 校验世界底座(数据源);
  assert.equal(结果.通过, true, 结果.项们.filter((项) => !项.通过).map((项) => `${项.名称}：${项.详情}`).join('；'));
  assert.equal(结果.失败数, 0);
  assert.equal(结果.通过数, 49);
  assert.equal(结果.项们.length, 49);
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7].map((类别) => 结果.各类[类别 as 1 | 2 | 3 | 4 | 5 | 6 | 7].通过),
    [15, 5, 8, 5, 7, 5, 4]
  );
  for (const 类别 of [1, 2, 3, 4, 5, 6, 7] as const) {
    assert.equal(结果.各类[类别].失败, 0, `${类别} ${校验类别名称[类别]} 有失败项`);
  }
  assert.equal(结果.项们.every((项) => 项.详情.length > 0), true);
});

test('码头语义目标_第4第5码头距目标 ≤600m 且贴岸', () => {
  const 湖 = 取地标('cottonmouth')!;
  const 湾岸 = { x: 3892, z: 900 };
  const 第四 = 按编号取世界锚点('maTou04')!;
  const 第五 = 按编号取世界锚点('maTou05')!;
  assert.ok(Math.hypot(第四.x - 湖.x, 第四.z - 湖.z) <= 600, `maTou04 距 Cottonmouth ${Math.round(Math.hypot(第四.x - 湖.x, 第四.z - 湖.z))}m`);
  assert.ok(Math.hypot(第五.x - 湾岸.x, 第五.z - 湾岸.z) <= 600, `maTou05 距 La Perle 湾岸目标 ${Math.round(Math.hypot(第五.x - 湾岸.x, 第五.z - 湾岸.z))}m`);
  for (const 锚点 of [第四, 第五]) {
    let 最近水距 = Infinity;
    for (let i = 0; i < 32; i += 1) {
      const 角 = (Math.PI * 2 * i) / 32;
      for (let r = 2; r <= 40; r += 2) {
        const x = 锚点.x + Math.cos(角) * r;
        const z = 锚点.z + Math.sin(角) * r;
        if (是水域坐标({ x, y: -2.2, z })) { 最近水距 = Math.min(最近水距, r); break; }
      }
    }
    assert.ok(最近水距 <= 40, `${锚点.id} 距水 ${最近水距}m 应 ≤40m`);
  }
});
