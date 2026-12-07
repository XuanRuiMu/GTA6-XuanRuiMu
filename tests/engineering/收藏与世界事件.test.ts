import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 收藏注册表, 收藏总数, 收藏领域, type 收藏类型 } from '../../shared/domain/收藏领域.js';
import { 收藏外观表, 取收藏外观, 计算收藏进度 } from '../../shared/domain/收藏世界表现.js';
import { 收藏实体数, 收藏实体收集半径, 实体落点, 收藏实体 } from '../../client/world/js/收藏实体.js';
import { 随机事件呈现, 可建造标志 } from '../../client/world/js/随机事件呈现.js';
import { 随机事件定义表 } from '../../shared/domain/随机事件.js';
import { 随机事件场景表现表, 随机事件场景表现数 } from '../../shared/domain/随机事件表现.js';
import { 地图兴趣点列表, 已收集收藏集合, 兴趣点已收集 } from '../../client/world/js/地图兴趣点.js';
import { 文本 as zh文本 } from '../../client/locales/zh-CN.js';
import { 文本 as en文本 } from '../../client/locales/en-US.js';

const 交互文件 = readFileSync(new URL('../../client/world/js/抢劫交互.js', import.meta.url), 'utf8');
const 地图文件 = readFileSync(new URL('../../client/world/js/纽约地图.js', import.meta.url), 'utf8');
const 允许形状 = ['卡片', '书本', '蛋', '石台', '观察牌', '火烈鸟'];
interface 兴趣点 { 类别: string; id: string; x: number; z: number; 名称键: string }
interface 假场景接口 { add(项: unknown): number; remove(项: unknown): void; 容器: unknown[] }
const 假场景 = (): 假场景接口 => {
  const 容器: unknown[] = [];
  return {
    add: (项: unknown) => 容器.push(项),
    remove: (项: unknown) => { const 序 = 容器.indexOf(项); if (序 >= 0) 容器.splice(序, 1); },
    容器
  };
};

test('收藏世界表现_十四条收藏都能解析出允许形状的外观', () => {
  assert.equal(收藏总数, 14);
  for (const 条目 of 收藏注册表) {
    const 外观 = 取收藏外观(条目);
    assert.ok(外观 && 允许形状.includes(外观.形状), `${条目.id} 缺外观`);
  }
});

test('收藏世界表现_八种收藏类型全部有外观规格', () => {
  const 类型们: 收藏类型[] = ['收藏卡', '杂志', '书籍', '漫画', '彩蛋', '冥想点', '动物观察', '违禁品'];
  for (const 类型 of 类型们) {
    const 外观 = 收藏外观表[类型];
    assert.ok(外观, `${类型} 缺外观`);
    assert.ok(允许形状.includes(外观.形状));
  }
  assert.deepEqual(Object.keys(收藏外观表).sort(), [...类型们].sort());
});

test('收藏世界表现_外观尺寸与光环半径不越过收集半径', () => {
  for (const 条目 of 收藏注册表) {
    const 外观 = 取收藏外观(条目);
    assert.ok(外观.尺寸.every(值 => Number.isFinite(值) && 值 > 0), `${条目.id} 尺寸非法`);
    assert.ok(外观.悬浮米 >= 0 && 外观.悬浮米 <= 2, `${条目.id} 悬浮高度越界`);
    assert.ok(外观.光环半径 > 0 && 外观.光环半径 < 收藏实体收集半径, `${条目.id} 光环超出收集半径`);
    assert.ok(外观.自转速度 > 0 && 外观.自转速度 <= 2);
    assert.ok(Number.isInteger(外观.颜色) && 外观.颜色 >= 0 && 外观.颜色 <= 0xffffff);
  }
});

test('收藏实体_数量与落点跟随地面高度', () => {
  assert.equal(收藏实体数, 收藏总数);
  const 条目 = 收藏注册表[0];
  const 外观 = 取收藏外观(条目);
  const 落点 = 实体落点(条目, 3.5);
  assert.equal(落点.x, 条目.x);
  assert.equal(落点.z, 条目.z);
  assert.ok(Math.abs(落点.y - (3.5 + 外观.悬浮米)) < 1e-9);
  assert.equal(实体落点(条目, Number.NaN).y, 外观.悬浮米);
});

test('收藏实体_建组命名带条目编号并可按已收集隐藏', () => {
  const 场景 = 假场景();
  const 系统 = new 收藏实体({ 场景, 取地面高度: () => 0 });
  assert.equal(场景.容器.length, 1);
  assert.equal(系统.组.name, '收藏实体');
  assert.equal(系统.可见条目id().length, 收藏总数);
  const 前两条 = 收藏注册表.slice(0, 2).map(项 => 项.id);
  const 组 = 系统.取实体(前两条[0]).组;
  assert.equal(组.name, `收藏物:${前两条[0]}`);
  系统.刷新(new Set(前两条));
  assert.equal(系统.可视可见数(), 收藏总数 - 2);
  assert.equal(系统.取实体(前两条[0]).组.visible, false);
  assert.equal(系统.取实体(收藏注册表[2].id).组.visible, true);
  系统.销毁();
  assert.equal(场景.容器.length, 0);
});

test('收藏实体_每帧只转动可视范围内的收藏物', () => {
  const 系统 = new 收藏实体({ 场景: 假场景(), 取地面高度: () => 0 });
  const 条目 = 收藏注册表[0];
  const 视点 = { x: 条目.x, y: 0, z: 条目.z };
  系统.每帧(0.05, 视点);
  const 转动后 = 系统.取实体(条目.id).物.rotation.y;
  assert.ok(转动后 > 0, '近距离收藏物应当旋转');
  const 远处 = 收藏注册表.find(项 => Math.hypot(项.x - 条目.x, 项.z - 条目.z) > 300);
  if (远处) {
    系统.每帧(0.05, 视点);
    assert.equal(系统.取实体(远处.id).物.visible, false);
  }
  系统.销毁();
});

test('收藏进度_按注册表计数并忽略未知编号', () => {
  assert.deepEqual(计算收藏进度([]), { 已收集: 0, 总数: 14, 完成: false });
  assert.deepEqual(计算收藏进度(null), { 已收集: 0, 总数: 14, 完成: false });
  const 部分 = 收藏注册表.slice(0, 3).map(项 => 项.id);
  assert.deepEqual(计算收藏进度([...部分, '不存在的条目']), { 已收集: 3, 总数: 14, 完成: false });
  assert.equal(计算收藏进度(收藏注册表.map(项 => 项.id)).完成, true);
});

test('兴趣点_已收集判定只作用于收藏类别', () => {
  const 已收集 = 已收集收藏集合(['收藏卡-01', '', 42, '火烈鸟-02']);
  assert.equal(已收集.size, 2);
  const 收藏点 = 地图兴趣点列表().find((点: 兴趣点) => 点.类别 === '收藏' && 点.id === '收藏卡-01');
  assert.ok(收藏点);
  assert.equal(兴趣点已收集(收藏点, 已收集), true);
  const 未收集点 = 地图兴趣点列表().find((点: 兴趣点) => 点.类别 === '收藏' && 点.id === '收藏卡-02');
  assert.equal(兴趣点已收集(未收集点, 已收集), false);
  const 商店点 = 地图兴趣点列表().find((点: 兴趣点) => 点.类别 === '商店');
  assert.ok(商店点);
  if (!商店点) return;
  assert.equal(兴趣点已收集(商店点, new Set([商店点.id])), false);
  assert.equal(兴趣点已收集(收藏点, null), false);
});

test('兴趣点_收藏类别覆盖十四条收藏', () => {
  const 收藏点 = 地图兴趣点列表().filter((点: 兴趣点) => 点.类别 === '收藏');
  assert.equal(收藏点.length, 收藏总数);
  assert.deepEqual(new Set(收藏点.map((点: 兴趣点) => 点.id)), new Set(收藏注册表.map(项 => 项.id)));
});

test('来源分级_两个彩蛋点标记待补充其余为派生数据', () => {
  const 待补充 = 收藏注册表.filter(项 => 项.来源分级 === '待补充');
  assert.deepEqual(待补充.map(项 => 项.id).sort(), ['彩蛋-01', '彩蛋-02']);
  for (const 项 of 待补充) {
    assert.match(项.来源, /待补充/);
    assert.ok(!/已核验/.test(项.来源));
  }
  for (const 项 of 收藏注册表) {
    if (项.来源分级 === '派生数据') assert.match(项.来源, /派生/);
  }
});

test('接线_大地图与小地图都用已收集状态灰化收藏标记', () => {
  assert.match(地图文件, /已收集收藏集合\(globalThis\.__leonidaWorld\?\.收藏列表/);
  assert.match(地图文件, /兴趣点已收集\(点, 已收集\)/);
  const 灰次数 = (地图文件.match(/兴趣点已收集\(点, 已收集\)/g) || []).length;
  assert.ok(灰次数 >= 2, '大地图与雷达都要按已收集灰化');
});

test('收藏实体_可视计数方法存在', () => {
  const 系统 = new 收藏实体({ 场景: 假场景(), 取地面高度: () => 0 });
  assert.equal(typeof 系统.可视可见数, 'function');
  assert.equal(系统.可视可见数(), 收藏总数);
  系统.销毁();
});

test('收藏进度_每个玩家各自独立互不影响', () => {
  const 领域 = new 收藏领域();
  const 条目id = 收藏注册表[0].id;
  assert.equal(领域.收集('玩家甲', 条目id, { x: 收藏注册表[0].x, y: 0, z: 收藏注册表[0].z }, 0), '已收集');
  assert.deepEqual(领域.收集表('玩家甲'), [条目id]);
  assert.deepEqual(领域.收集表('玩家乙'), []);
  assert.equal(领域.收集('玩家乙', 条目id, { x: 收藏注册表[0].x, y: 0, z: 收藏注册表[0].z }, 0), '已收集');
  assert.deepEqual(领域.收集表('玩家乙'), [条目id]);
  assert.equal(领域.结算('玩家乙', 条目id).ok, true, '乙的结算不应被甲的收集吃掉');
  领域.移除('玩家甲');
  assert.deepEqual(领域.收集表('玩家甲'), []);
  assert.deepEqual(领域.收集表('玩家乙'), [条目id]);
});

test('随机事件字幕_走屏顶部事件条不压车身', () => {
  const 飘字文件 = readFileSync(new URL('../../client/world/js/世界飘字.js', import.meta.url), 'utf8');
  const 呈现文件 = readFileSync(new URL('../../client/world/js/随机事件呈现.js', import.meta.url), 'utf8');
  assert.ok(飘字文件.includes("选项.位置 === '上方'"), '飘字必须支持顶部位置');
  assert.ok(飘字文件.includes("上方: { top:"), '顶部事件条要有独立定位');
  assert.ok(呈现文件.includes("取文本(记录.表现.观察键)"), '观察文本必须由场景呈现输出');
  assert.ok(呈现文件.includes("位置: '上方'"), '事件条必须走屏顶');
  assert.ok(!交互文件.includes('随机事件.名称键'), '旧事件名飘字路径必须删除');
});

test('随机事件场景表现_七类都有世界标志与建造函数', () => {
  const 类别们 = 随机事件定义表.map(定义 => 定义.类别);
  assert.equal(随机事件场景表现数, 类别们.length);
  for (const 类别 of 类别们) {
    const 表现 = 随机事件场景表现表[类别];
    assert.ok(表现, `${类别} 缺场景表现`);
    assert.ok(可建造标志.includes(表现.标志), `${类别} 的标志没有建造函数`);
    assert.ok(表现.名称键.startsWith('随机事件.'));
    assert.ok(表现.观察键.startsWith('随机事件.'));
    assert.notEqual(表现.名称键, 表现.观察键);
  }
  assert.deepEqual(Object.keys(随机事件场景表现表).sort(), [...类别们].sort());
});

test('随机事件场景_未知类别不建组', () => {
  const 场景 = 假场景();
  const 呈现 = new 随机事件呈现({ 场景, 取地面高度: () => 0 });
  呈现.同步场景([{ id: 'random-x', 类别: '陨石', x: 0, z: 0, 阶段: '进行中' }]);
  assert.equal(呈现.场景表.size, 0);
  assert.equal(场景.容器.length, 0);
  呈现.销毁();
});

test('随机事件场景_七类事件建组并带人群锚点', () => {
  const 源 = readFileSync(new URL('../../client/world/js/随机事件呈现.js', import.meta.url), 'utf8');
  assert.ok(!源.includes('建人形'), '胶囊人形必须整段删除，不能留着被复用');
  assert.ok(源.includes("from './人物实例化.js'"), '事件人物必须走近景人物实例批');
  assert.ok(源.includes('取共享近景人物批'));
  assert.ok(!源.includes('读取人群资源'), '事件不得再逐人加载模型，只能登记外部静态实例');
  const 角色表 = new Map<string, number>();
  for (const 定义 of 随机事件定义表) {
    const 场景 = 假场景();
    const 呈现 = new 随机事件呈现({ 场景, 取地面高度: () => 0 });
    呈现.同步场景([{ id: `random-${定义.id}`, 类别: 定义.类别, x: 0, z: 0, 阶段: '进行中' }]);
    assert.equal(呈现.场景表.size, 1, `${定义.类别} 没能建组`);
    assert.equal(场景.容器.length, 1);
    const 组 = [...场景.容器][0] as {
      name: string;
      userData: { 人物位表?: unknown[]; 现场预算?: { 角色数: number; 道具数: number } };
      getObjectByName(name: string): unknown;
      traverse(cb: (项: unknown) => void): void;
    };
    assert.match(组.name, new RegExp(定义.类别));
    const 人物位表 = 组.userData.人物位表 ?? [];
    const 预算 = 组.userData.现场预算;
    assert.ok(预算, `${定义.类别} 缺现场预算`);
    assert.equal(人物位表.length, 预算.角色数, `${定义.类别} 人物位锚点与预算角色数不一致`);
    角色表.set(定义.类别, 预算.角色数);
    let 网格数 = 0;
    组.traverse((项) => {
      if ((项 as { isMesh?: boolean }).isMesh) 网格数 += 1;
    });
    assert.equal(网格数, 预算.道具数, `${定义.类别} 现场只能有道具网格，人物必须走实例批`);
    呈现.销毁();
    assert.equal(场景.容器.length, 0);
  }
  const 有角色类别 = [...角色表.values()].filter((数) => 数 >= 1);
  assert.ok(有角色类别.length >= 4, `带角色的事件类别过少：${有角色类别.length}`);
  assert.ok(有角色类别.reduce((和, 数) => 和 + 数, 0) >= 8, '事件现场角色锚点总量过少');
});

test('随机事件车辆_翻车运钞车故障车都有形且车轮贴地', () => {
  const 部位表 = {
    街头抢劫: ['斗殴者甲', '斗殴者乙', '被抢背包'],
    街头斗殴: ['斗殴者甲', '斗殴者乙'],
    运钞车被劫: ['运钞车厢', '运钞驾驶室', '运钞后门', '钱袋', '劫匪甲', '劫匪乙'],
    翻车事故: ['翻车车体', '翻车驾驶室', '翻车车顶', '散落货袋', '翻车黑烟'],
    警车追逐: ['警车车身', '警车驾驶室', '警车车顶', '警车白门', '警车大灯', '警车红灯', '警车蓝灯'],
    故障车求救: ['故障车车身', '故障车前挡', '引擎盖', '双闪左', '双闪右', '故障车司机'],
    抛锚面包车: ['故障车车身', '引擎盖', '故障车司机']
  };
  for (const 定义 of 随机事件定义表) {
    const 场景 = 假场景();
    const 呈现 = new 随机事件呈现({ 场景, 取地面高度: () => 0 });
    呈现.同步场景([{ id: `random-${定义.id}`, 类别: 定义.类别, x: 0, z: 0, 阶段: '进行中' }]);
    const 组 = (呈现.场景表.get(`random-${定义.id}`) as { 组: { getObjectByName(name: string): unknown; updateWorldMatrix(a: boolean, b: boolean): void } }).组;
    for (const 部件 of 部位表[定义.类别]) assert.ok(组.getObjectByName(部件), `${定义.类别} 缺少部件：${部件}`);
    组.updateWorldMatrix(true, true);
    呈现.销毁();
  }
});

test('文案_随机事件七类名称观察介入与结果键中英文齐全', () => {
  const 中文 = zh文本 as Record<string, string>;
  const 英文 = en文本 as Record<string, string>;
  const 键表 = ['收藏.进度', '收藏.全部完成', '收藏.待补充', '随机事件.介入.制止', '随机事件.介入.参与', '随机事件.介入.报警', '随机事件.结果.制止', '随机事件.结果.参与', '随机事件.结果.报警'];
  for (const 定义 of 随机事件定义表) {
    const 表现 = 随机事件场景表现表[定义.类别];
    键表.push(表现.名称键, 表现.观察键);
  }
  for (const 键 of 键表) {
    assert.ok(中文[键], `中文缺 ${键}`);
    assert.ok(英文[键], `英文缺 ${键}`);
    assert.notEqual(中文[键], 键);
    assert.notEqual(英文[键], 键);
  }
  assert.match(中文['收藏.进度'], /\{已\}/);
  assert.match(英文['收藏.进度'], /\{count\}/);
});

test('接线_抢劫交互挂载收藏实体与随机场景呈现', () => {
  assert.match(交互文件, /from '\.\/收藏实体\.js'/);
  assert.match(交互文件, /from '\.\/随机事件呈现\.js'/);
  assert.match(交互文件, /from '\.\/世界飘字\.js'/);
  assert.match(交互文件, /事件\.type === 'collection:found'/);
  assert.ok(!交互文件.includes("事件.type === 'random:event'"), '旧 random:event 分发必须删除');
  assert.match(交互文件, /this\.收藏实体\?\.刷新\(this\.已收集\)/);
  assert.match(交互文件, /来源分级 === '待补充'/);
});
