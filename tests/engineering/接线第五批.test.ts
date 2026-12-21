import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  可访问性存储键,
  字幕字号像素表
} from '../../shared/domain/可访问性偏好.js';
import { 输入方案版本, 归一化方案, 键鼠方案存储键 } from '../../shared/domain/输入方案.js';
import { 初始化可访问性 } from '../../client/ui/主题.js';
import {
  触屏按钮边长,
  触屏透明度,
  计算触屏布局,
  构建触屏入口表,
  读取触屏方案,
  归一化触屏方案,
  取触屏绑定
} from '../../client/world/js/触屏控制.js';
import { 解析字幕外观, 字幕背景属性 } from '../../client/world/js/字幕.js';
import { 字幕背景表 } from '../../client/ui/设置数据.js';
import {
  绑定存储键,
  旧绑定存储键,
  迁移旧绑定,
  保存绑定,
  读取绑定
} from '../../client/input/绑定.js';

const 读 = (相对: string) => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');

const 入口文件 = 读('client/入口.ts');
const 触屏文件 = 读('client/world/js/触屏控制.js');
const 字幕文件 = 读('client/world/js/字幕.js');
const 绑定文件 = 读('client/input/绑定.js');

type 假属性表 = Map<string, string>;

function 建假根() {
  const 属性: 假属性表 = new Map();
  const 样式 = new Map<string, string>();
  return {
    属性,
    样式,
    setAttribute(键: string, 值: string) { 属性.set(键, String(值)); },
    getAttribute(键: string) { return 属性.get(键) ?? null; },
    style: {
      setProperty(键: string, 值: string) { 样式.set(键, String(值)); },
      getPropertyValue(键: string) { return 样式.get(键) ?? ''; }
    }
  };
}

function 建假存储(初始: Record<string, string> = {}) {
  const 表 = new Map<string, string>(Object.entries(初始));
  return {
    表,
    读取(键: string) { return 表.get(键) ?? null; },
    保存(键: string, 值: string) { 表.set(键, 值); }
  };
}

test('可访问性_入口在渲染模块加载前调用初始化可访问性', () => {
  assert.ok(入口文件.includes('初始化可访问性'));
  assert.ok(/import \{[^}]*初始化可访问性[^}]*\} from '\.\/ui\/主题\.js'/.test(入口文件));
  const 调用 = 入口文件.indexOf('\n初始化可访问性();');
  assert.ok(调用 > 0, '入口必须在顶层直接调用初始化可访问性');
  assert.ok(调用 < 入口文件.indexOf('void 启动世界()'), '可访问性必须先于世界启动');
  assert.ok(调用 < 入口文件.indexOf("window.addEventListener('leonida:world-ready'"), '可访问性必须先于渲染叠加层安装');
  const 外观 = 入口文件.indexOf('\n初始化外观();');
  assert.ok(调用 < 外观, '可访问性根属性先于外观初始化落地');
});

test('可访问性_初始化把缩放色盲减少动效字幕与触屏属性写到根节点', () => {
  const 根 = 建假根();
  const 原文档 = (globalThis as { document?: unknown }).document;
  const 原窗口 = (globalThis as { window?: unknown }).window;
  const 原存储 = (globalThis as { localStorage?: unknown }).localStorage;
  const 偏好 = {
    界面缩放: 1.2,
    色盲模式: '红绿',
    减少动效: '始终减少',
    字幕字号: '大',
    字幕背景: '实心',
    震动强度: 0.5,
    触屏按钮大小: 64,
    触屏按钮透明度: 0.7,
    持握: '左手'
  };
  try {
    (globalThis as { document?: unknown }).document = { documentElement: 根 };
    (globalThis as { window?: unknown }).window = {
      matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
      addEventListener() {},
      dispatchEvent() { return true; }
    };
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (键: string) => (键 === 可访问性存储键 ? JSON.stringify(偏好) : null),
      setItem() {}
    };
    初始化可访问性();
    assert.equal(根.属性.get('data-a11y-scale'), '1.2');
    assert.equal(根.属性.get('data-colorblind'), '红绿');
    assert.equal(根.属性.get('data-reduce-motion'), 'reduce');
    assert.equal(根.属性.get('data-subtitle-size'), '大');
    assert.equal(根.属性.get('data-subtitle-background'), '实心');
    assert.equal(根.属性.get('data-handedness'), '左手');
    assert.equal(根.样式.get('--touch-button-size'), '64px');
    assert.equal(根.样式.get('--touch-button-opacity'), '0.7');
    assert.equal(根.样式.get('--subtitle-font-size'), `${字幕字号像素表.大}px`);
  } finally {
    (globalThis as { document?: unknown }).document = 原文档;
    (globalThis as { window?: unknown }).window = 原窗口;
    (globalThis as { localStorage?: unknown }).localStorage = 原存储;
  }
});

test('触屏_按钮尺寸不低于44且随偏好变化', () => {
  assert.equal(触屏按钮边长({ 触屏按钮大小: 10 }), 44);
  assert.ok(触屏按钮边长({ 触屏按钮大小: 48 }) >= 44);
  assert.ok(触屏按钮边长({ 触屏按钮大小: 64 }) > 触屏按钮边长({ 触屏按钮大小: 48 }));
  assert.equal(触屏按钮边长({ 触屏按钮大小: 999 }), 72);
  assert.equal(触屏透明度({ 触屏按钮透明度: 0.1 }), 0.4);
  assert.equal(触屏透明度({ 触屏按钮透明度: 0.7 }), 0.7);
});

test('触屏_左右手镜像后移动区与动作区坐标对称', () => {
  const 宽 = 1280;
  const 高 = 720;
  const 右手 = 计算触屏布局(宽, 高, { 触屏按钮大小: 56, 持握: '右手' });
  const 左手 = 计算触屏布局(宽, 高, { 触屏按钮大小: 56, 持握: '左手' });
  assert.equal(右手.镜像, false);
  assert.equal(左手.镜像, true);
  assert.equal(右手.移动区.x + 左手.移动区.x + 右手.按钮大小, 宽);
  assert.equal(右手.动作区.x + 左手.动作区.x + 右手.按钮大小, 宽);
  assert.equal(右手.移动区.y, 左手.移动区.y);
  assert.equal(右手.动作区.y, 左手.动作区.y);
  assert.equal(右手.按钮大小, 左手.按钮大小);
});

test('触屏_布局随视口大小与偏好尺寸重算', () => {
  const 小 = 计算触屏布局(800, 480, { 触屏按钮大小: 44 });
  const 大 = 计算触屏布局(800, 480, { 触屏按钮大小: 72 });
  assert.equal(小.移动区.宽, 44);
  assert.equal(大.移动区.宽, 72);
  assert.ok(大.移动区.y < 小.移动区.y);
  assert.equal(小.移动区.x + 小.移动区.宽 + 24 <= 800, true);
});

test('触屏_控制消费按钮尺寸与透明度自定义属性', () => {
  assert.ok(触屏文件.includes("'--touch-button-size'"));
  assert.ok(触屏文件.includes("'--touch-button-opacity'"));
  assert.ok(触屏文件.includes('var(${按钮尺寸属性}'));
  assert.ok(触屏文件.includes('var(${按钮透明度属性}'));
  assert.ok(触屏文件.includes('计算触屏布局('));
  assert.ok(触屏文件.includes('近战触控按钮表'));
});

test('触屏_近战四按钮各绑定一个动作且绑定来自输入方案', () => {
  const 表 = 构建触屏入口表();
  const 近战 = 表.filter((项) => 项.近战).map((项) => 项.动作);
  assert.deepEqual([...近战], ['攻击', '格挡', '闪避', '擒拿']);
  for (const 项 of 表) {
    assert.equal(项.绑定.length > 0, true, `${项.动作} 缺少输入方案绑定`);
    assert.ok(项.标签键.startsWith('设置.动作.'), `${项.动作} 标签必须来自输入方案名称键`);
    assert.equal(项.图标.length > 0, true);
  }
  const 自定义 = 归一化触屏方案({ 格挡: ['自定义格挡键'] });
  const 绑定 = 取触屏绑定('格挡', 自定义);
  assert.deepEqual(绑定, ['自定义格挡键']);
  assert.deepEqual(构建触屏入口表(自定义).find((项) => 项.动作 === '格挡')?.绑定, ['自定义格挡键']);
  assert.deepEqual(取触屏绑定('后备箱', 归一化触屏方案(null)), ['储物键']);
});

test('触屏_触屏方案存储读取与旧数据归一', () => {
  const 存储 = 建假存储({ 'leonida.input.touch-scheme': JSON.stringify({ 方案: { 擒拿: ['方位键'], 未知: ['X'] } }) });
  const 方案 = 读取触屏方案(存储) as Record<string, string[]>;
  assert.deepEqual(方案.擒拿, ['方位键']);
  assert.deepEqual(方案.闪避, ['闪避键']);
  assert.equal('未知' in 方案, false);
});

test('字幕_字号与背景属性被读取', () => {
  const 根 = 建假根();
  根.样式.set('--subtitle-font-size', '26px');
  根.属性.set(字幕背景属性, '实心');
  const 外观 = 解析字幕外观(根, { 大小: '小', 背景: '无' });
  assert.equal(外观.字号, '26px');
  assert.equal(外观.背景, '实心');
  assert.equal(外观.背景色, 字幕背景表.实心);
  const 回退 = 解析字幕外观(建假根(), { 大小: '大', 背景: '半透明' });
  assert.equal(回退.背景, '半透明');
  assert.equal(回退.背景色, 字幕背景表.半透明);
  assert.ok(回退.字号.length > 0);
});

test('字幕_可访问性与语言变更后重新应用样式', () => {
  assert.ok(字幕文件.includes("'leonida:accessibility-change'"));
  assert.ok(字幕文件.includes('可访问性存储键'));
  const 语言变更 = 字幕文件.indexOf('语言变更() {');
  assert.ok(语言变更 > 0);
  assert.ok(字幕文件.slice(语言变更, 语言变更 + 120).includes('this.应用样式()'));
  assert.ok(字幕文件.includes('解析字幕外观('));
});

test('绑定_迁移旧格式输出合法方案并忽略未识别键位', () => {
  const 旧 = { 版本: 1, 绑定: { 前进: ['KeyZ'], 跳跃: ['F12', ''], 不存在的动作: ['KeyU'], 攻击: ['Mouse9'] } };
  const 迁移 = 迁移旧绑定(旧) as { 版本: number; 方案: Record<string, string[]> };
  assert.equal(迁移.版本, 输入方案版本, '迁移必须把存档版本推到当前输入方案版本');
  assert.deepEqual(迁移.方案.前进, ['KeyZ']);
  assert.equal('不存在的动作' in 迁移.方案, false);
  const 归一 = 归一化方案(迁移.方案);
  assert.deepEqual(归一.前进, ['KeyZ']);
  assert.ok(归一.跳跃.length > 0);
  assert.doesNotThrow(() => 迁移旧绑定(null));
  assert.doesNotThrow(() => 迁移旧绑定({ 绑定: '不是映射' }));
  assert.deepEqual((迁移旧绑定('坏值') as { 方案: Record<string, string[]> }).方案, (迁移旧绑定(undefined) as { 方案: Record<string, string[]> }).方案);
});

test('绑定_输入方案同一存储键读写往返一致', () => {
  assert.equal(绑定存储键, 键鼠方案存储键);
  assert.equal(绑定存储键, 'leonida.input.scheme');
  const 存储 = 建假存储();
  const 保存后 = 保存绑定({ 前进: ['KeyZ'], 攻击: ['Mouse3'] }, 存储) as Record<string, string[]>;
  assert.deepEqual(保存后.前进, ['KeyZ']);
  assert.equal(存储.读取(绑定存储键) === null, false);
  assert.equal(存储.读取(旧绑定存储键), null);
  const 原文 = JSON.parse(存储.读取(绑定存储键) as string) as { 方案: Record<string, string[]> };
  assert.ok(原文.方案);
  assert.deepEqual(原文.方案.前进, ['KeyZ']);
  const 读回 = 读取绑定(存储) as Record<string, string[]>;
  assert.deepEqual(读回.前进, ['KeyZ']);
  assert.deepEqual(读回.攻击, ['Mouse3']);
  assert.deepEqual(读回, 保存后);
  assert.ok(绑定文件.includes("export const 绑定存储键 = 键鼠方案存储键"));
});

test('绑定_旧存储键在读取时迁移到输入方案且不丢设置', () => {
  const 存储 = 建假存储({ [旧绑定存储键]: JSON.stringify({ 版本: 1, 绑定: { 前进: ['KeyV'] } }) });
  const 读回 = 读取绑定(存储) as Record<string, string[]>;
  assert.deepEqual(读回.前进, ['KeyV']);
  const 新文本 = 存储.读取(绑定存储键);
  assert.ok(新文本, '旧键位必须写入新方案存储');
  assert.deepEqual((JSON.parse(新文本 as string) as { 方案: Record<string, string[]> }).方案.前进, ['KeyV']);
  assert.equal(存储.读取(旧绑定存储键) === null, false);
});
