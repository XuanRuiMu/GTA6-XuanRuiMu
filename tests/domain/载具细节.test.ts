import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  初始灯光细节,
  type 灯光细节,
  按转向,
  按双闪,
  推进灯光,
  灯光相位,
  闪烁相位,
  初始迎宾灯,
  推进迎宾灯,
  迎宾灯强度,
  摇窗目标,
  摇窗保持,
  推进摇窗,
  转向灯参数
} from '../../shared/domain/载具细节.js';
import { 组装损伤倍率, 组装损伤输入, 损伤抓地上限, 取操控系数 } from '../../shared/domain/载具操控.js';
import { 部件读数, 由快照损伤, 由服务端损伤 } from '../../client/world/js/车辆损伤.js';
import { 创建车辆手感 } from '../../client/world/js/车辆手感.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读源码 = (路径: string): string => readFileSync(resolve(项目根, 路径), 'utf8');

function 走(状态: 灯光细节, 秒: number, 读数 = 0): 灯光细节 {
  let 当前 = 状态;
  const 步 = 0.05;
  for (let 累 = 0; 累 < 秒; 累 += 步) 当前 = 推进灯光(当前, { 秒: 步, 转向读数: 读数 });
  return 当前;
}

test('转向灯_同侧再按熄灭_异侧直接切换', () => {
  let 状态 = 按转向(初始灯光细节(), '左');
  assert.equal(状态.转向, '左');
  状态 = 按转向(状态, '右');
  assert.equal(状态.转向, '右');
  状态 = 按转向(状态, '右');
  assert.equal(状态.转向, '关');
});

test('转向灯_直行不打角不自动熄灭', () => {
  const 状态 = 走(按转向(初始灯光细节(), '左'), 6, 0);
  assert.equal(状态.转向, '左');
});

test('转向灯_打角后回正两秒内熄灭', () => {
  let 状态 = 按转向(初始灯光细节(), '左');
  状态 = 走(状态, 1.2, 0.35);
  assert.equal(状态.转向, '左');
  状态 = 走(状态, 1.2, 0.02);
  assert.equal(状态.转向, '关');
});

test('转向灯_超时十五秒必然熄灭', () => {
  const 状态 = 走(按转向(初始灯光细节(), '右'), 转向灯参数.自动熄灭秒 + 0.5, 0.3);
  assert.equal(状态.转向, '关');
});

test('双闪_按一下点亮再按熄灭_并压掉转向', () => {
  let 状态 = 按转向(初始灯光细节(), '左');
  状态 = 按双闪(状态);
  assert.ok(状态.双闪剩余秒 > 0);
  assert.equal(状态.转向, '关');
  const 相位 = 灯光相位(状态, 0);
  assert.deepEqual(相位, { 左: true, 右: true, 双闪: true });
  状态 = 按双闪(状态);
  assert.equal(状态.双闪剩余秒, 0);
});

test('双闪_撞击强度过阈值自动双闪', () => {
  const 状态 = 推进灯光(初始灯光细节(), { 秒: 0.05, 撞强度: 转向灯参数.撞击双闪强度 + 2 });
  assert.ok(状态.双闪剩余秒 > 转向灯参数.撞击双闪秒 - 0.2);
  const 弱撞 = 推进灯光(初始灯光细节(), { 秒: 0.05, 撞强度: 1 });
  assert.equal(弱撞.双闪剩余秒, 0);
});

test('闪烁相位_按周期与占空比亮灭交替', () => {
  assert.equal(闪烁相位(0.05), true);
  assert.equal(闪烁相位(转向灯参数.闪烁周期秒 * 0.6), false);
  assert.equal(闪烁相位(转向灯参数.闪烁周期秒 + 0.05), true);
});

test('迎宾灯_接近点亮并淡出_冷却内不重复触发', () => {
  let 状态 = 推进迎宾灯(初始迎宾灯(), { 距离: 9, 在车: false, 秒: 0.05 });
  assert.equal(迎宾灯强度(状态), 0);
  状态 = 推进迎宾灯(状态, { 距离: 4, 在车: false, 秒: 0.05 });
  assert.ok(状态.点亮剩余秒 > 0);
  assert.ok(迎宾灯强度(状态) > 0);
  状态 = 推进迎宾灯(状态, { 距离: 9, 在车: false, 秒: 0.05 });
  assert.ok(状态.冷却剩余秒 > 0);
  for (let 累 = 0; 累 < 4; 累 += 0.05) 状态 = 推进迎宾灯(状态, { 距离: 9, 在车: false, 秒: 0.05 });
  assert.equal(迎宾灯强度(状态), 0);
  状态 = 推进迎宾灯(状态, { 距离: 4, 在车: false, 秒: 0.05 });
  assert.equal(状态.点亮剩余秒, 0, '冷却期内靠近不补光');
  for (let 累 = 0; 累 < 转向灯参数.迎宾冷却秒; 累 += 0.05) 状态 = 推进迎宾灯(状态, { 距离: 9, 在车: false, 秒: 0.05 });
  状态 = 推进迎宾灯(状态, { 距离: 4, 在车: false, 秒: 0.05 });
  assert.ok(状态.点亮剩余秒 > 0, '冷却结束后再靠近重新点亮');
});

test('迎宾灯_在车不点亮且点亮会耗尽', () => {
  let 状态 = 推进迎宾灯(初始迎宾灯(), { 距离: 1, 在车: true, 秒: 0.05 });
  assert.equal(状态.点亮剩余秒, 0);
  状态 = 推进迎宾灯(初始迎宾灯(), { 距离: 3, 在车: false, 秒: 0.05 });
  const 总 = 转向灯参数.迎宾点亮秒;
  for (let 累 = 0; 累 < 总 + 0.4; 累 += 0.05) 状态 = 推进迎宾灯(状态, { 距离: 3, 在车: false, 秒: 0.05 });
  assert.equal(迎宾灯强度(状态), 0);
});

test('摇窗_接近开窗_离开有回差_车速过高不摇', () => {
  assert.equal(摇窗目标(3, 0), true);
  assert.equal(摇窗目标(4, 0), false);
  assert.equal(摇窗保持(4.2, 0), true);
  assert.equal(摇窗保持(5, 0), false);
  assert.equal(摇窗目标(2, 转向灯参数.摇窗车速上限 + 1), false);
});

test('摇窗_进度按秒推进到满并回落', () => {
  let 进度 = 0;
  for (let 累 = 0; 累 < 转向灯参数.摇窗时长秒; 累 += 0.05) 进度 = 推进摇窗(进度, true, 0.05);
  assert.ok(进度 > 0.95);
  for (let 累 = 0; 累 < 转向灯参数.摇窗时长秒; 累 += 0.05) 进度 = 推进摇窗(进度, false, 0.05);
  assert.equal(进度, 0);
});

test('载具操控_同一五区输入恒得同一部件表', () => {
  const 区 = { 前: 37, 后: 0, 左: 12.5, 右: 3, 顶: 61 };
  const 甲 = 部件读数(由快照损伤(区));
  const 乱序 = { 顶: 61, 右: 3, 左: 12.5, 后: 0, 前: 37 };
  assert.deepEqual(部件读数(由快照损伤({ ...区 })), 甲);
  assert.deepEqual(部件读数(由快照损伤(乱序)), 甲);
  assert.deepEqual(部件读数(由服务端损伤({ 前: 0.37, 后: 0, 左: 0.125, 右: 0.03, 顶: 0.61 })), 甲);
  for (let 次 = 0; 次 < 5; 次++) assert.deepEqual(部件读数(由快照损伤(区)), 甲);
});

test('载具操控_四系数分别落到倍率与输入上', () => {
  const 倍率基础 = { 极速: 1.1, 加速度: 1.2, 制动距离: 0.9, 抓地: 1.05, 耐久: 1.3 };
  const 完好 = 组装损伤倍率(倍率基础, null);
  assert.equal(完好, 倍率基础, '无损伤时不复制倍率对象');
  const 受损 = 组装损伤倍率(倍率基础, { 加速度比例: 0.6, 抓地比例: 0.5, 制动比例: 0.8 });
  assert.ok(Math.abs(受损.加速度 - 1.2 * 0.6) < 1e-9);
  assert.ok(Math.abs(受损.抓地 - 1.05 * 0.5) < 1e-9);
  assert.ok(Math.abs(受损.制动距离 - 0.9 / 0.8) < 1e-9);
  assert.equal(受损.极速, 1.1);
  assert.equal(受损.耐久, 1.3);

  const 输入 = { 油门: 1, 刹车: 0.4, 转向: -0.8, 手刹: false };
  assert.deepEqual(组装损伤输入(输入, { 转向比例: 0.7 }), { ...输入, 转向: -0.8 * 0.7 });
  assert.equal(组装损伤输入(输入, { 转向比例: 1 }), 输入, '满转向时原样返回');

  assert.ok(Math.abs(损伤抓地上限(30, { 抓地比例: 0.5 }) - 15) < 1e-9);
  assert.equal(损伤抓地上限(30, { 抓地比例: 0.1 }), 15, '抓地损毁有 0.5 下限');
  assert.equal(损伤抓地上限(30, null), 30);
  const 下限 = 取操控系数({ 抓地比例: 0.05, 加速度比例: 0.1, 制动比例: 0, 转向比例: Number.NaN });
  assert.deepEqual(下限, { 速度上限比例: 1, 加速度比例: 0.5, 抓地比例: 0.5, 制动比例: 0.1, 偏航: 0, 转向比例: 1 });
});

test('撞击回调_真机碰撞派发冲击强度并让双闪亮起', () => {
  const 事件: { type?: string; detail?: Record<string, unknown> }[] = [];
  const 窗口 = { dispatchEvent: (项: { type?: string; detail?: Record<string, unknown> }) => { 事件.push(项); return true; } };
  const 手感 = 创建车辆手感({ 窗口 });
  const 车 = { mesh: null, heading: 0, speed: 14, 车辆型号: 'sedan', position: { x: 1, y: 0, z: 2 } };
  手感.处理碰撞(车, { speed: 14, nx: -1, nz: 0, kind: 'vehicle' });
  const 冲击 = 事件.filter(项 => 项.type === 'leonida:vehicle-impact');
  assert.equal(冲击.length, 1, '碰撞必须派发一条冲击事件');
  assert.equal(冲击[0].detail?.速度, 14);
  const 状态 = 推进灯光(初始灯光细节(), { 秒: 0.05, 撞强度: Number(冲击[0].detail?.速度) });
  assert.ok(状态.双闪剩余秒 > 0, '冲击强度过阈值必须自动双闪');
  assert.deepEqual(灯光相位(状态, 0), { 左: true, 右: true, 双闪: true });
  const 低速 = 创建车辆手感({ 窗口 });
  事件.length = 0;
  低速.处理碰撞({ ...车, speed: 2 }, { speed: 2, nx: -1, nz: 0 });
  assert.equal(事件.filter(项 => 项.type === 'leonida:vehicle-impact').length, 0, '轻碰不派发');
});

test('接线_撞击强度真的进推进灯光且不被抽样丢掉', () => {
  const 细节源 = 读源码('client/world/js/载具细节.js');
  assert.ok(细节源.includes("addEventListener('leonida:vehicle-impact'"), '细节模块必须监听撞击事件');
  assert.ok(细节源.includes('撞强度: 状态.待用撞强度'), '撞击强度必须作为 撞强度 传给 推进灯光');
  const 手感源 = 读源码('client/world/js/车辆手感.js');
  assert.ok(手感源.includes("派发('leonida:vehicle-impact'"), '碰撞回调必须派发撞击事件');
});

test('接线_车窗更新后的三件事同帧执行且玻璃实例数写入', () => {
  const 源 = 读源码('client/world/js/载具细节.js');
  const 更新 = 源.indexOf('更新车窗(步, 玩家位置, 状态.车窗网格)');
  const 车况 = 源.indexOf('同步车况(车, 控制.车辆手感(), 步)');
  const 远端 = 源.indexOf('刷新远端灯光();');
  assert.ok(更新 > 0, '必须有 更新车窗 调用');
  assert.ok(车况 > 更新, '同步车况 必须在 更新车窗 之后（P5 前的 TypeError 会把它整帧跳过）');
  assert.ok(远端 > 车况, '刷新远端灯光 必须在 同步车况 之后');
  assert.ok(源.includes('玻璃.count = 玻璃数'), '窗片实例数必须写入，否则一扇窗都不显示');
  assert.ok(源.includes('状态.帧统计.玻璃数 = 玻璃数'), '玻璃数必须进帧统计');
  assert.ok(源.includes('状态.帧统计.同步车况 += 1') && 源.includes('状态.帧统计.刷新远端灯光 += 1'), '两句都要计帧');
  assert.ok(源.includes('const 玻璃矩阵 = 移位缓存;'), '矩阵缓存必须整体取');
  assert.equal(源.includes('const 玻璃矩阵 = 移位缓存?.玻璃'), false, '不得再取缓存子字段（每帧 TypeError 的根因）');
});
