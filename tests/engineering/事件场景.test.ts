import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  随机事件呈现,
  事件建造表,
  取场景建造器,
  取现场残留,
  取现场交互点,
  取现场预算
} from '../../client/world/js/随机事件呈现.js';
import { 全部随机事件定义表, 随机事件新增表, 新增事件类型表 } from '../../shared/domain/随机事件.js';
import { 取随机事件场景表现, 随机事件类型表现表 } from '../../shared/domain/随机事件表现.js';
import { 布放街道树木, 判定植被区域, 取区域品种, 区域品种表 } from '../../client/world/js/树木布点.js';
import { 植被品种序, 海滨风摆加成, 参考风速米每秒 } from '../../shared/domain/植被图谱.js';
import { 取树木风摆振幅, 树木风摆振幅 } from '../../client/world/js/TSL材质.js';
import { 创建树阵 } from '../../client/world/js/树木.js';
import {
  取岸线边界纵坐标,
  取大道横坐标,
  取街道纵坐标,
  洛克里奇公园范围
} from '../../client/world/js/城市配置.js';

const 全部类别 = 全部随机事件定义表.map(定义 => 定义.类别);
const 新类别 = ['街头艺人', '卖假货摊贩', '追债', '宠物走失', '游轮靠岸', '施工封路', '消防演练', '车友聚会'];
const 旧兜底 = new Set(['建斗殴', '建翻车', '建故障车']);

function 假场景() {
  const 项们 = new Set();
  return {
    项们,
    add(项: unknown) { 项们.add(项); },
    remove(项: unknown) { 项们.delete(项); }
  };
}

function 建呈现() {
  const 场景 = 假场景();
  const 呈现 = new 随机事件呈现({ 场景, 取地面高度: () => 0 });
  return { 场景, 呈现 };
}

function 建现场(类别: string) {
  const { 场景, 呈现 } = 建呈现();
  const id = `random-${类别}`;
  呈现.同步场景([{ id, 类别, x: 20, z: 20, 阶段: '进行中' }]);
  const 记录 = 呈现.场景表.get(id) as { 组: any; 已介入: boolean; 处置方式: string | null };
  return { 场景, 呈现, 记录, id };
}

test('事件场景_十五类基线各有专属建造器且新增类别全部落到类型表现', () => {
  assert.equal(全部类别.length, 70);
  assert.equal(Object.keys(事件建造表).length, 15);
  const 基线类别 = 全部类别.filter((类别) => Object.hasOwn(事件建造表, 类别));
  assert.equal(基线类别.length, 15);
  for (const 类别 of 新类别) {
    const 建造器 = 取场景建造器(类别);
    assert.ok(建造器, `${类别} 取不到建造器`);
    assert.ok(!旧兜底.has(建造器.名称), `${类别} 仍借用旧兜底 ${建造器.名称}`);
    assert.equal(建造器.名称, `建${类别}`);
  }
  assert.equal(随机事件新增表.length, 55);
  assert.equal(Object.keys(随机事件类型表现表).length, 20);
  const 类型集 = new Set(Object.values(新增事件类型表));
  assert.equal(类型集.size, 20);
  for (const 定义 of 随机事件新增表) {
    const 表现 = 取随机事件场景表现(定义.类别);
    assert.ok(表现, `${定义.类别} 没有表现`);
    assert.equal(表现!.名称键, `随机事件.${定义.类别}`);
    assert.ok(['警车', '斗殴', '翻车', '运钞车', '故障车'].includes(表现!.标志), `${定义.类别} 标志非法`);
    assert.equal(表现!.结果键.参与, `随机事件.${定义.id}.选项.帮忙`);
    assert.ok(类型集.has(定义.类型), `${定义.类别} 类型 ${定义.类型} 不在类型集`);
    assert.equal(新增事件类型表[定义.类别], 定义.类型);
  }
  assert.equal(Object.keys(新增事件类型表).length, 55);
  const 旧表: Array<[string, string]> = [
    ['街头抢劫', '建斗殴'],
    ['街头斗殴', '建斗殴'],
    ['运钞车被劫', '建运钞车'],
    ['翻车事故', '建翻车'],
    ['警车追逐', '建警车'],
    ['故障车求救', '建故障车'],
    ['抛锚面包车', '建故障车']
  ];
  for (const [类别, 名称] of 旧表) assert.equal(取场景建造器(类别)?.名称, 名称);
});

test('事件场景_每类现场道具与角色都在预算内', () => {
  for (const 定义 of 全部随机事件定义表) {
    const { 呈现, 记录 } = 建现场(定义.类别);
    const 预算 = 记录.组.userData.现场预算;
    assert.ok(预算, `${定义.类别} 没有现场预算`);
    assert.equal(预算.类别, 定义.类别);
    assert.ok(预算.道具数 > 0 && 预算.道具数 <= 预算.道具上限, `${定义.类别} 道具 ${预算.道具数}/${预算.道具上限}`);
    assert.ok(预算.角色数 <= 预算.角色上限, `${定义.类别} 角色 ${预算.角色数}/${预算.角色上限}`);
    assert.ok(预算.道具上限 <= 64 && 预算.角色上限 <= 8, `${定义.类别} 预算过松`);
    呈现.销毁();
  }
});

test('事件场景_八类新事件都有成规模的道具与角色', () => {
  for (const 类别 of 新类别) {
    const { 呈现, 记录 } = 建现场(类别);
    const 预算 = 记录.组.userData.现场预算;
    assert.ok(预算.道具数 >= 15, `${类别} 道具只有 ${预算.道具数}`);
    assert.ok(预算.角色数 >= 2, `${类别} 角色只有 ${预算.角色数}`);
    呈现.销毁();
  }
});

test('事件场景_新增五十五类按类型建成有料的现场', () => {
  for (const 定义 of 随机事件新增表) {
    const { 呈现, 记录 } = 建现场(定义.类别);
    const 预算 = 记录.组.userData.现场预算;
    assert.ok(预算.道具数 >= 6, `${定义.类别} 道具只有 ${预算.道具数}`);
    assert.ok(预算.角色数 >= 2, `${定义.类别} 角色只有 ${预算.角色数}`);
    const 点们 = 取现场交互点(记录.组);
    assert.ok(点们.length >= 2, `${定义.类别} 交互点只有 ${点们.length}`);
    for (const 点 of 点们) {
      assert.ok(点.文本 && 点.文本.length > 0, `${定义.类别} 交互点缺文本`);
      assert.ok(Math.hypot(点.位置[0], 点.位置[2]) <= 预算.半径米, `${定义.类别} 交互点越界`);
    }
    呈现.销毁();
  }
});

test('事件场景_现场半径为正且落在观察与可见范围内', () => {
  for (const 定义 of 全部随机事件定义表) {
    const 半径 = 取现场预算(定义.类别).半径米;
    assert.ok(半径 > 0, `${定义.类别} 半径为 ${半径}`);
    assert.ok(半径 >= 定义.观察半径米, `${定义.类别} 半径 ${半径} 小于观察半径 ${定义.观察半径米}`);
    assert.ok(半径 <= 200, `${定义.类别} 半径 ${半径} 超出场景可见范围`);
  }
});

test('事件场景_八类可交互点各至少两个且有文案', () => {
  for (const 类别 of 新类别) {
    const { 呈现, 记录 } = 建现场(类别);
    const 点们 = 取现场交互点(记录.组);
    assert.ok(点们.length >= 2, `${类别} 可交互点只有 ${点们.length} 个`);
    for (const 点 of 点们) {
      assert.ok(点.文本 && 点.文本.length > 0, `${类别} 交互点缺文本`);
      assert.ok(Array.isArray(点.位置) && 点.位置.length === 3, `${类别} 交互点缺位置`);
      assert.ok(点.半径米 > 0);
    }
    呈现.销毁();
  }
});

test('事件场景_处置完成后八类残留对象清零', () => {
  for (const 类别 of 新类别) {
    for (const 方式 of ['参与', '报警']) {
      const { 呈现, 记录 } = 建现场(类别);
      记录.已介入 = true;
      记录.处置方式 = 方式;
      for (let 帧 = 0; 帧 < 500; 帧 += 1) 呈现.每帧(0.016, { x: 20, z: 20 });
      assert.equal(取现场残留(记录.组), 0, `${类别} 以 ${方式} 处置后仍有残留`);
      呈现.销毁();
    }
  }
});

test('事件场景_移除场景后不残留任何子对象', () => {
  for (const 类别 of 新类别) {
    const { 场景, 呈现, 记录, id } = 建现场(类别);
    assert.equal(记录.组.children.length > 0, true);
    呈现.同步场景([]);
    assert.equal(场景.项们.size, 0, `${类别} 场景容器仍有组`);
    assert.equal(记录.组.children.length, 0, `${类别} 移除后组内仍有对象`);
    assert.equal(记录.组.parent, null);
    assert.equal(呈现.场景表.has(id), false);
    呈现.销毁();
  }
});

test('树木布点_区域品种表用满十个品种', () => {
  const 覆盖 = new Set<string>();
  for (const 名表 of Object.values(区域品种表)) for (const 名 of 名表) 覆盖.add(名);
  assert.equal(覆盖.size, 植被品种序.length);
  for (const 名 of 植被品种序) assert.ok(覆盖.has(名), `${名} 未被任何区域使用`);
  for (const [区域, 名表] of Object.entries(区域品种表)) {
    assert.ok(名表.length >= 2 && 名表.length <= 5, `${区域} 品种数 ${名表.length}`);
    assert.equal(new Set(名表).size, 名表.length, `${区域} 品种重复`);
  }
  assert.ok(区域品种表.海滨.includes('椰枣棕榈'));
  assert.ok(区域品种表.公园.includes('榕树') && 区域品种表.公园.includes('木兰'));
  assert.ok(区域品种表.郊区.includes('松') && 区域品种表.郊区.includes('垂柳'));
  assert.ok(区域品种表.码头.includes('灌木丛'));
});

test('树木布点_同区域同种子选品种稳定且散布开', () => {
  for (const 区域 of Object.keys(区域品种表)) {
    for (const 种子 of [0, 0.137, 0.42, 0.731, 0.998]) {
      assert.equal(取区域品种(区域, 种子), 取区域品种(区域, 种子));
    }
    const 出现 = new Set<string>();
    for (let i = 0; i < 64; i += 1) 出现.add(取区域品种(区域, (i + 0.5) / 64));
    assert.ok(出现.size >= 2, `${区域} 只出一种树`);
  }
});

test('树木布点_按街区取种子让整条街同种相邻街区不同', () => {
  const 甲 = 取区域品种('商业', 0.21);
  const 乙 = 取区域品种('商业', 0.21);
  const 丙 = 取区域品种('商业', 0.62);
  assert.equal(甲, 乙, '同街区必须同种');
  assert.notEqual(甲, 丙, '不同街区应能换种');
});

test('树木布点_真实坐标判定出海滨码头商业郊区公园', () => {
  const 岸 = 取岸线边界纵坐标(取街道纵坐标(26));
  const 海滨 = 判定植被区域(岸.westX + 40, 取街道纵坐标(26), null);
  const 码头 = 判定植被区域(取岸线边界纵坐标(取街道纵坐标(14)).westX + 240, 取街道纵坐标(14), null);
  const 商业 = 判定植被区域(取大道横坐标(10), 取街道纵坐标(15), null);
  const 郊区 = 判定植被区域(取大道横坐标(9), 取街道纵坐标(9), null);
  const 公园 = 判定植被区域(洛克里奇公园范围.maxX + 4, (洛克里奇公园范围.minZ + 洛克里奇公园范围.maxZ) * 0.5, null);
  assert.equal(海滨, '海滨');
  assert.equal(码头, '码头');
  assert.equal(商业, '商业');
  assert.equal(郊区, '郊区');
  assert.equal(公园, '公园');
});

test('树木布点_真实采样覆盖十个品种并带区域标签', () => {
  const 点们: number[] = [];
  for (let x = -1000; x <= 3000; x += 13) for (let z = -3000; z <= 3800; z += 29) 点们.push(x, z);
  const 位们 = 布放街道树木(点们, [], () => true);
  assert.ok(位们.length > 1000, `采样只得到 ${位们.length} 个树位`);
  const 品种们 = new Set(位们.map(位 => 位.species));
  const 全品种 = new Set<string>();
  for (const 区域 of Object.keys(区域品种表)) for (let i = 0; i < 64; i += 1) 全品种.add(取区域品种(区域, (i + 0.5) / 64));
  assert.equal(全品种.size, 植被品种序.length, `品种表只覆盖 ${全品种.size} 个品种`);
  assert.ok(品种们.size >= 7, `核心区实际只用了 ${品种们.size} 个品种`);
  for (const 位 of 位们) {
    assert.ok(Object.hasOwn(区域品种表, 位.植被区域), `${位.x},${位.z} 区域非法`);
    assert.ok(区域品种表[位.植被区域 as keyof typeof 区域品种表].includes(位.species), `${位.species} 不属于 ${位.植被区域}`);
  }
});


test('风摆_振幅随风速单调且在参考风速为基准', () => {
  let 上一 = 取树木风摆振幅(0.4);
  assert.ok(上一 > 0);
  for (let 风速 = 0.8; 风速 <= 14; 风速 += 0.4) {
    const 当前 = 取树木风摆振幅(风速);
    assert.ok(当前 > 上一, `风速 ${风速} 振幅未单调增加`);
    上一 = 当前;
  }
  assert.ok(Math.abs(取树木风摆振幅(参考风速米每秒) - 1) < 1e-9);
});

test('风摆_海滨棕榈增益更高', () => {
  for (const 风速 of [1, 3.2, 6, 9.2, 14]) {
    const 内陆 = 取树木风摆振幅(风速);
    const 海滨 = 取树木风摆振幅(风速, true);
    assert.ok(海滨 > 内陆, `风速 ${风速} 海滨 ${海滨} 不大于内陆 ${内陆}`);
    assert.ok(Math.abs(海滨 / 内陆 - 海滨风摆加成) < 1e-9);
  }
});

test('风摆_无风速或非法风速振幅为零', () => {
  assert.equal(取树木风摆振幅(0), 0);
  assert.equal(取树木风摆振幅(-3), 0);
  assert.equal(取树木风摆振幅(Number.NaN), 0);
  assert.equal(取树木风摆振幅(Number.POSITIVE_INFINITY), 0);
  assert.equal(取树木风摆振幅(0, true), 0);
});

test('风摆_树木每帧把天气风速下发到材质 uniform', () => {
  const 图集边长 = 1024;
  const 预计算图集 = {
    像素: new Uint8Array(图集边长 * 图集边长 * 4),
    瓦片米: [1, 1, 1, 1],
    空格子: [],
    空均色: [0, 0, 0],
    覆盖率: [1, 1, 1, 1]
  };
  const 树阵 = 创建树阵(假场景(), [], [], 预计算图集 as never);
  let 天气风速 = 2.4;
  树阵.设置风速源(() => 天气风速);
  const 机位 = { x: 0, y: 10, z: 140 };
  树阵.update(机位);
  assert.ok(Math.abs(树木风摆振幅.value - 取树木风摆振幅(2.4)) < 1e-9, `首帧未按风速下发，uniform ${树木风摆振幅.value}`);
  assert.ok(Math.abs(树阵.风速() - 2.4) < 1e-9, '树木必须暴露当前风速源');
  天气风速 = 11.6;
  树阵.update(机位);
  assert.ok(Math.abs(树木风摆振幅.value - 取树木风摆振幅(11.6)) < 1e-9, `次帧风速变化未跟进，uniform ${树木风摆振幅.value}`);
  天气风速 = 0;
  树阵.update(机位);
  assert.equal(树木风摆振幅.value, 0, '无风帧必须归零');
  const 材质源 = readFileSync(new URL('../../client/world/js/TSL材质.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  assert.match(材质源, /const 树木风摆振幅 = uniform\(0\)/);
  assert.match(材质源, /\.mul\(风摆增益\)/, '风摆振幅必须进入位移');
  assert.match(材质源, /mix\(1\.0, 海滨风摆加成, 海滨棕榈\)/, '海滨棕榈必须有更高增益');
});
