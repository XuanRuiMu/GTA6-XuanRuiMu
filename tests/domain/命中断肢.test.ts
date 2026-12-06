import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  判定断肢部位, 可见断肢, 允许断肢, 断肢等级下限, 断肢肢体码, 断肢霰弹距离米_待补充, 断肢四肢规则_待补充
} from '../../shared/domain/战斗领域.js';
import { 血腥度上限 } from '../../shared/domain/血腥参数.js';
import { 构建行人几何体, 断肢几何, 断肢塌陷骨, 断肢码, 行人骨骼表, 行人部件表 } from '../../client/world/js/行人.js';

const 断肢码表: Record<string, number> = { ...断肢码 };

function 测量(码: number) {
  const 源 = 构建行人几何体(1);
  const 位置 = 源.getAttribute('position');
  const 皮肤 = 源.getAttribute('skin');
  const 最小 = [Infinity, Infinity, Infinity];
  const 最大 = [-Infinity, -Infinity, -Infinity];
  let 塌陷数 = 0;
  const 骨集 = new Set();
  for (let v = 0; v < 位置.count; v++) {
    const 骨 = 断肢塌陷骨(Math.round(皮肤.getW(v)), 位置.getX(v), 码);
    if (骨 >= 0) {
      塌陷数++;
      骨集.add(骨);
      continue;
    }
    const 点 = [位置.getX(v), 位置.getY(v), 位置.getZ(v)];
    for (let 轴 = 0; 轴 < 3; 轴++) {
      最小[轴] = Math.min(最小[轴], 点[轴]);
      最大[轴] = Math.max(最大[轴], 点[轴]);
    }
  }
  return { 塌陷数, 骨集: [...骨集], 余体尺寸: [最大[0] - 最小[0], 最大[1] - 最小[1], 最大[2] - 最小[2]] };
}

test('断肢判定_近距离霰弹爆头才断头', () => {
  assert.equal(判定断肢部位('shotgun', '头', 断肢霰弹距离米_待补充), '头');
  assert.equal(判定断肢部位('shotgun', '头', 断肢霰弹距离米_待补充 + 0.5), null);
  assert.equal(判定断肢部位('pistol', '头', 2), null);
  assert.equal(判定断肢部位('shotgun', '躯干', 2), null);
  assert.equal(判定断肢部位('shotgun', '头', Number.NaN), null);
  assert.equal(允许断肢('shotgun', '头', 3), true);
});

test('断肢判定_霰弹近距离打断四肢并按左右分侧', () => {
  assert.equal(判定断肢部位('shotgun', '手', 4, 1), '左臂');
  assert.equal(判定断肢部位('shotgun', '手', 4, -1), '右臂');
  assert.equal(判定断肢部位('shotgun', '腿', 4, 1), '左腿');
  assert.equal(判定断肢部位('shotgun', '腿', 4, -1), '右腿');
  assert.equal(判定断肢部位('shotgun', '手', 断肢四肢规则_待补充.霰弹距离米 + 0.1), null);
  assert.equal(判定断肢部位('rifle', '手', 3), null);
  assert.equal(判定断肢部位('shotgun', '脚', 3), null);
});

test('断肢门控_零到二档不出现肢体_三档且开关开启才允许', () => {
  assert.equal(断肢等级下限, 血腥度上限);
  assert.equal(断肢等级下限, 3);
  const 基础 = { 武器: 'shotgun', 部位: '头' as const, 距离米: 4 };
  assert.equal(可见断肢({ ...基础, 血腥度: 0, 断肢开关: true }), null);
  assert.equal(可见断肢({ ...基础, 血腥度: 1, 断肢开关: true }), null);
  assert.equal(可见断肢({ ...基础, 血腥度: 2, 断肢开关: true }), null);
  assert.equal(可见断肢({ ...基础, 血腥度: 3, 断肢开关: false }), null);
  assert.equal(可见断肢({ ...基础, 血腥度: 3, 断肢开关: true }), '头');
  assert.equal(可见断肢({ ...基础, 部位: '手', 侧: -1, 血腥度: 3, 断肢开关: true }), '右臂');
  assert.equal(可见断肢({ ...基础, 血腥度: 'x', 断肢开关: true }), null);
  assert.equal(可见断肢({ ...基础, 血腥度: 4, 断肢开关: true }), '头');
});

test('断肢探针_塌陷顶点按部位与左右分侧命中同一根骨', () => {
  const 源 = 构建行人几何体(1);
  const 位置 = 源.getAttribute('position');
  const 皮肤 = 源.getAttribute('skin');
  const 各侧: Record<string, [number, number]> = { 左臂: [0, 0], 右臂: [0, 0], 头: [0, 0], 左腿: [0, 0], 右腿: [0, 0] };
  for (let v = 0; v < 位置.count; v++) {
    const 部件号 = Math.round(皮肤.getW(v));
    const x = 位置.getX(v);
    for (const 名 of Object.keys(各侧)) {
      if (断肢塌陷骨(部件号, x, 断肢码表[名]) >= 0) 各侧[名][x > 0 ? 0 : 1]++;
    }
  }
  assert.ok(各侧.左臂[0] > 0 && 各侧.左臂[1] === 0, `左臂只命中 +x 侧：${JSON.stringify(各侧.左臂)}`);
  assert.ok(各侧.右臂[1] > 0 && 各侧.右臂[0] === 0, `右臂只命中 -x 侧：${JSON.stringify(各侧.右臂)}`);
  assert.ok(各侧.左腿[0] > 0 && 各侧.左腿[1] === 0);
  assert.ok(各侧.右腿[1] > 0 && 各侧.右腿[0] === 0);
  assert.ok(各侧.头[0] + 各侧.头[1] > 0);
  assert.equal(断肢塌陷骨(行人部件表.ARM, 1, 断肢码表.头), -1);
  assert.equal(断肢塌陷骨(行人部件表.HEAD, 1, 断肢码表.左臂), -1);
  assert.equal(断肢塌陷骨(行人部件表.HEAD, 1, 断肢码表.无), -1);
});

test('断肢探针_肢体几何顶点数与塌陷顶点数一致且包围盒非零', () => {
  for (const 名 of ['左臂', '右臂', '头', '左腿', '右腿']) {
    const 肢 = 断肢几何(名);
    assert.ok(肢, `${名} 缺失`);
    const 测 = 测量(断肢码表[名]);
    assert.equal(肢.顶点数, 测.塌陷数, `${名} 顶点数 ${肢.顶点数} 与塌陷顶点数 ${测.塌陷数} 不一致`);
    assert.equal(测.骨集.length, 1, `${名} 塌陷到多根骨：${测.骨集}`);
    assert.equal(测.骨集[0], 行人骨骼表[名 === '头' ? 'HEAD' : 名 === '左臂' ? 'UPPER_ARM_L' : 名 === '右臂' ? 'UPPER_ARM_R' : 名 === '左腿' ? 'THIGH_L' : 'THIGH_R']);
    const 尺 = 肢.包围盒;
    const 体积 = (尺.max.x - 尺.min.x) * (尺.max.y - 尺.min.y) * (尺.max.z - 尺.min.z);
    assert.ok(体积 > 1e-4, `${名} 肢段几何退化，体积 ${体积}`);
    assert.ok(肢.三角形数 > 0);
  }
});

test('断肢探针_塌陷把肢体从模型上移走_余体尺寸按部位收缩', () => {
  const 源 = 构建行人几何体(1);
  const 位置 = 源.getAttribute('position');
  const 皮肤 = 源.getAttribute('skin');
  const 完整 = [Infinity, -Infinity, Infinity, -Infinity];
  let 左上角 = 0;
  for (let v = 0; v < 位置.count; v++) {
    完整[0] = Math.min(完整[0], 位置.getX(v));
    完整[1] = Math.max(完整[1], 位置.getX(v));
    完整[2] = Math.min(完整[2], 位置.getY(v));
    完整[3] = Math.max(完整[3], 位置.getY(v));
    if (Math.round(皮肤.getW(v)) === 行人部件表.HAND && 位置.getX(v) > 0) 左上角++;
  }
  assert.ok(左上角 > 0, '模型应有左手顶点');
  const 左臂 = 测量(断肢码表.左臂);
  const 宽度减少 = (完整[1] - 完整[0]) - 左臂.余体尺寸[0];
  assert.ok(宽度减少 > 0.05, `左臂塌陷后横向宽度应明显收缩，实测减少 ${宽度减少.toFixed(4)} m`);
  const 头 = 测量(断肢码表.头);
  const 高度减少 = (完整[3] - 完整[2]) - 头.余体尺寸[1];
  assert.ok(高度减少 > 0.1, `断头后高度应明显缩短，实测减少 ${高度减少.toFixed(4)} m`);
});

test('断肢探针_断肢码与领域常量一致', () => {
  assert.deepEqual({ ...断肢码 }, { ...断肢肢体码 });
});
