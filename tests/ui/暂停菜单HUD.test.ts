import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 暂停页签定义, 下一个暂停页签, 主菜单页签归属 } from '../../shared/domain/暂停菜单结构.js';
import { 文本 as 中文文本 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文文本 } from '../../client/locales/en-US.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 源码 = readFileSync(`${项目根}client/ui/暂停菜单.ts`, 'utf8');
const 样式 = readFileSync(`${项目根}client/ui/实机HUD.css`, 'utf8');
const 页面 = readFileSync(`${项目根}index.html`, 'utf8');
const 中文对照 = 中文文本 as Record<string, string>;
const 英文对照 = 英文文本 as Record<string, string>;
const 文案已备 = (键: string): boolean =>
  中文对照[键] !== undefined && 中文对照[键].trim().length > 0 && 中文对照[键].trim() !== 键
  && 英文对照[键] !== undefined && 英文对照[键].trim().length > 0 && 英文对照[键].trim() !== 键;

test('暂停四页签_主角地图简报进度顺序与复用容器', () => {
  assert.deepEqual(暂停页签定义.map(项 => 项.编号), ['主角', '地图', '简报', '进度']);
  assert.deepEqual(暂停页签定义.map(项 => 项.按钮id), ['pause-profile', 'pause-map', 'pause-brief', 'pause-progress']);
  assert.deepEqual(暂停页签定义.map(项 => 项.页面id), ['pause-page-主角', 'pause-page-地图', 'pause-page-简报', 'pause-page-进度']);
  assert.deepEqual(暂停页签定义.map(项 => 项.标题键), ['暂停.主角', '暂停.地图', '暂停.简报', '暂停.进度']);
  for (const 键 of ['暂停.主角', '暂停.地图', '暂停.简报', '暂停.进度', '设置.雷达视角', '雷达.视角.3D', '雷达.视角.2D', '雷达.视角.罗盘', '雷达.呼出', '车辆.未知']) {
    assert.ok(文案已备(键), `文案缺 ${键}`);
  }
  assert.equal(中文对照['暂停.主角'], '杰森与露西亚');
  assert.equal(英文对照['暂停.主角'], 'JASON & LUCIA');
  assert.equal(英文对照['暂停.地图'], 'MAP');
  assert.equal(英文对照['暂停.简报'], 'BRIEF');
  assert.equal(英文对照['暂停.进度'], 'PROGRESS');
  for (const 定义 of 暂停页签定义) {
    assert.ok(页面.includes(`id="${定义.按钮id}"`), `页面缺少页签按钮：${定义.按钮id}`);
    assert.ok(页面.includes(`id="${定义.页面id}"`), `页面缺少页签容器：${定义.页面id}`);
  }
});

test('暂停四页签_方向循环与主菜单归属', () => {
  assert.equal(下一个暂停页签('地图', 1), '简报');
  assert.equal(下一个暂停页签('简报', 1), '进度');
  assert.equal(下一个暂停页签('进度', 1), '主角');
  assert.equal(下一个暂停页签('主角', 1), '地图');
  assert.equal(下一个暂停页签('主角', -1), '进度');
  assert.equal(下一个暂停页签('未知', 1), '地图');
  assert.equal(下一个暂停页签('简报', '坏值'), '简报');
  assert.equal(主菜单页签归属['地图'], '地图');
  assert.equal(主菜单页签归属['重试检查点'], '简报');
  assert.equal(主菜单页签归属['重启任务'], '简报');
  for (const 项 of ['游戏', '商店', '帮助', '摄影棚', '设置', '退出']) {
    assert.equal(主菜单页签归属[项], '进度', `${项} 应挂在进度页`);
  }
  assert.equal(主菜单页签归属['联机'], undefined, '联机不得再有归属');
});

test('暂停四页签_运行时迁移旧平铺项且不丢功能', () => {
  assert.ok(源码.includes('private 迁移页签(): void {'));
  assert.ok(源码.includes('this.迁移页签();'));
  assert.ok(源码.includes("按钮.dataset.暂停标签 = 定义.编号"));
  assert.ok(源码.includes("document.getElementById('pause-main-menu')?.remove()"), '平铺主列表必须消失');
  assert.ok(源码.includes("页面表.get('主角')"), '主角页承接角色卡');
  assert.ok(源码.includes("页面表.get('简报')"), '简报页承接重试与重启');
  assert.ok(源码.includes("页面表.get('进度')"), '进度页承接统计与系统项');
  assert.ok(源码.includes("if (this.当前标签 === '主角' && this.工具页 === null) this.渲染主角页();"));
  assert.ok(源码.includes("if (编号 === '进度') this.渲染统计();"));
  assert.ok(源码.includes('private 渲染目的地(): void {'), '地图页可直接设目的地');
  assert.ok(源码.includes("new CustomEvent('leonida:waypoint'"));
  assert.ok(源码.includes("this.当前标签 === '地图' && this.工具页 === null"));
  assert.ok(样式.includes('#pause-panel .pause-destination {'));
  assert.ok(源码.includes("case '工具'"), '游戏工具页仍可达');
});

test('暂停菜单_联机入口与页面不再出现在暂停菜单', () => {
  assert.equal(源码.includes("'联机'"), false, '暂停菜单不得再出现联机');
  assert.equal(源码.includes('pause-page-联机') && !源码.includes("document.getElementById('pause-page-联机')?.remove()"), false);
  assert.ok(源码.includes("document.getElementById('pause-menu-online')?.remove()"), '运行时要移除联机按钮');
  assert.ok(源码.includes("document.getElementById('pause-page-联机')?.remove()"), '运行时要移除联机页面');
  assert.ok(源码.includes("document.getElementById('pause-friends')"), '好友与任务面板入口保留');
  assert.equal(源码.includes('渲染联机'), false);
});

test('暂停四页签_运行时只用新结构且旧兼容导出已删除', () => {
  assert.equal(源码.includes('暂停标签定义'), false, '旧四页签导出必须删除');
  assert.equal(源码.includes('export function 下一个暂停标签('), false, '旧循环函数必须删除');
  assert.ok(源码.includes("import { 暂停页签定义, 下一个暂停页签, 主菜单页签归属"), '运行时接新结构');
  assert.ok(源码.includes('this.选择标签(下一个暂停页签(this.当前标签, 偏移), true)'));
});

test('设置_雷达视角三档默认3D_写入持久化并派发', async () => {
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
  const 模 = await import('../../client/ui/游戏HUD.js');
  assert.equal(模.归一化雷达视角(undefined), '3D');
  assert.equal(模.归一化雷达视角('坏值'), '3D');
  assert.equal(模.归一化雷达视角('3d'), '3D');
  assert.equal(模.归一化雷达视角('2D'), '2D');
  assert.equal(模.归一化雷达视角('罗盘'), '罗盘');
  assert.equal(模.读取雷达视角(), '3D');
  模.保存雷达视角('罗盘');
  assert.equal(存储.get('leonida.radarView'), '罗盘');
  assert.equal(模.读取雷达视角(), '罗盘');
  模.保存雷达视角('2D');
  assert.equal(模.读取雷达视角(), '2D');
  const 设置源码 = readFileSync(`${项目根}client/ui/设置与引导.ts`, 'utf8');
  assert.ok(设置源码.includes("this.创建雷达视角行()"));
  assert.ok(设置源码.includes("选择.id = 'settings-radar-view'"));
  assert.ok(设置源码.includes("for (const 视角 of ['3D', '2D', '罗盘'] as const)"));
  assert.ok(设置源码.includes('保存雷达视角(选择.value as 雷达视角)'));
  assert.ok(设置源码.includes('派发显示设置()'));
  assert.ok(文案已备('设置.雷达视角'), '文案缺 设置.雷达视角');
});
