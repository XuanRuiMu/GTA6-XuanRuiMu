import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  画质档序,
  画质预设表,
  画质校准记录,
  取画质预设,
  解析画质档位,
  判定画质档位,
  行人密度系数,
  车辆密度系数,
  基准行人数,
  基准车辆数,
  type 画质预设
} from '../../shared/domain/画质档.js';

const 档位列表 = [...画质档序];

test('画质档_三档齐备且逐档递增', () => {
  assert.deepEqual(档位列表, ['low', 'medium', 'high']);
  const 数值字段: (keyof 画质预设)[] = [
    '渲染缩放', '程序化贴图边长', '阴影贴图边长', '阴影范围米', '视距米',
    '分块剔除半径米', '行人上限', '车辆上限', '各向异性级别'
  ];
  for (const 字段 of 数值字段) {
    const 低 = 画质预设表.low[字段] as number;
    const 中 = 画质预设表.medium[字段] as number;
    const 高 = 画质预设表.high[字段] as number;
    assert.ok(低 <= 中 && 中 <= 高, `${字段} 应逐档不降：${低}/${中}/${高}`);
  }
  assert.equal(画质预设表.low.后处理.环境光遮蔽, false);
  assert.equal(画质预设表.high.后处理.环境光遮蔽, true);
  assert.equal(画质预设表.low.反射, false);
  assert.equal(画质预设表.high.反射, true);
  assert.ok(画质预设表.low.雾密度倍率 > 画质预设表.high.雾密度倍率);
  assert.ok(画质预设表.low.街面实例倍率 < 画质预设表.high.街面实例倍率);
});

test('画质档_立面近景半径按档递减且落在实测值', () => {
  assert.equal(画质预设表.high.立面近景半径米, 46);
  assert.equal(画质预设表.medium.立面近景半径米, 34);
  assert.equal(画质预设表.low.立面近景半径米, 20);
  assert.ok(画质预设表.low.立面近景半径米 < 画质预设表.medium.立面近景半径米);
  assert.ok(画质预设表.medium.立面近景半径米 < 画质预设表.high.立面近景半径米);
});

test('画质档_阴影刷新间隔隔帧生效且不越界', () => {
  for (const 档位 of 画质档序) {
    const 间隔 = 画质预设表[档位].阴影刷新间隔;
    assert.ok(Number.isInteger(间隔) && 间隔 >= 1 && 间隔 <= 4, `${档位} 阴影刷新间隔 ${间隔}`);
  }
  assert.ok(画质预设表.high.阴影刷新间隔 >= 2, '高档必须隔帧重绘阴影');
  assert.ok(画质预设表.low.阴影刷新间隔 >= 画质预设表.high.阴影刷新间隔);
});

test('画质档_阴影刷新间隔按档位差异化且高档最勤', () => {
  assert.equal(画质预设表.high.阴影刷新间隔, 2);
  assert.equal(画质预设表.medium.阴影刷新间隔, 3);
  assert.equal(画质预设表.low.阴影刷新间隔, 4);
});

test('画质档_运动模糊高档全开低档关闭', () => {
  assert.equal(画质预设表.high.运动模糊, true);
  assert.equal(画质预设表.medium.运动模糊, true);
  assert.equal(画质预设表.low.运动模糊, false);
});

test('画质档_预设表只读防篡改', () => {
  assert.ok(Object.isFrozen(画质预设表));
  assert.ok(Object.isFrozen(画质预设表.high));
  assert.ok(Object.isFrozen(画质预设表.high.后处理));
});

test('画质档_档位解析兼容旧值', () => {
  assert.equal(解析画质档位('low'), 'low');
  assert.equal(解析画质档位('ultra'), 'high');
  assert.equal(解析画质档位('高'), 'high');
  assert.equal(解析画质档位('中'), 'medium');
  assert.equal(解析画质档位('低'), 'low');
  assert.equal(解析画质档位('离谱'), null);
  assert.equal(取画质预设('离谱').档位, 'medium');
});

test('画质档_密度系数按基准池换算并夹紧', () => {
  assert.equal(行人密度系数(画质预设表.high), 画质预设表.high.行人上限 / 基准行人数);
  assert.equal(车辆密度系数(画质预设表.high), 画质预设表.high.车辆上限 / 基准车辆数);
  assert.ok(行人密度系数(画质预设表.high) > 行人密度系数(画质预设表.medium));
  assert.equal(车辆密度系数(画质预设表.low), 64 / 基准车辆数);
  assert.ok(行人密度系数(画质预设表.low) >= 0.1);
});

test('画质档_探测规则覆盖软件渲染与设备类型', () => {
  const 基础 = { 是否WebGPU: true, 图形适配器: '', 设备像素比: 1, 逻辑核心数: 8, 是否触屏: false };
  assert.equal(判定画质档位({ ...基础, 是否WebGPU: false }), 'low');
  assert.equal(判定画质档位({ ...基础, 图形适配器: 'Google SwiftShader' }), 'low');
  assert.equal(判定画质档位({ ...基础, 逻辑核心数: 2 }), 'low');
  assert.equal(判定画质档位({ ...基础, 是否触屏: true, 逻辑核心数: 12 }), 'medium');
  assert.equal(判定画质档位({ ...基础, 图形适配器: 'Intel UHD Graphics 620' }), 'medium');
  assert.equal(判定画质档位({ ...基础, 设备像素比: 1, 逻辑核心数: 4 }), 'low');
});

test('画质档_网页环境最高只到中档', () => {
  const 基础 = { 是否WebGPU: true, 图形适配器: '', 设备像素比: 2, 逻辑核心数: 16, 是否触屏: false };
  for (const 图形适配器 of ['NVIDIA GeForce RTX 4060', 'AMD Radeon RX 7800', 'Apple M3 Pro', 'Intel Arc A750', '']) {
    assert.equal(判定画质档位({ ...基础, 图形适配器 }), 'medium', `网页环境 ${图形适配器 || '无适配器'} 不应选高档`);
  }
  assert.equal(判定画质档位({ ...基础, 图形适配器: 'NVIDIA GeForce RTX 4060', 是否桌面客户端: false }), 'medium');
});

test('画质档_桌面客户端独显才升到高档', () => {
  const 基础 = { 是否WebGPU: true, 图形适配器: 'NVIDIA GeForce RTX 3050 Ti Laptop GPU', 设备像素比: 1, 逻辑核心数: 12, 是否触屏: false, 是否桌面客户端: true };
  assert.equal(判定画质档位(基础), 'high');
  assert.equal(判定画质档位({ ...基础, 图形适配器: 'Intel UHD Graphics 620' }), 'medium');
  assert.equal(判定画质档位({ ...基础, 图形适配器: 'Google SwiftShader' }), 'low');
  assert.equal(判定画质档位({ ...基础, 是否WebGPU: false }), 'low');
});

test('画质档_待校准项必须给出理由', () => {
  const 待校准 = 画质校准记录.filter((项) => 项.状态 === '待校准');
  assert.ok(待校准.length > 0);
  for (const 项 of 待校准) assert.ok(项.理由.length >= 8, `${String(项.字段)} 缺少理由`);
  assert.ok(画质校准记录.some((项) => 项.字段 === '阴影级联数' && 项.状态 === '待校准'));
});
