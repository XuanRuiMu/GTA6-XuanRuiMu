import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  切门洞环,
  多边形含点,
  应用可步入门洞,
  在一体内,
  解算一体移动,
  室内视线偏移,
  可步入场所序列,
  门洞内法线,
  楼体层表,
  一体加载半径,
  一体卸载半径,
  房内碰撞体,
  取所在室内场所,
  室内相机档
} from '../../shared/domain/可步入楼栋.js';
import {
  室内场所表,
  世界位置转局部,
  局部位置转世界,
  房间中心,
  房间内净半宽,
  房间内净半深,
  房间门宽,
  场所门宽,
  场所碰撞,
  场所内墙,
  门平面深,
  门洞深度,
  门洞高度,
  门厅深度,
  出口容差,
  人物半径,
  type 室内场所定义
} from '../../shared/domain/室内场所.js';
import { 场所入口坐标 } from '../../shared/domain/场所入口.js';
import type { 楼栋记录 } from '../../shared/domain/可步入楼栋.js';

const 方形环 = Object.freeze([
  { x: 0, z: 0 },
  { x: 20, z: 0 },
  { x: 20, z: 30 },
  { x: 0, z: 30 }
]);
const 方形场所 = { 门: { x: 10, z: 0, 朝向: Math.PI }, 房间: { 宽: 11, 深: 12, 层高: 3 } } as unknown as 室内场所定义;

test('门洞槽：方形楼体切出真实门洞', () => {
  const 新环 = 切门洞环(方形环, 方形场所);
  assert.ok(新环);
  assert.equal(新环.length, 方形环.length + 4);
  assert.equal(多边形含点(新环, 10, 0.5), false);
  assert.equal(多边形含点(新环, 3, 5), true);
  assert.equal(多边形含点(新环, 10, -0.5), false);
  assert.equal(多边形含点(新环, 10, 门洞深度 + 0.2), true, '门洞只开一段走廊，再往里必须是楼体实体');
  assert.equal(多边形含点(新环, 10, 门洞深度 - 0.2), false, '门洞走廊内必须是空的');
  assert.equal(多边形含点(新环, 10 - 房间门宽 / 2 + 0.1, 1.2), false, '门洞宽度必须等于门宽单一真源');
  assert.equal(多边形含点(新环, 10 + 房间门宽 / 2 - 0.1, 1.2), false, '门洞宽度必须等于门宽单一真源');
  assert.equal(多边形含点(新环, 10 - 房间门宽 / 2 - 0.1, 1.2), true, '门洞两侧必须是楼体');
  assert.equal(多边形含点(新环, 10 + 房间门宽 / 2 + 0.1, 1.2), true, '门洞两侧必须是楼体');
});

test('门洞槽：门不在外墙或墙边放不下门宽时不切', () => {
  const 远门 = { 门: { x: 10, z: 6, 朝向: Math.PI }, 房间: { 宽: 11, 深: 12, 层高: 3 } } as unknown as 室内场所定义;
  assert.equal(切门洞环(方形环, 远门), null);
  const 窄墙环 = Object.freeze([{ x: 0, z: 0 }, { x: 1.6, z: 0 }, { x: 1.6, z: 30 }, { x: 0, z: 30 }]);
  assert.equal(切门洞环(窄墙环, 方形场所), null, '墙边短于门宽加余量时不能开门洞');
  const 端头门 = { 门: { x: 0.2, z: 0, 朝向: Math.PI }, 房间: { 宽: 11, 深: 12, 层高: 3 } } as unknown as 室内场所定义;
  assert.equal(切门洞环(方形环, 端头门), null, '门贴着墙端时门洞放不下');
});

test('门洞槽：环方向不影响结果', () => {
  const 反向环 = [...方形环].reverse();
  const 新环 = 切门洞环(反向环, 方形场所);
  assert.ok(新环);
  assert.equal(多边形含点(新环, 10, 0.5), false);
  assert.equal(多边形含点(新环, 3, 5), true);
});

const 原始fetch = globalThis.fetch;
globalThis.fetch = (async () => new Response(readFileSync(resolve('client/world/js/building-geodata.bin.gz')))) as typeof fetch;
const { 实景建筑 } = await import('../../client/world/js/建筑地理数据.js');
globalThis.fetch = 原始fetch;

function 载入楼栋(): 楼栋记录[] {
  return 实景建筑.map((建筑) => ({ ...建筑, polygons: 建筑.polygons.map((多边形) => ({ outer: [...多边形.outer], holes: 多边形.holes })) })) as unknown as 楼栋记录[];
}

test('可步入楼栋：真实城市数据里全部可进入场所都切出门洞', () => {
  const 楼栋 = 载入楼栋();
  const 已切 = 应用可步入门洞(楼栋, 室内场所表);
  assert.deepEqual(已切, [...可步入场所序列]);
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    assert.ok(场所, `${编号} 必须在室内场所表里`);
    const 承载 = 楼栋.find((建筑) => 建筑.可步入 === 编号);
    assert.ok(承载, `${编号} 必须匹配到楼体`);
    const 门洞 = 承载.门洞;
    assert.ok(门洞, `${编号} 必须有门洞开口`);
    assert.equal(门洞.场所, 编号);
    assert.equal(门洞.宽, 场所门宽(场所), '门洞宽度必须来自门宽单一真源');
    assert.equal(门洞.宽, 房间门宽);
    assert.equal(门洞.深, 门洞深度);
    assert.equal(门洞.高, 门洞高度);
    assert.ok(门洞.高 <= 场所.房间.层高 + 0.05, `${编号} 门洞高于房间层高`);
    const 层表 = 楼体层表(承载);
    assert.equal(层表.length, 2, `${编号} 必须分出地面层与上层`);
    assert.equal(层表[0].底, 0);
    assert.equal(层表[0].顶, 门洞高度);
    assert.equal(层表[1].底, 门洞高度);
    assert.equal(层表[1].顶, 承载.height);
    const 洞序号 = 层表[0].多边形.findIndex((多边形, i) => 多边形.outer.length !== 层表[1].多边形[i].outer.length);
    assert.ok(洞序号 >= 0, `${编号} 地面层必须只开一个门洞缺口`);
    assert.equal(层表[0].多边形[洞序号].outer.length - 层表[1].多边形[洞序号].outer.length, 4, `${编号} 门洞只能在楼体轮廓上开一个缺口`);
    const 法线 = 门洞内法线(场所);
    const 切向 = { x: 法线.z, z: -法线.x };
    const 探点 = (距: number): { x: number; z: number } => ({
      x: 场所.门.x + 法线.x * 0.5 + 切向.x * 距,
      z: 场所.门.z + 法线.z * 0.5 + 切向.z * 距
    });
    const 洞内 = 探点(房间门宽 / 2 - 0.3);
    const 洞外 = 探点(房间门宽 / 2 + 0.3);
    const 地层 = 层表[0].多边形.find((多边形) => 多边形含点(多边形.outer, 洞外.x, 洞外.z) && !多边形含点(多边形.outer, 洞内.x, 洞内.z));
    assert.ok(地层, `${编号} 门洞必须落在楼体轮廓上`);
    assert.equal(多边形含点(地层.outer, 场所.门.x, 场所.门.z), false, `${编号} 门点必须从楼体轮廓里挖开`);
    assert.equal(层表[1].多边形.some((多边形) => 多边形含点(多边形.outer, 洞内.x, 洞内.z)), true, `${编号} 门洞以上必须是实心楼体`);
  }
});

test('可步入楼栋：房间是独立体积，入口落点落在楼体外', () => {
  const 楼栋 = 载入楼栋();
  应用可步入门洞(楼栋, 室内场所表);
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 承载 = 楼栋.find((建筑) => 建筑.可步入 === 编号);
    assert.ok(承载, `${编号} 必须匹配到楼体`);
    const 盒 = 承载.房间盒;
    assert.ok(盒, `${编号} 必须有房间盒`);
    assert.equal(盒.场所, 编号);
    assert.equal(盒.半宽, 房间内净半宽(场所.房间));
    assert.equal(盒.半深, 房间内净半深(场所.房间));
    assert.equal(盒.层高, 场所.房间.层高);
    const 中心 = 房间中心(场所);
    assert.ok(Math.hypot(盒.中心.x - 中心.x, 盒.中心.z - 中心.z) < 1e-6, `${编号} 房间盒中心必须与房间中心一致`);
    const 落点 = 场所入口坐标(场所);
    assert.equal(楼栋.some((建筑) => 建筑.polygons.some((多边形) => 多边形含点(多边形.outer, 落点.x, 落点.z))), false, `${编号} 入口落点不能落在任何楼体里`);
  }
});

test('一体判定：57 处房间矩形完整装进各自楼体，门只开在墙面开口上', () => {
  const 楼栋 = 载入楼栋();
  应用可步入门洞(楼栋, 室内场所表);
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 承载 = 楼栋.find((建筑) => 建筑.可步入 === 编号);
    assert.ok(承载, `${编号} 必须有承载楼体`);
    const 环 = 承载.polygons[0].outer;
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    const 门心 = -(场所.房间偏移 ?? 0);
    const 门半 = 场所门宽(场所) / 2;
    const 点表: Array<{ x: number; z: number; 说明: string }> = [];
    for (let x = -半宽; x <= 半宽 + 1e-9; x += 0.35) {
      if (Math.abs(x - 门心) > 门半 + 0.05) 点表.push({ x, z: -半深, 说明: '前墙' });
      点表.push({ x, z: 半深, 说明: '后墙' });
    }
    for (let z = -半深 + 0.35; z < 半深; z += 0.35) 点表.push({ x: -半宽, z, 说明: '左墙' }, { x: 半宽, z, 说明: '右墙' });
    for (const 点 of 点表) {
      const 世界 = 局部位置转世界(场所, 点.x, 点.z);
      const 在楼体内 = 多边形含点(环, 世界.x, 世界.z);
      if (点.说明 === '前墙') {
        assert.ok(在楼体内, `${编号} 前墙越出楼体 (局部 ${点.x.toFixed(2)},${点.z.toFixed(2)})`);
        continue;
      }
      assert.ok(在楼体内, `${编号} ${点.说明}越出楼体 (局部 ${点.x.toFixed(2)},${点.z.toFixed(2)})`);
    }
    assert.ok(半宽 > 0 && 半深 > 0, `${编号} 房间尺寸必须为正`);
    assert.ok(半宽 * 2 <= 场所.房间.宽 + 1e-9);
    assert.ok(Math.abs(门心) <= 半宽 - 门半 + 1e-6, `${编号} 门必须完整落在前墙上`);
  }
});

test('一体判定：任何门口与房间中心只属于一处场所，不会被几百米外的别处认领', () => {
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 中心 = 房间中心(场所);
    const 门心 = 局部位置转世界(场所, -(场所.房间偏移 ?? 0), 门平面深(场所));
    for (const 探点 of [{ x: 场所.门.x, z: 场所.门.z, 名: '门口' }, { x: 门心.x, z: 门心.z, 名: '门平面' }, { x: 中心.x, z: 中心.z, 名: '房间中心' }]) {
      const 认领 = 可步入场所序列.filter((其他) => 在一体内(室内场所表[其他], 探点.x, 探点.z));
      assert.deepEqual(认领, [编号], `${编号} 的${探点.名}只能被自己认领，实际 ${JSON.stringify(认领)}`);
    }
  }
});

test('一体移动：门洞可穿行，侧墙挡住，房间钳在墙内', () => {
  const 场所 = 室内场所表[可步入场所序列[0]];
  const 半深 = 房间内净半深(场所.房间);
  const 半宽 = 房间内净半宽(场所.房间);
  const 法线 = 门洞内法线(场所);
  const 门心 = -(场所.房间偏移 ?? 0);
  const 中心 = 局部位置转世界(场所, 门心, -半深 + 1);
  const 原地 = 解算一体移动(场所, 中心.x, 中心.z, 0.48);
  assert.ok(Math.hypot(原地.x - 中心.x, 原地.z - 中心.z) < 1e-6);
  const 门外 = 局部位置转世界(场所, 门心, 门平面深(场所));
  const 穿门 = 解算一体移动(场所, 门外.x, 门外.z, 0.48);
  const 局部穿门 = 世界位置转局部(场所, 穿门.x, 穿门.z);
  assert.ok(局部穿门.z < -半深, '门口正中的点必须允许走到门外');
  const 侧向 = 局部位置转世界(场所, 门心 + (房间门宽 / 2 + 1.2), 门平面深(场所));
  const 撞墙 = 解算一体移动(场所, 侧向.x, 侧向.z, 0.48);
  const 局部撞墙 = 世界位置转局部(场所, 撞墙.x, 撞墙.z);
  assert.ok(局部撞墙.z >= -半深 - 1e-6, '门洞外的侧墙必须挡住');
  assert.ok(法线.x * 法线.x + 法线.z * 法线.z > 0.99);
  assert.ok(房间门宽 < 半宽 * 2);
});

test('一体判定：房内为真，街上为假', () => {
  const 场所 = 室内场所表[可步入场所序列[0]];
  const 法线 = 门洞内法线(场所);
  const 屋内 = { x: 场所.门.x + 法线.x * 3, z: 场所.门.z + 法线.z * 3 };
  const 街上 = { x: 场所.门.x - 法线.x * 3, z: 场所.门.z - 法线.z * 3 };
  assert.equal(在一体内(场所, 屋内.x, 屋内.z), true);
  assert.equal(在一体内(场所, 街上.x, 街上.z), false);
  assert.ok(一体卸载半径 > 一体加载半径);
});

test('一体判定：门洞两侧的墙内不是室内', () => {
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 法线 = 门洞内法线(场所);
    const 切向 = { x: 法线.z, z: -法线.x };
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    const 侧墙 = 局部位置转世界(场所, 半宽 + 1.5, -半深 + 1);
    assert.equal(在一体内(场所, 侧墙.x, 侧墙.z), false, `${编号} 门洞宽度之外不得判定为室内`);
    const 门边 = 局部位置转世界(场所, -(场所.房间偏移 ?? 0) + 房间门宽 / 2 + 1.1, 门平面深(场所));
    assert.equal(在一体内(场所, 门边.x, 门边.z), false, `${编号} 门洞侧面墙体内不得判定为室内`);
    assert.ok(切向.x * 法线.z - 切向.z * 法线.x !== 0);
  }
});

test('室内相机档：不同房型给不同距离与高度，且都不越过房间与层高', () => {
  const 小店 = 室内场所表['shang-ye-qiang-dian'];
  const 住宅 = 室内场所表['zhu-zhai-gongyu'];
  const 中庭 = 室内场所表['shang-ye-shang-chang-zhong-ting'];
  const 小店档 = 室内相机档(小店);
  const 住宅档 = 室内相机档(住宅);
  const 中庭档 = 室内相机档(中庭);
  assert.ok(住宅档.距离 > 小店档.距离, `公寓应比 4.4m 宽的枪店拉得更远：${JSON.stringify([小店档, 住宅档])}`);
  assert.ok(中庭档.距离 > 住宅档.距离, `中庭应比公寓更远：${JSON.stringify([住宅档, 中庭档])}`);
  assert.ok(中庭档.高度 > 小店档.高度, '大空间镜头更高');
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 档 = 室内相机档(场所);
    const 最小边 = Math.min(房间内净半宽(场所.房间), 房间内净半深(场所.房间));
    assert.ok(档.距离 >= 1.55 && 档.距离 <= 最小边 * 1.5 + 1e-9, `${编号} 相机距离越界 ${档.距离}`);
    assert.ok(档.高度 >= 1.35 && 档.高度 <= 场所.房间.层高 - 0.42 + 1e-9, `${编号} 相机高度越界 ${档.高度}`);
  }
});

test('室内视线：偏航与俯仰全范围都能改变视线', () => {
  const 正视 = 室内视线偏移(0, 0);
  assert.ok(Math.abs(正视.x) < 1e-9);
  assert.ok(Math.abs(正视.y) < 1e-9);
  assert.ok(正视.z > 2);
  for (const 角度 of [-Math.PI, -Math.PI / 2, Math.PI / 2, Math.PI * 0.75]) {
    const 视线 = 室内视线偏移(角度, 0);
    assert.ok(Math.abs(视线.x - Math.sin(角度) * 2.6) < 1e-9);
    assert.ok(Math.abs(视线.z - Math.cos(角度) * 2.6) < 1e-9);
  }
  for (const 俯仰 of [-1.2, -0.6, 0.2, 0.6, 1.2]) {
    const 视线 = 室内视线偏移(0, 俯仰);
    assert.ok(Math.abs(视线.y - -Math.sin(俯仰) * 2.6) < 1e-9);
    assert.ok(视线.y !== 0, '俯仰必须真的改变视线高度');
  }
  const 上限 = 室内视线偏移(0, 1.2);
  const 下限 = 室内视线偏移(0, -1.2);
  assert.ok(上限.y < -2.3 && 下限.y > 2.3, '±1.2 俯仰要能看地面与天花板');
});

test('一体世界坐标：房内碰撞体把房间四周围住且不侵入净空间', () => {
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    const 墙 = 房内碰撞体(场所);
    assert.equal(墙.length, 7, `${编号} 必须四面墙 + 门楣 + 两段前墙 + 天花`);
    for (const 体 of 墙) {
      assert.ok(体.多边形.length === 4, `${编号} 碰撞体必须是四边形`);
      assert.ok(体.最大Y > 体.最小Y, `${编号} 碰撞体必须有高度`);
      const 角 = 体.多边形.map((点) => 世界位置转局部(场所, 点.x, 点.z));
      const 最内 = Math.max(Math.abs(角[0].x), Math.abs(角[1].x), Math.abs(角[2].x), Math.abs(角[3].x));
      assert.ok(最内 <= 半宽 + 0.25, `${编号} 墙体不许伸进房间净空间（最内 ${最内.toFixed(2)} > ${(半宽 + 0.25).toFixed(2)}）`);
      const 最内深 = Math.max(...角.map((点) => Math.abs(点.z)));
      assert.ok(最内深 <= 半深 + 0.3, `${编号} 前后墙不许伸进房间净空间`);
    }
    const 天花 = 墙.find((体) => 体.最小Y >= 场所.房间.层高 - 1e-6);
    assert.ok(天花, `${编号} 必须有天花碰撞体（相机不许穿出屋顶）`);
    const 门洞上方 = 墙.filter((体) => 体.最小Y >= 门洞高度 - 1e-6 && 体.最小Y < 场所.房间.层高 - 1e-6);
    assert.ok(门洞上方.length >= 1, `${编号} 门楣必须有碰撞体`);
  }
});

test('一体世界坐标：任意世界点最多属于一处场所，街上不属于任何场所', () => {
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 中心 = 房间中心(场所);
    const 命中 = 取所在室内场所(中心.x, 中心.z);
    assert.equal(命中?.id, 编号, `${编号} 房间中心必须查到该场所`);
    const 街上 = 局部位置转世界(场所, 0, -房间内净半深(场所.房间) - 2.2);
    const 其他 = 取所在室内场所(街上.x, 街上.z);
    assert.notEqual(其他?.id, 编号, `${编号} 门外 2.2m 不许算室内`);
  }
  assert.equal(取所在室内场所(Number.NaN, 0), null);
  assert.equal(取所在室内场所(0, 0), null);
});

test('一体移动：57 处从门内沿门轴线直走 3 秒都能走出门', () => {
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 门心 = -(场所.房间偏移 ?? 0);
    const 半深 = 房间内净半深(场所.房间);
    const 门平面 = 门平面深(场所);
    let 位置 = 局部位置转世界(场所, 门心, -半深 + 2.2);
    let 出了 = false;
    for (let 步 = 0; 步 < 30; 步++) {
      const 上一 = { x: 位置.x, z: 位置.z };
      const 目标 = 局部位置转世界(场所, 门心, 世界位置转局部(场所, 上一.x, 上一.z).z - 0.4);
      位置 = 解算一体移动(场所, 目标.x, 目标.z, 0.48, 场所碰撞(场所), 上一);
      const 局 = 世界位置转局部(场所, 位置.x, 位置.z);
      if (局.z < 门平面 - 0.3 && !在一体内(场所, 位置.x, 位置.z)) { 出了 = true; break; }
    }
    assert.equal(出了, true, `${编号} 从门内沿门轴线直走 3 秒必须能出门`);
  }
});

test('一体移动：57 处门口与出口区走道上不得有落地陈设挡路（内墙除外）', () => {
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 门心 = -(场所.房间偏移 ?? 0);
    const 半深 = 房间内净半深(场所.房间);
    const 末 = -半深 + 门厅深度 + 0.4 + 人物半径;
    const 内墙 = 场所内墙(场所);
    const 陈设阻挡 = 场所碰撞(场所).filter((矩形) => !内墙.some((墙) => 墙.x0 === 矩形.x0 && 墙.x1 === 矩形.x1 && 墙.z0 === 矩形.z0 && 墙.z1 === 矩形.z1));
    const 挡 = 陈设阻挡.filter((矩形) => 矩形.z0 <= 末 && 矩形.x1 > 门心 - 出口容差 - 人物半径 && 矩形.x0 < 门心 + 出口容差 + 人物半径);
    assert.deepEqual(挡, [], `${编号} 门口出口区有陈设挡路：${JSON.stringify(挡)}`);
  }
});

test('一体移动：57 处斜着撞向门边必须能沿墙蹭出门（不会被顶死）', () => {
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 门心 = -(场所.房间偏移 ?? 0);
    const 半深 = 房间内净半深(场所.房间);
    const 半宽 = 房间内净半宽(场所.房间);
    const 门平面 = 门平面深(场所);
    const 侧移 = Math.min(1.2, 半宽 - 0.9);
    const 门外 = 局部位置转世界(场所, 门心, 门平面 - 1.2);
    let 位置 = 局部位置转世界(场所, 门心 + 侧移, -半深 + 2.4);
    let 出了 = false;
    for (let 步 = 0; 步 < 40; 步++) {
      const 上一 = { x: 位置.x, z: 位置.z };
      const 差x = 门外.x - 上一.x;
      const 差z = 门外.z - 上一.z;
      const 长 = Math.hypot(差x, 差z);
      if (长 < 1e-6) break;
      const 目标 = { x: 上一.x + (差x / 长) * 0.4, z: 上一.z + (差z / 长) * 0.4 };
      位置 = 解算一体移动(场所, 目标.x, 目标.z, 0.48, 场所碰撞(场所), 上一);
      const 局 = 世界位置转局部(场所, 位置.x, 位置.z);
      if (局.z < 门平面 - 0.3 && !在一体内(场所, 位置.x, 位置.z)) { 出了 = true; break; }
    }
    assert.equal(出了, true, `${编号} 斜着走向门口必须能蹭出门`);
  }
});

test('一体世界坐标：房间墙把玩家钳在房内，门洞方向允许进出', () => {
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    const 越界 = 局部位置转世界(场所, 半宽 + 6, 半深 + 6);
    const 夹回 = 解算一体移动(场所, 越界.x, 越界.z, 0.48);
    const 局部 = 世界位置转局部(场所, 夹回.x, 夹回.z);
    assert.ok(Math.abs(局部.x) <= 半宽, `${编号} 侧向越界必须被墙夹回`);
    assert.ok(局部.z <= 半深, `${编号} 后向越界必须被墙夹回`);
    const 门外 = 局部位置转世界(场所, -(场所.房间偏移 ?? 0), -半深 - 1.2);
    const 穿门 = 解算一体移动(场所, 门外.x, 门外.z, 0.48);
    const 穿门局部 = 世界位置转局部(场所, 穿门.x, 穿门.z);
    assert.ok(穿门局部.z < -半深, `${编号} 门口中线上必须允许走到门外`);
  }
});
