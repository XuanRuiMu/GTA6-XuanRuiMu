import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 安全平面位置 } from '../../shared/domain/位置护栏.js';
import { 室内场所序列, 室内场所表, 房间旋转, 场所门宽 } from '../../shared/domain/室内场所.js';
import { 房内碰撞体, 取所在室内场所, 在一体内, 墨镜位姿 } from '../../shared/domain/可步入楼栋.js';

const 入口源码 = readFileSync(new URL('../../client/world/js/室内入口.js', import.meta.url), 'utf8');
const 场景源码 = readFileSync(new URL('../../client/world/js/室内场景.js', import.meta.url), 'utf8');
const 房间源码 = readFileSync(new URL('../../server/world/世界房间.ts', import.meta.url), 'utf8');
const 客户端源码 = readFileSync(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');

function 造取玩家位置(取位: () => unknown) {
  let 已记 = false;
  const 日志: string[] = [];
  const 取 = () => {
    const 位 = 安全平面位置(取位() as { x?: number; z?: number } | null | undefined);
    if (!位) { if (!已记) { 已记 = true; 日志.push('位置未就绪'); } return { x: 0, z: 0 }; }
    return 位;
  };
  return { 取, 日志 };
}

test('位置护栏_未就绪时返回 null，绝不抛', () => {
  assert.equal(安全平面位置(undefined), null);
  assert.equal(安全平面位置(null), null);
  assert.equal(安全平面位置({}), null);
  assert.equal(安全平面位置({ x: Number.NaN, z: 0 }), null);
  assert.equal(安全平面位置({ x: 1, z: Number.POSITIVE_INFINITY }), null);
});

test('位置护栏_就绪时原样返回平面坐标，不夹不改', () => {
  assert.deepEqual(安全平面位置({ x: 155.2, y: 0, z: 2218.8 }), { x: 155.2, z: 2218.8 });
  assert.deepEqual(安全平面位置({ x: -0.5, z: 3 }), { x: -0.5, z: 3 });
});

test('位置护栏_取玩家位置在最近位置未就绪时不抛、兜底 (0,0)、只记一条', () => {
  let 现位: unknown = undefined;
  const 套 = 造取玩家位置(() => 现位);
  let 位 = null;
  assert.doesNotThrow(() => { 位 = 套.取(); }, '未就绪时调 取玩家位置 不许抛');
  assert.deepEqual(位, { x: 0, z: 0 }, '未就绪要兜底 (0,0)');
  现位 = { x: 12.5, z: -7.25 };
  assert.doesNotThrow(() => { 位 = 套.取(); });
  assert.deepEqual(位, { x: 12.5, z: -7.25 }, '就绪后必须给出真实坐标');
  现位 = undefined;
  for (let 次 = 0; 次 < 50; 次++) 套.取();
  assert.equal(套.日志.length, 1, `未就绪日志只许一条，实测 ${套.日志.length} 条`);
});

test('位置护栏_不存在 y=-120 第二套室内空间', () => {
  assert.equal(场景源码.includes('-120'), false, '室内场景不许再有 -120 基准高度');
  assert.equal(场景源码.includes('室内基准高度'), false, '室内基准高度常量必须删除');
  assert.equal(入口源码.includes('室内基准高度'), false, '室内入口不许再引用基准高度');
  for (const 文件 of [入口源码, 场景源码, 房间源码]) {
    assert.equal(/-120\b/.test(文件), false, '室内链路里不许出现 -120 坐标');
  }
});

test('位置护栏_室内没有传送进门与出门回写', () => {
  assert.equal(/\n  进入\(/.test(入口源码), false, '室内的「传送进门」入口必须删除');
  assert.equal(/\n  离开\(/.test(入口源码), false, '室内的「出门回写」入口必须删除');
  assert.equal(房间源码.includes('室内出门世界点'), false, '服务端不许再按室内局部坐标换算出门点');
  assert.equal(/player\.position\s*=\s*this\.边界\(\{ x: 出门/.test(房间源码), false, '服务端不许在出门时改写位置');
});

test('位置护栏_室内外共用同一套相机', () => {
  assert.equal(入口源码.includes('修正室内相机'), false, '室内锁定视角分支必须删除');
  assert.equal(/相机\.update\s*=/.test(入口源码), false, '室内入口不许覆盖 相机.update');
  assert.equal(入口源码.includes('消耗室内视角'), false, '室内不许再单独消费视角（走 摄像机.update）');
  assert.equal(/相机\.lookAt\(/.test(入口源码), false, '室内不许自己摆相机朝向');
});

test('位置护栏_室内位置只由服务端按世界坐标推导', () => {
  assert.equal(客户端源码.includes('室内输入载荷'), false, '客户端不许再上报室内局部坐标');
  assert.equal(客户端源码.includes('待上报离室'), false, '客户端不许再发离室回执');
  assert.match(房间源码, /private 同步室内\(/, '服务端必须有唯一的室内推导入口');
  assert.equal(房间源码.includes('室内输入参数'), false, '室内局部坐标的限幅参数必须从服务端移除');
});

test('位置护栏_全部可步入场所都有房门、房内碰撞与室内判定', () => {
  assert.ok(室内场所序列.length >= 57, `可步入场所至少 57 处，实测 ${室内场所序列.length}`);
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 墙 = 房内碰撞体(场所);
    assert.ok(墙.length >= 6, `${编号} 房内碰撞体不足（${墙.length}）`);
    assert.ok(墙.every((体) => 体.多边形.length === 4 && 体.最大Y > 体.最小Y), `${编号} 房内碰撞体几何不成立`);
    const 法线 = { x: Math.sin(房间旋转(场所)), z: Math.cos(房间旋转(场所)) };
    const 屋内 = { x: 场所.门.x + 法线.x * 1.5, z: 场所.门.z + 法线.z * 1.5 };
    assert.equal(在一体内(场所, 屋内.x, 屋内.z), true, `${编号} 门内必须判定为室内`);
    assert.equal(取所在室内场所(屋内.x, 屋内.z)?.id, 编号, `${编号} 世界点必须能查到该场所`);
    assert.ok(场所门宽(场所) > 0);
  }
});

test('位置护栏_墨镜进室内推头顶出门戴回', () => {
  const 戴好 = 墨镜位姿(0);
  const 推上 = 墨镜位姿(1);
  assert.ok(推上.y > 戴好.y + 0.04, '推到头顶必须明显上移');
  assert.ok(推上.z < 戴好.z, '推到头顶必须往额后收');
  assert.ok(推上.俯仰 < 戴好.俯仰 - 0.2, '推到头顶必须后仰');
  assert.deepEqual(墨镜位姿(-5), 戴好, '越界推进夹到戴好');
  assert.deepEqual(墨镜位姿(9), 推上, '越界推进夹到推上');
  assert.match(入口源码, /this\.墨镜目标 = 1;/, '进室内必须把墨镜推到头顶');
  assert.match(入口源码, /this\.墨镜目标 = 0;/, '出门必须把墨镜戴回');
});
