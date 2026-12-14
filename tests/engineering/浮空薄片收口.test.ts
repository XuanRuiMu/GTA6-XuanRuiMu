import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { 布置场景剔除, 更新场景剔除, 设置剔除档 } from '../../client/world/js/场景剔除.js';
import { 取楼体分块键 } from '../../shared/domain/远景剔除.js';

const 读 = (路径: URL) => readFileSync(路径, 'utf8').split(String.fromCharCode(13)).join('');
const 建筑源 = 读(new URL('../../client/world/js/建筑.js', import.meta.url));
const 剔除源 = 读(new URL('../../client/world/js/场景剔除.js', import.meta.url));
const 入口源 = 读(new URL('../../client/world/js/主入口.js', import.meta.url));
const 立面源 = 读(new URL('../../client/world/js/立面近景.js', import.meta.url));

const 近块键 = 取楼体分块键({ x: 0, z: 0 });
const 远块键 = 取楼体分块键({ x: 1000, z: 0 });

function 造场景({ 含近块 = true } = {}) {
  const scene = new THREE.Scene();
  const 根 = new THREE.Group();
  根.name = 'ManhattanCityBlocks';
  scene.add(根);
  const 材质 = new THREE.MeshBasicNodeMaterial();
  const 近块 = 含近块 ? new THREE.Mesh(new THREE.BoxGeometry(12, 40, 12), 材质) : null;
  if (近块) {
    近块.name = 'SurveyedBuildingChunk';
    近块.userData.cullDistance = 900;
    近块.userData.分块键 = 近块键;
    根.add(近块);
  }

  const 远块 = new THREE.Mesh(new THREE.BoxGeometry(12, 40, 12), 材质);
  远块.name = 'SurveyedBuildingChunk';
  远块.position.set(1000, 0, 0);
  远块.userData.cullDistance = 100;
  远块.userData.分块键 = 远块键;
  根.add(远块);

  const 近块广告牌 = new THREE.Mesh(new THREE.PlaneGeometry(100, 40), 材质);
  近块广告牌.name = `TimesSquareBillboards_0_${近块键}`;
  近块广告牌.position.set(0, 30, 0);
  近块广告牌.userData.cullDistance = 5000;
  近块广告牌.userData.跟随分块键 = 近块键;
  根.add(近块广告牌);

  const 远块广告牌 = new THREE.Mesh(new THREE.PlaneGeometry(100, 40), 材质);
  远块广告牌.name = `TimesSquareBillboards_0_${远块键}`;
  远块广告牌.position.set(1000, 30, 0);
  远块广告牌.userData.cullDistance = 5000;
  远块广告牌.userData.跟随分块键 = 远块键;
  根.add(远块广告牌);

  return { scene, 根, 近块, 远块, 近块广告牌, 远块广告牌 };
}

test('浮空薄片_分块被距离裁剪时同块广告牌一并隐藏且恢复后一起回来', () => {
  const { scene, 根, 近块, 远块, 近块广告牌, 远块广告牌 } = 造场景();
  布置场景剔除(scene, [根], null);
  设置剔除档({ 视距米: 620 });

  更新场景剔除({ x: 0, y: 2, z: 220 });
  assert.equal(近块!.visible, true, '近处分块应保持可见');
  assert.equal(远块.visible, false, '远处分块超出自身剔除半径必须不可见');
  assert.equal(远块广告牌.visible, false, '分块不可见时同块广告牌不得悬空');
  assert.equal(近块广告牌.visible, true, '近处广告牌不受牵连');

  更新场景剔除({ x: 1000, y: 2, z: 40 });
  assert.equal(远块.visible, true);
  assert.equal(远块广告牌.visible, true, '分块回到可见后广告牌必须一起恢复');
});

test('浮空薄片_跟随对象所在分块没有任何结论时保持自身可见', () => {
  const { scene, 根, 远块, 近块广告牌, 远块广告牌 } = 造场景({ 含近块: false });
  布置场景剔除(scene, [根], null);
  设置剔除档({ 视距米: 2000 });

  更新场景剔除({ x: 0, y: 2, z: 220 });
  assert.equal(远块.visible, false);
  assert.equal(近块广告牌.visible, true, '近块广告牌所在分块没有结论，不得被牵连');
  assert.equal(远块广告牌.visible, false, '同键分块明确不可见时照常跟随隐藏');
});

test('浮空薄片_分块塌陷只剩一块可见时同块细节仍跟随隐藏', () => {
  const { scene, 根, 远块, 远块广告牌 } = 造场景();
  布置场景剔除(scene, [根], null);
  设置剔除档({ 视距米: 620 });
  更新场景剔除({ x: 0, y: 2, z: 220 });
  assert.equal(远块.visible, false);
  assert.equal(远块广告牌.visible, false, '只剩一块可见的塌陷表里，明确 false 的分块照样要隐藏跟随物');
});

test('浮空薄片_跨格分块按覆盖键表跟随', () => {
  const { scene, 根, 远块, 远块广告牌 } = 造场景();
  远块.userData.分块键 = '9,9';
  远块.userData.分块键表 = ['9,9', 远块键];
  布置场景剔除(scene, [根], null);
  设置剔除档({ 视距米: 620 });
  更新场景剔除({ x: 0, y: 2, z: 220 });
  assert.equal(远块.visible, false);
  assert.equal(远块广告牌.visible, false, '覆盖键表里的分块被裁掉时同块广告牌一并隐藏');
  assert.ok(剔除源.includes('function 取分块键表(mesh)'));
});

test('浮空薄片_建筑细节填充与广告牌接线到位', () => {
  assert.ok(剔除源.includes('取覆盖分块键('), '分块网格按包围盒覆盖分块键登记（共享源码表里）');
  assert.ok(建筑源.includes('const 分块可见 = 取分块快照().表;'), '门控用共享源码表（内部已过可信过滤）');
  assert.ok(建筑源.includes('取分块可见(分块可见, 取楼体分块键({ x: blk.cx, z: blk.cz })) === false'), '只有明确不可见才整块跳过');
  assert.ok(建筑源.includes('快照.签名 !== 分块签名'), '分块可见变化要触发细节重填');
  assert.ok(建筑源.includes('需要重填细节(签名变, 剧变, 距平方, 可见重填冷却, 剔除重填距平方)'), '重填判定走纯函数');
  assert.ok(建筑源.includes('剧变'), '塌陷恢复这类剧变要立即重填');
  assert.ok(!建筑源.includes('分块可见表.get('), '不得绕过纯函数直接读表把未知当不可见');
  assert.ok(建筑源.includes('mesh.userData.跟随分块键 = 键'), '时代广场广告牌挂到所属分块');
  assert.ok(建筑源.includes('baseMesh.userData.跟随分块键 = 键'), '广告牌底座同样挂到所属分块');

  assert.ok(剔除源.includes('跟随分块可见('), '场景剔除要有跟随通道');
  assert.ok(剔除源.includes('分块可见可信(分块可见)'), '跟随通道要判读数可信');
  assert.ok(剔除源.includes('state.分块索引') && 剔除源.includes('state.跟随索引'), '分块与跟随索引要建一次');
  assert.ok(剔除源.includes('取远景剔除阈平方(cullDist, sphere.radius)'), '剔除阈值统一走纯函数');

  assert.match(入口源, /\^\(SurveyedBuildingChunk\|RoadMarkingsChunk\|TimesSquareBillboards\|TimesSquareBillboardBases\)/);
  assert.ok(入口源.includes('对象.userData.分块键 = 取楼体分块键('), '楼体分块要带分块键供跟随通道使用');
});

test('浮空薄片_立面近景与建筑细节共用同一张宽源表', () => {
  assert.ok(立面源.includes("取楼体分块可见表(场景.getObjectByName('ManhattanCityBlocks'))"), '立面近景必须直接调用共享源码表');
  assert.ok(!立面源.includes('.traverse('), '立面近景不得自己遍历城市组另算一套源表');
  assert.ok(立面源.includes('分块覆盖可见(分块表, 批键表(网格))'), '每个立面批次的 visible 走分块覆盖判定');
  assert.ok(立面源.includes('需要重判批可见(分块状态.变, 分块状态.剧变, 帧计数)'), '表变化/剧变/兜底节拍都要重判');

  assert.ok(建筑源.includes('取楼体分块可见表(group)'), '建筑细节用同一张源码表');
  assert.ok(建筑源.includes('group.userData.楼体材质集 = new Set(materials)'), '楼体材质集挂到组上供宽源表识别');
  assert.ok(剔除源.includes('function 取楼体分块可见表(根)'), '共享源码表只有一份实现，放在场景剔除');
  assert.ok(剔除源.includes('取楼体分块可见表'), '场景剔除要导出共享源码表');
  assert.ok(入口源.includes("'立面近景']"), '主入口 cullingRoots 必须包含立面近景');
});

test('浮空薄片_细节实例按距离三档 LOD 且配置走纯函数常量', () => {
  assert.ok(建筑源.includes('取细节距离档('), '档位判定走纯函数');
  assert.ok(建筑源.includes('细节实例保留('), '抽稀判定走纯函数');
  for (const 行 of [
    'if (!细节保留(c.x, c.y - c.h * 0.6, c.z, corniceCount)) continue;',
    'if (!细节保留(wt.x, wt.y + 4.2, wt.z, wtCount)) continue;',
    'if (!细节保留(u.x, u.y + u.h * 0.5, u.z, hvacCount)) continue;',
    'if (!细节保留(a.x, a.y, a.z, awningCount)) continue;',
    'if (!细节保留(s.x, s.y + 3.6, s.z, shedCount)) continue;'
  ]) assert.ok(建筑源.includes(行), `细节族必须按实例距离分档：${行}`);
  assert.ok(!建筑源.includes('Math.random'), '抽稀不许随机');
  assert.ok(建筑源.includes('取分块可见(分块可见, 取楼体分块键({ x: blk.cx, z: blk.cz })) === false'), '分块门控仍在 LOD 之前');
});
