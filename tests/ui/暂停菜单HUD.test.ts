import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  暂停页签定义, 下一个暂停页签, 游戏存档项定义, 游戏任务项定义, 不可存档原因键, 最近完成任务, 任务完成度百分比
} from '../../shared/domain/暂停菜单结构.js';
import { 文本 as 中文文本 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文文本 } from '../../client/locales/en-US.js';
import { 读界面源 } from '../helpers/界面源.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 源码 = readFileSync(`${项目根}client/ui/暂停菜单.ts`, 'utf8');
const 存档源码 = readFileSync(`${项目根}client/ui/存档界面.ts`, 'utf8');
const 样式 = readFileSync(`${项目根}client/ui/实机HUD.css`, 'utf8');
const 页面 = 读界面源('client/ui/界面/暂停/暂停面板.vue');
const 存档槽 = 读界面源('client/ui/界面/暂停/存档槽.vue');
const 中文对照 = 中文文本 as Record<string, string>;
const 英文对照 = 英文文本 as Record<string, string>;
const 文案已备 = (键: string): boolean =>
  中文对照[键] !== undefined && 中文对照[键].trim().length > 0 && 中文对照[键].trim() !== 键
  && 英文对照[键] !== undefined && 英文对照[键].trim().length > 0 && 英文对照[键].trim() !== 键;

test('暂停六页签_原版顺序地图游戏商店帮助摄影棚设置', () => {
  assert.deepEqual(暂停页签定义.map(项 => 项.编号), ['地图', '游戏', '商店', '帮助', '摄影棚', '设置']);
  assert.deepEqual(暂停页签定义.map(项 => 项.按钮id), ['pause-tab-map', 'pause-tab-game', 'pause-tab-store', 'pause-tab-help', 'pause-tab-photo', 'pause-tab-settings']);
  assert.deepEqual(暂停页签定义.map(项 => 项.页面id), ['pause-page-地图', 'pause-page-游戏', 'pause-page-商店', 'pause-page-帮助', 'pause-page-摄影棚', 'pause-page-设置']);
  assert.deepEqual(暂停页签定义.map(项 => 项.图标id), ['i-map', 'i-flag', 'i-bag', 'i-chat', 'i-camera', 'i-gear']);
  assert.equal(英文对照['暂停.地图'], 'MAP');
  assert.equal(英文对照['暂停.游戏'], 'GAME');
  assert.equal(英文对照['暂停.商店'], 'STORE');
  assert.equal(英文对照['暂停.帮助'], 'HELP');
  assert.equal(英文对照['暂停.摄影棚'], 'PHOTO STUDIO');
  assert.equal(英文对照['暂停.设置'], 'SETTINGS');
  for (const 定义 of 暂停页签定义) {
    assert.ok(文案已备(定义.标题键), `文案缺 ${定义.标题键}`);
    assert.ok(页面.includes(`id="${定义.按钮id}"`), `页面缺少页签按钮：${定义.按钮id}`);
    assert.ok(页面.includes(`id="${定义.页面id}"`), `页面缺少页签容器：${定义.页面id}`);
    assert.ok(页面.includes(`href="#${定义.图标id}"`), `页签突出图标位：${定义.图标id}`);
  }
});

test('暂停六页签_方向循环环绕且坏值回退第一项', () => {
  assert.equal(下一个暂停页签('地图', 1), '游戏');
  assert.equal(下一个暂停页签('游戏', 1), '商店');
  assert.equal(下一个暂停页签('商店', 1), '帮助');
  assert.equal(下一个暂停页签('帮助', 1), '摄影棚');
  assert.equal(下一个暂停页签('摄影棚', 1), '设置');
  assert.equal(下一个暂停页签('设置', 1), '地图');
  assert.equal(下一个暂停页签('地图', -1), '设置');
  assert.equal(下一个暂停页签('未知', 1), '游戏');
  assert.equal(下一个暂停页签('设置', '坏值'), '设置');
});

test('游戏分区_恰好三项存档入口且没有回退成平铺菜单', () => {
  assert.deepEqual(游戏存档项定义.map(项 => 项.编号), ['保存游戏', '加载游戏', '新游戏']);
  assert.deepEqual(游戏任务项定义.map(项 => 项.编号), ['重试检查点', '重启任务', '放弃任务']);
  const 游戏页 = 页面.slice(页面.indexOf('id="pause-page-游戏"'), 页面.indexOf('id="pause-page-商店"')) + 存档槽;
  assert.equal((游戏页.match(/data-存档项="/g) ?? []).length, 3, 'Game 分区必须只有 3 项');
  assert.equal((游戏页.match(/data-任务项="/g) ?? []).length, 3, '任务中必须有三条去路');
  for (const id of ['pause-save-slots', 'pause-save-gate', 'pause-mission-block', 'pause-mission-title', 'pause-resume', 'pause-logout', 'pause-exit']) {
    assert.ok(游戏页.includes(`id="${id}"`), `游戏页缺少 ${id}`);
  }
  assert.equal(源码.includes('主菜单项定义'), false, '旧平铺主菜单定义必须删除');
  assert.equal(源码.includes('迁移页签'), false, '旧菜单迁移补丁必须删除');
  assert.equal(源码.includes('渲染主菜单'), false, '旧平铺渲染必须删除');
  assert.equal(源码.includes('工具页'), false, '旧隐藏工具页概念必须删除');
  assert.equal(页面.includes('pause-main-menu'), false, '页面不得残留平铺主菜单');
  assert.equal(样式.includes('#pause-panel .pause-main-menu'), false, '旧平铺菜单样式必须删除');
});

test('存档闸门_通缉任务中战斗中移动中按优先级提示', () => {
  assert.equal(不可存档原因键({ 通缉等级: 0, 追捕中: false, 任务进行中: false, 战斗中: false, 移动中: false, 作弊: false }), null);
  assert.equal(不可存档原因键({ 通缉等级: 1 }), '存档.不可存.通缉');
  assert.equal(不可存档原因键({ 任务进行中: true }), '存档.不可存.任务中');
  assert.equal(不可存档原因键({ 战斗中: true }), '存档.不可存.战斗中');
  assert.equal(不可存档原因键({ 移动中: true }), '存档.不可存.移动中');
  assert.ok(源码.includes('不可存档原因键'), '暂停菜单必须走统一闸门');
  assert.ok(源码.includes('pause-save-gate'), '游戏页要有不可存档提示行');
  assert.ok(存档源码.includes('取闸门原因'), '存档界面要从暂停菜单取闸门原因');
  assert.ok(存档源码.includes('取文本(禁止键)'), '闸门生效时按钮要带原因提示');
});

test('槽位命名_最近完成任务加完成度且空槽与未读取各有提示', () => {
  const 任务 = [
    { id: 'a', 名称: '开场', 章节: 1, 章内顺序: 1 },
    { id: 'b', 名称: '晴空', 章节: 2, 章内顺序: 2 },
    { id: 'c', 名称: '回家', 章节: 2, 章内顺序: 1 }
  ];
  assert.deepEqual(最近完成任务(任务, { a: 2, b: 2, c: 2 }), { id: 'b', 名称: '晴空', 章节: 2 });
  assert.equal(任务完成度百分比(任务, { a: 2, b: 2, c: 2 }), 100);
  assert.ok(存档源码.includes('槽位命名文本'), '存档界面必须用统一命名文本');
  assert.ok(存档源码.includes("取文本('存档.槽位命名')"));
  assert.ok(存档源码.includes("取文本('存档.空位')"), '空槽要有明确提示');
  assert.ok(存档源码.includes("取文本('存档.槽位待读取')"), '未读取槽位要有明确提示');
  const 命名函数 = 存档源码.slice(存档源码.indexOf('export function 槽位命名文本'), 存档源码.indexOf('export function 槽位摘要文本'));
  assert.ok(命名函数.length > 40, '槽位命名函数必须存在');
  assert.equal(命名函数.includes('Date'), false, '槽位命名不得用时间戳');
  assert.equal(命名函数.includes('槽位名}'), false);
  for (const 键 of ['存档.槽位命名', '存档.槽位命名无任务', '存档.空位', '存档.空位提示', '存档.槽位待读取', '存档.槽位待读取提示', '存档.命名规则', '存档.可存档', '存档.全部空位']) {
    assert.ok(文案已备(键), `文案缺 ${键}`);
  }
});

test('存档槽位_只读探测重建命名而不是占位序号', () => {
  assert.ok(存档源码.includes("'leonida:world-event'"), '槽位名必须从服务端只读回执重建');
  assert.ok(存档源码.includes('save:loaded'));
  assert.ok(存档源码.includes('权威'));
  assert.ok(存档源码.includes('空槽位'));
  assert.ok(存档源码.includes('探测槽位'), '打开游戏页要探测一次槽位');
  assert.equal(存档源码.includes('localStorage'), false, '存档界面不得碰 localStorage');
  assert.equal(存档源码.includes('sessionStorage'), false, '存档界面不得碰 sessionStorage');
});

test('暂停菜单_键盘手柄与语言切换接线齐全', () => {
  assert.ok(源码.includes("'[role=\"tab\"][data-暂停标签]'"));
  assert.ok(源码.includes("event.code === 'Tab'"));
  assert.ok(源码.includes("'Home'"));
  assert.ok(源码.includes("'End'"));
  assert.ok(源码.includes('leonida:pause-shown'));
  assert.ok(源码.includes('leonida:pause-nav'));
  assert.ok(源码.includes('leonida:pause-confirm'));
  assert.ok(源码.includes('创建点击节流(300)'));
  assert.ok(源码.includes('leonida:map-request'));
  assert.ok(源码.includes('leonida:settings'));
  assert.ok(源码.includes('订阅语言变更'), '换语言必须重画当前页');
  assert.ok(页面.includes('id="pause-friends"'), '好友与任务面板入口保留');
  assert.ok(源码.includes("绑定('pause-restart'"), '重启世界入口保留');
  assert.ok(源码.includes('解绑系统按钮'), '停止时必须解绑系统按钮');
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
  assert.ok(设置源码.includes("雷达视角编号 = 'settings-radar-view'"), '雷达视角控件必须保留稳定 id settings-radar-view');
  assert.ok(设置源码.includes("for (const 视角 of ['3D', '2D', '罗盘'] as const)"));
  assert.ok(设置源码.includes('保存雷达视角(选择.值 as 雷达视角)'));
  assert.ok(设置源码.includes('派发显示设置()'));
  assert.ok(文案已备('设置.雷达视角'), '文案缺 设置.雷达视角');
});
