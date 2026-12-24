import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 地点锚点表, 地点锚点总数, 全部设施类型, 类型规格表, 现有来源声明, 按类型取锚点, 按编号取锚点, 最近锚点, 类型覆盖表 } from '../../shared/domain/地点注册表.js';
import { 设施类型表 } from '../../shared/domain/任务数据.js';
import { 城市边界, 约束世界坐标, 是可行走陆地, 是水域坐标 } from '../../shared/domain/罪恶都市世界.js';
import { 强制发现点坐标表 } from '../../shared/domain/世界锚点派生.js';
import { 取区域 } from '../../shared/domain/区域表.js';
import { 水面高度 } from '../../shared/domain/罪恶都市世界.js';
import { 室内场所表, 室内场所序列 } from '../../shared/domain/室内场所.js';
import {
  场所锚点对应表,
  场所锚点缺口,
  场所锚点容差,
  锚点场所对应表,
  锚点场所缺口,
  室内锚点表,
  场所设施类型表
} from '../../shared/domain/地点注册表.js';

const 岸边类型 = new Set(['码头', '船厂', '海岸警卫队基地']);
const 派生锚点 = 地点锚点表.filter((锚点) => 锚点.来源 === '当前街区派生的可玩数据');
const 既有锚点 = 地点锚点表.filter((锚点) => 锚点.来源 === '既有注册表');

function 距离(甲: { x: number; z: number }, 乙: { x: number; z: number }): number {
  return Math.hypot(甲.x - 乙.x, 甲.z - 乙.z);
}

test('地点锚点表_派生锚点加既有注册表锚点', () => {
  assert.equal(派生锚点.length, 113);
  assert.equal(既有锚点.length, 79);
  assert.equal(地点锚点总数, 192);
  assert.equal(地点锚点表.length, 192);
});

test('既有锚点_都带来源注册表且坐标可用', () => {
  for (const 锚点 of 既有锚点) {
    assert.equal(typeof 锚点.来源注册表, 'string', `${锚点.id} 缺少来源注册表`);
    assert.equal(Number.isFinite(锚点.x) && Number.isFinite(锚点.z), true, `${锚点.id} 坐标无效`);
    assert.equal(锚点.半径 > 0, true, `${锚点.id} 半径非正`);
  }
});

test('全部设施类型_与任务数据的设施类型表完全对齐', () => {
  const 本地 = [...全部设施类型].sort();
  const 官方 = [...设施类型表].sort();
  assert.deepEqual(本地, 官方);
  assert.equal(本地.length, 63);
});

test('每个设施类型_至少有一个锚点或一条现有来源声明', () => {
  for (const 类型 of 设施类型表) {
    const 锚点数 = 按类型取锚点(类型).length;
    const 声明 = 现有来源声明[类型];
    assert.equal(锚点数 > 0 || typeof 声明 === 'string', true, `${类型} 既没有锚点也没有来源声明`);
  }
});

test('类型规格表_覆盖全部六十三个类型', () => {
  assert.equal(Object.keys(类型规格表).length, 63);
  for (const 类型 of 设施类型表) assert.equal(Object.hasOwn(类型规格表, 类型), true, `${类型} 缺少类型规格`);
});

test('锚点编号_全表唯一', () => {
  const 编号 = new Set(地点锚点表.map((锚点) => 锚点.id));
  assert.equal(编号.size, 地点锚点表.length);
});

test('锚点编号_符合驼峰拼音加两位序号', () => {
  for (const 锚点 of 派生锚点) {
    assert.match(锚点.id, /^[a-z][a-zA-Z]*\d{2}$/, `${锚点.id} 不符合驼峰拼音加两位序号`);
  }
});

test('锚点编号_前缀与设施类型规格一致', () => {
  for (const 锚点 of 派生锚点) {
    assert.equal(锚点.id.startsWith(类型规格表[锚点.设施类型].前缀), true, `${锚点.id} 前缀不匹配`);
  }
});

test('锚点坐标_在约束世界坐标后保持不变', () => {
  for (const 锚点 of 派生锚点) {
    const 约束 = 约束世界坐标({ x: 锚点.x, z: 锚点.z });
    assert.equal(约束.x, 锚点.x, `${锚点.id} 的 x 不在陆地约束内`);
    assert.equal(约束.z, 锚点.z, `${锚点.id} 的 z 不在陆地约束内`);
  }
});

test('锚点坐标_都在城市边界内', () => {
  for (const 锚点 of 派生锚点) {
    assert.equal(锚点.x >= 城市边界.最小X && 锚点.x <= 城市边界.最大X, true, `${锚点.id} 越界`);
    assert.equal(锚点.z >= 城市边界.最小Z && 锚点.z <= 城市边界.最大Z, true, `${锚点.id} 越界`);
  }
});

test('派生锚点_都落在可行走陆地', () => {
  for (const 锚点 of 派生锚点) {
    assert.equal(是可行走陆地({ x: 锚点.x, z: 锚点.z }), true, `${锚点.id} 不在可行走陆地`);
  }
});

test('非岸边类型_锚点不在水域', () => {
  for (const 锚点 of 派生锚点) {
    if (岸边类型.has(锚点.设施类型)) continue;
    assert.equal(是水域坐标({ x: 锚点.x, y: 水面高度, z: 锚点.z }), false, `${锚点.id} 落在水里`);
  }
});

test('岸边类型_锚点贴岸且不超过三十米', () => {
  assert.equal(强制发现点坐标表.length, 9);
  for (const 锚点 of 派生锚点) {
    if (!岸边类型.has(锚点.设施类型)) continue;
    const 最近 = Math.min(...强制发现点坐标表.map((点) => 距离(锚点, 点)));
    assert.equal(最近 <= 30, true, `${锚点.id} 离岸线太远：${最近.toFixed(1)}`);
  }
});

test('场所设施类型表_五十七键且四十四对类型一致', () => {
  assert.equal(Object.keys(场所设施类型表).length, 57);
  for (const 编号 of 室内场所序列) assert.equal(typeof 场所设施类型表[编号], 'string', `${编号} 缺少场所设施类型`);
  const 对 = 场所锚点对应表.filter((项) => 项.方式 !== '缺锚点');
  assert.equal(对.length, 44);
  assert.equal(对.filter((项) => 项.类型一致).length, 44);
  assert.equal(场所锚点缺口.length, 13);
});

test('同类派生锚点_间距不小于二十四米', () => {
  for (const 类型 of 设施类型表) {
    const 列表 = 按类型取锚点(类型).filter((锚点) => 锚点.来源 === '当前街区派生的可玩数据');
    for (let 甲 = 0; 甲 < 列表.length; 甲++) {
      for (let 乙 = 甲 + 1; 乙 < 列表.length; 乙++) {
        assert.equal(距离(列表[甲], 列表[乙]) >= 24, true, `${列表[甲].id} 与 ${列表[乙].id} 过近`);
      }
    }
  }
});

test('不同类派生锚点_间距不小于十米', () => {
  for (let 甲 = 0; 甲 < 派生锚点.length; 甲++) {
    for (let 乙 = 甲 + 1; 乙 < 派生锚点.length; 乙++) {
      const 前 = 派生锚点[甲];
      const 后 = 派生锚点[乙];
      assert.equal(距离(前, 后) >= 10, true, `${前.id} 与 ${后.id} 过近`);
    }
  }
});

test('每个派生锚点_都带派生规则编号', () => {
  for (const 锚点 of 派生锚点) {
    assert.equal(锚点.派生规则.length >= 1, true, `${锚点.id} 没有派生规则`);
    for (const 规则 of 锚点.派生规则) assert.match(规则, /^R[1-8]$/, `${锚点.id} 的规则 ${规则} 不在 R1-R8`);
  }
});

test('每个派生锚点_都带派生依据文字', () => {
  for (const 锚点 of 派生锚点) {
    assert.equal(锚点.派生依据.length >= 10, true, `${锚点.id} 的派生依据过短`);
  }
});

test('每个派生锚点_来源字段统一', () => {
  for (const 锚点 of 派生锚点) assert.equal(锚点.来源, '当前街区派生的可玩数据');
  for (const 锚点 of 既有锚点) assert.equal(锚点.来源, '既有注册表');
});

test('每个锚点_半径为正数且室内与需要几何为布尔', () => {
  for (const 锚点 of 地点锚点表) {
    assert.equal(锚点.半径 > 0, true, `${锚点.id} 半径非正`);
    assert.equal(typeof 锚点.室内, 'boolean');
    assert.equal(typeof 锚点.需要几何, 'boolean');
  }
});

test('按类型取锚点_派生数量与类型规格一致', () => {
  for (const 类型 of 全部设施类型) {
    const 派生 = 按类型取锚点(类型).filter((锚点) => 锚点.来源 === '当前街区派生的可玩数据');
    assert.equal(派生.length, 类型规格表[类型].新增数, `${类型} 的派生锚点数与规格不一致`);
  }
});

test('按类型取锚点_每条都属于该类型', () => {
  for (const 类型 of 全部设施类型) {
    for (const 锚点 of 按类型取锚点(类型)) assert.equal(锚点.设施类型, 类型);
  }
});

test('按编号取锚点_命中与未命中', () => {
  const 首个 = 地点锚点表[0];
  assert.equal(按编号取锚点(首个.id)?.id, 首个.id);
  assert.equal(按编号取锚点('cunZaiBuDao99'), null);
  assert.equal(按编号取锚点(null), null);
  assert.equal(按编号取锚点(123), null);
});

test('最近锚点_返回几何最近的一条', () => {
  const 列表 = 按类型取锚点('住宅');
  const 目标 = 列表[列表.length - 1];
  const 结果 = 最近锚点('住宅', 目标.x + 3, 目标.z + 4);
  assert.equal(结果?.id, 目标.id);
});

test('最近锚点_超出最大距离返回空', () => {
  const 目标 = 按类型取锚点('住宅')[0];
  assert.equal(最近锚点('住宅', 目标.x + 400, 目标.z + 400, 0.5), null);
  assert.equal(最近锚点('住宅', Number.NaN, 0), null);
});

test('不足类型_派生补齐数量正确', () => {
  const 派生数 = (类型: Parameters<typeof 按类型取锚点>[0]) => 按类型取锚点(类型).filter((锚点) => 锚点.来源 === '当前街区派生的可玩数据').length;
  assert.equal(派生数('便利店'), 1);
  assert.equal(派生数('停机坪'), 1);
  assert.equal(派生数('机场'), 1);
  assert.equal(派生数('珠宝店'), 2);
  assert.equal(派生数('码头'), 5);
  assert.equal(派生数('银行'), 1);
});

test('已有类型_来源声明指向现有注册表', () => {
  assert.equal(现有来源声明['古董店'], '商店表:DangPu');
  assert.equal(现有来源声明['咖啡店'], '商店表:BianLiDian');
  assert.equal(现有来源声明['折扣店'], '商店表:BianLiDian');
  assert.equal(现有来源声明['市区道路'], 'city-config:全部大道表+全部街道表');
  assert.equal(现有来源声明['水域'], '潜水领域:发现注册表');
  assert.equal(现有来源声明['活动场地'], '玩法领域:玩法定义表');
  assert.equal(现有来源声明['街区'], '罪恶都市世界:目的地注册表');
  assert.equal(现有来源声明['街道'], 'city-config:全部街道表');
  assert.equal(现有来源声明['西桥'], 'city-config:外围桥梁.gwb');
  assert.equal(现有来源声明['钓点'], '玩法领域:玩法定义表.钓鱼');
});

test('不足类型锚点_来源注册表指向被补齐的现有注册表', () => {
  assert.equal(按类型取锚点('便利店')[0].来源注册表, '商店表:BianLiDian');
  assert.equal(按类型取锚点('珠宝店')[0].来源注册表, '商店表:ZhuBaoDian');
  assert.equal(按类型取锚点('码头')[0].来源注册表, '目的地注册表:matou');
  assert.equal(按类型取锚点('银行')[0].来源注册表, '商店表:XiaoYinHang+商店表:DaJinKu');
});

test('需新建类型锚点_来源注册表为空', () => {
  assert.equal(按类型取锚点('住宅')[0].来源注册表, null);
  assert.equal(按类型取锚点('酒店')[0].来源注册表, null);
  assert.equal(按类型取锚点('码头')[0].来源注册表 === null, false);
});

test('类型覆盖表_覆盖全部类型且计数与查询一致', () => {
  const 覆盖 = 类型覆盖表();
  assert.equal(覆盖.length, 63);
  for (const 项 of 覆盖) {
    assert.equal(项.锚点数, 按类型取锚点(项.设施类型).length);
    assert.equal(项.来源注册表, 现有来源声明[项.设施类型] ?? null);
  }
});

test('场所锚点对应表_每个可进入场所都有唯一对应或显式缺口', () => {
  assert.equal(场所锚点对应表.length, 室内场所序列.length);
  assert.equal(new Set(场所锚点对应表.map((项) => 项.场所)).size, 场所锚点对应表.length);
  const 锚点集 = 场所锚点对应表.map((项) => 项.锚点).filter((值): 值 is string => 值 !== null);
  assert.equal(new Set(锚点集).size, 锚点集.length, '一个锚点不得对应多个场所');
  for (const 项 of 场所锚点对应表) {
    assert.ok(室内场所表[项.场所], `${项.场所} 必须在室内场所表里`);
    assert.equal(项.设施类型, 场所设施类型表[项.场所] ?? null);
    if (!项.锚点) {
      assert.equal(项.方式, '缺锚点');
      assert.equal(项.距离, Infinity);
      continue;
    }
    const 锚点 = 按编号取锚点(项.锚点);
    assert.ok(锚点, `${项.锚点} 必须是已登记锚点`);
    assert.equal(锚点.室内, true);
    const 距离 = Math.hypot(锚点.x - 室内场所表[项.场所].锚点.x, 锚点.z - 室内场所表[项.场所].锚点.z);
    assert.ok(Math.abs(距离 - 项.距离) < 1e-6, `${项.场所} 的锚点距离不一致`);
    assert.ok(项.距离 <= 场所锚点容差, `${项.场所} 的锚点超出容差`);
    assert.equal(项.方式, 距离 <= 1 ? '同址' : '就近');
  }
  assert.equal(场所锚点缺口.length, 场所锚点对应表.filter((项) => 项.方式 === '缺锚点').length);
});

test('锚点场所对应表_每个室内锚点都有场所或显式列为预留', () => {
  assert.equal(锚点场所对应表.length, 室内锚点表.length);
  assert.equal(锚点场所缺口.length, 锚点场所对应表.filter((项) => 项.场所 === null).length);
  for (const 项 of 锚点场所对应表) {
    if (!项.场所) continue;
    const 对应 = 场所锚点对应表.find((条) => 条.场所 === 项.场所);
    assert.ok(对应, `${项.场所} 必须在场所锚点对应表里`);
    assert.equal(对应.锚点, 项.锚点);
  }
});

test('派生锚点_语义地标与权重落点分工明确', () => {
  const 派生 = 地点锚点表.filter((锚点) => 锚点.来源 === '当前街区派生的可玩数据');
  const 语义 = 派生.filter((锚点) => 锚点.派生依据.includes('语义地标优先'));
  const 权重 = 派生.filter((锚点) => 锚点.派生依据.includes('按主区域权重落'));
  const 岸边 = 派生.filter((锚点) => 锚点.派生依据.startsWith('R4 岸边锚点'));
  assert.equal(语义.length, 91);
  assert.equal(权重.length, 15);
  assert.equal(岸边.length, 7);
  assert.equal(语义.length + 权重.length + 岸边.length, 113);
  const 权重区: Record<string, number> = {};
  for (const 锚点 of 权重) {
    const 区 = 取区域(锚点.x, 锚点.z)?.id ?? '未知';
    权重区[区] = (权重区[区] ?? 0) + 1;
  }
  assert.deepEqual(权重区, { 罪恶都市: 12, 雷奥尼达群岛: 2, 草河: 1 });
  const 住宅 = 派生.filter((锚点) => 锚点.设施类型 === '住宅');
  assert.equal(住宅.length, 10);
  assert.equal(住宅.filter((锚点) => 取区域(锚点.x, 锚点.z)?.id === '罪恶都市').length, 6);
  assert.equal(住宅.filter((锚点) => 取区域(锚点.x, 锚点.z)?.id === '雷奥尼达群岛').length, 4);
});
