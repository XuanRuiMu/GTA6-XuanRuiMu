import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 是节点值, 坏节点字段, 材质节点字段 } from '../../shared/domain/材质校验.js';
import { 构建行人几何体, 创建行人材质, 行人群, 行人骨架, 行人材质契约, 组合行人外观, 写入行人外观, 打包行人颜色, 行人外观项数 } from '../../client/world/js/行人.js';
import { attributeArray } from 'three/tsl';

const 假节点 = () => ({ isNode: true, mul: () => {} });

test('真正的 TSL 节点被认作节点', () => {
  assert.equal(是节点值(假节点()), true);
  assert.equal(是节点值(new (class { isNode = true })()), true);
});

test('普通值不是节点：颜色字面量、数字、字符串、数组都算坏值', () => {
  for (const 值 of [0xff0000, 0.5, 'red', [1, 0, 0], true]) {
    assert.equal(是节点值(值), false, String(值) + ' 不应被认作节点');
  }
});

test('outputNode 被赋成普通值会被抓出来', () => {
  const 坏材质 = { name: '坏材质', outputNode: 0xff0000 };
  assert.deepEqual(坏节点字段(坏材质), ['outputNode']);
});

test('多个字段同时被赋成普通值会全部列出', () => {
  const 坏材质 = { colorNode: 0.2, roughnessNode: 'x', metalnessNode: 假节点() };
  assert.deepEqual(坏节点字段(坏材质), ['colorNode', 'roughnessNode']);
});

test('全节点材质与未设置字段的材质都判为健康', () => {
  assert.deepEqual(坏节点字段({ colorNode: 假节点(), outputNode: 假节点() }), []);
  assert.deepEqual(坏节点字段({ name: '只有名字' }), []);
  assert.deepEqual(坏节点字段(null), []);
});

test('巡检覆盖的字段清单包含输出与主要着色阶段', () => {
  const 必需 = ['outputNode', 'colorNode', 'emissiveNode', 'alphaNode', 'translucencyNode'];
  for (const 键 of 必需) {
    assert.ok((材质节点字段 as readonly string[]).includes(键), 键 + ' 必须在巡检清单里');
  }
});

test('行人几何体必须带齐材质声明的全部顶点属性', () => {
  for (const 精度 of [1, 0]) {
    const 几何 = 构建行人几何体(精度);
    for (const 名 of 行人材质契约.顶点属性) {
      assert.ok(几何.getAttribute(名), '精度' + 精度 + ' 几何缺属性 ' + 名);
    }
  }
});

test('行人材质是受光节点材质，着色靠 colorNode 而不是纯白基础色', () => {
  const 缓冲 = attributeArray(4 * 行人材质契约.实例步长, 'vec4').toReadOnly();
  for (const 精度 of [1, 0]) {
    const 材质 = 创建行人材质(缓冲, 精度);
    assert.match(材质.type, /NodeMaterial$/);
    assert.ok(!/Basic/.test(材质.type), '行人不得使用不受光的 Basic 材质');
    assert.ok(是节点值(材质.colorNode), '精度' + 精度 + ' 材质必须有 colorNode');
    assert.ok(是节点值(材质.positionNode), '精度' + 精度 + ' 材质必须有 positionNode');
    assert.ok(是节点值(材质.normalNode), '精度' + 精度 + ' 材质必须有 normalNode');
    assert.deepEqual(坏节点字段(材质 as unknown as Record<string, unknown>, 材质节点字段), []);
    assert.equal(材质.transparent, false, '行人不透明，避免半透明白模');
    assert.equal(材质.opacity, 1);
    assert.equal(材质.map, null, '行人靠节点着色，不应挂空贴图占位');
  }
});

test('外观槽与信息槽在实例步长内，且不与骨骼块重叠', () => {
  const { 实例步长, 外观槽位, 信息槽位, 断肢槽位 } = 行人材质契约;
  assert.equal(外观槽位 + 3, 断肢槽位, '外观 3 个 vec4 紧接断肢槽');
  assert.equal(断肢槽位 + 1, 信息槽位, '信息槽紧跟断肢槽');
  assert.equal(信息槽位 + 1, 实例步长);
  assert.equal(外观槽位, 15 * 2, '15 根骨骼各 2 个 vec4 后才写外观');
});

test('行人骨架外观写在契约槽位，制服外观写入后仍可读出', () => {
  const 骨架 = new 行人骨架({ seed: 7, female: false, scale: 1, girth: 1, hair: 0.2, armSwing: 1, stride: 1 });
  assert.equal(骨架.pose.length, 行人材质契约.实例步长 * 4);
  assert.equal(骨架.pose[行人材质契约.信息槽位 * 4], 骨架.seed, '信息槽首列必须回落种子，制服写入依赖它');
  const 槽 = (行人材质契约.实例步长 - 5) * 4;
  const 原样 = 骨架.pose.slice(槽, 槽 + 12);
  骨架.pose[槽 + 2] = 1234567;
  assert.notDeepEqual(骨架.pose.slice(槽, 槽 + 12), 原样);
  assert.ok(槽 >= 行人材质契约.外观槽位 * 4 && 槽 + 12 <= 行人材质契约.信息槽位 * 4, '制服外观必须落在外观块内');
});

test('行人群把实例外观缓冲挂在网格上，步长与契约一致', () => {
  const 群 = new 行人群(4);
  assert.equal(群.meshes.length, 2, '近远两级各一张网格');
  for (const 网格 of 群.meshes) {
    const 缓冲 = 网格.userData.外观缓冲;
    assert.ok(缓冲 && 缓冲.array instanceof Float32Array, '网格必须暴露实例外观缓冲');
    assert.equal(网格.userData.实例步长, 行人材质契约.实例步长);
    assert.equal(缓冲.array.length, 4 * 行人材质契约.实例步长 * 4);
  }
});

test('行人群写入实例后外观槽携带真实颜色，不是全零', () => {
  const 群 = new 行人群(2);
  const 骨架 = new 行人骨架({ seed: 11, female: true, scale: 1, girth: 1, hair: 1, armSwing: 1, stride: 1 });
  const 地面 = () => 0;
  骨架.reset(0, 0, 0, 地面);
  骨架.update(0.016, 0, 0, 0, 地面, null, 0, true);
  群.begin();
  群.add(骨架, 0);
  群.end();
  const 网格 = 群.meshes[0];
  const 数组 = 网格.userData.外观缓冲.array as Float32Array;
  const 基 = 行人材质契约.外观槽位 * 4;
  const 外观 = Array.from(数组.slice(基, 基 + 12)) as number[];
  assert.ok(外观.every((值) => Number.isFinite(值)), '外观槽不得出现 NaN');
  assert.ok(外观.some((值) => 值 > 0), '外观槽不得全零，否则着色器拿到的是纯白底');
  assert.equal(数组[行人材质契约.信息槽位 * 4], 11, '信息槽必须随实例写入种子');
});

test('行人法线走 view space 契约，不得把世界空间法线直接交给 setupNormal', async () => {
  const { readFile } = await import('node:fs/promises');
  const 源 = await readFile(new URL('../../client/world/js/行人.js', import.meta.url), 'utf8');
  const 起 = 源.indexOf('mat.normalNode = Fn(');
  assert.ok(起 >= 0, '行人.js 必须显式写 normalNode');
  const 段 = 源.slice(起, 源.indexOf('})();', 起) + 5);
  assert.match(段, /cameraViewMatrix\.transformDirection\(/, 'normalNode 必须经 cameraViewMatrix 转到 view space');
  assert.match(段, /qrot\(pose\.element\(ia\), n\)/, 'normalNode 仍须按骨骼姿态旋转法线');
});

test('制服外观走单一打包契约，槽位与色值可复算', () => {
  const 外观 = 组合行人外观({
    肤色: 0xe0b090, 发色: 0x14100d, 上衣: 0x1f3159, 衬衫: 0x9aa7c4, 裤: 0x141820,
    领带: 0x0d1526, 鞋: 0x121214, 鞋底: 0x0d0d0e, 下摆: 0.955, 款式: 1, 长裤: true, 袜色: 1
  });
  assert.equal(外观.length, 行人外观项数);
  assert.equal(行人外观项数, 12);
  assert.equal(外观[0], 打包行人颜色(0xe0b090));
  assert.equal(外观[8], 0.955);
  assert.equal(外观[9], -1);
  assert.equal(外观[10], 1 + 4, '款式 1 加拉链长裤编码为 5');
  assert.equal(外观[11], 8, '袜色 1 对应 flags 8');
  const 骨架 = new 行人骨架({ seed: 3, female: false, scale: 1, girth: 1, hair: 0.2, armSwing: 1, stride: 1 });
  assert.equal(写入行人外观(骨架, 外观), true);
  const 基 = 行人材质契约.外观槽位 * 4;
  const 写入 = Array.from(骨架.pose.slice(基, 基 + 12));
  assert.ok(Math.abs(写入[8]! - 外观[8]!) < 1e-5, '下摆高度写入后按 float32 存储');
  assert.deepEqual(写入.filter((_, 序) => 序 !== 8), 外观.filter((_, 序) => 序 !== 8));
  assert.equal(写入行人外观(骨架, 外观.slice(0, 8)), false, '长度不符必须拒绝');
});
