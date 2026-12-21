import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  辅助项清单, 辅助设置键, 辅助默认, 辅助关闭, 辅助强度范围, 规范化辅助设置, 规范化辅助档,
  调制制动力, ABS介入, 限制牵引力, 稳定修正系数, 回正修正, 漂移阈值, 判定漂移, 漂移后轴系数,
  摩托平衡修正, 坡道保持力, 夹辅助强度, ABS常量, 摩托常量,
  稳定介入量, 稳定适用度, 回正可介入, 稳定常量, 回正常量
} from '../../shared/domain/驾驶辅助.js';

test('默认_七项辅助齐全且强度落在零到一', () => {
  assert.equal(辅助项清单.length, 7);
  for (const 项 of 辅助项清单) {
    assert.ok(辅助默认[项], 项);
    assert.equal(typeof 辅助默认[项].开关, 'boolean');
    const 强度 = 辅助默认[项].强度;
    assert.ok(强度 >= 辅助强度范围.最小 && 强度 <= 辅助强度范围.最大, `${项} 强度 ${强度}`);
  }
  for (const 项 of 辅助项清单) {
    assert.equal(辅助关闭[项].开关, false);
    assert.equal(辅助关闭[项].强度, 0);
  }
});

test('设置键_开关与强度键唯一且带命名空间', () => {
  const 全部: string[] = [];
  for (const 项 of 辅助项清单) {
    const 键 = 辅助设置键[项];
    assert.ok(键.开关.startsWith('设置.驾驶辅助.'), `${项} 开关键命名空间`);
    assert.ok(键.强度.startsWith('设置.驾驶辅助.'), `${项} 强度键命名空间`);
    assert.ok(键.开关.endsWith('.开关') && 键.强度.endsWith('.强度'));
    全部.push(键.开关, 键.强度);
  }
  assert.equal(new Set(全部).size, 全部.length, '设置键不得重复');
});

test('规范化_非法输入回退默认且强度夹取', () => {
  const 空 = 规范化辅助设置(undefined);
  for (const 项 of 辅助项清单) assert.deepEqual(空[项], 辅助默认[项]);
  const 怪 = 规范化辅助设置({ ABS: { 开关: false, 强度: 5 }, 摩托车: {} } as never);
  assert.equal(怪.ABS.开关, false);
  assert.equal(怪.ABS.强度, 1);
  assert.deepEqual(怪.摩托平衡, 辅助默认.摩托平衡);
  assert.equal(夹辅助强度(-3, 0.5), 0);
  assert.equal(夹辅助强度(Number.NaN, 0.4), 0.4);
  assert.equal(规范化辅助档({ 强度: '0.3' }, 辅助默认.ABS).强度, 0.3);
});

test('ABS_超过介入阈值才释放且强度越大释放越深', () => {
  const 峰 = 0.12;
  const 未到 = 调制制动力(1, 峰 * 0.5, 峰, 辅助默认.ABS);
  assert.equal(未到.介入, false);
  assert.equal(未到.输出比例, 1);
  const 浅 = 调制制动力(1, 峰 * ABS常量.介入阈值 * 1.05, 峰, 辅助默认.ABS);
  assert.equal(浅.介入, true);
  const 深 = 调制制动力(1, 峰 * ABS常量.深度锁死 * 1.05, 峰, 辅助默认.ABS);
  assert.ok(深.输出比例 < 浅.输出比例, '更深锁死释放更多制动力');
  const 弱 = 调制制动力(1, 峰 * 2, 峰, { 开关: true, 强度: 0.2 });
  const 强 = 调制制动力(1, 峰 * 2, 峰, { 开关: true, 强度: 1 });
  assert.ok(强.输出比例 < 弱.输出比例);
  const 零 = 调制制动力(1, 峰 * 3, 峰, { 开关: true, 强度: 0 });
  assert.equal(零.介入, false);
  assert.equal(调制制动力(1, 峰 * 3, 峰, 辅助关闭.ABS).介入, false);
  assert.equal(ABS介入(峰 * 0.4, 峰, 辅助默认.ABS), false);
  assert.equal(ABS介入(峰 * 1.4, 峰, 辅助默认.ABS), true);
});

test('牵引力控制_滑移越大削减越强且保留最小输出', () => {
  const 峰 = 0.12;
  const 未超 = 限制牵引力(3000, 峰, 峰, 辅助默认.牵引力控制);
  assert.equal(未超.介入, false);
  assert.equal(未超.输出比例, 1);
  const 中 = 限制牵引力(3000, 峰 * 2, 峰, 辅助默认.牵引力控制);
  const 大 = 限制牵引力(3000, 峰 * 6, 峰, 辅助默认.牵引力控制);
  assert.equal(中.介入, true);
  assert.ok(中.输出比例 < 1 && 中.输出比例 > 大.输出比例);
  const 极限 = 限制牵引力(3000, 峰 * 50, 峰, { 开关: true, 强度: 1 });
  assert.ok(极限.输出比例 >= 0.15);
  assert.equal(限制牵引力(3000, 峰 * 3, 峰, 辅助关闭.牵引力控制).介入, false);
  assert.equal(限制牵引力(0, 峰 * 3, 峰, 辅助默认.牵引力控制).介入, false);
});

test('车身稳定_偏差反向修正且低速截止', () => {
  const 右偏 = 稳定修正系数(0.5, 20, 辅助默认.车身稳定);
  const 左偏 = 稳定修正系数(-0.5, 20, 辅助默认.车身稳定);
  assert.ok(右偏 < 0 && 左偏 > 0, '修正力矩必须与偏差反号');
  assert.ok(Math.abs(左偏 + 右偏) < 1e-9, '正负偏差对称');
  const 弱 = 稳定修正系数(0.5, 20, { 开关: true, 强度: 0.2 });
  const 强 = 稳定修正系数(0.5, 20, { 开关: true, 强度: 1 });
  assert.ok(强 < 弱, '强度越大修正越强');
  assert.equal(稳定修正系数(0.5, 1, 辅助默认.车身稳定), 0);
  assert.equal(稳定修正系数(0.5, 20, 辅助关闭.车身稳定), 0);
  assert.ok(Math.abs(稳定修正系数(99, 20, 辅助默认.车身稳定)) <= 0.35);
});

test('自动回正_无转向时衰减横摆并回中', () => {
  const 修正 = 回正修正(0.3, 1.2, 辅助默认.自动回正);
  assert.ok(修正.横摆衰减 < 0, '横摆必须被衰减');
  assert.ok(修正.转向回中 < 0, '正轮角必须向零回中');
  assert.equal(回正修正(0.01, 0, 辅助默认.自动回正).转向回中, 0);
  const 强 = 回正修正(0.3, 1.2, { 开关: true, 强度: 1 });
  const 弱 = 回正修正(0.3, 1.2, { 开关: true, 强度: 0.3 });
  assert.ok(强.横摆衰减 < 弱.横摆衰减);
  assert.equal(回正修正(0.3, 1.2, 辅助关闭.自动回正).横摆衰减, 0);
});

test('刹车漂移_强度降低阈值并在超阈值触发', () => {
  const 常 = 漂移阈值(辅助默认.刹车漂移);
  const 强 = 漂移阈值({ 开关: true, 强度: 1 });
  assert.ok(强 < 常, '强度越高越容易进入漂移');
  assert.equal(判定漂移(常 * 0.8, 20, 辅助默认.刹车漂移), false);
  assert.equal(判定漂移(常 * 1.2, 20, 辅助默认.刹车漂移), true);
  assert.equal(判定漂移(常 * 1.2, 2, 辅助默认.刹车漂移), false);
  assert.equal(判定漂移(常 * 1.2, 20, 辅助关闭.刹车漂移), false);
  const 松 = 漂移后轴系数(辅助默认.刹车漂移);
  assert.ok(松 < 1 && 松 >= 0.62, `后轴抓地系数 ${松}`);
  assert.equal(漂移后轴系数(辅助关闭.刹车漂移), 1);
});

test('摩托平衡_倾角超限后收敛', () => {
  let 角 = 0.9;
  let 速 = 0;
  const 步 = 1 / 60;
  for (let 帧 = 0; 帧 < 240; 帧 += 1) {
    速 += 摩托平衡修正(角, 速, 12, 辅助默认.摩托平衡) * 步;
    角 += 速 * 步;
  }
  assert.ok(Math.abs(角) < 0.9 - 0.2, `倾角应收敛，末值 ${角.toFixed(2)}`);
  assert.ok(Math.abs(角) < 摩托常量.平衡阈值 + 0.1, `收敛到阈值附近 ${角.toFixed(2)}`);
  let 失控 = 1;
  let 失控速 = 0;
  for (let 帧 = 0; 帧 < 240; 帧 += 1) {
    失控速 += 6 * 步;
    失控 += 失控速 * 步;
  }
  assert.ok(Math.abs(失控) > Math.abs(角), '无辅助时倾角必须继续发散');
  assert.equal(摩托平衡修正(0.9, 0, 1, 辅助默认.摩托平衡), 0);
  assert.equal(摩托平衡修正(0.9, 0, 12, 辅助关闭.摩托平衡), 0);
  assert.ok(摩托平衡修正(0.2, 1, 12, 辅助默认.摩托平衡) < 0, '阈值内只做阻尼');
});

test('坡道保持_开关与坡度单调', () => {
  const 载 = 1500 * 9.81;
  const 平 = 坡道保持力(0, 载, 辅助默认.坡道保持);
  const 缓 = 坡道保持力(0.15, 载, 辅助默认.坡道保持);
  const 陡 = 坡道保持力(0.45, 载, 辅助默认.坡道保持);
  assert.equal(平, 0);
  assert.ok(缓 > 0 && 陡 > 缓, '坡度越大保持力越大');
  assert.equal(坡道保持力(0.3, 载, 辅助关闭.坡道保持), 0);
  assert.equal(坡道保持力(0.3, 0, 辅助默认.坡道保持), 0);
  assert.ok(坡道保持力(0.3, 载, { 开关: true, 强度: 1 }) > 坡道保持力(0.3, 载, { 开关: true, 强度: 0.2 }));
});

test('调制_零速零需求不产生干预', () => {
  for (const 项 of 辅助项清单) {
    assert.equal(typeof 辅助默认[项].开关, 'boolean');
  }
  assert.equal(调制制动力(0, 1, 0.12, 辅助默认.ABS).输出比例, 0);
  assert.equal(限制牵引力(3000, 0, 0.12, 辅助默认.牵引力控制).输出比例, 1);
  assert.ok(Number.isFinite(稳定修正系数(Number.NaN, Number.NaN, 辅助默认.车身稳定)));
  assert.ok(Number.isFinite(摩托平衡修正(Number.NaN, Number.NaN, Number.NaN, 辅助默认.摩托平衡)));
});

test('稳定介入_死区内零力矩_死区外单调且强度越大越强', () => {
  assert.equal(稳定介入量(稳定常量.介入阈值, 辅助默认.车身稳定), 0);
  assert.equal(稳定介入量(-稳定常量.介入阈值, 辅助默认.车身稳定), 0);
  assert.equal(稳定介入量(1, 辅助关闭.车身稳定), 0);
  const 小 = 稳定介入量(稳定常量.介入阈值 + 0.1, 辅助默认.车身稳定);
  const 大 = 稳定介入量(稳定常量.介入阈值 + 0.6, 辅助默认.车身稳定);
  assert.ok(小 > 0 && 大 > 小, '余量越大介入量越大');
  const 弱 = 稳定修正系数(稳定介入量(稳定常量.介入阈值 + 0.6, { 开关: true, 强度: 0.2 }), 20, { 开关: true, 强度: 0.2 });
  const 强 = 稳定修正系数(稳定介入量(稳定常量.介入阈值 + 0.6, { 开关: true, 强度: 1 }), 20, { 开关: true, 强度: 1 });
  assert.ok(强 < 弱, '强度越大修正力矩越大（负向）');
  assert.ok(稳定介入量(-0.8, 辅助默认.车身稳定) < 0, '介入量必须带符号');
});

test('稳定适用_后轴滑移未到峰值不介入_深滑满额', () => {
  const 峰 = 0.14;
  assert.equal(稳定适用度(峰 * 0.5, 峰, 辅助默认.车身稳定), 0);
  assert.equal(稳定适用度(-峰 * 0.85, 峰, 辅助默认.车身稳定), 0);
  assert.equal(稳定适用度(峰 * 2, 峰, 辅助默认.车身稳定), 1);
  const 中 = 稳定适用度(峰 * 1.1, 峰, 辅助默认.车身稳定);
  assert.ok(中 > 0 && 中 < 1, `过渡区必须平滑，实际 ${中}`);
  assert.equal(稳定适用度(峰 * 2, 峰, 辅助关闭.车身稳定), 0);
});

test('回正介入_驾驶员按住方向盘时让位_松手才接手', () => {
  assert.equal(回正可介入(回正常量.转向死区 * 0.5, 辅助默认.自动回正), true);
  assert.equal(回正可介入(回正常量.转向死区 * 3, 辅助默认.自动回正), false);
  assert.equal(回正可介入(-回正常量.转向死区 * 3, 辅助默认.自动回正), false);
  assert.equal(回正可介入(0, 辅助关闭.自动回正), false);
  assert.equal(回正可介入(Number.NaN, 辅助默认.自动回正), true);
});
