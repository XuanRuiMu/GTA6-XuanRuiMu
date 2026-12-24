import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const 读 = (名: string) => readFileSync(new URL(`../../client/world/js/${名}`, import.meta.url), 'utf8').split(String.fromCharCode(13)).join('');

test('降频接线_街道家具每帧更新移出物理步循环', () => {
  const 源 = 读('主入口.js');
  const 出现 = 源.match(/街道家具系统\.每帧\(/g) ?? [];
  assert.equal(出现.length, 1, `街道家具每帧更新只允许一处，实测 ${出现.length}`);
  const 调用位 = 源.indexOf('街道家具系统.每帧(');
  const 插值位 = 源.indexOf('应用渲染插值(帧.alpha)');
  const 步循环头 = 源.indexOf('for (let 步 = 0; 步 < 帧.步数; 步 += 1)');
  const 步循环尾 = 源.indexOf('水下生态.更新(dt, cameraSystem.camera)');
  assert.ok(插值位 > 0 && 调用位 > 插值位, '街道家具必须在物理步循环之后、每帧只更新一次');
  assert.ok(步循环头 > 0 && 步循环尾 > 步循环头 && 调用位 > 步循环尾, '街道家具必须移出物理步循环');
});

test('降频接线_小地图重绘走节拍闸', () => {
  const 源 = 读('世界地图.js');
  assert.match(源, /小图节拍 = 建节拍闸\(刷新间隔毫秒\.小地图\)/);
  const 重绘 = 源.slice(源.indexOf('renderMinimap() {'));
  assert.match(重绘.slice(0, 400), /小图节拍\.就绪\(\)/, 'renderMinimap 必须先过节拍闸');
  assert.ok(
    重绘.slice(0, 400).indexOf('offsetParent') < 重绘.slice(0, 400).indexOf('可见兴趣点'),
    '隐藏状态必须早退于兴趣点收集'
  );
});

test('降频接线_天气与云层按节拍闸降频', () => {
  const 源 = 读('天气.js');
  assert.match(源, /天气节拍 = 建节拍闸\(刷新间隔毫秒\.天气\)/);
  assert.match(源, /if \(!this\.天气节拍\.就绪\(\)\) return;/);
  assert.match(源, /推进天气\(步长\)/, '降频后仍必须以累计步长推进，避免天气变慢');
});

test('降频接线_立面近景分块刷新不逐帧', () => {
  const 源 = 读('立面近景.js');
  assert.match(源, /分块节拍 = 建节拍闸\(刷新间隔毫秒\.立面近景\)/);
  const 每帧 = 源.slice(源.indexOf('function 每帧(相机位置)'));
  assert.ok(每帧.indexOf('在建') < 每帧.indexOf('分块节拍.就绪'), '在建推进必须每帧继续，不受分块节拍影响');
});

test('拆帧接线_阴影代理不参与主相机矩阵更新', () => {
  const 源 = 读('场景剔除.js');
  assert.match(源, /mesh\.matrixWorldAutoUpdate = false/);
  assert.match(源, /mesh\.matrixAutoUpdate = false/);
  assert.match(源, /mesh\.updateMatrixWorld\(true\)/, '冻结前必须先把矩阵算好一次');
  assert.match(源, /mesh\.layers\.set\(阴影代理层\)/);
});

test('拆帧接线_实例块重整在压力下错开帧', () => {
  const 源 = 读('场景剔除.js');
  assert.match(源, /错开重整 = 压力 >= 1 && state\.帧序号 % 2 === 1/);
  assert.match(源, /更新实例裁剪\(x, z, !错开重整\)/);
  assert.match(源, /if \(待办 && 允许重整\)/, '错开帧必须保留待办记录给下一帧');
});

test('拆帧接线_jump 全量重排按帧上限摊开', () => {
  const 交通 = 读('交通.js');
  const 行人 = 读('行人系统.js');
  assert.match(交通, /let budget = jump \? 跳变重排上限\.车辆 :/);
  assert.ok(!/jump \? vehicles\.length :/.test(交通), 'jump 不得再一帧重排全部车辆');
  assert.match(行人, /let pedBudget = jump \? 跳变重排上限\.行人 :/);
  assert.ok(!/jump \? NUM_PEDS :/.test(行人), 'jump 不得再一帧重排全部行人');
});
