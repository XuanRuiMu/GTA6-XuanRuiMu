import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 收藏注册表, 收藏总数, 收藏领域, type 收藏类型, type 随机事件类型 } from '../../shared/domain/收藏领域.js';
import {
  收藏外观表, 取收藏外观, 随机事件表现表, 随机事件表现数, 取事件表现, 计算收藏进度
} from '../../shared/domain/收藏世界表现.js';
import { 收藏实体数, 收藏实体收集半径, 实体落点, 收藏实体 } from '../../client/world/js/收藏实体.js';
import { 随机事件呈现, 事件落点, 可建造标志 } from '../../client/world/js/随机事件呈现.js';
import { 地图兴趣点列表, 已收集收藏集合, 兴趣点已收集 } from '../../client/world/js/地图兴趣点.js';
import { 文本 as zh文本 } from '../../client/locales/zh-CN.js';
import { 文本 as en文本 } from '../../client/locales/en-US.js';

const 交互文件 = readFileSync(new URL('../../client/world/js/抢劫交互.js', import.meta.url), 'utf8');
const 地图文件 = readFileSync(new URL('../../client/world/js/nyc-map.js', import.meta.url), 'utf8');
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

test('随机事件表现_五种事件都有世界标志与观察结果', () => {
  const 类型们: 随机事件类型[] = ['救护车', '警车追逐', '街头抢劫', 'UFO 目击', '动物救助'];
  assert.equal(随机事件表现数, 类型们.length);
  for (const 类型 of 类型们) {
    const 表现 = 随机事件表现表[类型];
    assert.ok(表现, `${类型} 缺世界表现`);
    assert.ok(表现.名称键.startsWith('随机事件.'));
    assert.ok(表现.观察键.startsWith('随机事件.'));
    assert.notEqual(表现.名称键, 表现.观察键);
    assert.ok(表现.时长毫秒 >= 5000 && 表现.时长毫秒 <= 60000);
    assert.ok(表现.观察半径米 > 0 && 表现.落点距离米 > 0);
    assert.ok(可建造标志.includes(表现.标志), `${类型} 的标志没有建造函数`);
  }
  assert.deepEqual(Object.keys(随机事件表现表).sort(), [...类型们].sort());
});

test('随机事件表现_未知事件返回空并不建组', () => {
  assert.equal(取事件表现('陨石'), null);
  assert.equal(取事件表现(undefined), null);
  const 呈现 = new 随机事件呈现({ 场景: 假场景(), 取地面高度: () => 0 });
  assert.equal(呈现.播放('陨石', { x: 0, z: 0 }, 0), null);
  assert.equal(呈现.组, null);
});

test('随机事件表现_落点落在玩家朝向前方且保持观察半径可达', () => {
  const 表现 = 取事件表现('街头抢劫');
  assert.ok(表现);
  if (!表现) return;
  const 中心 = { x: 100, z: -200 };
  for (const 角 of [0, Math.PI / 2, Math.PI, -Math.PI / 3]) {
    const 落点 = 事件落点(表现, 中心, 角);
    const 距离 = Math.hypot(落点.x - 中心.x, 落点.z - 中心.z);
    assert.ok(Math.abs(距离 - Math.hypot(表现.落点距离米, 2)) < 1e-6);
    const 前向 = (落点.x - 中心.x) * Math.sin(角) + (落点.z - 中心.z) * Math.cos(角);
    assert.ok(前向 > 0, '落点必须在玩家前方');
  }
});

test('随机事件表现_播放后按观察半径触发观察并自动结束', () => {
  const 场景 = 假场景();
  const 观察记录: string[] = [];
  const 呈现 = new 随机事件呈现({ 场景, 取地面高度: () => 0, 观察回调: (事件: { 事件: string }) => { 观察记录.push(事件.事件); } });
  const 当前 = 呈现.播放('动物救助', { x: 0, z: 0 }, 0);
  assert.ok(当前);
  if (!当前) return;
  assert.equal(场景.容器.length, 1);
  呈现.每帧(0.05, 当前.落点);
  assert.deepEqual(观察记录, ['动物救助']);
  assert.equal(当前.已观察, true);
  for (let 序 = 0; 序 < 200 && 呈现.组; 序++) 呈现.每帧(0.2, 当前.落点);
  assert.equal(呈现.组, null);
  assert.equal(场景.容器.length, 0);
});

test('随机事件表现_再次播放会替换上一场事件', () => {
  const 场景 = 假场景();
  const 呈现 = new 随机事件呈现({ 场景, 取地面高度: () => 0 });
  呈现.播放('救护车', { x: 5, z: 5 }, 0);
  const 第二 = 呈现.播放('UFO 目击', { x: 5, z: 5 }, 0);
  assert.ok(第二);
  if (!第二) return;
  assert.equal(场景.容器.length, 1);
  assert.equal(第二.事件, 'UFO 目击');
  const 飞行表现 = 取事件表现('UFO 目击');
  assert.ok(飞行表现);
  if (!飞行表现) return;
  assert.equal(第二.剩余毫秒, 飞行表现.时长毫秒);
  呈现.销毁();
  assert.equal(场景.容器.length, 0);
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

test('文案_彩蛋待补充与随机事件世界表现的中英文键齐全', () => {
  const 中文 = zh文本 as Record<string, string>;
  const 英文 = en文本 as Record<string, string>;
  const 键表 = ['收藏.进度', '收藏.全部完成', '收藏.待补充'];
  for (const 类型 of Object.keys(随机事件表现表) as 随机事件类型[]) {
    键表.push(随机事件表现表[类型].名称键, 随机事件表现表[类型].观察键);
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

test('接线_抢劫交互挂载收藏实体与随机事件世界表现', () => {
  assert.match(交互文件, /from '\.\/收藏实体\.js'/);
  assert.match(交互文件, /from '\.\/随机事件呈现\.js'/);
  assert.match(交互文件, /from '\.\/世界飘字\.js'/);
  assert.match(交互文件, /事件\.type === 'collection:found'/);
  assert.match(交互文件, /事件\.type === 'random:event'/);
  assert.match(交互文件, /this\.收藏实体\?\.刷新\(this\.已收集\)/);
  assert.match(交互文件, /this\.事件呈现\?\.播放\(载荷\.事件/);
  assert.match(交互文件, /来源分级 === '待补充'/);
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

test('随机事件表现_斗殴被观察后抢匪丢包逃走', () => {
  const 场景 = 假场景();
  const 呈现 = new 随机事件呈现({ 场景, 取地面高度: () => 0 });
  const 当前 = 呈现.播放('街头抢劫', { x: 0, z: 0 }, 0);
  assert.ok(当前);
  if (!当前) return;
  const 组 = 呈现.组;
  assert.ok(组);
  if (!组) return;
  呈现.每帧(0.05, 当前.落点);
  assert.equal(当前.已观察, true);
  const 逃者 = 组.userData.乙;
  const 起始x = 逃者.position.x;
  for (let 序 = 0; 序 < 12; 序++) 呈现.每帧(0.2, { x: 999, z: 999 });
  assert.ok(Math.abs(逃者.position.x - 起始x) > 1, '逃者应当移动');
  const 背包 = 组.getObjectByName('被抢背包');
  assert.equal(背包?.visible, false);
  呈现.销毁();
});

test('随机事件表现_动物救助被观察后猫爬上木箱', () => {
  const 场景 = 假场景();
  const 呈现 = new 随机事件呈现({ 场景, 取地面高度: () => 0 });
  const 当前 = 呈现.播放('动物救助', { x: 0, z: 0 }, 0);
  assert.ok(当前);
  if (!当前) return;
  const 组 = 呈现.组;
  assert.ok(组);
  if (!组) return;
  const 猫身 = 组.getObjectByName('猫身');
  assert.ok(猫身);
  if (!猫身) return;
  const 起始y = 猫身.position.y;
  呈现.每帧(0.05, 当前.落点);
  for (let 序 = 0; 序 < 10; 序++) 呈现.每帧(0.2, { x: 999, z: 999 });
  assert.ok(猫身.position.y > 起始y, '猫应当向上移动');
  assert.ok(猫身.position.y <= 0.85);
  呈现.销毁();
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

test('随机事件表现_人物用人群模型不再用胶囊白模', () => {
  const 源 = readFileSync(new URL('../../client/world/js/随机事件呈现.js', import.meta.url), 'utf8');
  assert.ok(!源.includes('建人形'), '胶囊人形必须整段删除，不能留着被复用');
  assert.ok(源.includes("from './character-assets.js'"));
  assert.ok(源.includes('读取人群资源'));
  assert.ok(源.includes('准备人物模型'));
  const 呈现 = new 随机事件呈现({ 场景: 假场景(), 取地面高度: () => 0 });
  const 斗殴 = 呈现.播放('街头抢劫', { x: 0, z: 0 }, 0);
  assert.ok(斗殴);
  const 组 = 呈现.组;
  assert.ok(组);
  组.traverse(对象 => assert.notEqual(对象.name, '躯干', '不得再出现胶囊人形部件'));
  assert.ok(组.getObjectByName('斗殴者甲'));
  assert.ok(组.getObjectByName('斗殴者乙'));
  呈现.结束();
  const 救护 = 呈现.播放('救护车', { x: 0, z: 0 }, 0);
  assert.ok(救护);
  assert.ok(呈现.组?.getObjectByName('救护员'));
  assert.ok(呈现.组?.getObjectByName('担架'));
  呈现.销毁();
});

test('随机事件车辆_救护车与警车有形_车轮贴地不悬空', () => {
  const 呈现 = new 随机事件呈现({ 场景: 假场景(), 取地面高度: () => 0 });
  呈现.播放('救护车', { x: 0, z: 0 }, 0);
  const 组 = 呈现.组;
  assert.ok(组);
  for (const 部件 of ['救护车车厢', '救护车驾驶室', '救护车前挡', '救护车侧窗', '救护车后窗', '救护车大灯', '救护车红条', '警灯红', '警灯蓝', '担架', '担架腿', '担架抬杆', '担架毯子']) {
    assert.ok(组.getObjectByName(部件), `救护车缺少部件：${部件}`);
  }
  组.updateWorldMatrix(true, true);
  let 轮数 = 0;
  组.traverse(对象 => {
    if (对象.name !== '车轮') return;
    轮数 += 1;
    assert.ok(Math.abs(对象.matrixWorld.elements[13] - 0.42) < 1e-6, '车轮中心必须等于半径，整车不许悬空或陷进路面');
  });
  assert.equal(轮数, 4, '救护车必须有四条车轮');
  呈现.结束();
  呈现.播放('警车追逐', { x: 0, z: 0 }, 0);
  const 警组 = 呈现.组;
  assert.ok(警组);
  for (const 部件 of ['警车车身', '警车驾驶室', '警车车顶', '警车白门', '警车大灯', '警车红灯', '警车蓝灯']) {
    assert.ok(警组.getObjectByName(部件), `警车缺少部件：${部件}`);
  }
  let 警轮 = 0;
  警组.traverse(对象 => {
    if (对象.name === '车轮') 警轮 += 1;
  });
  assert.equal(警轮, 4, '警车必须有四条车轮');
  呈现.销毁();
});

test('随机事件字幕_走屏顶部事件条不压车身', () => {
  const 飘字文件 = readFileSync(new URL('../../client/world/js/世界飘字.js', import.meta.url), 'utf8');
  assert.ok(飘字文件.includes("选项.位置 === '上方'"), '飘字必须支持顶部位置');
  assert.ok(飘字文件.includes("上方: { top:"), '顶部事件条要有独立定位');
  assert.ok(交互文件.includes("世界飘字(取文本(表现.名称键), { 位置: '上方'"), '事件名必须走顶部事件条');
  assert.ok(交互文件.includes("世界飘字(取文本(事件.表现.观察键), { 位置: '上方'"), '观察文本必须走顶部事件条');
});
