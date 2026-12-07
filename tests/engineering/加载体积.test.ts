import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  体积报告常量,
  延迟块名表,
  块分类表,
  资源分类表,
  分类块,
  分类资源,
  解析入口脚本,
  计算首屏闭包,
  静态导入清单,
  检查预算,
  量产物
} from '../../scripts/体积报告.mjs';
import { 离线缓存配置, 取缓存名, 应清理缓存 } from '../../client/ui/离线缓存.js';
import { 贴图案据, 取贴图相对路径 } from '../../shared/domain/材质族.js';

const 读 = (相对: string): string => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');
const 有 = (相对: string): boolean => existsSync(new URL(`../../${相对}`, import.meta.url));

const 页面 = 读('index.html');
const 工作线程 = 读('public/service-worker.js');
const 清单 = JSON.parse(读('public/manifest.webmanifest'));
const 入口源码 = 读('client/入口.ts');

test('加载体积_index引用了字幕与过场样式且核心样式齐全', () => {
  for (const 文件 of ['./client/styles/字幕.css', './client/styles/过场.css', './client/ui/app.css', './client/ui/实机HUD.css', './client/ui/主题令牌.css']) {
    assert.equal(页面.includes(`href="${文件}"`), true, 文件);
    assert.equal(有(文件.replace('./', '')), true, `${文件} 不存在`);
  }
});

test('加载体积_index不再引用任何外链字体', () => {
  assert.equal(页面.includes('fonts.googleapis.com'), false);
  assert.equal(页面.includes('fonts.gstatic.com'), false);
  assert.equal(/rel="stylesheet"\s+href="https?:/.test(页面), false);
});

test('加载体积_自托管字体已落盘并以swap声明', () => {
  assert.equal(页面.includes('href="./client/styles/字体.css"'), true);
  assert.equal(有('client/styles/字体.css'), true);
  const 字体样式 = 读('client/styles/字体.css');
  const 声明 = [...字体样式.matchAll(/@font-face\s*\{[^}]*\}/g)].map((匹) => 匹[0]);
  assert.ok(声明.length >= 6, `@font-face 数量 ${声明.length}`);
  for (const 段 of 声明) {
    assert.equal(段.includes('font-display: swap'), true, 段.slice(0, 60));
    const 路径 = 段.match(/url\('\/(fonts\/[^']+)'\)/);
    assert.ok(路径, 段.slice(0, 60));
    assert.equal(有(`public/${路径![1]}`), true, 路径![1]);
  }
  assert.equal(字体样式.includes('unicode-range:'), true);
  assert.equal(页面.includes('as="font"'), true);
  assert.equal(页面.includes('@font-face'), false);
  assert.equal(页面.includes("url('./fonts/"), false);
});

test('加载体积_中文字体走系统回退栈', () => {
  assert.equal(页面.includes('PingFang SC'), true);
  assert.equal(页面.includes('Microsoft YaHei'), true);
  assert.equal(页面.includes('--字体-中文回退'), true);
});

test('加载体积_manifest字段合法', () => {
  assert.equal(typeof 清单.name, 'string');
  assert.ok(清单.name.length > 0);
  assert.equal(清单.start_url, './');
  assert.equal(清单.scope, './');
  assert.equal(清单.display, 'standalone');
  assert.equal(清单.orientation, 'landscape');
  assert.match(清单.background_color, /^#[0-9a-f]{6}$/i);
  assert.match(清单.theme_color, /^#[0-9a-f]{6}$/i);
  const 尺寸 = 清单.icons.map((项: { sizes: string }) => 项.sizes);
  assert.ok(尺寸.includes('192x192'));
  assert.ok(尺寸.includes('512x512'));
  assert.equal(清单.icons.some((项: { purpose?: string }) => 项.purpose === 'maskable'), true);
  for (const 图标 of 清单.icons) assert.equal(有(`public/${图标.src.replace('./', '')}`), true, 图标.src);
});

test('加载体积_serviceWorker版本号与客户端常量一致', () => {
  assert.equal(工作线程.includes(`const 版本 = '${离线缓存配置.当前版本}'`), true);
  assert.equal(取缓存名(), `${离线缓存配置.缓存前缀}-${离线缓存配置.当前版本}`);
});

test('加载体积_serviceWorker预缓存清单非空且覆盖首屏与字体', () => {
  const 段落 = 工作线程.slice(工作线程.indexOf('const 预缓存清单 = ['), 工作线程.indexOf('];', 工作线程.indexOf('const 预缓存清单 = [')));
  const 条目 = [...段落.matchAll(/'([^']+)'/g)].map((匹) => 匹[1]);
  assert.ok(条目.length >= 12, `预缓存条目 ${条目.length}`);
  assert.ok(条目.includes('./index.html'));
  assert.ok(条目.includes('./manifest.webmanifest'));
  assert.ok(条目.some((项) => 项.startsWith('./fonts/')));
  const 页面字体 = [...页面.matchAll(/url\('\.\/(fonts\/[^']+)'\)/g)].map((匹) => `./${匹[1]}`);
  for (const 字体 of 页面字体) assert.ok(条目.includes(字体), `未预缓存 ${字体}`);
});

test('加载体积_serviceWorker大文件直通且旧版本缓存被清理', () => {
  assert.equal(工作线程.includes("'/download/'"), true);
  const 直通位置 = 工作线程.indexOf('直通前缀.some');
  const 响应位置 = 工作线程.indexOf('事件.respondWith');
  assert.ok(直通位置 > 0 && 直通位置 < 响应位置, '直通判断必须在 respondWith 之前');
  assert.equal(工作线程.includes('caches.delete'), true);
  assert.equal(工作线程.includes('startsWith(`${缓存前缀}-`)'), true);
});

test('加载体积_纯函数_新旧版本缓存清理', () => {
  assert.equal(应清理缓存('gta6-离线-v1-静态'), true);
  assert.equal(应清理缓存('gta6-离线-v2-运行时'), true);
  assert.equal(应清理缓存(取缓存名()), false);
  assert.equal(应清理缓存('别的应用-缓存'), false);
  assert.equal(应清理缓存(''), false);
  assert.equal(应清理缓存(取缓存名('v9'), 'v9'), false);
  assert.equal(应清理缓存('gta6-离线-v9-静态', 'v9'), true);
});

test('加载体积_纯函数_分块分类与资源分类', () => {
  assert.equal(分类块('手机系统-CpywqeJc.js'), 块分类表.延迟);
  assert.equal(分类块('多人角色-CDF9Xtep.js'), 块分类表.延迟);
  assert.equal(分类块('物理引擎-abcdefgh.js'), 块分类表.延迟);
  assert.equal(分类块('index-C32CeSYe.js'), 块分类表.首屏);
  assert.equal(分类块('three-core-qTH-CnNZ.js'), 块分类表.首屏);
  assert.equal(分类资源('fonts/barlow-condensed-700.woff2'), 资源分类表.首屏必需);
  assert.equal(分类资源('models/CarConcept.glb'), 资源分类表.可延迟);
  assert.equal(分类资源('download/GTA6.exe'), 资源分类表.直通);
  assert.ok(延迟块名表.includes('手机系统'));
});

test('加载体积_纯函数_首屏闭包跳过动态导入', () => {
  const 源码表: Record<string, string> = {
    'assets/index-aaaaaaa1.js': 'import{a}from"./静态-bbbbbbb1.js";import(`./动态-ccccccc1.js`);',
    'assets/静态-bbbbbbb1.js': 'import{d}from"./深层-ddddddd1.js";',
    'assets/深层-ddddddd1.js': 'export const d=1;',
    'assets/动态-ccccccc1.js': 'export const c=1;'
  };
  const 闭包 = 计算首屏闭包('assets/index-aaaaaaa1.js', (路径: string) => 源码表[路径] ?? null);
  assert.equal(闭包.has('assets/index-aaaaaaa1.js'), true);
  assert.equal(闭包.has('assets/静态-bbbbbbb1.js'), true);
  assert.equal(闭包.has('assets/深层-ddddddd1.js'), true);
  assert.equal(闭包.has('assets/动态-ccccccc1.js'), false);
  assert.deepEqual(静态导入清单('import("./x-yyyyyyy1.js")'), []);
  assert.equal(解析入口脚本('<script type="module" crossorigin src="/assets/index-aaaaaaa1.js">'), 'assets/index-aaaaaaa1.js');
});

test('加载体积_预算检查能识别越界', () => {
  const 产物 = { 总计: { 首屏脚本gzip: 体积报告常量.首屏预算.脚本gzip字节 + 1, 样式gzip: 0 }, 首屏脚本: [] };
  const 资源 = { 总计: 0, 分组: { [资源分类表.首屏必需]: [] }, 清单: [] };
  const 越界 = 检查预算(产物, 资源);
  assert.equal(越界.some((项: { 项: string }) => 项.项 === '首屏脚本gzip'), true);
  const 合规 = 检查预算({ ...产物, 总计: { 首屏脚本gzip: 1, 样式gzip: 0 } }, 资源);
  assert.deepEqual(合规, []);
});

test('加载体积_入口把手机与多人角色改为动态导入', () => {
  for (const 模块 of ['./gameplay/手机系统.js', './gameplay/多人角色.js', './gameplay/世界客户端.js', './ui/设置与引导.js']) {
    assert.equal(入口源码.includes(`import('${模块}')`), true, `${模块} 未动态导入`);
    assert.equal(new RegExp(`^import\\s*\\{[^}]*\\}\\s*from\\s*'${模块.replaceAll('.', '\\.').replaceAll('/', '\\/')}'`, 'm').test(入口源码), false, `${模块} 仍是静态导入`);
  }
  assert.equal(入口源码.includes('WORLD_START_阶段'), true);
});

test('加载体积_首屏预热贴图与材质族声明一致', () => {
  for (const 族 of ['沥青', '人行道板']) {
    for (const 种类 of ['反照率', '法线']) {
      const 路径 = `public/${取贴图相对路径(族 as keyof typeof 贴图案据, 种类 as '反照率')}`;
      assert.equal(有(路径), true, 路径);
    }
  }
  assert.equal(入口源码.includes('取贴图相对路径'), true);
  assert.equal(入口源码.includes('fetchpriority'), true);
});

test('加载体积_构建产物首屏不含延迟模块且不越界', (上下文) => {
  if (!有('dist/client/index.html')) {
    上下文.diagnostic('未发现 dist/client，跳过构建产物体积断言');
    return;
  }
  const 产物 = 量产物();
  assert.ok(产物.分块.length > 0);
  for (const 块 of 产物.首屏脚本) assert.equal(分类块(块.路径), 块分类表.首屏, `延迟模块进入首屏：${块.路径}`);
  assert.ok(产物.总计.首屏脚本gzip <= 体积报告常量.首屏预算.脚本gzip字节, `首屏 gzip ${产物.总计.首屏脚本gzip}`);
  assert.ok(产物.总计.样式gzip <= 体积报告常量.首屏预算.样式gzip字节);
});

test('加载体积_贴图提供WebP并由服务工作线程协商', () => {
  assert.equal(工作线程.includes('textures'), true);
  assert.equal(工作线程.includes('可替代贴图'), true);
  assert.equal(工作线程.includes('webp'), true);
  assert.equal(工作线程.includes('.webp'), true);
  const 协商位置 = 工作线程.indexOf('支持网页图');
  assert.ok(协商位置 > 0);
  for (const 族 of Object.keys(贴图案据) as Array<keyof typeof 贴图案据>) {
    if (贴图案据[族].尺寸.反照率 === 0) continue;
    const 基 = 取贴图相对路径(族, '反照率');
    assert.equal(有(`public/${基}`), true, 基);
    assert.equal(有(`public/${基.replace(/\.png$/, '.webp')}`), true, `${基} 缺 WebP`);
  }
});
