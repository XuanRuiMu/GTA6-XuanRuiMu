import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  室内场所表,
  室内场所序列,
  陈设列表,
  房间内净半宽,
  房间内净半深,
  阻挡矩形,
  房间内可站立,
  局部位置转世界,
  人物半径
} from '../../shared/domain/室内场所.js';
import { 可步入场所序列 } from '../../shared/domain/可步入楼栋.js';
import { 陈设交互点, 交互可达, 室内出生点 } from '../../shared/domain/室内交互.js';
import { 陈设种类表 } from '../../shared/domain/室内陈设表.js';

const 坐类 = ['椅子', '吧椅', '沙发', '长椅', '候诊椅', '琴凳', '轮椅', '床', '病床'];

function 足迹(项: { 宽: number; 深: number; x: number; z: number; 旋转: number; 朝向?: number }) {
  const 旋转 = Number.isFinite(项.朝向) && 项.朝向 !== undefined ? 项.朝向 : 项.旋转;
  const 横 = Math.abs(Math.cos(旋转)) > 0.5 ? 项.宽 : 项.深;
  const 纵 = Math.abs(Math.cos(旋转)) > 0.5 ? 项.深 : 项.宽;
  return { x0: 项.x - 横 / 2, x1: 项.x + 横 / 2, z0: 项.z - 纵 / 2, z1: 项.z + 纵 / 2 };
}

test('室内陈设：每个场所都有家具，且都带种类', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 陈设 = 陈设列表(场所.布局);
    assert.ok(陈设.length >= 11, `${编号} 陈设偏少 ${陈设.length}`);
    for (const 项 of 陈设) {
      assert.ok(项.种类, `${编号} 存在无种类陈设 ${项.材质}@${项.x},${项.z}`);
      assert.ok(陈设种类表[项.种类], `${编号} 未知种类 ${项.种类}`);
    }
  }
});

test('室内陈设：贴地、不穿顶、不越墙', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    for (const 项 of 陈设列表(场所.布局)) {
      assert.ok(项.底 >= -0.001, `${编号} ${项.种类} 底为负`);
      assert.ok(项.底 + 项.高 <= 场所.房间.层高 + 0.05, `${编号} ${项.种类} 穿顶`);
      const 盒 = 足迹(项);
      assert.ok(盒.x0 >= -半宽 - 0.06 && 盒.x1 <= 半宽 + 0.06, `${编号} ${项.种类} 出侧墙`);
      assert.ok(盒.z0 >= -半深 - 0.06 && 盒.z1 <= 半深 + 0.06, `${编号} ${项.种类} 出前后墙`);
    }
  }
});

test('室内陈设：阻挡家具互不穿插', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 阻 = 陈设列表(场所.布局).filter((项) => 项.阻挡 && 项.底 <= 0.35);
    for (let i = 0; i < 阻.length; i++) {
      for (let j = i + 1; j < 阻.length; j++) {
        const a = 足迹(阻[i]);
        const b = 足迹(阻[j]);
        const 宽 = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
        const 深 = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
        if (宽 <= 0.06 || 深 <= 0.06) continue;
        const 面积 = 宽 * 深;
        const 小 = Math.min((a.x1 - a.x0) * (a.z1 - a.z0), (b.x1 - b.x0) * (b.z1 - b.z0));
        assert.ok(面积 <= 小 * 0.25, `${编号} ${阻[i].种类} 与 ${阻[j].种类} 穿插 ${面积.toFixed(2)}㎡`);
      }
    }
  }
});

test('室内陈设：门口到房间中央留有通道', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半深 = 房间内净半深(场所.房间);
    for (const 矩形 of 阻挡矩形(场所.布局)) {
      const 挡门 = 矩形.z0 < -半深 + 1.5 && 矩形.x0 < 0.9 && 矩形.x1 > -0.9;
      assert.equal(挡门, false, `${编号} 门口被挡 ${矩形.x0.toFixed(1)},${矩形.z0.toFixed(1)}`);
    }
  }
});

test('室内陈设：走线栋每间都有座位与储物或电视', () => {
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 种类 = 陈设列表(场所.布局).map((项) => String(项.种类));
    assert.ok(种类.some((种) => 坐类.includes(种)), `${编号} 没有可坐家具`);
    assert.ok(种类.some((种) => ['储物柜', '衣柜', '货架', '书架', '电视', '展示柜', '药柜'].includes(种)), `${编号} 没有储物或电视`);
    assert.ok(种类.filter((种) => 种 === '灯具').length >= 1, `${编号} 没有灯具`);
  }
});

test('室内交互：每个场所至少一个可交互点，走线栋至少两个且可达', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 点表 = 陈设交互点(场所);
    assert.ok(点表.length >= 1, `${编号} 没有家具交互点`);
    if (!可步入场所序列.includes(编号)) continue;
    assert.ok(点表.length >= 2, `${编号} 家具交互点不足两个`);
    const 出生 = 室内出生点(场所);
    for (const 点 of 点表) {
      const 世界 = 局部位置转世界(场所, 点.x, 点.z);
      assert.ok(房间内可站立(场所, 世界.x, 世界.z, 人物半径), `${编号} 交互点站不住 ${点.种类}@${点.x},${点.z}`);
    }
    const 可达 = 点表.filter((点) => 交互可达(场所, 出生, { x: 点.x, z: 点.z }));
    assert.ok(可达.length >= 2, `${编号} 可走到交互点只有 ${可达.length} 个`);
    const 种类集 = new Set(可达.map((点) => 点.种类));
    assert.ok(种类集.has('座位') || 种类集.has('床'), `${编号} 走不到座位`);
  }
});

test('室内交互：公寓三型都有衣柜电视与床可交互', () => {
  for (const 编号 of ['zhu-zhai-gong-yu-liang-ju', 'zhu-zhai-gong-yu-ding-ceng']) {
    const 种类 = new Set(陈设交互点(室内场所表[编号]).map((点) => 点.种类));
    assert.ok(种类.has('衣柜'), `${编号} 缺衣柜交互`);
    assert.ok(种类.has('电视'), `${编号} 缺电视交互`);
    assert.ok(种类.has('床'), `${编号} 缺床交互`);
  }
});
