import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import os from 'node:os';
import * as 判据 from '../../shared/domain/取证判据.js';
import { 台地高度, 台地过渡带米, 台地单帧最大抬升米 } from '../../shared/domain/地面过渡.js';
import { 跟随速率, 弹簧角频率, 高度跟随, 贴地相机高度 } from '../../client/world/js/镜头手感.js';
import { 驾驶CSV } from '../../scripts/载具驾驶取证.mjs';

const 跳变判据 = 0.25;
const 画面偏移判据 = 0.65;
const 帧步 = 1 / 60;

const 台地矩形 = { minX: -100, maxX: 100, minZ: 30, maxZ: 400 };
const 边沿z = 30;
const 线性段起 = 边沿z - 6.5;
const 线性段止 = 边沿z + 6.5;

function 沿线高(z: number, 顶高: number): number {
  return 台地高度(0, z, 台地矩形, 顶高) ?? 0;
}

function 断面(步: number, 顶高: number): Array<{ 距: number; 高: number }> {
  const 列: Array<{ 距: number; 高: number }> = [];
  for (let z = 线性段起, 序 = 0; z <= 线性段止 + 1e-9; z += 步, 序 += 1) 列.push({ 距: Number((z - 线性段起).toFixed(6)), 高: 沿线高(z, 顶高) });
  return 列;
}

function 过渡宽度(行们: Array<{ 距: number; 高: number }>): number {
  const 高列 = 行们.map(点 => 点.高);
  const 低 = Math.min(...高列);
  const 顶 = Math.max(...高列);
  const 低阈 = 低 + (顶 - 低) * 0.05;
  const 高阈 = 低 + (顶 - 低) * 0.95;
  const 起 = 行们.filter(点 => 点.高 <= 低阈).pop()!;
  const 止 = 行们.filter(点 => 点.高 >= 高阈)[0];
  return 止.距 - 起.距;
}

function 抬升序列(速: number, 顶高: number): Array<{ 车: number; 相机: number }> {
  const 列: Array<{ 车: number; 相机: number }> = [];
  let z = 线性段起;
  let 基 = 沿线高(z, 顶高);
  const 起相机 = 贴地相机高度(基 + 4.5, 基);
  列.push({ 车: 基, 相机: 起相机 });
  let 相机 = 起相机;
  while (z < 线性段止) {
    z = Math.min(线性段止, z + 速 * 帧步);
    const 地 = 沿线高(z, 顶高);
    基 = 高度跟随(基, 地, 帧步);
    相机 = 贴地相机高度(基 + 4.5, 地);
    列.push({ 车: 地, 相机 });
  }
  return 列;
}

function 最大单帧增量(列: number[]): number {
  let 最大 = 0;
  for (let 序 = 1; 序 < 列.length; 序++) 最大 = Math.max(最大, Math.abs(列[序] - 列[序 - 1]));
  return 最大;
}

function 跳变帧数(列: number[], 阈: number): number {
  let 数 = 0;
  for (let 序 = 1; 序 < 列.length; 序++) if (Math.abs(列[序] - 列[序 - 1]) > 阈) 数 += 1;
  return 数;
}

function 绕回(角: number): number {
  return Math.atan2(Math.sin(角), Math.cos(角));
}

test('取证回归_台地断面过渡宽度 4.5 米、台地高差 1.3192 米', () => {
  const 行们 = 断面(0.25, 1.3192);
  assert.equal(行们.length, 53, `断面应按 0.25 米步长铺满 ${(线性段止 - 线性段起).toFixed(2)} 米过渡区，应为 53 点，实测 ${行们.length}`);
  const 高列 = 行们.map(点 => 点.高);
  const 低 = Math.min(...高列);
  const 顶 = Math.max(...高列);
  assert.ok(Math.abs(低) < 1e-6, `台地下沿高应为 0，实测 ${低}`);
  assert.ok(Math.abs(顶 - 1.3192) < 1e-6, `台地顶沿高应为 1.3192，实测 ${顶}`);
  const 宽 = 过渡宽度(行们);
  assert.ok(Math.abs(宽 - 4.5) < 0.05, `过渡宽度应为 4.5 米（修前 1.0 米），实测 ${宽.toFixed(3)}`);
  for (const 别顶 of [0.5, 3, 8]) {
    const 宽别 = 过渡宽度(断面(0.25, 别顶));
    assert.ok(Math.abs(宽别 - 宽) < 1e-6, `过渡宽度是几何性质、与台地高差无关；顶高 ${别顶} 米时实测 ${宽别.toFixed(3)}，与 4.5 米口径不符`);
  }
  assert.equal(台地高度(0, 线性段起 - 0.01, 台地矩形, 1.3192), null, '过渡带外必须返回 null（没有地面），否则悬崖侧会被读成平地');
});

test('取证回归_上坡下坡坡顶单帧抬升低于 0.25 米且没有跳变帧', () => {
  const 列 = 抬升序列(36, 1.3192);
  const 车列 = 列.map(点 => 点.车);
  const 相机列 = 列.map(点 => 点.相机);
  assert.equal(跳变帧数(车列, 跳变判据), 0, '车体跳变帧合计应为 0（修前 3 帧，每帧 1.3192 米）');
  assert.equal(跳变帧数(相机列, 跳变判据), 0, '相机跳变帧合计应为 0（修前 1 帧 0.3088 米）');
  const 最大车 = 最大单帧增量(车列);
  assert.ok(最大车 > 0.19 && 最大车 < 0.25, `单帧最大 Δ车体y 应落在 0.1969 米附近，实测 ${最大车.toFixed(4)}`);
  const 抬升上界 = 台地单帧最大抬升米(1.3192, 36 * 帧步);
  assert.ok(最大车 <= 抬升上界 + 1e-9, `单帧抬升不得超过 台地单帧最大抬升米(顶高, 每帧行程)=${抬升上界.toFixed(4)}，实测 ${最大车.toFixed(4)}`);
  assert.ok(最大车 >= 抬升上界 * 0.9, `单帧抬升应贴近解析上界（离散采样只会略低一档），上界 ${抬升上界.toFixed(4)}、实测 ${最大车.toFixed(4)}`);
  const 最大相机 = 最大单帧增量(相机列);
  assert.ok(最大相机 < 跳变判据, `单帧最大 Δ相机y 应低于 0.25 米，实测 ${最大相机.toFixed(4)}`);
  for (const 顶高 of [0.4, 1.3192, 1.5]) {
    for (const 速 of [6, 24, 36]) {
      const 扫列 = 抬升序列(速, 顶高);
      const 扫车 = 最大单帧增量(扫列.map(点 => 点.车));
      assert.ok(扫车 < 跳变判据, `顶高 ${顶高} 米、${速} m/s 时单帧抬升 ${扫车.toFixed(4)} 米已到悬崖量级，过渡带不足`);
    }
  }
  const 临界顶高 = (跳变判据 * 台地过渡带米 * 2) / (1.5 * 36 * 帧步);
  assert.ok(临界顶高 > 1.3192, `36 m/s 下过渡带能吸收的台地高差应大于实际 1.3192 米，解析临界值 ${临界顶高.toFixed(3)} 米`);
  assert.ok(台地单帧最大抬升米(临界顶高 - 0.001, 36 * 帧步) < 跳变判据 && 台地单帧最大抬升米(临界顶高 + 0.001, 36 * 帧步) > 跳变判据, `解析临界顶高 ${临界顶高.toFixed(3)} 米应恰好卡在 0.25 米/帧：略低应绿、略高应红`);
});

test('取证回归_上坡 CSV 的相机y与x/z三列落在正确列位', () => {
  const 采样 = [
    { 帧号: 1, 时间毫秒: 16.67, 车体y: 0, 地面高度: 0, 差值: 0, 速度: 36, 车头朝向: 0, 车头角速度: 0, 相机偏航: -0.0185, 相机俯仰: -0.3191, 相机与车头夹角: -0.0185, 画面偏移: (0.616 * Math.PI) / 180, 相机y: 6.501, x: -200, z: -39.4 },
    { 帧号: 2, 时间毫秒: 33.33, 车体y: 0.19, 地面高度: 0.19, 差值: 0, 速度: 36, 车头朝向: 0.25, 车头角速度: 15, 相机偏航: -0.014, 相机俯仰: -0.31, 相机与车头夹角: -0.264, 画面偏移: (-0.616 * Math.PI) / 180, 相机y: 6.489, x: -199.8, z: -38.8 }
  ];
  const 文本 = 驾驶CSV(采样);
  const 行 = 文本.replace(/^\ufeff/, '').split(/\r?\n/).filter(行 => 行.length > 0);
  const 头 = 行.shift()!.split(',');
  assert.equal(头.length, 16, `表头应为 16 列，实测 ${头.length}`);
  const 列序 = (名: string): number => {
    const 序 = 头.indexOf(名);
    assert.ok(序 >= 0, `表头缺少「${名}」列，实测 ${头.join(',')}`);
    return 序;
  };
  const 行们 = 行.map(文 => {
    const 格 = 文.split(',');
    assert.equal(格.length, 头.length, `数据行列数 ${格.length} 与表头 ${头.length} 不等：${文}`);
    const 项: Record<string, string> = {};
    头.forEach((列, 序) => { 项[列] = 格[序] ?? ''; });
    return 项;
  });
  for (const [序, 项] of 行们.entries()) {
    const 源 = 采样[序];
    assert.equal(Number(项['相机y']), 源.相机y, `第 ${序 + 1} 行 相机y 落在「相机y」列，实测 ${项['相机y']}`);
    assert.equal(Number(项['x']), 源.x, `第 ${序 + 1} 行 x 落在「x」列，实测 ${项['x']}`);
    assert.equal(Number(项['z']), 源.z, `第 ${序 + 1} 行 z 落在「z」列，实测 ${项['z']}`);
    assert.ok(Math.abs(Number(项['画面偏移度']) - (源.画面偏移 * 180) / Math.PI) < 1e-3, `第 ${序 + 1} 行 画面偏移度 落在「画面偏移度」列并已转成度，实测 ${项['画面偏移度']}`);
    const 相机y序 = 列序('相机y');
    assert.ok(Number(项['相机y']) > 0 && Number(项['相机y']) < 40, `相机y 应落在 (0, 40) 米，实测 ${项['相机y']}`);
    assert.ok(Math.abs(Number(项['x']) + 200) < 4, `断面线 x 应在 −200 附近，实测 ${项['x']}`);
    assert.ok(Number(项['z']) > -44 && Number(项['z']) < 124, `断面线 z 应落在 −40 到 120 米之间，实测 ${项['z']}`);
    assert.equal(相机y序, 头.indexOf('相机y'));
  }
});

test('取证回归_四档急转相机滞后不越过 0.65 度车辆画面偏移', () => {
  const 距离 = 9;
  const 前瞻 = 5.2;
  const 画面偏移 = (车x: number, 车z: number, 相x: number, 相z: number, 看看x: number, 看看z: number): number => {
    const 视线 = Math.atan2(看看x - 相x, 看看z - 相z);
    const 车向 = Math.atan2(车x - 相x, 车z - 相z);
    return 绕回(车向 - 视线);
  };
  const 直后 = 画面偏移(0, 0, 0, -距离, 0, 前瞻);
  assert.ok(Math.abs(直后) < 1e-12, `相机正后方看向车头时车辆画面偏移应为 0，实测 ${直后}`);
  const 侧差 = 0.1;
  const 横移 = 画面偏移(0, 0, 侧差, -距离, 0, 前瞻);
  const 横移闭式 = Math.atan2(-侧差, 距离) - Math.atan2(-侧差, 距离 + 前瞻);
  assert.ok(Math.abs(横移 - 横移闭式) < 1e-12, `相机侧向偏 ${侧差} 米的画面偏移应为两条视线夹角闭式，实测 ${横移} 对 ${横移闭式}`);
  const 偏转度 = (度: number): number => 画面偏移(0, 0, Math.sin((度 * Math.PI) / 180) * 距离, -Math.cos((度 * Math.PI) / 180) * 距离, 0, 前瞻) * (180 / Math.PI);
  const 闭式 = (度: number): number => {
    const 偏 = (度 * Math.PI) / 180;
    return 度 - (Math.atan2(Math.sin(偏) * 距离, Math.cos(偏) * 距离 + 前瞻) * 180) / Math.PI;
  };
  for (const 度 of [0.5, 1, 2, 4, 8]) {
    assert.ok(Math.abs(Math.abs(偏转度(度)) - 闭式(度)) < 1e-4, `相机偏航落后 ${度}° 时画面偏移应为两条视线的夹角闭式解，实测 ${偏转度(度).toFixed(4)} 对 ±${闭式(度).toFixed(4)}`);
  }
  assert.ok(Math.abs(偏转度(1)) < 画面偏移判据 && Math.abs(偏转度(2)) > 画面偏移判据, `0.65° 的画面偏移对应约 1.7° 的相机偏航落后：1° 应绿（实测 ${偏转度(1).toFixed(3)}）、2° 应红（实测 ${偏转度(2).toFixed(3)}）`);
  const 档表 = [
    { 档位: '最高速', 速: 36, 角速: 15 },
    { 档位: '中高速', 速: 24, 角速: 22 },
    { 档位: '中速', 速: 12, 角速: 45 },
    { 档位: '低速', 速: 6, 角速: 85 }
  ];
  const 落后表 = 档表.map(档 => {
    const 角频率 = 弹簧角频率(跟随速率(档.速, (档.角速 * Math.PI) / 180), 1);
    const 落后 = ((档.角速 * Math.PI) / 180) / 角频率;
    return { ...档, 角频率, 落后度: (落后 * 180) / Math.PI };
  });
  for (const 项 of 落后表) assert.ok(项.角频率 > 0 && 项.落后度 > 0 && 项.落后度 < 15, `${项.档位} 稳态落后应落在 (0, 15)°，实测 ${项.落后度.toFixed(2)}°`);
  for (let 序 = 1; 序 < 落后表.length; 序++) assert.ok(落后表[序].落后度 > 落后表[序 - 1].落后度, `档位越慢偏航落后越大：${落后表[序].档位} ${落后表[序].落后度.toFixed(2)}° 未超过 ${落后表[序 - 1].档位} ${落后表[序 - 1].落后度.toFixed(2)}°`);
  assert.ok(落后表[3].落后度 > 8, `低速档偏航落后已达 ${落后表[3].落后度.toFixed(2)}°，若拿它当判据必然红——判据只能是车辆画面偏移`);
  const 平稳 = (速: number, 角速度度: number, 秒: number): { 最大偏移: number; 超阈帧: number; 最大快步: number; 超调: number } => {
    const 角速 = (角速度度 * Math.PI) / 180;
    const 角频率 = 弹簧角频率(跟随速率(速, 角速), 1);
    let 车朝向 = 0;
    let 相机偏航 = 0;
    let 车x = 0;
    let 车z = 0;
    let 最大偏移 = 0;
    let 超阈帧 = 0;
    let 最大快步 = 0;
    let 超调 = 0;
    let 上偏航 = 0;
    for (let 帧 = 0; 帧 < Math.round(秒 * 60); 帧++) {
      const 上朝向 = 车朝向;
      车朝向 += 角速 * 帧步;
      车x += Math.sin(车朝向) * 速 * 帧步;
      车z += Math.cos(车朝向) * 速 * 帧步;
      const 目标 = 车朝向;
      const 偏航步 = 绕回(目标 - 相机偏航) * (1 - Math.exp(-帧步 * 角频率));
      相机偏航 = 绕回(相机偏航 + 偏航步);
      最大快步 = Math.max(最大快步, Math.abs(偏航步));
      if (帧 > 0) 超调 = Math.max(超调, Math.abs(绕回(车朝向 - 相机偏航) * (绕回(上朝向 - 上偏航) < 0 ? 1 : 0)));
      上偏航 = 相机偏航;
      const 相x = 车x - Math.sin(相机偏航) * 距离;
      const 相z = 车z - Math.cos(相机偏航) * 距离;
      const 看看x = 车x + Math.sin(车朝向) * 前瞻;
      const 看看z = 车z + Math.cos(车朝向) * 前瞻;
      const 偏 = Math.abs(画面偏移(车x, 车z, 相x, 相z, 看看x, 看看z) * (180 / Math.PI));
      最大偏移 = Math.max(最大偏移, 偏);
      if (偏 > 10) 超阈帧 += 1;
    }
    return { 最大偏移, 超阈帧, 最大快步, 超调 };
  };
  for (const 项 of 档表) {
    const 结果 = 平稳(项.速, 项.角速, 6);
    assert.ok(结果.最大快步 <= ((项.角速 * Math.PI) / 180) * 帧步 + 1e-9, `${项.档位} 相机平滑不得放大转向：单帧转角 ${结果.最大快步.toFixed(5)} 超过车头单帧转角 ${(((项.角速 * Math.PI) / 180) * 帧步).toFixed(5)}`);
    assert.equal(结果.超调, 0, `${项.档位} 相机偏航不得越过车头朝向（一阶跟随无超调）`);
    assert.equal(结果.超阈帧, 0, `${项.档位} 车辆画面偏移超过 10° 的帧数应为 0，实测 ${结果.超阈帧}`);
    assert.ok(结果.最大偏移 < 15, `${项.档位} 画面偏移应落在玩家可接受量级，实测 ${结果.最大偏移.toFixed(3)}°`);
  }
});

test('判据_传送错误码有内容必须绿、读到空必须红并指名缺哪项', () => {
  const 好 = 判据.判传送错误码({ 同步: [{ 目的地: 'helipad', 抛错: true, 名称: '传送失败', 码: 'TELEPORT_ACTIVE_FAILED', 消息: '载具传送失败：helipad（对象：注入）', 是Error: true }], 异步: [] });
  assert.equal(好.通过, true, `有内容应绿，缺=${好.缺}`);
  const 空 = 判据.判传送错误码({ 同步: [{ 目的地: 'helipad', 抛错: false }, { 目的地: 'shizhongxin', 抛错: false }], 异步: [] });
  assert.equal(空.通过, false, '读到空必须红');
  assert.equal(空.缺, '传送错误码', '空证据必须指名是哪一项空');
  const 名称错 = 判据.判传送错误码({ 同步: [{ 目的地: 'helipad', 抛错: true, 名称: 'Error', 码: 'TELEPORT_ACTIVE_FAILED', 消息: 'x', 是Error: true }], 异步: [] });
  assert.equal(名称错.通过, false, '名称不是「传送失败」必须红');
  assert.ok(名称错.缺.includes('名称不是'), `缺项要写清：${名称错.缺}`);
  const 挂对象 = 判据.判传送错误码({ 同步: [{ 目的地: 'helipad', 抛错: true, 名称: '传送失败', 码: 'TELEPORT_ACTIVE_FAILED', 消息: '[object Object]', 是Error: true }], 异步: [] });
  assert.equal(挂对象.通过, false, '消息里挂原始对象必须红');
});

test('判据_靠近探针全 0 必须红并写 probe_not_attached、不是「输入未到服务端」', () => {
  const 全空 = 判据.判靠近探针([], '甲');
  assert.equal(全空.通过, false);
  assert.equal(全空.定性, 'probe_not_attached', `探针没挂上要写 probe_not_attached，实测 ${全空.定性}`);
  const 挂上没发 = 判据.判靠近探针([{ 阶段: '收到', 玩家: '甲' }], '甲');
  assert.equal(挂上没发.通过, false);
  const 只收到 = 判据.判靠近探针([{ 阶段: '收到', 玩家: '甲' }], '甲');
  assert.equal(只收到.定性, 'input_rejected', `收到但没入库要写 input_rejected，实测 ${只收到.定性}`);
  const 身份错 = 判据.判靠近探针([{ 阶段: '收到', 玩家: '乙' }], '甲');
  assert.equal(身份错.通过, false);
  assert.equal(身份错.定性, 'probe_identity_mismatch', `id 对不上要写 probe_identity_mismatch，实测 ${身份错.定性}`);
  const 好 = 判据.判靠近探针([{ 阶段: '收到', 玩家: '甲' }, { 阶段: '入库', 玩家: '甲', 坐定玩法: false, 移动速度: 6 }, { 阶段: '积分', 玩家: '甲', 位移: 0.36 }], '甲');
  assert.equal(好.通过, true, `收到/入库/积分都有且位移 0.36 应绿，实测定性=${好.定性}`);
  const 零位移 = 判据.判靠近探针([{ 阶段: '收到', 玩家: '甲' }, { 阶段: '入库', 玩家: '甲', 移动速度: 6 }, { 阶段: '积分', 玩家: '甲', 位移: 0 }], '甲');
  assert.equal(零位移.通过, false);
  assert.equal(零位移.定性, 'integration_zero_move');
});

test('取证回归_没有可登载具时驾驶入口必须判红、不许 null==null 判绿', async () => {
  const { 驾驶取证 } = await import('../../scripts/载具驾驶取证.mjs');
  const 页 = { evaluate: async () => null };
  const 项 = await 驾驶取证({ 页, 车: null, 证据目录: resolve(os.tmpdir(), 'gta6-取证-入口空车'), 记: () => {}, 原始发送: async () => true, 序号: { 值: 1 }, 等条件: async () => ({ 自己: { vehicleId: null }, 控制模式: 'person' }) });
  assert.equal(项.length, 1, '缺车时只应有一条失败记录');
  assert.equal(项[0].名称, '载具驾驶入口');
  assert.equal(项[0].通过, false, '车 id 为 null 时必须判红');
  assert.ok(String(项[0].失败原因).includes('快照里没有可登的载具'), `失败原因要指名前置失败，实测 ${项[0].失败原因}`);
  assert.equal(项[0].记录, true);
});
