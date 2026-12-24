import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  材质族表,
  取命中表面,
  取近战音效,
  路灯应亮,
  钳制时间缩放,
  世界帧间隔,
  时间缩放边界,
  世界帧间隔边界
} from '../../shared/domain/材质族.js';
import { 取车型零件 } from '../../shared/domain/载具零件表.js';
import { 计算车灯状态 } from '../../shared/domain/载具零件表.js';
import { 按区域时段取外观, 区域表, 外观风格可选, 区域风格表 } from '../../shared/domain/行人外观表.js';
import { 混响环境表 } from '../../shared/domain/室内场所.js';
import { 天气映射 } from '../../client/audio/音响引擎.js';
import { 规范电台信息, 应显示电台, 台数器文案, 电台台数, 电台按键表 } from '../../client/ui/电台界面.js';

const 主入口源 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
const 触屏源 = readFileSync(new URL('../../client/world/js/触屏控制.js', import.meta.url), 'utf8');
const 音响源 = readFileSync(new URL('../../client/audio/音响引擎.ts', import.meta.url), 'utf8');
const 电台源 = readFileSync(new URL('../../client/ui/电台界面.ts', import.meta.url), 'utf8');
const 室内入口源 = readFileSync(new URL('../../client/world/js/室内入口.js', import.meta.url), 'utf8');
const 行人系统源 = readFileSync(new URL('../../client/world/js/行人系统.js', import.meta.url), 'utf8');

test('接线_天气名称映射到音频环境声', () => {
  assert.equal(天气映射('小雨'), '雨');
  assert.equal(天气映射('大雨'), '雨');
  assert.equal(天气映射('雷雨'), '雨');
  assert.equal(天气映射('夜雨'), '雨');
  assert.equal(天气映射('雾'), '晴');
  assert.equal(天气映射('阴'), '晴');
  assert.equal(天气映射('雪'), '雪');
  assert.equal(天气映射(undefined), '晴');
});

test('接线_音响引擎订阅天气变更事件', () => {
  assert.match(音响源, /addEventListener\(天气事件名/);
  assert.match(音响源, /const 天气事件名 = '天气:变更'/);
  assert.match(音响源, /this\.设置天气\(天气映射/);
});

test('接线_夜间与阴雨路灯判定', () => {
  assert.equal(路灯应亮(true, 0, 0), true);
  assert.equal(路灯应亮(false, 0.1, 0.1), false);
  assert.equal(路灯应亮(false, 0.32, 0.34), true);
  assert.equal(路灯应亮(false, 0, 0.48), true);
  assert.equal(路灯应亮(false, NaN, NaN), false);
});

test('接线_时间缩放边界不产生零或负帧间隔', () => {
  assert.equal(钳制时间缩放(1e-6), 时间缩放边界.下限);
  assert.equal(钳制时间缩放(0), 时间缩放边界.默认);
  assert.equal(钳制时间缩放(-3), 时间缩放边界.默认);
  assert.equal(钳制时间缩放(0.25), 0.25);
  assert.equal(钳制时间缩放(4), 时间缩放边界.上限);
  const 零帧 = 世界帧间隔(0, 0.25);
  assert.ok(Number.isFinite(零帧) && 零帧 > 0, `零帧得到 ${零帧}`);
  const 负帧 = 世界帧间隔(-1, 1);
  assert.ok(Number.isFinite(负帧) && 负帧 >= 世界帧间隔边界.下限秒);
  const 超长帧 = 世界帧间隔(1, 1);
  assert.equal(超长帧, 世界帧间隔边界.上限秒);
  const 减速帧 = 世界帧间隔(0.016, 0.25);
  assert.ok(Math.abs(减速帧 - 0.004) < 1e-9);
  const 千帧率 = 1000 / 世界帧间隔(0, 0.25);
  assert.ok(Number.isFinite(千帧率) && 千帧率 > 0, `1000/dt 得到 ${千帧率}`);
});

test('接线_主入口消费时间缩放事件并只作用于世界 dt', () => {
  assert.match(主入口源, /addEventListener\('leonida:time-scale'/);
  assert.match(主入口源, /const dt = 世界帧间隔\(rawDt, 时间缩放\)/);
  assert.match(主入口源, /const 帧dt = 世界帧间隔\(rawDt, 1\)/);
  assert.match(主入口源, /cameraSystem\.update\(帧dt, elapsed\)/);
});

test('接线_电台信息往返与可见性', () => {
  const 信息 = 规范电台信息({ 开启: true, 编号: 2, 台标: '火花电台', 曲目: '热浪舞步', 流派: '雷鬼' });
  assert.ok(信息);
  assert.equal(信息!.编号, 2);
  assert.equal(信息!.台标, '火花电台');
  assert.equal(规范电台信息(null), null);
  assert.equal(规范电台信息({ 开启: false }), null);
  assert.equal(应显示电台({ 驾驶载具: true, 手机音乐打开: false, 电台开启: true }), true);
  assert.equal(应显示电台({ 驾驶载具: false, 手机音乐打开: true, 电台开启: true }), true);
  assert.equal(应显示电台({ 驾驶载具: false, 手机音乐打开: false, 电台开启: true }), false);
  assert.equal(应显示电台({ 驾驶载具: true, 手机音乐打开: true, 电台开启: false }), false);
  assert.equal(台数器文案(0), `1/${电台台数}`);
  assert.equal(台数器文案(99), `${电台台数}/${电台台数}`);
});

test('接线_电台界面派发切台与关闭事件', () => {
  assert.match(电台源, /电台步进事件, -1/);
  assert.match(电台源, /电台步进事件, 1/);
  assert.match(电台源, /电台关闭事件/);
  assert.match(电台源, /new CustomEvent\(事件名, \{ detail: 详情 \}\)/);
  assert.equal(电台按键表.开关, 'KeyU');
  assert.match(主入口源, /new 电台界面\(/);
  assert.match(主入口源, /电台栏\.每帧\(\)/);
});

test('接线_命中表面按命中对象映射', () => {
  assert.equal(取命中表面('行人'), '肉体');
  assert.equal(取命中表面('街车'), '金属');
  assert.equal(取命中表面('掩体'), '混凝土');
  assert.equal(取命中表面('道具'), '木头');
  assert.equal(取命中表面('未知类型'), '混凝土');
  assert.match(主入口源, /new CustomEvent\('leonida:bullet-impact'/);
  assert.match(主入口源, /表面: 取命中表面\(命中\.类型\)/);
});

test('接线_近战各事件音效表面互不相同', () => {
  const 拳击 = 取近战音效('leonida:melee-hit');
  const 格挡 = 取近战音效('leonida:melee-blocked');
  const 处决 = 取近战音效('leonida:melee-execute');
  assert.ok(拳击 && 格挡 && 处决);
  assert.equal(拳击!.表面, '肉体');
  assert.equal(格挡!.表面, '金属');
  assert.equal(处决!.表面, '木头');
  assert.equal(new Set([拳击!.表面, 格挡!.表面, 处决!.表面]).size, 3);
  assert.equal(取近战音效('leonida:unknown'), null);
  assert.ok(!主入口源.includes('近战音效事件表'), '近战材质音监听表应移除');
  assert.ok(!主入口源.includes('audioSystem.子弹命中'), '近战材质音不得与反馈音效叠加');
  assert.match(主入口源, /new CustomEvent\('leonida:bullet-impact'/);
});

test('接线_混响环境覆盖室内窄巷隧道水下', () => {
  for (const 环境 of ['街面', '窄巷', '室内', '隧道', '水下']) assert.ok(混响环境表.includes(环境 as never), 环境);
  assert.match(室内入口源, /设置混响环境\?\.\(规格\.混响环境 \?\? '室内', 体积\)/);
  assert.match(主入口源, /audioSystem\.设置室内\(室内系统\.在室内\(\)\)/);
  assert.match(主入口源, /audioSystem\.设置水下\(controllerManager\.serverDiving === true\)/);
});

test('接线_行人环境与区域外观同源', () => {
  assert.match(行人系统源, /设置行人环境\(输入\)/);
  assert.match(主入口源, /按区域时段取外观\(/);
  assert.match(主入口源, /写民用外观\(/);
  for (const 区域 of 区域表) {
    const 风格们 = 外观风格可选(区域, '白天');
    assert.ok(风格们.length > 0, 区域);
    const 外观 = 按区域时段取外观(区域, '白天', 7);
    assert.ok(区域风格表[区域].includes(外观.风格), `${区域} 取到 ${外观.风格}`);
  }
});

test('接线_车灯状态优先级与自动开灯', () => {
  const 基本 = { 夜间或雨天: true, 时刻秒: 0, 总开关: true };
  const 关灯 = 计算车灯状态({ ...基本, 总开关: false, 远光请求: true });
  assert.equal(关灯.发光强度, 0);
  assert.equal(关灯.近光 || 关灯.远光, false);
  const 近光 = 计算车灯状态(基本);
  assert.equal(近光.近光, true);
  const 远光 = 计算车灯状态({ ...基本, 远光请求: true });
  assert.equal(远光.远光, true);
  assert.equal(远光.近光, false);
  const 双闪 = 计算车灯状态({ ...基本, 双闪: true, 转向: 1 });
  assert.equal(双闪.左转灯, 双闪.右转灯);
  const 刹车 = 计算车灯状态({ ...基本, 减速度: 3 });
  assert.equal(刹车.刹车灯, true);
  assert.ok(刹车.发光强度 > 近光.发光强度);
  const 倒车 = 计算车灯状态({ ...基本, 倒车: true });
  assert.equal(倒车.倒车灯, true);
});

test('接线_橡胶与塑料族存在且载具零件引用已改正', () => {
  assert.ok(材质族表.橡胶 && 材质族表.塑料);
  assert.ok(材质族表.橡胶.金属度[1] <= 0.05);
  const 件表 = 取车型零件('sedan');
  const 取族 = (零件: string) => 件表.find((项) => 项.零件 === 零件)?.材质族;
  assert.equal(取族('胎壁'), '橡胶');
  assert.equal(取族('胎纹'), '橡胶');
  assert.equal(取族('密封条'), '橡胶');
  assert.equal(取族('门把手'), '塑料');
  assert.equal(取族('后视镜'), '塑料');
  const 金属件 = 件表.filter((项) => 项.材质族 === '金属').map((项) => 项.零件);
  assert.ok(!金属件.includes('胎壁') && !金属件.includes('胎纹'));
  assert.equal(new Set(件表.map((项) => 项.零件)).size, 件表.length);
});

test('接线_触屏近战按钮转发四个近战意图', () => {
  for (const 动作 of ['格挡', '闪避', '擒拿']) assert.match(触屏源, new RegExp(`动作: '${动作}'`), 动作);
  assert.match(触屏源, /data-touch-action="\$\{项\.动作\}"/);
  assert.match(触屏源, /new CustomEvent\(近战意图事件名/);
  assert.match(触屏源, /const 近战意图事件名 = 'leonida:melee-intent'/);
  assert.match(主入口源, /combat:guard/);
  assert.match(主入口源, /combat:dodge/);
  assert.match(主入口源, /combat:grab/);
});
