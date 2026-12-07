import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { texture } from 'three/tsl';
import { 创建动态水面材质, 创建沙滩材质 } from '../../client/world/js/TSL材质.js';
import { 创建水面系统, 构建沙滩带 } from '../../client/world/js/水面.js';
import { 水面画质表, 取水面网格顶点数, 水面常量 } from '../../shared/domain/水面.js';

const 读 = (路径: URL) => readFileSync(路径, 'utf8');
const 材质源码 = 读(new URL('../../client/world/js/TSL材质.js', import.meta.url));
const 水面源码 = 读(new URL('../../client/world/js/水面.js', import.meta.url));
const 城市网格源码 = 读(new URL('../../client/world/js/城市网格.js', import.meta.url));

const 岸线西 = [[-7300, -2000], [-4000, -2080], [0, -1900], [4000, -1780], [7200, -1680]];
const 岸线东 = [[-7300, 1320], [-4000, 1410], [0, 1510], [4000, 1580], [7200, 1660]];

const 假颜色节点 = () => texture(new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1));

const 造海面材质 = (档位: string) => 创建动态水面材质({ 画质档: 档位, 岸线西, 岸线东 });

test('水面材质_具备顶点位移、解析法线与光学节点', () => {
  for (const 档位 of ['low', 'medium', 'high'] as const) {
    const 材质 = 造海面材质(档位);
    assert.ok(材质.positionNode, `${档位} 缺少顶点位移节点`);
    assert.ok(材质.normalNode, `${档位} 缺少解析法线节点`);
    assert.ok(材质.colorNode, `${档位} 缺少水体颜色节点`);
    assert.ok(材质.emissiveNode, `${档位} 缺少反射与泡沫自发光节点`);
    assert.equal(材质.userData.档位, 档位);
    for (const 键 of ['u时间', 'u潮位', 'u雨量', 'u水下深度']) assert.ok(材质.userData.水面[键], `${档位} 缺少水面统一量 ${键}`);
    assert.equal(材质.side, THREE.DoubleSide, '水面须双面可见，水下视角可用');
  }
});

test('水面材质_波浪层数与常量取自域真源', () => {
  assert.match(材质源码, /水面波表\.slice\(0, 取波浪层数\(选项\.画质档\)\)/);
  assert.match(材质源码, /水面常量\.浅水衰减深度米/);
  assert.match(材质源码, /水面常量\.泡沫波高阈值米/);
  assert.match(材质源码, /水面常量\.菲涅尔反射率/);
  assert.match(材质源码, /水面常量\.最大水深米/);
  assert.doesNotMatch(材质源码.match(/function 创建动态水面材质[\s\S]*?\nfunction 创建沙滩材质/)?.[0] ?? '', /波长米: \d/);
  assert.doesNotMatch(水面源码, /波长米:\s*\d/);
});

test('水面材质_画质档决定反射与折射节点接线', () => {
  assert.match(材质源码, /预设\.折射 && 选项\.场景颜色节点/);
  assert.match(材质源码, /预设\.反射 === '屏幕空间' && 选项\.反射节点/);
  assert.match(材质源码, /const 屏幕空间遮罩 = 水面金属度/, '反射强度必须由水面自身金属度与粗糙度推导');
  assert.match(材质源码, /mul\(屏幕空间遮罩\)\)/, '屏幕空间反射必须乘以水面自算遮罩');
  assert.doesNotMatch(材质源码, /scenePassMetalRough/, '水面材质不得引用场景 pass 的 metalRough MRT 纹理');
  const 带后处理 = 创建动态水面材质({
    画质档: 'high',
    岸线西,
    岸线东,
    场景颜色节点: 假颜色节点(),
    反射节点: 假颜色节点()
  });
  assert.ok(带后处理.emissiveNode, '高档接屏幕空间反射后仍须生成发光节点');
  const 低档 = 造海面材质('low');
  assert.equal(低档.userData.档位, 'low');
  assert.equal(水面画质表.low.折射, false);
  assert.equal(水面画质表.high.反射, '屏幕空间');
});

test('水面材质_沙滩潮位与浪线泡沫取自域常量', () => {
  const 沙滩 = 创建沙滩材质({});
  assert.ok(沙滩.colorNode && 沙滩.emissiveNode);
  assert.ok(沙滩.userData.沙滩.u潮位 && 沙滩.userData.沙滩.u时间 && 沙滩.userData.沙滩.u浪强);
  assert.match(材质源码, /a离岸/);
  assert.match(材质源码, /水面常量\.湿沙带宽米/);
  assert.match(材质源码, /水面常量\.浪线带基准宽米/);
  assert.match(材质源码, /水面常量\.干沙色/);
  assert.equal(沙滩.side, THREE.DoubleSide);
});

test('水面系统_海面单网格且几何不随帧重建', () => {
  const 场景 = new THREE.Scene();
  const 系统 = 创建水面系统({ 场景, 画质档: 'high' });
  const 海面 = 场景.getObjectByName('海面') as THREE.Mesh;
  const 沙滩 = 场景.getObjectByName('海岸沙滩') as THREE.Mesh;
  assert.ok(海面 && 沙滩, '海面与沙滩应各自只有一个网格');
  assert.equal(场景.getObjectsByProperty('name', '海面').length, 1);
  assert.equal((海面.material as THREE.Material).userData.档位, 'high');
  const 几何引用 = 海面.geometry;
  const 顶点引用 = 海面.geometry.attributes.position;
  海面.position.y = 水面常量.海面基准高度;
  系统.更新(0.016);
  系统.更新(0.032);
  assert.equal(海面.geometry, 几何引用, '更新不得重建几何');
  assert.equal(海面.geometry.attributes.position, 顶点引用, '更新不得重写顶点属性');
  assert.equal(海面.position.y, 水面常量.海面基准高度, '潮位由着色器统一量承担，不移动网格');
  assert.ok((海面.material as THREE.Material).userData.水面.u潮位.value !== undefined);
});

test('水面系统_顶点、尾迹与水花在画质预算内', () => {
  for (const 档位 of ['low', 'medium', 'high'] as const) {
    const 预设 = 水面画质表[档位];
    const 场景 = new THREE.Scene();
    const 系统 = 创建水面系统({ 场景, 画质档: 档位 });
    const 统计 = 系统.统计();
    assert.equal(统计.顶点数, 取水面网格顶点数(档位));
    assert.ok(统计.顶点数 <= 预设.预算.顶点上限, `${档位} 海面顶点超预算`);
    assert.ok(统计.尾迹容量 <= 预设.预算.尾迹数量);
    assert.ok(统计.水花容量 <= 预设.预算.水花数量);
    assert.equal(统计.档位, 档位);
  }
});

test('水面系统_切换画质档重建网格与材质但不换系统', () => {
  const 场景 = new THREE.Scene();
  const 系统 = 创建水面系统({ 场景, 画质档: 'low' });
  const 海面 = 场景.getObjectByName('海面') as THREE.Mesh;
  assert.equal(系统.统计().顶点数, 取水面网格顶点数('low'));
  const 旧材质 = 海面.material;
  系统.设置画质档('high');
  assert.equal(系统.统计().档位, 'high');
  assert.equal(系统.统计().顶点数, 取水面网格顶点数('high'));
  assert.notEqual(海面.material, 旧材质, '高档须换成带屏幕空间反射的材质');
  assert.equal((海面.material as THREE.Material).userData.档位, 'high');
  assert.equal(场景.getObjectsByProperty('name', '海面').length, 1, '切档不得复制海面');
});

test('水面系统_天气雨量写入材质且涟漪随之增强', () => {
  const 场景 = new THREE.Scene();
  const 系统 = 创建水面系统({ 场景, 画质档: 'medium' });
  系统.设置天气({ 雨量: 0.78 });
  assert.equal(系统.材质.userData.水面.u雨量.value, 0.78);
  assert.ok(系统.沙滩.material.userData.沙滩.u浪强.value > 0.4);
  系统.设置天气({ 雨量: 3 });
  assert.equal(系统.材质.userData.水面.u雨量.value, 1, '雨量须封顶');
});

test('水面系统_入水水花池不越过预算上限', () => {
  const 场景 = new THREE.Scene();
  const 系统 = 创建水面系统({ 场景, 画质档: 'low' });
  const 上限 = 水面画质表.low.预算.水花数量;
  for (let 序号 = 0; 序号 < 上限 * 3; 序号++) 系统.记录入水(序号, -2.2, 0, 1);
  assert.ok(系统.统计().水花数量 <= 上限, `水花数量 ${系统.统计().水花数量} 超过 ${上限}`);
});

test('水面系统_水下深度由相机高度换算且封顶', () => {
  const 场景 = new THREE.Scene();
  const 系统 = 创建水面系统({ 场景, 画质档: 'high' });
  const 相机 = new THREE.PerspectiveCamera();
  相机.position.set(0, -8, 0);
  系统.设置相机(相机);
  系统.更新(0.016);
  assert.ok(系统.统计().水下深度 > 5, '相机没入水下后应产生厚度色');
  相机.position.set(0, 40, 0);
  系统.更新(0.016);
  assert.equal(系统.统计().水下深度, 0, '水面上方厚度为零');
});

test('水面系统_航迹源驱动尾迹并受速度门槛限制', () => {
  const 场景 = new THREE.Scene();
  const 系统 = 创建水面系统({ 场景, 画质档: 'medium' });
  let 来源: Array<{ x: number; z: number; 速度: number; 朝向: number }> = [
    { x: 10, z: 20, 速度: 0.2, 朝向: 0 },
    { x: -30, z: 50, 速度: 18, 朝向: 1.2 }
  ];
  系统.设置航迹源(() => 来源);
  系统.更新(0.016);
  const 尾迹 = 场景.getObjectByName('海面尾迹') as THREE.Mesh;
  const 强度属性 = 尾迹.geometry.getAttribute('a强度') as THREE.InstancedBufferAttribute;
  const 非零 = Array.from(强度属性.array).filter((值) => Number(值) > 0);
  assert.equal(非零.length, 1, '只有高速船只占用尾迹槽');
  assert.ok(非零[0] > 0.3, '高速船只产生尾迹');
  assert.ok(强度属性.array[1] === 0, '未使用槽位强度为零');
  来源 = [];
  系统.更新(1.2);
  assert.ok(强度属性.array[0] > 0);
});

test('海岸_城市网格改用水面系统且移除六万米整块平面', () => {
  assert.match(城市网格源码, /创建水面系统\(\{ 场景: scene \}\)/);
  assert.match(城市网格源码, /scene\.userData\.水面系统 = 水面系统/);
  assert.doesNotMatch(城市网格源码, /PlaneGeometry\(60000, 60000/);
});

test('海岸_沙滩网格带离岸属性并由水面系统建成', () => {
  const 场景 = new THREE.Scene();
  创建水面系统({ 场景, 画质档: 'medium' });
  const 沙滩 = 场景.getObjectByName('海岸沙滩') as THREE.Mesh;
  assert.ok(沙滩.geometry.getAttribute('a离岸'), '沙滩须按离岸距离着色');
  assert.equal((沙滩.material as THREE.Material & { userData: { 沙滩: { u潮位: { value: number } } } }).userData.沙滩.u潮位.value, 0);
  assert.ok(沙滩.geometry.attributes.position.count > 1000);
  assert.match(水面源码, /取沙滩高度\(偏移\)/);
  assert.match(水面源码, /取潮位\(状态\.时间\)/);
});

test('海岸_海面极坐标网格中心在码头外且外径覆盖远景', () => {
  assert.match(水面源码, /Math\.pow\(t, 2\.15\)/);
  assert.match(水面源码, /外半径米/);
  assert.doesNotMatch(水面源码, /function 更新[\s\S]{0,800}new THREE\.BufferGeometry/);
  assert.doesNotMatch(水面源码, /function 更新[\s\S]{0,800}setAttribute/);
  assert.match(水面源码, /instanceCount = 容量/);
});

test('水面材质_沙滩材质随画质档接线且低档关闭泡沫', () => {
  const 低档 = 创建沙滩材质({ 画质档: 'low' });
  const 高档 = 创建沙滩材质({ 画质档: 'high' });
  assert.equal(低档.userData.档位, 'low');
  assert.equal(高档.userData.档位, 'high');
  assert.ok(低档.emissiveNode && 高档.emissiveNode);
  assert.equal(水面画质表.low.泡沫, false);
  assert.match(材质源码, /预设\.泡沫 \? 浪线泡沫 : float\(0\.0\)/);
});

test('海岸_沙滩带按传入岸线采样铺开', () => {
  const 造岸线 = (x: number) => [[-100000, x], [100000, x]];
  const 几何 = 构建沙滩带({ 西: 造岸线(-120), 东: 造岸线(120) });
  const 位置 = 几何.getAttribute('position');
  let 最负 = Infinity;
  let 最正 = -Infinity;
  for (let 序 = 0; 序 < 位置.count; 序++) {
    const x = 位置.getX(序);
    最负 = Math.min(最负, x);
    最正 = Math.max(最正, x);
  }
  assert.ok(最负 > -260, `西岸沙滩应贴着传入岸线：${最负}`);
  assert.ok(最正 < 260, `东岸沙滩应贴着传入岸线：${最正}`);
  assert.ok(最负 < -60 && 最正 > 60, `沙滩应铺在东西两侧岸线，实际 ${最负}..${最正}`);
});
