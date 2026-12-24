import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 文本 as 中文文本 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文文本 } from '../../client/locales/en-US.js';

const 中文对照 = 中文文本 as Record<string, string>;
const 英文对照 = 英文文本 as Record<string, string>;
const 文案已备 = (键: string): boolean => typeof 中文对照[键] === 'string' && typeof 英文对照[键] === 'string';

const 存储 = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (键: string) => 存储.get(键) ?? null,
    setItem: (键: string, 值: string) => { 存储.set(键, String(值)); },
    removeItem: (键: string) => { 存储.delete(键); },
    clear: () => 存储.clear()
  }
});

const 属性 = new Map<string, string>();
const 样式 = new Map<string, string>();
Object.defineProperty(globalThis, 'document', {
  configurable: true,
  value: {
    documentElement: {
      setAttribute: (键: string, 值: string) => { 属性.set(键, 值); },
      getAttribute: (键: string) => 属性.get(键) ?? null,
      style: { setProperty: (键: string, 值: string) => { 样式.set(键, 值); } }
    },
    querySelector: () => null
  }
});

const 偏好 = await import('../../shared/domain/可访问性偏好.js');
const 震动 = await import('../../client/ui/手柄震动.js');
const 映射 = await import('../../client/ui/手柄映射.js');
const 按键 = await import('../../client/world/js/按键配置.js');
const 绑定 = await import('../../client/input/绑定.js');
const 主题 = await import('../../client/ui/主题.js');
const 键位 = await import('../../client/ui/键位设置.js');

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));

test('可访问性_三页签齐全', () => {
  assert.deepEqual([...键位.输入设备页签], ['键鼠', '手柄', '触屏']);
  assert.equal(typeof 键位.创建键位设置, 'function');
  assert.equal(typeof 键位.是否正在捕获绑定, 'function');
});

test('可访问性_界面缩放夹紧在上下边界内', () => {
  assert.equal(偏好.归一化可访问性偏好({ 界面缩放: 0.1 }).界面缩放, 0.8);
  assert.equal(偏好.归一化可访问性偏好({ 界面缩放: 9 }).界面缩放, 1.5);
  assert.equal(偏好.归一化可访问性偏好({ 界面缩放: '1.2' }).界面缩放, 1.2);
  assert.equal(偏好.归一化可访问性偏好({ 界面缩放: '坏值' }).界面缩放, 1);
  assert.equal(偏好.界面缩放范围.最小, 0.8);
  assert.equal(偏好.界面缩放范围.最大, 1.5);
});

test('可访问性_字幕字号合法且像素随档位增长', () => {
  const 小 = 偏好.归一化可访问性偏好({ 字幕字号: '小' });
  const 大 = 偏好.归一化可访问性偏好({ 字幕字号: '大' });
  assert.equal(小.字幕字号, '小');
  assert.equal(大.字幕字号, '大');
  assert.equal(偏好.归一化可访问性偏好({ 字幕字号: '巨大' }).字幕字号, '中');
  assert.ok(偏好.字幕字号像素(小) < 偏好.字幕字号像素(大));
});

test('可访问性_触屏按钮尺寸不低于可访问性下限', () => {
  assert.equal(偏好.归一化可访问性偏好({ 触屏按钮大小: 10 }).触屏按钮大小, 44);
  assert.equal(偏好.归一化可访问性偏好({ 触屏按钮大小: 999 }).触屏按钮大小, 72);
  assert.ok(偏好.触屏按钮像素(偏好.归一化可访问性偏好({ 触屏按钮大小: 10 })) >= 偏好.触控最小边);
  assert.equal(偏好.触控最小边, 44);
});

test('可访问性_触屏按钮透明度夹紧', () => {
  assert.equal(偏好.归一化可访问性偏好({ 触屏按钮透明度: 0 }).触屏按钮透明度, 0.4);
  assert.equal(偏好.归一化可访问性偏好({ 触屏按钮透明度: 5 }).触屏按钮透明度, 1);
});

test('可访问性_色盲调色对同一颜色稳定', () => {
  const 色 = { 红: 210, 绿: 64, 蓝: 92 };
  for (const 模式 of 偏好.色盲模式列表) {
    assert.deepEqual(偏好.色盲调色(模式, 色), 偏好.色盲调色(模式, 色), `${模式} 不稳定`);
  }
});

test('可访问性_三种色盲模式输出可区分', () => {
  const 色 = { 红: 210, 绿: 64, 蓝: 92 };
  const 红绿 = 偏好.色盲调色('红绿', 色);
  const 蓝黄 = 偏好.色盲调色('蓝黄', 色);
  const 低 = 偏好.色盲调色('低对比度', 色);
  assert.notDeepEqual(红绿, 色);
  assert.notDeepEqual(蓝黄, 色);
  assert.notDeepEqual(低, 色);
  assert.notDeepEqual(红绿, 蓝黄);
});

test('可访问性_无关模式保持颜色不变', () => {
  const 色 = { 红: 12, 绿: 200, 蓝: 99 };
  assert.deepEqual(偏好.色盲调色('无', 色), 色);
});

test('可访问性_减少动效跟随系统', () => {
  const 跟随 = 偏好.归一化可访问性偏好({ 减少动效: '跟随系统' });
  assert.equal(偏好.解析减少动效(跟随, true), true);
  assert.equal(偏好.解析减少动效(跟随, false), false);
});

test('可访问性_减少动效可强制开启与关闭', () => {
  const 强制 = 偏好.归一化可访问性偏好({ 减少动效: '始终减少' });
  const 关闭 = 偏好.归一化可访问性偏好({ 减少动效: '从不减少' });
  assert.equal(偏好.解析减少动效(强制, false), true);
  assert.equal(偏好.解析减少动效(关闭, true), false);
});

test('可访问性_偏好保存读取往返一致', () => {
  const 原 = 偏好.归一化可访问性偏好({
    界面缩放: 1.25,
    色盲模式: '蓝黄',
    减少动效: '始终减少',
    字幕字号: '大',
    字幕背景: '实心',
    震动强度: 0.4,
    触屏按钮大小: 64,
    触屏按钮透明度: 0.7,
    持握: '左手'
  });
  const 存 = 偏好.保存可访问性偏好(原);
  assert.deepEqual(存, 原);
  assert.deepEqual(偏好.读取可访问性偏好(), 原);
});

test('可访问性_偏好可写入与读出存档设置', () => {
  const 原 = 偏好.归一化可访问性偏好({ 字幕字号: '小', 字幕背景: '无', 震动强度: 0 });
  const 存档 = 偏好.可访问性转存档(原);
  assert.equal(存档.字幕?.大小, '小');
  assert.equal(存档.字幕?.背景, '无');
  assert.equal(存档.触屏?.震动强度, 0);
  assert.deepEqual(偏好.可访问性自存档(存档, 原), 原);
});

test('可访问性_震动强度为零时不派发震动', () => {
  assert.equal(震动.计算震动('撞击重', 震动.默认震动设置, 1, 0), null);
  const 调用: unknown[] = [];
  const 执行器 = { playEffect: (...参数: unknown[]) => { 调用.push(参数); return Promise.resolve('ok'); } };
  assert.equal(震动.播放震动(执行器, '撞击重', 震动.默认震动设置, 1, 0), false);
  assert.equal(调用.length, 0);
});

test('可访问性_震动强度降低按比例缩放', () => {
  const 基准 = 震动.计算震动('霰弹枪开火', 震动.默认震动设置);
  const 半 = 震动.计算震动('霰弹枪开火', 震动.默认震动设置, 1, 0.5);
  assert.ok(基准 && 半);
  assert.ok(Math.abs(半.强度 - 基准.强度 / 2) < 1e-9);
});

test('可访问性_左手布局镜像几何正确', () => {
  const 宽 = 800;
  const 高 = 600;
  const 尺寸 = 48;
  const 右手 = 偏好.触屏布局几何(宽, 高, 尺寸, '右手');
  const 左手 = 偏好.触屏布局几何(宽, 高, 尺寸, '左手');
  assert.equal(右手.移动区.x, 偏好.触屏边距);
  assert.equal(右手.动作区.x, 宽 - 尺寸 - 偏好.触屏边距);
  assert.equal(左手.移动区.x, 右手.动作区.x);
  assert.equal(左手.动作区.x, 右手.移动区.x);
  assert.equal(左手.移动区.宽, 尺寸);
});

test('可访问性_手柄映射默认值向后兼容且无冲突', () => {
  assert.equal(映射.默认手柄映射.射击, 7);
  assert.equal(映射.默认手柄映射.瞄准, 6);
  assert.equal(映射.默认手柄映射.上车, 2);
  assert.equal(映射.默认手柄映射.跳跃, 0);
  assert.equal(映射.默认手柄映射.地图, 8);
  assert.equal(Object.keys(映射.默认手柄映射).length, 映射.手柄动作列表.length);
  assert.deepEqual(映射.检测冲突(映射.默认手柄映射), { 冲突按键: [], 动作: [] });
});

test('可访问性_按键提示由绑定与方案派生', () => {
  assert.equal(按键.键位提示[0].动作键, '设置.视角');
  const 当前 = 绑定.取当前绑定() as Record<string, string[]>;
  for (const 项 of 按键.键位提示.slice(1)) {
    assert.deepEqual([...(项.键位 as readonly string[])], 当前[项.动作].map(绑定.按键显示名));
  }
  assert.ok(按键.手柄提示.some(项 => 项.动作键 === '设置.移动'));
  assert.ok(按键.触屏提示.some(项 => 项.动作键 === '设置.快捷栏'));
});

test('可访问性_主题应用可访问性写入根属性与变量', () => {
  const 偏好值 = 偏好.保存可访问性偏好({ 界面缩放: 1.2, 色盲模式: '红绿', 减少动效: '始终减少', 字幕字号: '大', 字幕背景: '实心', 触屏按钮大小: 56, 触屏按钮透明度: 0.8, 持握: '左手' });
  主题.应用可访问性偏好(偏好值);
  assert.equal(属性.get('data-a11y-scale'), '1.2');
  assert.equal(属性.get('data-colorblind'), '红绿');
  assert.equal(属性.get('data-reduce-motion'), 'reduce');
  assert.equal(属性.get('data-subtitle-size'), '大');
  assert.equal(属性.get('data-handedness'), '左手');
  assert.equal(样式.get('--ui-scale'), '1.2');
  assert.equal(样式.get('--touch-button-size'), '56px');
});

test('可访问性_键位设置源码走输入方案且文案键已备好', () => {
  const 源码 = readFileSync(`${项目根}client/ui/键位设置.ts`, 'utf8');
  assert.ok(源码.includes("from '../../shared/domain/输入方案.js'"));
  assert.ok(源码.includes("from './手柄映射.js'"));
  assert.ok(源码.includes('创建键位设置'));
  assert.ok(源码.includes('是否正在捕获绑定'));
  const 静态键 = [...源码.matchAll(/取文本\('([^']+)'\)/g)].map(匹 => 匹[1]);
  for (const 键 of 静态键) assert.ok(文案已备(键), `文案缺少 ${键}`);
  for (const 键 of [
    '设置.键位.页签.键鼠',
    '设置.键位.页签.手柄',
    '设置.键位.页签.触屏',
    '设置.无障碍.色盲.红绿',
    '设置.无障碍.减少动效.始终减少',
    '设置.无障碍.字幕背景.实心',
    '设置.键位.持握.左手'
  ]) assert.ok(文案已备(键), `文案缺少 ${键}`);
});

test('键位与输入设置_原生select清零并走共用下拉原语', () => {
  const 键位源码 = readFileSync(`${项目根}client/ui/键位设置.ts`, 'utf8');
  const 输入源码 = readFileSync(`${项目根}client/ui/输入设置界面.ts`, 'utf8');
  const 反馈源码 = readFileSync(`${项目根}client/ui/意见反馈.ts`, 'utf8');
  const 原语源码 = readFileSync(`${项目根}client/ui/自绘下拉.ts`, 'utf8');
  for (const [名, 源码] of [['键位设置', 键位源码], ['输入设置界面', 输入源码], ['意见反馈', 反馈源码]] as const) {
    assert.equal(/createElement\(\s*['"]select['"]\s*\)/.test(源码), false, `${名} 仍有原生 select 创建点`);
    assert.equal(/createElement\(\s*['"]option['"]\s*\)/.test(源码), false, `${名} 仍有原生 option`);
    assert.equal(/['"`]select['"`]/.test(源码), false, `${名} 仍在造 select 节点`);
    assert.equal(/<select/i.test(源码), false, `${名} 仍在拼 select 标签`);
    assert.equal(/new\s+Option\s*\(/.test(源码), false, `${名} 仍在用 new Option`);
  }
  assert.ok(键位源码.includes("from './自绘下拉.js'"));
  assert.ok(输入源码.includes("from './自绘下拉.js'"));
  assert.ok(反馈源码.includes("import('./控件/控件下拉.vue')"), '意见反馈必须走控件下拉');
  assert.equal(反馈源码.includes('创建自绘下拉'), false, '意见反馈不得再走自绘下拉');
  assert.ok(键位源码.includes('建选择行'));
  assert.ok(原语源码.includes('export function 创建自绘下拉'));
});

test('输入设置_长按阈值与位移阈值有滑杆且写回触屏参数', () => {
  const 源码 = readFileSync(`${项目根}client/ui/输入设置界面.ts`, 'utf8');
  assert.ok(源码.includes("id: 'settings-input-longpress-ms'"), '长按阈值必须有设置滑杆');
  assert.ok(源码.includes("id: 'settings-input-longpress-px'"), '长按位移阈值必须有设置滑杆');
  assert.ok(源码.includes('值: 触屏.长按阈值毫秒') && 源码.includes('值: 触屏.长按位移像素'), '滑杆初值必须取当前触屏参数');
  assert.ok(源码.includes('最小: 输入参数范围.长按阈值毫秒.最小') && 源码.includes('最大: 输入参数范围.长按位移像素.最大'), '滑杆范围必须取输入参数范围');
  assert.ok(源码.includes('变更: (值) => 保存触屏({ 长按阈值毫秒: 值 })'), '长按阈值必须写回触屏参数');
  assert.ok(源码.includes('变更: (值) => 保存触屏({ 长按位移像素: 值 })'), '长按位移必须写回触屏参数');
  assert.ok(源码.includes('显示: (值) => `${Math.round(值)} ms`') && 源码.includes('显示: (值) => `${Math.round(值)} px`'), '滑杆必须显示毫秒与像素单位');
  for (const 键 of ['设置.输入.长按阈值', '设置.输入.长按位移']) assert.ok(文案已备(键), `文案缺少 ${键}`);
});
