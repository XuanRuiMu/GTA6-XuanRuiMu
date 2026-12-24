import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  街面道具表,
  街面密度倍率表,
  由倍率判档,
  统计街面道具,
  立面细节种类表,
  近景细节下限,
  近景细节达标
} from '../../shared/domain/街面道具.js';
import { 材质族表 } from '../../shared/domain/材质族.js';

const 读 = (路径: URL) => readFileSync(路径, 'utf8').split(String.fromCharCode(13)).join('');
const 家具源 = 读(new URL('../../client/world/js/街道家具.js', import.meta.url));
const 近景源 = 读(new URL('../../client/world/js/立面近景.js', import.meta.url));
const 建筑源 = 读(new URL('../../client/world/js/建筑.js', import.meta.url));
const 材质源 = 读(new URL('../../client/world/js/TSL材质.js', import.meta.url));
const 街道细节源 = 读(new URL('../../client/world/js/街道细节.js', import.meta.url));

test('街面道具_低档密度恰为高档的四成', () => {
  assert.equal(街面密度倍率表.high, 1);
  assert.equal(街面密度倍率表.medium, 0.72);
  assert.equal(街面密度倍率表.low, 0.4);
  assert.ok(Math.abs(街面密度倍率表.low / 街面密度倍率表.high - 0.4) < 1e-9);
});

test('街面道具_画质倍率落到三档', () => {
  assert.equal(由倍率判档(0.5), 'low');
  assert.equal(由倍率判档(0.65), 'medium');
  assert.equal(由倍率判档(0.8), 'high');
  assert.equal(由倍率判档(Number.NaN), 'medium');
});

test('街面道具_必列品类齐备且都挂到材质族', () => {
  for (const 名 of ['消防栓', '报刊箱', '路障', '井盖', '垃圾桶', '交通标志牌', '遮阳篷', '霓虹招牌'] as const) {
    assert.ok(街面道具表[名], `缺少道具 ${名}`);
    assert.ok(材质族表[街面道具表[名].族], `${名} 的材质族 ${街面道具表[名].族} 不存在`);
    assert.ok(街面道具表[名].容量 > 0);
    assert.ok(街面道具表[名].高 > 0 && 街面道具表[名].宽 > 0);
  }
  assert.ok(!Object.values(街面道具表).some((规格) => 规格.族 === '车漆' || 规格.族 === '车玻璃'));
});

test('街面道具_每百平米按半径方框折算', () => {
  const 明细 = Array.from({ length: 10 }, (_, i) => ({ 类型: i % 2 ? '消防栓' : '垃圾桶', x: i * 3, z: 0 }));
  const 结果 = 统计街面道具(明细, { x: 0, z: 0 }, 40, 6400);
  assert.equal(结果.总数, 10);
  assert.equal(结果.种类.length, 2);
  assert.ok(Math.abs(结果.每百平米 - 10 / 64) < 1e-9);
  const 远处 = 统计街面道具([{ 类型: '井盖', x: 100, z: 0 }], { x: 0, z: 0 }, 40, 6400);
  assert.equal(远处.总数, 0);
  assert.deepEqual(远处.种类, []);
});

test('街面道具_十二种可辨识立面细节且下限八种', () => {
  assert.ok(立面细节种类表.length >= 12);
  for (const 种 of ['窗格', '窗框竖梃', '窗台', '楼层线', '檐口', '遮阳篷', '店面雨棚', '招牌', '防火梯', '壁挂空调', '落水管']) {
    assert.ok(立面细节种类表.includes(种), `缺少细节种类 ${种}`);
  }
  assert.equal(近景细节下限, 8);
  assert.ok(近景细节达标(立面细节种类表));
  assert.ok(!近景细节达标(['窗格', '窗台', '楼层线']));
});

test('街道家具_道具按材质族建批且投阴影', () => {
  assert.ok(家具源.includes('建道具材质(名)'));
  assert.ok(家具源.includes('街道材质.金属'));
  assert.ok(家具源.includes('街道材质.混凝土'));
  assert.ok(家具源.includes('街道材质.塑料'));
  assert.ok(家具源.includes('街道材质.木材'));
  assert.ok(furnitureShadow(), '道具实例必须投影与接收阴影');
});

function furnitureShadow() {
  const 块 = 家具源.match(/function 建批\([\s\S]*?\n  \}/);
  if (!块) return false;
  const 有投影 = 块[0].includes('网格.userData.投影 = 投影') && 块[0].includes('网格.receiveShadow = 投影');
  const 有启用 = 家具源.includes('网格.castShadow = Boolean(网格.userData.投影) && 网格.count > 0');
  return 有投影 && 有启用;
}

test('街道家具_密度按画质档并监听画质事件', () => {
  assert.ok(家具源.includes("window.addEventListener('leonida:quality', 档位处理)"));
  assert.ok(家具源.includes('街面密度倍率表[状态.档位]'));
  assert.ok(!家具源.includes('档位系数 * 状态.密度倍率'));
});

test('街道家具_停放车用车漆与透明车玻璃共享材质', () => {
  assert.ok(家具源.includes('街道材质.车漆'));
  assert.ok(家具源.includes('街道材质.玻璃'));
  assert.ok(/clearcoat:\s*族中值\(材质族表\.车漆\.清漆\)/.test(家具源));
  assert.ok(/transparent:\s*true/.test(家具源));
  assert.ok(家具源.includes('网格.setColorAt(序, new THREE.Color(车身色[序号 % 4]))'));
});

test('立面近景_五类浮雕几何与半径步长固定', () => {
  for (const 名 of ['竖梃', '楼层线', '窗台', '壁挂空调', '落水管']) {
    assert.ok(近景源.includes(名), `立面近景缺少 ${名}`);
  }
  assert.ok(近景源.includes('立面近景默认半径 = 46'));
  assert.ok(近景源.includes('function 设置半径(米)'));
  assert.ok(!/立面近景半径\s*=\s*\d+/.test(近景源));
  assert.ok(近景源.includes('立面近景步长 = 16'));
  assert.ok(近景源.includes('网格.userData.投影 = true'));
  assert.ok(近景源.includes('网格.castShadow = Boolean(网格.userData.投影) && 计数[名] > 0'));
  assert.ok(近景源.includes('创建金属护栏材质'));
  assert.ok(近景源.includes('创建混凝土材质'));
  const 容量块 = 近景源.match(/const 容量 = Object\.freeze\(\{[\s\S]*?\}\);/);
  assert.ok(容量块);
  assert.ok(容量块[0].includes('竖梃: 6000'));
});

test('立面近景_半径按画质档取预设且切档重建', () => {
  assert.ok(家具源.includes("import { 画质预设表 } from '../../../shared/domain/画质档.js'"));
  assert.ok(家具源.includes('立面近景.设置半径(预设.立面近景半径米)'));
  assert.ok(家具源.includes('const 半径变了 = 立面近景.设置半径(预设.立面近景半径米)'));
});

test('街道家具_把立面近景挂进每帧与街面统计', () => {
  assert.ok(家具源.includes('立面近景.每帧(中心)'));
  assert.ok(家具源.includes('globalThis.__GTA6街面'));
  assert.ok(家具源.includes('近处建筑细节'));
});

test('建筑_把细节档案挂到碰撞体供近景统计', () => {
  assert.ok(建筑源.includes('细节: detail'));
});

test('材质_新族材质齐全且同族参数取规格表', () => {
  for (const 名 of ['创建车玻璃材质', '创建混凝土材质', '创建金属护栏材质', '创建木质家具材质']) {
    assert.ok(材质源.includes(`function ${名}`), `缺少材质 ${名}`);
    assert.ok(材质源.includes(`  ${名},`), `材质 ${名} 未导出`);
  }
  assert.ok(材质源.includes("import { 材质族表 } from '../../../shared/domain/材质族.js'"));
  assert.ok(材质源.includes("mat.name = '车漆'"));
  assert.ok(材质源.includes('MeshPhysicalNodeMaterial({\n    metalness: 车漆金属度'));
  assert.ok(材质源.includes('clearcoat: 车漆清漆'));
  assert.ok(材质源.includes("mat.name = '车玻璃'"));
  assert.ok(材质源.includes("mat.name = '混凝土'"));
  assert.ok(材质源.includes("mat.name = '金属护栏'"));
  assert.ok(材质源.includes("mat.name = '木材'"));
});

test('街道细节_路灯灯罩统计可读出', () => {
  assert.ok(街道细节源.includes('路灯灯罩: lampHeadMatrices.length'));
  const 返回段 = 街道细节源.slice(街道细节源.indexOf('scene.add(group);'));
  for (const 名 of ['group', 'footprints', 'signalClock', 'signalIntersections', 'audioSignals', 'treeField', 'update', '统计']) {
    assert.ok(new RegExp(`(^|[\\s{,])\\s*${名}(?=[\\s,}])`, 'm').test(返回段), `街道细节返回对象缺 ${名}`);
  }
});
