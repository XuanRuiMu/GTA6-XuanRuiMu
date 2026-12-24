import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 原生任务表, 设施类型表 } from '../../shared/domain/任务数据.js';
import type { 设施类型 } from '../../shared/domain/任务数据.js';
import { 全部设施类型, 按编号取锚点, 世界锚点表 } from '../../shared/domain/地点注册表.js';
import { 解析任务区域 } from '../../shared/domain/任务区域词表.js';
import { 取区域 } from '../../shared/domain/区域表.js';
import {
  单锚点任务上限,
  绑定表,
  生成全部绑定,
  按任务取绑定,
  按锚点反查任务,
  取候选池,
  取编号来源,
  全部候选编号,
  绑定统计
} from '../../shared/domain/任务地点绑定.js';

function 取位置(步骤: { 参数?: { 地点?: { 设施?: 设施类型 }; 目的地?: { 设施?: 设施类型 } } }) {
  return 步骤.参数?.地点 ?? 步骤.参数?.目的地;
}

function 步骤类型(任务: (typeof 原生任务表)[number], 步骤: (typeof 原生任务表)[number]['步骤'][number], 上一步锚点类型?: 设施类型): 设施类型 {
  return 取位置(步骤)?.设施 ?? 上一步锚点类型 ?? 任务.接取地点.设施;
}

function 有地点(步骤: (typeof 原生任务表)[number]['步骤'][number]): boolean {
  return Boolean(取位置(步骤)?.设施);
}

test('绑定表_总数为四百八十八', () => {
  const 步骤总数 = 原生任务表.reduce((合计, 任务) => 合计 + 任务.步骤.length, 0);
  assert.equal(步骤总数, 488);
  assert.equal(绑定表.length, 488);
});

test('绑定表_任务数为一百零三', () => {
  assert.equal(new Set(绑定表.map((绑定) => 绑定.任务id)).size, 103);
  assert.equal(原生任务表.length, 103);
});

test('绑定表_每条任务绑定数等于步骤数', () => {
  for (const 任务 of 原生任务表) {
    const 映射 = 按任务取绑定(任务.id);
    assert.notEqual(映射, null, `${任务.id} 没有绑定`);
    assert.equal(映射!.size, 任务.步骤.length, `${任务.id} 绑定数与步骤数不符`);
  }
});

test('绑定表_步骤序号从一开始连续', () => {
  for (const 任务 of 原生任务表) {
    const 映射 = 按任务取绑定(任务.id)!;
    for (let 序号 = 1; 序号 <= 任务.步骤.length; 序号++) assert.equal(映射.has(序号), true, `${任务.id} 缺第 ${序号} 步`);
    assert.equal(映射.size, 任务.步骤.length);
  }
});

test('绑定表_锚点编号非空', () => {
  for (const 绑定 of 绑定表) assert.equal(typeof 绑定.锚点id === 'string' && 绑定.锚点id.length > 0, true, `${绑定.任务id}#${绑定.步骤序号} 锚点为空`);
});

test('绑定表_锚点都在候选池内', () => {
  const 全集 = new Set(全部候选编号());
  for (const 绑定 of 绑定表) {
    assert.equal(全集.has(绑定.锚点id), true, `${绑定.锚点id} 不在候选池`);
    assert.equal(取候选池(绑定.设施类型).includes(绑定.锚点id), true, `${绑定.锚点id} 不属于 ${绑定.设施类型} 候选池`);
  }
});

test('绑定表_设施类型与步骤声明一致', () => {
  for (const 任务 of 原生任务表) {
    let 上一步类型: 设施类型 | undefined;
    for (const 绑定 of 绑定表.filter((项) => 项.任务id === 任务.id)) {
      const 步骤 = 任务.步骤[绑定.步骤序号 - 1];
      assert.equal(绑定.原型, 步骤.原型);
      assert.equal(绑定.设施类型, 步骤类型(任务, 步骤, 上一步类型), `${任务.id}#${绑定.步骤序号} 类型不一致`);
      上一步类型 = 按编号取锚点(绑定.锚点id)!.设施类型;
    }
  }
});

test('绑定表_无地点步骤沿用上一步锚点不再跨图回基础点', () => {
  let 有据点任务数 = 0;
  for (const 任务 of 原生任务表) {
    const 映射 = 按任务取绑定(任务.id)!;
    const 无地点序号 = 任务.步骤.map((步骤, 下标) => ({ 步骤, 序号: 下标 + 1 })).filter((项) => !有地点(项.步骤)).map((项) => 项.序号);
    if (!无地点序号.length) continue;
    有据点任务数++;
    for (const 序号 of 无地点序号) {
      if (序号 === 1) {
        assert.equal(取候选池(任务.接取地点.设施).includes(映射.get(序号)!), true, `${任务.id} 首步无地点时必须落在接取地点池`);
        continue;
      }
      assert.equal(映射.get(序号), 映射.get(序号 - 1), `${任务.id}#${序号} 无地点步骤应沿用上一步锚点`);
    }
  }
  assert.ok(有据点任务数 >= 40, `只有 ${有据点任务数} 条任务有无地点步骤`);
});

test('绑定表_第一步锚点属于接取地点类型池', () => {
  for (const 任务 of 原生任务表) {
    const 映射 = 按任务取绑定(任务.id)!;
    const 首步 = 任务.步骤[0];
    const 期望类型 = 取位置(首步)?.设施;
    if (!期望类型) {
      assert.equal(取候选池(任务.接取地点.设施).includes(映射.get(1)!), true, `${任务.id} 首步锚点不在 ${任务.接取地点.设施} 池`);
      continue;
    }
    assert.equal(取候选池(期望类型).includes(映射.get(1)!), true, `${任务.id} 首步锚点不在 ${期望类型} 池`);
  }
});

test('绑定表_任务顺序与任务数据一致', () => {
  const 顺序: string[] = [];
  for (const 绑定 of 绑定表) if (顺序[顺序.length - 1] !== 绑定.任务id) 顺序.push(绑定.任务id);
  assert.deepEqual(顺序, 原生任务表.map((任务) => 任务.id));
  for (const 任务 of 原生任务表) {
    const 本任务 = 绑定表.filter((绑定) => 绑定.任务id === 任务.id).map((绑定) => 绑定.步骤序号);
    assert.deepEqual(本任务, Array.from({ length: 任务.步骤.length }, (_, 下标) => 下标 + 1));
  }
});

test('绑定表_生成函数两次结果完全一致', () => {
  assert.deepEqual(生成全部绑定(), 生成全部绑定());
});

test('绑定表_与生成函数结果一致', () => {
  assert.deepEqual(绑定表, 生成全部绑定());
});

test('绑定表_单锚点任务上限为十', () => {
  assert.equal(单锚点任务上限, 10);
});

test('绑定表_单锚点占用不超过上限', () => {
  const 占用 = new Map<string, Set<string>>();
  for (const 绑定 of 绑定表) {
    const 集合 = 占用.get(绑定.锚点id);
    if (集合) 集合.add(绑定.任务id);
    else 占用.set(绑定.锚点id, new Set([绑定.任务id]));
  }
  for (const [锚点, 任务们] of 占用) assert.equal(任务们.size <= 单锚点任务上限, true, `${锚点} 被 ${任务们.size} 条任务占用`);
});

test('绑定表_同任务重复锚点只在允许情形', () => {
  for (const 任务 of 原生任务表) {
    const 映射 = 按任务取绑定(任务.id)!;
    const 每类型步骤数 = new Map<string, number>();
    for (const 步骤 of 任务.步骤) {
      const 类型 = 步骤类型(任务, 步骤);
      每类型步骤数.set(类型, (每类型步骤数.get(类型) ?? 0) + 1);
    }
    const 分组 = new Map<string, number[]>();
    for (const [序号, 锚点] of 映射) {
      const 组 = 分组.get(锚点);
      if (组) 组.push(序号);
      else 分组.set(锚点, [序号]);
    }
    for (const [锚点, 序号们] of 分组) {
      if (序号们.length === 1) continue;
      const 允许 = 序号们.some((序号) => {
        const 步骤 = 任务.步骤[序号 - 1];
        const 类型 = 步骤类型(任务, 步骤);
        const 池不足 = (每类型步骤数.get(类型) ?? 0) > 取候选池(类型).length;
        return !有地点(步骤) || 步骤.原型 === '送达' || 池不足;
      });
      assert.equal(允许, true, `${任务.id} 在 ${锚点} 上重复占用 ${序号们.join(',')} 但不在允许情形`);
    }
  }
});

test('绑定表_送达步骤回到同类型首锚点', () => {
  let 对数 = 0;
  for (const 任务 of 原生任务表) {
    const 映射 = 按任务取绑定(任务.id)!;
    const 首锚点 = new Map<string, string>();
    任务.步骤.forEach((步骤, 下标) => {
      const 类型 = 步骤类型(任务, 步骤);
      const 锚点 = 映射.get(下标 + 1)!;
      if (步骤.原型 === '送达' && 首锚点.has(类型)) {
        对数++;
        assert.equal(锚点, 首锚点.get(类型), `${任务.id}#${下标 + 1} 送达未回到 ${类型} 首锚点`);
      }
      if (!首锚点.has(类型)) 首锚点.set(类型, 锚点);
    });
  }
  assert.ok(对数 >= 3, `只找到 ${对数} 对送达回访`);
});

test('反查_与正向一致', () => {
  for (const 任务 of 原生任务表) {
    for (const [, 锚点] of 按任务取绑定(任务.id)!) assert.equal(按锚点反查任务(锚点).includes(任务.id), true, `${锚点} 反查不到 ${任务.id}`);
  }
  const 正向 = new Map<string, Set<string>>();
  for (const 绑定 of 绑定表) {
    const 集合 = 正向.get(绑定.锚点id);
    if (集合) 集合.add(绑定.任务id);
    else 正向.set(绑定.锚点id, new Set([绑定.任务id]));
  }
  for (const [锚点, 任务们] of 正向) assert.deepEqual([...按锚点反查任务(锚点)].sort(), [...任务们].sort());
});

test('反查_未知锚点返回空数组', () => {
  assert.deepEqual(按锚点反查任务('不存在的锚点'), []);
  assert.deepEqual(按锚点反查任务(''), []);
  assert.deepEqual(按锚点反查任务(null), []);
  assert.deepEqual(按锚点反查任务(undefined), []);
});

test('按任务取绑定_未知任务返回空', () => {
  assert.equal(按任务取绑定('不存在的任务'), null);
  assert.equal(按任务取绑定(''), null);
  assert.equal(按任务取绑定(undefined), null);
  assert.equal(按任务取绑定(42), null);
});

test('统计_总绑定数与任务数', () => {
  const 统计 = 绑定统计();
  assert.equal(统计.总绑定数, 488);
  assert.equal(统计.任务数, 103);
});

test('统计_每锚点任务数与绑定一致', () => {
  const 统计 = 绑定统计();
  const 期望 = new Map<string, number>();
  for (const 绑定 of 绑定表) {
    const 集合 = new Set(绑定表.filter((项) => 项.锚点id === 绑定.锚点id).map((项) => 项.任务id));
    期望.set(绑定.锚点id, 集合.size);
  }
  for (const 项 of 统计.每锚点任务数) assert.equal(项.任务数, 期望.get(项.锚点id) ?? 0, `${项.锚点id} 任务数不符`);
  assert.equal(统计.占用锚点数, 期望.size);
  assert.equal(统计.每锚点任务数.length, 统计.候选锚点数);
});

test('统计_最热降序且不超过十条', () => {
  const 统计 = 绑定统计();
  assert.ok(统计.最热.length <= 10);
  for (let 下标 = 1; 下标 < 统计.最热.length; 下标++) assert.ok(统计.最热[下标 - 1].任务数 >= 统计.最热[下标].任务数, '最热未降序');
  assert.deepEqual(统计.最热, 统计.每锚点任务数.slice(0, 统计.最热.length));
  assert.ok(统计.最热[0].任务数 <= 单锚点任务上限);
});

test('统计_空锚点不含已使用编号', () => {
  const 统计 = 绑定统计();
  const 已用 = new Set(绑定表.map((绑定) => 绑定.锚点id));
  for (const 编号 of 统计.空锚点) assert.equal(已用.has(编号), false, `${编号} 已使用却算空`);
  assert.equal(统计.空锚点.length, 统计.候选锚点数 - 已用.size);
});

test('绑定表_每条锚点都能被按编号取锚点解析', () => {
  for (const 绑定 of 绑定表) {
    const 锚点 = 按编号取锚点(绑定.锚点id);
    assert.ok(锚点, `${绑定.任务id}#${绑定.步骤序号} 的锚点 ${绑定.锚点id} 不可解析`);
    assert.equal(Number.isFinite(锚点!.x) && Number.isFinite(锚点!.z), true);
  }
});

test('绑定表_锚点设施类型与步骤要求类型一致', () => {
  for (const 绑定 of 绑定表) {
    const 锚点 = 按编号取锚点(绑定.锚点id)!;
    assert.equal(锚点.设施类型 === 绑定.设施类型 || 锚点.兼用类型.includes(绑定.设施类型), true, `${绑定.任务id}#${绑定.步骤序号} 要求 ${绑定.设施类型} 实得 ${锚点.设施类型}`);
  }
});

test('绑定表_迁移过的任务不再指到玩法场地', () => {
  const 场地 = new Set(['台球-单人-4', '台球-单人-3', '台球-单人-1', '台球-对赌-5', '传统高尔夫-叶链']);
  for (const 绑定 of 绑定表) assert.equal(场地.has(绑定.锚点id), false, `${绑定.任务id}#${绑定.步骤序号} 仍绑在 ${绑定.锚点id}`);
});

test('绑定表_小游戏步骤的玩法 id 都在玩法注册表里', async () => {
  const { 玩法定义表 } = await import('../../shared/domain/玩法领域.js');
  for (const 任务 of 原生任务表) {
    任务.步骤.forEach((步骤, 序号) => {
      if (步骤.原型 !== '小游戏') return;
      assert.equal(Object.hasOwn(玩法定义表, String(步骤.参数.玩法)), true, `${任务.id}#${序号 + 1} 的玩法 ${步骤.参数.玩法} 不在玩法定义表`);
    });
  }
});

test('统计_候选锚点数与全部候选编号一致', () => {
  const 全部 = 全部候选编号();
  const 统计 = 绑定统计();
  assert.equal(统计.候选锚点数, 全部.length);
  assert.equal(new Set(全部).size, 全部.length);
});

test('候选池_六十三类型都不为空', () => {
  assert.equal(全部设施类型.length, 63);
  assert.deepEqual([...全部设施类型].sort(), [...设施类型表].sort());
  for (const 类型 of 设施类型表) assert.ok(取候选池(类型).length > 0, `${类型} 候选池为空`);
});

test('候选池_无重复编号', () => {
  for (const 类型 of 设施类型表) {
    const 池 = 取候选池(类型);
    assert.equal(new Set(池).size, 池.length, `${类型} 候选池有重复`);
  }
});

test('编号来源_每个候选编号都有来源', () => {
  for (const 编号 of 全部候选编号()) {
    const 来源 = 取编号来源(编号);
    assert.equal(typeof 来源 === 'string' && 来源!.length > 0, true, `${编号} 缺来源`);
  }
  assert.equal(取编号来源('BianLiDian'), '商店表');
  assert.equal(取编号来源('gwb'), 'city-config:外围桥梁');
  assert.equal(取编号来源('不存在'), null);
});

test('跨章节_各章使用锚点数不少于十', () => {
  const 每章 = new Map<number, Set<string>>();
  for (const 任务 of 原生任务表) {
    const 集合 = 每章.get(任务.章节) ?? new Set<string>();
    for (const [, 锚点] of 按任务取绑定(任务.id)!) 集合.add(锚点);
    每章.set(任务.章节, 集合);
  }
  assert.equal(每章.size, 5);
  for (const [章节, 集合] of 每章) assert.ok(集合.size >= 10, `第 ${章节} 章只用了 ${集合.size} 个锚点`);
});

test('绑定表_至少使用一个现有商店编号', () => {
  const 商店编号 = 绑定表.map((绑定) => 绑定.锚点id).filter((编号) => 取编号来源(编号) === '商店表');
  assert.ok(new Set(商店编号).size >= 1);
});

test('绑定表_区域过滤优先同区域锚点', () => {
  const 占用 = new Map<string, Set<string>>();
  for (const 绑定 of 绑定表) {
    const 集合 = 占用.get(绑定.锚点id) ?? new Set<string>();
    集合.add(绑定.任务id);
    占用.set(绑定.锚点id, 集合);
  }
  let 无候选 = 0;
  let 已用尽 = 0;
  for (const 任务 of 原生任务表) {
    const 已用 = new Set<string>();
    任务.步骤.forEach((步骤, 下标) => {
      const 位置 = 取位置(步骤);
      const 绑定 = 绑定表.find((项) => 项.任务id === 任务.id && 项.步骤序号 === 下标 + 1)!;
      const 锚点 = 按编号取锚点(绑定.锚点id)!;
      if (位置?.设施) {
        const 词条 = 解析任务区域((位置 as { 区域?: string }).区域);
        assert.ok(词条, `${任务.id}#${下标 + 1} 区域描述未入词表`);
        const 区 = 取区域(锚点.x, 锚点.z)?.id;
        if (区 !== 词条!.区域) {
          const 同区 = 世界锚点表.filter((候选) => 候选.设施类型 === 绑定.设施类型 && 取区域(候选.x, 候选.z)?.id === 词条!.区域);
          if (同区.length === 0) 无候选++;
          else {
            const 可用 = 同区.filter((候选) => !已用.has(候选.id) && (占用.get(候选.id)?.size ?? 0) < 单锚点任务上限);
            if (可用.length > 0) assert.fail(`${任务.id}#${下标 + 1} 越区到 ${绑定.锚点id} 但同区还有可用锚点`);
            已用尽++;
          }
        }
      }
      已用.add(绑定.锚点id);
    });
  }
  assert.equal(无候选, 8);
  assert.equal(已用尽, 14);
  assert.equal(无候选 + 已用尽, 22);
});

test('绑定表_语义地标优先命中', () => {
  let 命中数 = 0;
  for (const 任务 of 原生任务表) {
    任务.步骤.forEach((步骤, 下标) => {
      const 位置 = 取位置(步骤);
      if (!位置?.设施) return;
      const 词条 = 解析任务区域((位置 as { 区域?: string }).区域);
      if (!词条) return;
      const 绑定 = 绑定表.find((项) => 项.任务id === 任务.id && 项.步骤序号 === 下标 + 1)!;
      const 锚点 = 按编号取锚点(绑定.锚点id)!;
      if (锚点.派生依据.includes(词条.语义地标)) 命中数++;
    });
  }
  assert.equal(命中数, 63);
  const 命中锚点 = new Set(绑定表.map((绑定) => 绑定.锚点id));
  for (const id of ['jianYu01', 'canTing01', 'jiuDian01', 'xinHaoTa01', 'jiChang01', 'yiYuan01', 'yeDian01']) {
    assert.equal(命中锚点.has(id), true, `语义地标锚点 ${id} 未被任何任务绑定`);
  }
});
