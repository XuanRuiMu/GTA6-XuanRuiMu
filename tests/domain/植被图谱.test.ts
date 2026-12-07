import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  植被品种表,
  植被品种序,
  植被区域序,
  取植被品种,
  位置种子,
  取个体形态,
  风摆相位,
  相位间隔,
  相位最小错开,
  参考风速米每秒,
  取风摆增益,
  区域权重和,
  品种区域权重,
  品种适用,
  选品种,
  取叶片色,
  取阴影强度,
  取LOD预算,
  LOD预算表,
  取地景点缀,
  取植被预算,
  单树近景顶点,
  单树中景顶点,
  单树远景顶点,
  个体维度数,
  风摆增益上限,
  风摆增益下限,
  倾角上限弧度,
  type 植被区域,
  type 植被品种名
} from '../../shared/domain/植被图谱.js';
import {
  街面道具表,
  规格合法,
  取碰撞体,
  type 街面道具名
} from '../../shared/domain/街面道具.js';
import { 材质族表 } from '../../shared/domain/材质族.js';
import {
  街面区域序,
  道具区域权重,
  归类街区,
  营业中,
  道具可见,
  夜间收摊类,
  小动物种类序,
  小动物表,
  小动物密度,
  小动物该出现,
  迁移行为,
  迁移合法,
  小动物行为序,
  选物件类型
} from '../../shared/domain/街道家具.js';

const 街面道具表类数 = Object.keys(街面道具表).length;

const 种子池 = Array.from({ length: 240 }, (_, i) => i * 7919 + 13);

test('植被_十种品种齐全且与表键一致', () => {
  assert.equal(植被品种序.length, 10);
  assert.deepEqual(Object.keys(植被品种表).sort(), [...植被品种序].sort());
  for (const 名 of 植被品种序) {
    assert.equal(植被品种表[名].名, 名, `${名} 的 名 字段不一致`);
    assert.ok(植被品种表[名].图集格 >= 0 && 植被品种表[名].图集格 <= 3, `${名} 图集格越界`);
  }
  assert.equal(取植被品种('不存在'), null);
  assert.equal(取植被品种(undefined), null);
});

test('植被_每种高度区间合法且树干分叉规则完整', () => {
  for (const 名 of 植被品种序) {
    const 品种 = 植被品种表[名];
    assert.ok(品种.高度米[1] > 品种.高度米[0] && 品种.高度米[0] > 0, `${名} 高度区间非法`);
    assert.ok(品种.树干.半径米 > 0, `${名} 树干半径非法`);
    assert.ok(品种.树干.弯曲率 >= 0 && 品种.树干.弯曲率 < 1, `${名} 弯曲率非法`);
    assert.ok(品种.树干.分叉层 >= 0 && 品种.树干.分叉层 <= 3, `${名} 分叉层非法`);
    assert.ok(品种.树干.分叉角[1] >= 品种.树干.分叉角[0], `${名} 分叉角区间倒挂`);
    assert.ok(品种.树干.主干高度比 > 0 && 品种.树干.主干高度比 <= 1, `${名} 主干高度比非法`);
    assert.ok(品种.枝叶.密度 > 0 && 品种.枝叶.密度 <= 1, `${名} 枝叶密度非法`);
    assert.ok(品种.枝叶.叶簇尺寸米 > 0, `${名} 叶簇尺寸非法`);
    assert.ok(品种.枝叶.树冠半径比 > 0, `${名} 树冠半径比非法`);
  }
});

test('植被_每个区域都有足够品种可选且权重非负', () => {
  for (const 区域 of 植被区域序) {
    const 可选 = 植被品种序.filter((名) => 品种适用(名, 区域));
    assert.ok(可选.length >= 3, `${区域} 只有 ${可选.length} 个品种`);
    assert.ok(区域权重和(区域) > 0, `${区域} 权重和为 0`);
    for (const 名 of 植被品种序) {
      const 权 = 品种区域权重(名, 区域);
      assert.ok(权 >= 0 && 权 <= 1, `${名}/${区域} 权重越界 ${权}`);
    }
  }
});

test('植被_按区域抽样能覆盖该区域全部适用品种', () => {
  for (const 区域 of 植被区域序) {
    const 见到 = new Set<植被品种名>();
    for (let i = 0; i < 4000; i += 1) 见到.add(选品种(区域, (i + 0.5) / 4000));
    for (const 名 of 植被品种序) {
      if (品种适用(名, 区域)) assert.ok(见到.has(名), `${区域} 抽样漏掉 ${名}`);
      else assert.ok(!见到.has(名), `${区域} 抽到了不适用的 ${名}`);
    }
  }
});

test('植被_同种子同形态且与位置无关的维度可复现', () => {
  for (const 名 of 植被品种序) {
    const 甲 = 取个体形态(名, 123456, 10, 20);
    const 乙 = 取个体形态(名, 123456, 10, 20);
    assert.deepEqual(甲, 乙, `${名} 同种子形态不一致`);
    const 丙 = 取个体形态(名, 123457, 10, 20);
    assert.notDeepEqual(甲, 丙, `${名} 换种子形态没变`);
  }
});

test('植被_个体六维在区间内且跨种子都有变化', () => {
  for (const 名 of 植被品种序) {
    const 品种 = 植被品种表[名];
    const 高度 = new Set<number>();
    const 倾角 = new Set<number>();
    const 弯曲 = new Set<number>();
    const 冠径 = new Set<number>();
    const 稀疏 = new Set<number>();
    const 组合 = new Set<string>();
    for (const 种子 of 种子池) {
      const 形态 = 取个体形态(名, 种子);
      assert.ok(形态.高度米 >= 品种.高度米[0] && 形态.高度米 <= 品种.高度米[1], `${名} 高度越界`);
      assert.ok(Math.abs(形态.倾角弧度) <= 倾角上限弧度 + 1e-9, `${名} 倾角越界`);
      assert.ok(形态.弯曲 >= 0.1 && 形态.弯曲 <= 1, `${名} 弯曲越界`);
      assert.ok(形态.树冠半径比 > 0.5 && 形态.树冠半径比 < 1.5, `${名} 冠径比越界`);
      assert.ok(形态.稀疏度 >= 0 && 形态.稀疏度 <= 1, `${名} 稀疏度越界`);
      assert.ok(形态.树冠朝向 >= 0 && 形态.树冠朝向 < Math.PI * 2, `${名} 朝向越界`);
      高度.add(Number(形态.高度米.toFixed(4)));
      倾角.add(Number(形态.倾角弧度.toFixed(4)));
      弯曲.add(Number(形态.弯曲.toFixed(4)));
      冠径.add(Number(形态.树冠半径比.toFixed(4)));
      稀疏.add(Number(形态.稀疏度.toFixed(4)));
      组合.add([形态.高度米, 形态.倾角弧度, 形态.弯曲, 形态.树冠半径比, 形态.稀疏度].map((值) => 值.toFixed(4)).join('|'));
    }
    assert.equal(个体维度数, 6);
    assert.ok(高度.size > 200, `${名} 高度变化太少 ${高度.size}`);
    assert.ok(倾角.size > 200, `${名} 倾角变化太少`);
    assert.ok(弯曲.size > 200, `${名} 弯曲变化太少`);
    assert.ok(冠径.size > 200, `${名} 冠径变化太少`);
    assert.ok(稀疏.size > 200, `${名} 稀疏度变化太少`);
    assert.ok(组合.size > 230, `${名} 形态组合重复过多 ${组合.size}`);
  }
});

test('植被_风摆相位按位置错开且相邻树不齐摆', () => {
  for (let i = 0; i < 200; i += 1) {
    const x = i * 0.9;
    const z = (i % 7) * 0.9;
    const 甲 = 风摆相位(x, z);
    const 乙 = 风摆相位(x + 0.9, z);
    assert.ok(甲 >= 0 && 甲 < 1, `相位越界 ${甲}`);
    assert.ok(相位间隔(甲, 乙) >= 相位最小错开, `相邻树相位太接近 ${甲} / ${乙}`);
  }
  assert.equal(相位间隔(0.1, 0.9), 相位间隔(0.9, 0.1));
  assert.equal(风摆相位(Number.NaN, 0), 风摆相位(0, 0));
});

test('植被_风摆增益随风速单调且海滨更强', () => {
  for (const 名 of 植被品种序) {
    const 低风 = 取风摆增益(名, 1, '公园');
    const 中风 = 取风摆增益(名, 参考风速米每秒, '公园');
    const 大风 = 取风摆增益(名, 13, '公园');
    assert.ok(低风 <= 中风 && 中风 <= 大风, `${名} 增益不随风速单调`);
    const 海滨 = 取风摆增益(名, 参考风速米每秒, '海滨');
    const 内陆 = 取风摆增益(名, 参考风速米每秒, '公园');
    assert.ok(海滨 >= 内陆, `${名} 海滨不比内陆强`);
    assert.ok(海滨 >= 风摆增益下限 && 海滨 <= 风摆增益上限);
  }
  const 棕榈 = 取风摆增益('椰枣棕榈', 参考风速米每秒, '海滨');
  const 榕 = 取风摆增益('榕树', 参考风速米每秒, '海滨');
  assert.ok(棕榈 > 榕, '棕榈应比榕树摆得更明显');
});

test('植被_三档季相色彩为绿主导且亮度随档变化', () => {
  for (const 名 of 植被品种序) {
    const 三档 = [0, 1, 2].map((季) => 取叶片色(名, 季, 1));
    for (const [红, 绿, 蓝] of 三档) {
      assert.ok(绿 > 红 && 绿 > 蓝, `${名} 叶片非绿主导 ${红}/${绿}/${蓝}`);
      assert.ok(绿 > 0 && 绿 <= 1.2, `${名} 绿色通道越界`);
    }
    const 亮 = 三档.map((色) => 色[0] + 色[1] + 色[2]);
    assert.notEqual(亮[1], 亮[2], `${名} 第三档季相没有变暗`);
  }
});

test('植被_阴影强度随光照变化且不超过品种上限', () => {
  for (const 名 of 植被品种序) {
    const 品种 = 植被品种表[名];
    const 暗 = 取阴影强度(名, 0.4);
    const 亮 = 取阴影强度(名, 1);
    assert.ok(暗 <= 亮, `${名} 阴影强度未随光照变化`);
    assert.ok(亮 <= 品种.阴影密度 + 1e-9, `${名} 阴影超过品种上限`);
    assert.ok(取阴影强度(名, 1, 2) <= 亮, `${名} 秋档阴影应更淡`);
  }
});

test('植被_LOD预算按档位单调递增且变体数合法', () => {
  const 低 = 取LOD预算('low');
  const 中 = 取LOD预算('medium');
  const 高 = 取LOD预算('high');
  assert.ok(低.近景米 <= 中.近景米 && 中.近景米 <= 高.近景米);
  assert.ok(低.中景米 <= 中.中景米 && 中.中景米 <= 高.中景米);
  assert.ok(低.远景米 <= 中.远景米 && 中.远景米 <= 高.远景米);
  for (const 档 of ['low', 'medium', 'high'] as const) {
    const 预算 = LOD预算表[档];
    for (const 数 of [预算.近景变体, 预算.中景变体, 预算.远景变体]) {
      assert.ok(Number.isInteger(数) && 数 >= 1 && 数 <= 2, `${档} 变体数非法 ${数}`);
    }
  }
  assert.ok(取植被预算('high').近景顶点预算 > 取植被预算('low').近景顶点预算);
  assert.equal(取植被预算('high').品种数, 10);
  assert.ok(单树近景顶点 > 单树中景顶点 && 单树中景顶点 > 单树远景顶点);
});

test('植被_落地点缀按区域与湿度变化', () => {
  const 海滩干 = 取地景点缀('椰枣棕榈', '海滨', false);
  const 海滩湿 = 取地景点缀('椰枣棕榈', '海滨', true);
  assert.ok(海滩干.椰子数 > 0, '海边棕榈应有椰子');
  assert.ok(海滩湿.椰子数 > 海滩干.椰子数, '雨后椰子应增多');
  assert.equal(海滩干.倒伏, true, '海边棕榈应可倒伏');
  assert.equal(取地景点缀('花坛', '商业', false).倒伏, false);
  const 公园湿 = 取地景点缀('榕树', '公园', true);
  const 公园干 = 取地景点缀('榕树', '公园', false);
  assert.ok(公园湿.落叶堆 > 公园干.落叶堆, '雨天落叶应更多');
  assert.equal(公园干.湿树皮, false);
  assert.equal(公园湿.湿树皮, true);
  assert.equal(公园干.树坑, false, '公园榕树种在草坪里不做树坑');
  assert.equal(取地景点缀('榕树', '住宅', false).树坑, true);
});

test('植被_位置种子确定且相邻位置不同', () => {
  assert.equal(位置种子(10.5, -3.25), 位置种子(10.5, -3.25));
  assert.notEqual(位置种子(10.5, -3.25), 位置种子(10.512, -3.25));
  assert.equal(位置种子(Number.NaN, 0), 位置种子(0, 0));
  for (let i = 0; i < 50; i += 1) {
    const 种子 = 位置种子(i * 3.1, i * -1.7);
    assert.ok(种子 >= 0 && 种子 < 4294967296);
    assert.ok(取个体形态(选品种('公园', (i % 10) / 10), 种子).高度米 > 0);
  }
});

test('植被_每个区域都能派出合法品种且落在品种区间', () => {
  const 区域们: 植被区域[] = ['海滨', '公园', '住宅', '商业', '码头', '郊区'];
  for (const 区域 of 区域们) {
    for (let i = 0; i < 30; i += 1) {
      const 名 = 选品种(区域, i / 30);
      const 品种 = 植被品种表[名];
      const 形态 = 取个体形态(名, 位置种子(i, i * 2));
      assert.ok(形态.高度米 >= 品种.高度米[0] && 形态.高度米 <= 品种.高度米[1]);
      assert.ok(品种适用(名, 区域), `${区域} 派出了不适用的 ${名}`);
    }
  }
});

test('街面_家具扩容到三十类以上且尺寸材质碰撞齐备', () => {
  assert.ok(街面道具表类数 >= 30);
  for (const [名, 规格] of Object.entries(街面道具表)) {
    assert.ok(规格合法(名 as 街面道具名), `${名} 规格非法`);
    assert.ok(Object.hasOwn(材质族表, 规格.族), `${名} 材质族 ${规格.族} 不存在`);
    assert.ok(规格.宽 > 0 && 规格.高 > 0 && 规格.深 > 0, `${名} 尺寸非正`);
    const 碰撞 = 取碰撞体(名);
    assert.ok(碰撞 && 碰撞.半径 > 0 && 碰撞.高 >= 0, `${名} 碰撞体非正`);
  }
});

test('街面_区域权重表覆盖全部区域且每区有足够品类', () => {
  for (const 区域 of 街面区域序) {
    const 可用 = Object.keys(街面道具表).filter((名) => 道具区域权重(名 as 街面道具名, 区域) > 0);
    assert.ok(可用.length >= 10, `${区域} 只有 ${可用.length} 类家具`);
  }
  assert.equal(道具区域权重('沙滩椅', '海滨') > 道具区域权重('沙滩椅', '机场'), true);
  assert.ok(道具区域权重('吊机', '码头') > 0);
  assert.equal(道具区域权重('吊机', '公园'), 0);
  assert.equal(归类街区('central_park'), '公园');
  assert.equal(归类街区('midtown'), '市区');
  assert.equal(归类街区('', false, false), '郊区');
});

test('街面_按小时营业且深夜可见家具更少', () => {
  for (const 名 of 夜间收摊类) assert.equal(营业中(名, 3), false, `${名} 深夜应收摊`);
  assert.equal(营业中('路灯', 3), true);
  assert.equal(道具可见('霓虹招牌', 3, true), true);
  assert.equal(道具可见('霓虹招牌', 3, false), true);
  assert.equal(道具可见('霓虹招牌', 12, false), false);
  const 数量 = (小时: number, 夜间: boolean) => Object.keys(街面道具表).filter((名) => 道具可见(名 as 街面道具名, 小时, 夜间)).length;
  assert.ok(数量(12, false) > 数量(3, true), '白天可见家具应多于深夜');
});

test('街面_小动物按区域时段出现且行为迁移合法', () => {
  assert.equal(小动物种类序.length, 5);
  for (const 种类 of 小动物种类序) {
    const 习性 = 小动物表[种类];
    for (const 区域 of 街面区域序) {
      const 密度 = 小动物密度(种类, 区域);
      assert.ok(密度 >= 0 && 密度 <= 1, `${种类}/${区域} 密度越界`);
    }
    if (小动物密度(种类, '海滨') > 0) assert.equal(小动物该出现(种类, '海滨', 12), true, `${种类} 正午应出现在海滨`);
    assert.equal(小动物该出现(种类, '机场', 3), 小动物密度(种类, '机场') > 0 && 小动物表[种类].活跃时段[0] <= 3);
    for (const 从 of 小动物行为序) {
      for (const 到 of 习性.迁移[从]) {
        assert.ok(小动物行为序.includes(到), `${种类} ${从}->${到} 非法`);
        assert.equal(迁移合法(种类, 从, 到), true);
      }
      assert.equal(迁移行为(种类, 从, '惊扰'), '受惊');
      assert.ok(小动物行为序.includes(迁移行为(种类, 从, '食物')));
      assert.ok(小动物行为序.includes(迁移行为(种类, 从, '同伴')));
    }
    assert.equal(迁移行为(种类, '觅食', '天黑'), '栖息');
    assert.equal(迁移行为(种类, '栖息', '天亮'), '觅食');
    assert.equal(迁移行为(种类, '受惊', '平静'), '游荡');
  }
  assert.equal(迁移合法('海鸥', '栖息', '觅食'), true);
  assert.equal(迁移合法('不存在的动物' as never, '觅食', '受惊'), false);
});

test('植被_客户端品种色缓存与植被图谱同源', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/树木.js', import.meta.url), 'utf8');
  let 命中 = 0;
  for (const 项 of 源码.matchAll(/品种: '([^']+)', tints: \[(0x[0-9a-f]+), (0x[0-9a-f]+), (0x[0-9a-f]+)\]/g)) {
    const 品种 = 植被品种表[项[1] as 植被品种名];
    assert.ok(品种, `树木.js 引用了不存在的品种 ${项[1]}`);
    assert.deepEqual(品种.季相, [Number(项[2]), Number(项[3]), Number(项[4])], `${项[1]} 色缓存漂移`);
    命中 += 1;
  }
  assert.equal(命中, 植被品种序.length);
});

test('街面_区域权重参与街道选型过滤', () => {
  const 公园结果 = new Set<string>();
  const 码头结果 = new Set<string>();
  for (let i = 0; i < 600; i += 1) {
    公园结果.add(选物件类型(i / 600, 1, '公园'));
    码头结果.add(选物件类型(i / 600, 1, '码头'));
  }
  assert.equal(公园结果.has('吊机'), false, '公园不该出现吊机');
  assert.equal(公园结果.has('集装箱堆'), false, '公园不该出现集装箱堆');
  assert.equal(公园结果.has('沙滩椅'), false, '公园不该出现沙滩椅');
  assert.equal(new Set(Array.from({ length: 400 }, (_, i) => 选物件类型(i / 400, 1, '机场'))).has('沙滩椅'), false, '机场不该出现沙滩椅');
  assert.ok(公园结果.has('长椅') && 码头结果.has('吊机'), '各自专有家具必须能选中');
  assert.ok(选物件类型(0.5, 0, '机场').length > 0);
});
