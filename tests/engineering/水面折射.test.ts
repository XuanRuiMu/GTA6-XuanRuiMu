import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { 创建场景颜色快照 } from '../../client/world/js/水面.js';
import { 创建动态水面材质 } from '../../client/world/js/TSL材质.js';
import { 水面画质表 } from '../../shared/domain/水面.js';

const 读 = (路径: URL) => readFileSync(路径, 'utf8');
const 主入口源码 = 读(new URL('../../client/world/js/主入口.js', import.meta.url));
const 材质源码 = 读(new URL('../../client/world/js/TSL材质.js', import.meta.url));
const 水面源码 = 读(new URL('../../client/world/js/水面.js', import.meta.url));

const 岸线西 = [[-7300, -2000], [-4000, -2080], [0, -1900], [4000, -1780], [7200, -1680]];
const 岸线东 = [[-7300, 1320], [-4000, 1410], [0, 1510], [4000, 1580], [7200, 1660]];

const 造源纹理 = (宽 = 8, 高 = 8) => {
  const 数据 = new Uint8Array(宽 * 高 * 4);
  const 纹理 = new THREE.DataTexture(数据, 宽, 高);
  return 纹理;
};

const 造假渲染器 = () => {
  const 拷贝: Array<[THREE.Texture, THREE.Texture]> = [];
  return {
    拷贝,
    copyTextureToTexture(源: THREE.Texture, 目标: THREE.Texture) {
      拷贝.push([源, 目标]);
    }
  };
};

test('水面折射_采样源不再是场景写入的同一张纹理', () => {
  assert.match(主入口源码, /const 场景原始颜色 = scenePass\.getTextureNode\('output'\);/, '场景直出颜色必须保留给 SSR 与后处理独立使用');
  assert.match(主入口源码, /const 场景快照 = 创建场景颜色快照\(\{ 渲染器: renderer, 源纹理: scenePass\.renderTarget\.texture \}\);/, '快照必须从场景渲染目标拷贝');
  assert.match(主入口源码, /const scenePassColor = 场景快照\.采样节点\(\);/, '水面拿到的必须只是快照采样节点');
  assert.match(主入口源码, /const 反射快照 = 创建场景颜色快照\(\{ 渲染器: renderer, 源纹理: ssrPass\.getTextureNode\(\)\.value \}\);/, '水面反射必须从 SSR 渲染目标拷到独立纹理');
  assert.match(主入口源码, /cityGrid\.水面系统\.设置后处理\(\{ 场景颜色: scenePassColor, 反射: 反射快照\.全屏节点\(\) \}\);/, '水面只允许接场景快照与反射快照');
  assert.match(主入口源码, /安全调用\('水面反射快照', \(\) => 反射快照\.提交\(\)\);/, '反射快照必须每帧提交');
  assert.match(主入口源码, /const ssrPass = ssr\(场景原始颜色, scenePassDepth, scenePassNormal, \{/, 'SSR 直接读场景直出颜色且发生在场景 pass 之外');
  assert.doesNotMatch(主入口源码, /设置后处理\(\{ 场景颜色: 场景原始颜色/, '水面不得直接采样场景渲染目标');
  assert.doesNotMatch(主入口源码, /设置后处理\(\{[^}]*反射: (reflections|ssrPass)/, '水面不得直接采样 SSR 节点或它的遮罩合成节点');
  assert.doesNotMatch(主入口源码, /设置后处理\(\{[^}]*反射: (reflectionMask|scenePassMetalRough)/, '水面反射不得引用场景 pass 的 MRT 纹理');
  const 快照 = 创建场景颜色快照({ 渲染器: 造假渲染器(), 源纹理: 造源纹理() });
  const 节点 = 快照.采样节点();
  assert.equal(typeof 节点.sample, 'function', '水面材质按 sample 接口取色');
  const 全屏 = 快照.全屏节点();
  assert.ok(全屏 && 全屏.rgb, '水面反射要能用全屏节点按屏幕坐标取色');
});

test('水面折射_拷贝缓冲与场景渲染目标互不相同且尺寸跟随源', () => {
  const 源 = 造源纹理(16, 9);
  const 渲染器 = 造假渲染器();
  const 快照 = 创建场景颜色快照({ 渲染器, 源纹理: 源 });
  assert.equal(快照.缓冲.length, 2, '折射取色必须双缓冲');
  for (const 目标 of 快照.缓冲) {
    assert.notEqual(目标.texture, 源, '拷贝目标不得与场景颜色同为一纹理');
    assert.equal(目标.texture.type, 源.type, '拷贝双方格式必须一致，否则 WebGPU 拷贝非法');
    assert.equal(目标.depthBuffer, false, '取色缓冲不需要深度附件');
  }
  assert.notEqual(快照.缓冲[0].texture, 快照.缓冲[1].texture, '两个缓冲区必须是独立纹理');
  assert.equal(快照.提交(), true);
  assert.equal(快照.缓冲[1].width, 16, '缓冲区宽度必须跟随场景颜色');
  assert.equal(快照.缓冲[1].height, 9, '缓冲区高度必须跟随场景颜色');
  const [源参, 目标参] = 渲染器.拷贝[0];
  assert.equal(源参, 源);
  assert.equal(目标参, 快照.缓冲[1].texture, '只允许拷贝进当前写缓冲');
});

test('水面折射_双缓冲按帧序奇偶轮换读写', () => {
  const 渲染器 = 造假渲染器();
  const 快照 = 创建场景颜色快照({ 渲染器, 源纹理: 造源纹理() });
  assert.equal(快照.当前读取序号(), 0);
  assert.equal(快照.当前写入序号(), 1);
  assert.equal(快照.提交(), true);
  assert.equal(快照.当前读取序号(), 1);
  assert.equal(快照.当前写入序号(), 0);
  assert.equal(快照.提交(), true);
  assert.equal(快照.当前读取序号(), 0);
  assert.equal(快照.当前写入序号(), 1);
  assert.deepEqual(
    渲染器.拷贝.map(([, 目标]) => 目标),
    [快照.缓冲[1].texture, 快照.缓冲[0].texture],
    '每帧只写本帧不被采样的那一侧'
  );
  assert.equal(快照.统计().提交次数, 2);
  assert.equal(快照.统计().失败次数, 0);
});

test('水面折射_无采样源或拷贝失败时静默回退不抛错', () => {
  const 快照 = 创建场景颜色快照({ 渲染器: 造假渲染器() });
  assert.equal(快照.提交(), false, '没有源纹理时提交必须安全返回');
  assert.equal(快照.统计().提交次数, 0);
  const 空源 = new THREE.Texture();
  空源.image = { width: 0, height: 0 };
  const 空快照 = 创建场景颜色快照({ 渲染器: 造假渲染器(), 源纹理: 空源 });
  assert.equal(空快照.提交(), false, '源纹理尺寸无效时不得尝试拷贝');
  const 抛错渲染器 = { copyTextureToTexture() { throw new Error('设备丢失'); } };
  const 抛错快照 = 创建场景颜色快照({ 渲染器: 抛错渲染器, 源纹理: 造源纹理() });
  assert.equal(抛错快照.提交(), false, '拷贝异常不得冒泡到渲染循环');
  assert.equal(抛错快照.统计().失败次数, 1);
  assert.throws(() => 创建场景颜色快照({}), /渲染器/, '缺少渲染器属于接线错误必须显式抛出');
  assert.match(主入口源码, /安全调用\('场景颜色快照', \(\) => 场景快照\.提交\(\)\);/, '快照提交必须被帧级异常隔离包住');
});

test('水面折射_缺少折射源时仍保留菲涅尔与反射项', () => {
  assert.equal(水面画质表.high.折射, true);
  const 材质 = 创建动态水面材质({ 画质档: 'high', 岸线西, 岸线东, 场景颜色节点: null, 反射节点: null });
  assert.ok(材质.emissiveNode, '没有折射源也必须产出水色自发光');
  assert.ok(材质.metalnessNode, '菲涅尔驱动金属度必须存在');
  assert.ok(材质.colorNode, '水体颜色必须存在');
  assert.match(材质源码, /水面常量\.菲涅尔反射率/);
  assert.match(材质源码, /const 入射余弦 = clamp\(dot\(水面法线, 视线\), 0\.0, 1\.0\);/);
  assert.match(材质源码, /预设\.折射 && 选项\.场景颜色节点/, '折射仍由画质档与取色源双条件决定');
});

test('水面折射_拷贝排在水面绘制之后并把结果交给下一帧采样', () => {
  const 帧函数起点 = 主入口源码.indexOf('const 渲染一帧 = () => {');
  const 帧函数终点 = 主入口源码.indexOf('const 任务演出系统 = new 任务演出');
  assert.ok(帧函数起点 > 0 && 帧函数终点 > 帧函数起点, '必须能定位帧渲染函数');
  const 帧函数 = 主入口源码.slice(帧函数起点, 帧函数终点);
  const 渲染序 = 帧函数.indexOf('renderPipeline.render();');
  const 拷贝序 = 帧函数.indexOf('场景快照.提交()');
  assert.ok(渲染序 > 0 && 拷贝序 > 渲染序, '拷贝必须在整帧渲染完成后发出，避免同域读写');
  const 循环 = 主入口源码.slice(主入口源码.indexOf('renderer.setAnimationLoop'));
  assert.ok(循环.indexOf('cityGrid.水面系统.更新(dt);') > 0, '水面每帧推进必须在循环内');
  const 快照 = 创建场景颜色快照({ 渲染器: 造假渲染器(), 源纹理: 造源纹理() });
  快照.提交();
  assert.equal(快照.当前读取序号(), 1, '本帧写完的那一侧就是下一帧的采样源');
  assert.match(水面源码, /读取序号 = 写入序号;/, '写完立即切换读取侧');
  assert.match(水面源码, /写入序号 = 1 - 写入序号;/, '写侧必须与读侧交替');
});
