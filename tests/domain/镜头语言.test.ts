import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  镜头类型表, 镜头参数表, 镜头参数合法性, 切换时长, 切换遮罩, 缓动,
  正反打机位, 轴侧, 视线匹配, 追车机位参数, 选择追车机位,
  采样机位, 采样序列, 生成避让备选, 选择可用机位, 种子随机, 过场参数, 避让参数,
  相机二阶差分, 相机晃动均方根, 步行平稳判据, 步行平稳阈值
} from '../../shared/domain/镜头语言.js';
import type { 机位 } from '../../shared/domain/镜头语言.js';
import { 过场镜头, 取过场轨迹 } from '../../client/world/js/过场镜头.js';

function 造相机(x = 0, y = 2, z = 0) {
  const 位置 = {
    x, y, z,
    set(甲: number, 乙: number, 丙: number) { this.x = 甲; this.y = 乙; this.z = 丙; },
    copy(源: { x: number; y: number; z: number }) { this.x = 源.x; this.y = 源.y; this.z = 源.z; }
  };
  return {
    position: 位置,
    fov: 56,
    quaternion: { clone: () => ({}), copy: () => {} },
    lookAt: () => {},
    updateProjectionMatrix: () => {}
  };
}

function 造相机系统() {
  const 相机 = 造相机();
  return {
    camera: 相机,
    activePresetId: 'chase',
    currentPos: { x: 0, y: 0, z: 0, copy(源: { x: number; y: number; z: number }) { this.x = 源.x; this.y = 源.y; this.z = 源.z; } },
    setCameraPreset: () => {},
    遮挡比例: () => 0,
    controllerManager: { getActiveEntity: () => ({ position: { x: 0, y: 0, z: 0 }, heading: 0, speed: 0 }) }
  };
}

test('镜头参数_每种类型都在焦距距离时长边界内', () => {
  assert.equal(镜头类型表.length, 10);
  for (const 类型 of 镜头类型表) {
    assert.deepEqual(镜头参数合法性(类型), [], 类型);
    const 参数 = 镜头参数表[类型];
    assert.ok(参数.焦距 >= 参数.焦距范围[0] && 参数.焦距 <= 参数.焦距范围[1], 类型);
    assert.ok(参数.距离 >= 参数.距离范围[0] && 参数.距离 <= 参数.距离范围[1], 类型);
    assert.ok(参数.时长 >= 参数.时长范围[0] && 参数.时长 <= 参数.时长范围[1], 类型);
    assert.ok(参数.晃动 >= 0 && 参数.晃动 <= 参数.晃动上限, 类型);
  }
});

test('切换规则_硬切零时长与淡入淡出白闪黑场时长', () => {
  assert.equal(切换时长('硬切'), 0);
  assert.ok(切换时长('淡入淡出') > 0 && 切换时长('淡入淡出') < 1);
  assert.ok(切换时长('白闪') > 0 && 切换时长('白闪') <= 切换时长('淡入淡出'));
  assert.ok(切换时长('黑场') > 切换时长('白闪'));
  assert.equal(切换遮罩('硬切', 0.5), 0);
  assert.ok(切换遮罩('淡入淡出', 0.5) > 0);
  assert.equal(切换遮罩('淡入淡出', 0), 0);
  assert.equal(切换遮罩('淡入淡出', 1), 0);
});

test('缓动曲线_端点归零归一且单调递增', () => {
  for (const 名 of ['线性', '缓入', '缓出', '缓入缓出'] as const) {
    assert.equal(缓动(名, 0), 0, 名);
    assert.equal(缓动(名, 1), 1, 名);
    let 上 = -1;
    for (let 步 = 0; 步 <= 20; 步 += 1) {
      const 值 = 缓动(名, 步 / 20);
      assert.ok(值 >= 上, 名);
      上 = 值;
    }
  }
});

test('轴线规则_正反打同侧且视线匹配', () => {
  const 甲 = { x: 0, y: 0, z: 0 };
  const 乙 = { x: 4, y: 0, z: 1 };
  const 双人 = 正反打机位(甲, 乙);
  assert.equal(双人.同侧, true);
  assert.equal(轴侧(双人.甲机位.位置, 甲, 双人.轴向), 轴侧(双人.乙机位.位置, 甲, 双人.轴向));
  assert.ok(视线匹配(双人.甲机位, 甲, 乙));
  assert.ok(视线匹配(双人.乙机位, 乙, 甲));
});

test('轴线规则_越轴机位被判为异侧', () => {
  const 甲 = { x: 0, y: 0, z: 0 };
  const 乙 = { x: 4, y: 0, z: 0 };
  const 双人 = 正反打机位(甲, 乙);
  const 越轴点 = { x: 0, y: 1.6, z: -2 };
  assert.notEqual(轴侧(越轴点, 甲, 双人.轴向), 轴侧(双人.甲机位.位置, 甲, 双人.轴向));
});

test('追车镜头_航拍高度随速度单调且不超上限', () => {
  const 参数 = 追车机位参数('航拍', 0);
  const 慢 = 追车机位参数('航拍', 10);
  const 快 = 追车机位参数('航拍', 30);
  assert.ok(慢.高度 > 参数.高度);
  assert.ok(快.高度 >= 慢.高度);
  assert.ok(快.高度 <= 46);
  const 车载 = 追车机位参数('车载', 5);
  const 车载快 = 追车机位参数('车载', 35);
  assert.ok(车载快.高度 - 车载.高度 < 1);
});

test('追车镜头_速度与载具决定机位类型', () => {
  assert.equal(选择追车机位(2, '轿车'), '车载');
  assert.equal(选择追车机位(18, '轿车'), '侧向跟拍');
  assert.equal(选择追车机位(40, '摩托'), '航拍');
  assert.equal(选择追车机位(4, '直升机', 40), '航拍');
});

test('镜头轨迹_同种子逐帧完全相等', () => {
  const 描述 = { 类型: '手持晃动' as const, 主体: { x: 3, y: 0, z: 5 }, 朝向: 0.6, 种子: 42, 时长: 2 };
  const 甲 = 采样序列(描述, 120, 1 / 60);
  const 乙 = 采样序列(描述, 120, 1 / 60);
  assert.equal(甲.length, 120);
  assert.deepEqual(甲, 乙);
  const 丙 = 采样序列({ ...描述, 种子: 43 }, 120, 1 / 60);
  assert.notDeepEqual(甲[40].位置, 丙[40].位置);
});

test('镜头轨迹_过场取轨迹两次重放一致', () => {
  const 序列 = [
    { 类型: '推轨' as const, 秒: 0.5, 切换: '淡入淡出' as const },
    { 类型: '环绕' as const, 秒: 0.5, 切换: '硬切' as const }
  ];
  const 甲 = 取过场轨迹(序列, { 种子: 9, 帧数: 60 });
  const 乙 = 取过场轨迹(序列, { 种子: 9, 帧数: 60 });
  assert.equal(甲.length, 60);
  assert.deepEqual(甲, 乙);
});

test('镜头避让_射线命中首机位时切换备选', () => {
  const 原始 = 采样机位({ 类型: '推轨', 主体: { x: 0, y: 0, z: 0 }, 朝向: 0, 种子: 1, 时长: 2 }, 0.5, 10);
  const 候选 = 生成避让备选(原始, 原始.注视);
  const 首选 = 选择可用机位(候选, 原始.注视, () => false);
  assert.equal(首选.索引, 0);
  assert.equal(首选.命中, false);
  let 次 = 0;
  const 避让 = 选择可用机位(候选, 原始.注视, (_起点, 终点) => {
    次 += 1;
    return Math.hypot(终点.x - 候选[0].位置.x, 终点.y - 候选[0].位置.y, 终点.z - 候选[0].位置.z) < 0.01;
  });
  assert.equal(避让.索引, 1);
  assert.ok(次 >= 2);
});

test('镜头避让_全部命中时返回标记并保留兜底机位', () => {
  const 原始 = 采样机位({ 类型: '肩扛', 主体: { x: 1, y: 0, z: 1 }, 朝向: 1, 种子: 5, 时长: 2 }, 0.5, 3);
  const 候选 = 生成避让备选(原始, 原始.注视);
  const 结果 = 选择可用机位(候选, 原始.注视, () => true);
  assert.equal(结果.命中, true);
  assert.equal(结果.索引, 候选.length - 1);
  assert.ok(结果.机位.位置.y > 原始.位置.y);
});

test('种子随机_同种子同序号稳定且范围区间内', () => {
  for (let 序号 = 0; 序号 < 50; 序号 += 1) {
    const 值 = 种子随机(7, 序号);
    assert.equal(值, 种子随机(7, 序号));
    assert.ok(值 >= -1 && 值 < 1);
  }
  assert.notEqual(种子随机(7, 1), 种子随机(8, 1));
});

test('相机接管_连续两帧位置差小于阈值', () => {
  const 相机系统 = 造相机系统();
  const 过场 = new 过场镜头({ 相机系统, 文档: null, 窗口: null, 射线检测: () => false });
  const 初始 = { x: 相机系统.camera.position.x, y: 相机系统.camera.position.y, z: 相机系统.camera.position.z };
  过场.播放([{ 类型: '推轨', 秒: 1, 切换: '淡入淡出' }], { 种子: 3 });
  let 上 = { ...初始 };
  for (let 帧 = 0; 帧 < 45; 帧 += 1) {
    过场.每帧(1 / 60);
    const 现 = { x: 相机系统.camera.position.x, y: 相机系统.camera.position.y, z: 相机系统.camera.position.z };
    const 差 = Math.hypot(现.x - 上.x, 现.y - 上.y, 现.z - 上.z);
    assert.ok(差 < 过场参数.跳变阈值, `帧 ${帧} 跳变 ${差}`);
    上 = 现;
  }
  过场.销毁();
});

test('相机交还_跳过与打断后回到接管前位置', () => {
  const 相机系统 = 造相机系统();
  const 过场 = new 过场镜头({ 相机系统, 文档: null, 窗口: null, 射线检测: () => false });
  const 初始 = { x: 相机系统.camera.position.x, y: 相机系统.camera.position.y, z: 相机系统.camera.position.z };
  过场.播放([{ 类型: '摇臂', 秒: 1, 切换: '黑场' }], { 种子: 4 });
  for (let 帧 = 0; 帧 < 20; 帧 += 1) 过场.每帧(1 / 60);
  过场.跳过();
  assert.deepEqual({ x: 相机系统.camera.position.x, y: 相机系统.camera.position.y, z: 相机系统.camera.position.z }, 初始);
  过场.播放([{ 类型: '俯拍', 秒: 1, 切换: '硬切' }], { 种子: 4 });
  for (let 帧 = 0; 帧 < 20; 帧 += 1) 过场.每帧(1 / 60);
  过场.中断();
  assert.deepEqual({ x: 相机系统.camera.position.x, y: 相机系统.camera.position.y, z: 相机系统.camera.position.z }, 初始);
  assert.equal(过场.接管中(), false);
  过场.销毁();
});

test('镜头避让_抬高备选始终有净空', () => {
  const 原始: 机位 = 采样机位({ 类型: '低角', 主体: { x: 0, y: 0, z: 0 }, 朝向: 0, 种子: 2, 时长: 2 }, 0.4, 5);
  const 候选 = 生成避让备选(原始, { x: 0, y: 0, z: 0 });
  assert.ok(候选[1].位置.y - 原始.位置.y >= 避让参数.抬高 - 0.001);
});

test('相机二阶差分_恒速为零_匀加速为二倍步距', () => {
  const 匀速 = [0, 1, 2, 3, 4].map(值 => ({ x: 值 * 0.5, y: 值, z: 0 }));
  assert.deepEqual(相机二阶差分(匀速).map(点 => [点.x, 点.y, 点.z]), [[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
  const 加速 = [0, 1, 4, 9].map(值 => ({ x: 0, y: 0, z: 值 }));
  assert.deepEqual(相机二阶差分(加速).map(点 => 点.z), [2, 2]);
});

test('相机晃动均方根_按三轴合并且与二阶差分一致', () => {
  const 轨迹 = [
    { x: 0, y: 0, z: 0 },
    { x: 0.004, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 }
  ];
  assert.ok(Math.abs(相机晃动均方根(轨迹) - 0.008) < 1e-12);
  assert.equal(相机晃动均方根([]), 0);
  assert.equal(相机晃动均方根([{ x: 1, y: 1, z: 1 }, { x: 2, y: 2, z: 2 }]), 0);
});

test('步行平稳判据_上限取绝对上限与基线倍数的较小者', () => {
  const 大 = 步行平稳判据(0.002, 0.02);
  assert.equal(大.上限, 步行平稳阈值.绝对上限);
  assert.equal(大.通过, true);
  const 小 = 步行平稳判据(0.0013, 0.001);
  assert.ok(Math.abs(小.上限 - 0.001 * 步行平稳阈值.基线倍数) < 1e-12);
  assert.equal(小.通过, false);
  assert.equal(步行平稳判据(0.0039, 0).通过, true);
  assert.equal(步行平稳判据(0.0041, 0).通过, false);
});

test('过场接管_F324_向getWorldDirection传Vector3且不吞错', () => {
  const 源 = readFileSync(new URL('../../client/world/js/过场镜头.js', import.meta.url), 'utf8');
  assert.match(源, /const\s+临时朝向\s*=\s*new THREE\.Vector3\(\)/, '必须有模块级 Vector3 临时向量');
  assert.match(源, /getWorldDirection\(\s*临时朝向\s*\)/, 'getWorldDirection 必须传 Vector3 实例（模块级 临时朝向），不能传 {x,y,z} 平对象');
  const 起 = 源.indexOf('接管()');
  const 止 = 源.indexOf('交还()');
  assert.ok(起 >= 0 && 止 > 起, '定位不到 接管()/交还() 段');
  assert.equal(/try\s*\{/.test(源.slice(起, 止)), false, '接管() 里不许用 try/catch 吞掉 getWorldDirection 的 TypeError');
});
