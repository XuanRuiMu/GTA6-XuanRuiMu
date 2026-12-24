import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  概念车锚点, 默认站立髋高米, 街车驾驶座表, 默认驾驶座,
  取街车驾驶座, 座位高度偏移米, 门外净距米,
  取座位锚点, 规范化座位, 座位序号, 座位清单, 取载具座位数, 默认载具座位数, 车种座位数
} from '../../shared/domain/载具锚点.js';

test('概念车锚点_取自近景 CarConcept 真源几何', () => {
  assert.equal(概念车锚点.车体半宽米, 1.403);
  assert.equal(概念车锚点.车顶内饰高米, 1.315);
  assert.equal(概念车锚点.车顶外沿高米, 1.351);
  assert.equal(概念车锚点.车顶内饰高米 < 概念车锚点.车顶外沿高米, true);
  assert.equal(概念车锚点.地板高米, 0.297);
  assert.equal(概念车锚点.门槛高米, 0.38);
  assert.equal(概念车锚点.仪表台z, 1.076);
  assert.equal(概念车锚点.车门内沿x, 0.82);
  assert.equal(概念车锚点.车长半米, 2.25);
  assert.deepEqual({ ...概念车锚点.门外 }, { 侧移米: 1.78, 前后米: -0.55 });
  assert.deepEqual({ ...概念车锚点.座位 }, {
    侧移米: 0, 前后米: 0.32, 坐垫高米: 0.32, 骨盆高米: 0.42, 靠背后仰弧度: 0.25, 颈部前倾弧度: 0.25, 眼高偏移米: 0.62, 眼前后偏移米: 0.08
  });
  assert.deepEqual({ ...概念车锚点.副驾 }, {
    侧移米: 0.49, 前后米: -0.41, 坐垫高米: 0.33, 骨盆高米: 0.43, 靠背后仰弧度: 0.29
  });
  assert.deepEqual({ ...概念车锚点.左座 }, {
    侧移米: -0.51, 前后米: -0.41, 坐垫高米: 0.33, 骨盆高米: 0.43, 靠背后仰弧度: 0.29, 颈部前倾弧度: 0.25, 眼高偏移米: 0.62, 眼前后偏移米: 0.08
  });
  assert.deepEqual({ ...概念车锚点.后排中座 }, {
    侧移米: 0, 前后米: -1.21, 坐垫高米: 0.31, 骨盆高米: 0.41, 靠背后仰弧度: 0.33, 颈部前倾弧度: 0.25, 眼高偏移米: 0.62, 眼前后偏移米: 0.08
  });
  assert.deepEqual({ ...概念车锚点.座位表.passenger }, { ...概念车锚点.副驾, 颈部前倾弧度: 0.25, 眼高偏移米: 0.62, 眼前后偏移米: 0.08 });
  assert.deepEqual(Object.keys(概念车锚点.座位表).sort(), ['driver', 'left', 'passenger', 'rear']);
  assert.equal(概念车锚点.座位表.driver, 概念车锚点.座位);
  assert.equal(概念车锚点.座位表.left, 概念车锚点.左座);
  assert.equal(概念车锚点.座位表.rear, 概念车锚点.后排中座);

  assert.deepEqual({ ...概念车锚点.方向盘 }, { x: 0.006, y: 0.838, z: 0.717, 半径米: 0.184 });
  assert.deepEqual([...概念车锚点.踏板.油门], [-0.072, 0.389, 1.32]);
  assert.deepEqual([...概念车锚点.踏板.刹车], [0.084, 0.402, 1.32]);
  assert.deepEqual({ ...概念车锚点.车门 }, { 开口前z: 0.78, 开口后z: -0.944, 最大开角弧度: 0.85 });
});

test('概念车锚点_座位落在近景前座坐垫与靠背之间且骨盆贴坐垫', () => {
  const 座 = 概念车锚点.座位;
  assert.ok(Math.abs(座.侧移米) <= 概念车锚点.车体半宽米 * 0.5, '座位横向必须落在车体半宽内');
  assert.ok(座.前后米 >= 0.25 && 座.前后米 <= 0.50, '座位必须落在近景前座坐垫 z 0.25..0.50 内（不在靠背后）');
  assert.ok(座.骨盆高米 > 座.坐垫高米, '骨盆必须高于坐垫');
  assert.ok(座.骨盆高米 - 座.坐垫高米 >= 0.08 && 座.骨盆高米 - 座.坐垫高米 <= 0.12, '骨盆与坐垫间距必须在 8..12cm');
  assert.ok(座.骨盆高米 < 概念车锚点.车顶内饰高米 - 0.6, '坐姿头顶必须留出足够空间');
  assert.ok(概念车锚点.方向盘.z > 座.前后米, '方向盘必须在座位前方');
  assert.ok(概念车锚点.踏板.油门[2] > 概念车锚点.方向盘.z, '踏板必须比方向盘更靠前');
  assert.ok(概念车锚点.车门.开口后z < 座.前后米 && 座.前后米 < 概念车锚点.车门.开口前z, '座位必须落在车门开口内');
  assert.ok(概念车锚点.方向盘.y > 座.骨盆高米 && 概念车锚点.方向盘.y < 概念车锚点.车顶内饰高米, '方向盘高度必须落在骨盆与顶内之间');
  assert.ok(概念车锚点.踏板.油门[1] > 概念车锚点.地板高米 && 概念车锚点.踏板.油门[1] < 座.骨盆高米, '踏板必须落在地板与骨盆之间');
});

test('概念车锚点_副驾落在近景后座坐垫内且不越车门内沿', () => {
  const 副 = 概念车锚点.副驾;
  assert.ok(副.侧移米 > 0.30 && 副.侧移米 < 0.81, '副驾横向必须落在近景后座 x 0.30..0.81 内');
  assert.ok(副.侧移米 + 0.283 < 概念车锚点.车门内沿x, '副驾坐姿脚宽不得越过车门内沿');
  assert.ok(副.前后米 >= -0.50 && 副.前后米 <= -0.35, '副驾必须落在近景后座坐垫 z -0.50..-0.35 内');
  assert.ok(副.骨盆高米 > 副.坐垫高米 && 副.骨盆高米 - 副.坐垫高米 >= 0.08 && 副.骨盆高米 - 副.坐垫高米 <= 0.12, '副驾骨盆与坐垫间距必须在 8..12cm');
  assert.ok(副.靠背后仰弧度 > 概念车锚点.座位.靠背后仰弧度, '后座靠背后仰大于前座');
});

test('门外净距_下车落点留足车体半宽与人物半宽', () => {
  const 净距 = 门外净距米(概念车锚点);
  assert.ok(Math.abs(净距 - (1.403 + 0.23 + 0.1)) < 1e-9);
  assert.ok(概念车锚点.门外.侧移米 >= 净距, `门外 ${概念车锚点.门外.侧移米} 必须不小于 车体半宽+人物半宽+余量 ${净距}`);
  assert.ok(概念车锚点.门外.侧移米 - 概念车锚点.车体半宽米 >= 0.25, '人物离车体至少 25cm');
  assert.ok(概念车锚点.门外.前后米 < 概念车锚点.车门.开口后z + 0.5 && 概念车锚点.门外.前后米 > 概念车锚点.车门.开口后z, '门外落点必须对着车门开口后半');
});

test('座位高度偏移_按角色站立髋高换算且非法输入回退默认', () => {
  assert.equal(默认站立髋高米, 0.93);
  assert.ok(Math.abs(座位高度偏移米(概念车锚点, 0.9272) - (0.42 - 0.9272)) < 1e-9);
  assert.ok(Math.abs(座位高度偏移米(概念车锚点, 0.9348) - (0.42 - 0.9348)) < 1e-9);
  assert.ok(座位高度偏移米(概念车锚点, 0.9272) > 座位高度偏移米(概念车锚点, 0.9348));
  assert.ok(Math.abs(座位高度偏移米(概念车锚点) - (0.42 - 默认站立髋高米)) < 1e-9);
  assert.ok(Math.abs(座位高度偏移米(概念车锚点, 0) - (0.42 - 默认站立髋高米)) < 1e-9);
  assert.ok(Math.abs(座位高度偏移米(概念车锚点, -1) - (0.42 - 默认站立髋高米)) < 1e-9);
  assert.ok(Math.abs(座位高度偏移米(概念车锚点, Number.NaN) - (0.42 - 默认站立髋高米)) < 1e-9);
  assert.ok(Math.abs(座位高度偏移米(概念车锚点, 0.9272, 'passenger') - (0.43 - 0.9272)) < 1e-9);
  assert.ok(Math.abs(座位高度偏移米(概念车锚点, 0.9348, 'passenger') - (0.43 - 0.9348)) < 1e-9);
  assert.ok(Math.abs(座位高度偏移米(概念车锚点, undefined, 'passenger') - (0.43 - 默认站立髋高米)) < 1e-9);
});

test('街车驾驶座表_六车型齐全且都在车体合理范围内', () => {
  assert.deepEqual(Object.keys(街车驾驶座表).sort(), ['minivan', 'pickup', 'sedan', 'suv', 'taxi', 'van']);
  assert.equal(默认驾驶座, 街车驾驶座表.sedan);
  for (const [车型, 座] of Object.entries(街车驾驶座表)) {
    assert.ok(Math.abs(座.x) <= 0.5, `${车型} 驾驶座横向 ${座.x} 超出车体`);
    assert.ok(座.z > -1 && 座.z < 1, `${车型} 驾驶座纵向 ${座.z} 超出车体`);
    assert.ok(座.pelvisY >= 0.45 && 座.pelvisY <= 0.6, `${车型} 驾驶座骨盆高 ${座.pelvisY} 超出合理范围`);
  }
  assert.equal(Object.isFrozen(街车驾驶座表), true);
});

test('取街车驾驶座_未知车型与原型键回退默认驾驶座', () => {
  assert.equal(取街车驾驶座('suv'), 街车驾驶座表.suv);
  assert.equal(取街车驾驶座('van'), 街车驾驶座表.van);
  assert.equal(取街车驾驶座('不存在的车型'), 默认驾驶座);
  assert.equal(取街车驾驶座('toString'), 默认驾驶座);
  assert.equal(取街车驾驶座('__proto__'), 默认驾驶座);
  assert.equal(取街车驾驶座(null), 默认驾驶座);
  assert.equal(取街车驾驶座(undefined), 默认驾驶座);
  assert.equal(取街车驾驶座(123), 默认驾驶座);
});

test('汽车与交通接线_街车驾驶座表与车型配置一一对应', () => {
  const 根 = process.cwd();
  const 汽车 = fs.readFileSync(path.join(根, 'client/world/js/汽车.js'), 'utf8');
  const 匹配 = [...汽车.matchAll(/driverSeat:\s*街车驾驶座表\.(\w+)/g)].map(m => m[1]);
  assert.deepEqual(匹配.sort(), Object.keys(街车驾驶座表).sort());
  assert.equal(汽车.includes("from '../../../shared/domain/载具锚点.js'"), true);
  const 交通 = fs.readFileSync(path.join(根, 'client/world/js/交通.js'), 'utf8');
  assert.equal(交通.includes('取街车驾驶座'), true);
  assert.equal(交通.includes('驾驶座(司机.车).pelvisY'), true);
  assert.equal(交通.includes('驾驶座(车)'), true);
  const 控制器 = fs.readFileSync(path.join(根, 'client/world/js/控制器.js'), 'utf8');
  assert.equal(控制器.includes('概念车锚点.车门.最大开角弧度'), true);
  assert.equal(控制器.includes('上下车进度(类型, 已过毫秒, { 站立髋高米, 座位: 规范化座位(座位) })'), true);
  assert.equal(控制器.includes('p.真实人物?.站立髋高'), true);
  const 摄像机 = fs.readFileSync(path.join(根, 'client/world/js/摄像机.js'), 'utf8');
  assert.equal(摄像机.includes('座.骨盆高米 + 座.眼高偏移米'), true);
  assert.equal(摄像机.includes('座.前后米 + 座.眼前后偏移米'), true);
  assert.equal(摄像机.includes('取座位锚点(概念车锚点, 规范化座位('), true);
});

test('四座锚点_左座与后排中座落在近景坐垫内且互不重叠', () => {
  const 座们 = 座位清单.map(键 => [键, 取座位锚点(概念车锚点, 键)] as const);
  assert.equal(座们.length, 4);
  for (const [键, 座] of 座们) {
    assert.ok(Math.abs(座.侧移米) + 0.283 <= 概念车锚点.车门内沿x, `${键} 坐姿半宽不得越车门内沿`);
    assert.ok(座.前后米 >= -1.40 && 座.前后米 <= 0.50, `${键} 前后必须落在近景座椅 z 范围内`);
    assert.ok(座.骨盆高米 - 座.坐垫高米 >= 0.08 && 座.骨盆高米 - 座.坐垫高米 <= 0.12, `${键} 骨盆与坐垫间距 8..12cm`);
    assert.ok(座.骨盆高米 + 0.55 <= 概念车锚点.车顶内饰高米 - 0.05, `${键} 坐姿头顶必须留出顶内余量`);
  }
  for (let i = 0; i < 座们.length; i++) {
    for (let j = i + 1; j < 座们.length; j++) {
      const 间距 = Math.hypot(座们[i][1].侧移米 - 座们[j][1].侧移米, 座们[i][1].前后米 - 座们[j][1].前后米);
      assert.ok(间距 >= 0.30 * 2 - 0.02, `${座们[i][0]} 与 ${座们[j][0]} 间距 ${间距.toFixed(3)} 重叠`);
    }
  }
  assert.ok(概念车锚点.左座.侧移米 < 0 && 概念车锚点.副驾.侧移米 > 0, '左座在左、副驾在右');
  assert.ok(Math.abs(概念车锚点.左座.侧移米 + 概念车锚点.副驾.侧移米) <= 0.03, '左右座横向对称');
  assert.ok(概念车锚点.后排中座.前后米 < 概念车锚点.副驾.前后米, '后排中座在副驾之后');
});

test('座位归一_未知值落驾驶座_序号与锚点取表一致', () => {
  assert.equal(规范化座位('left'), 'left');
  assert.equal(规范化座位('rear'), 'rear');
  assert.equal(规范化座位('passenger'), 'passenger');
  assert.equal(规范化座位('driver'), 'driver');
  for (const 值 of [undefined, null, 1, 'unknown', 'toString', '__proto__', {}]) assert.equal(规范化座位(值), 'driver');
  assert.deepEqual([...座位清单], ['driver', 'passenger', 'left', 'rear']);
  assert.equal(座位序号('driver'), 0);
  assert.equal(座位序号('rear'), 3);
  assert.equal(座位序号('unknown'), 0);
  for (const 键 of 座位清单) assert.equal(取座位锚点(概念车锚点, 键).骨盆高米, 概念车锚点.座位表[键].骨盆高米);
  assert.equal(取座位锚点(概念车锚点, 'nope'), 概念车锚点.座位);
});

test('座位高度偏移_四座按各自骨盆高换算', () => {
  for (const 键 of 座位清单) {
    const 座 = 取座位锚点(概念车锚点, 键);
    assert.ok(Math.abs(座位高度偏移米(概念车锚点, 0.9272, 键) - (座.骨盆高米 - 0.9272)) < 1e-9, `${键} 高度偏移`);
  }
});

test('载具座位数_轿车四座_摩托一座_快艇直升机两座', () => {
  assert.equal(默认载具座位数, 4);
  for (const 车型 of ['taxi', 'sedan', 'suv', 'police', 'coupe', 'race', 'pickup', 'van', 'minivan', 'bus']) assert.equal(取载具座位数(车型), 4, `${车型} 应四座`);
  assert.equal(取载具座位数('bicycle'), 1);
  assert.equal(取载具座位数('摩托'), 1);
  assert.equal(取载具座位数('自行车'), 1);
  assert.equal(取载具座位数('飞机'), 2);
  assert.equal(取载具座位数('巴士'), 4);
  assert.deepEqual(Object.keys(车种座位数).sort(), ['巴士', '卡车', '摩托', '快艇', '直升机', '自行车', '轿车', '跑车', '飞机'].sort());
  assert.equal(取载具座位数('boat'), 2);
  assert.equal(取载具座位数('helicopter'), 2);
  assert.equal(取载具座位数('plane'), 2);
  assert.equal(取载具座位数(undefined), 默认载具座位数);
});
