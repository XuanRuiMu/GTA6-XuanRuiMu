import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  取楼体分块键,
  统计远景剔除,
  楼体分块米,
  type 远景细节实例,
  type 远景楼体实例
} from '../../shared/domain/远景剔除.js';

const 读 = (路径: URL) => readFileSync(路径, 'utf8').split(String.fromCharCode(13)).join('');
const 建筑源 = 读(new URL('../../client/world/js/建筑.js', import.meta.url));

const 剔除米 = 950;
const 分块半径米 = 420;
const 细节族偏移表 = [
  { 细节族: '檐口', dx: 0, dz: -12, y: 30 },
  { 细节族: '檐口', dx: 0, dz: 12, y: 30 },
  { 细节族: '雨棚', dx: 9.4, dz: 0, y: 3.8 },
  { 细节族: '招牌', dx: 9.4, dz: 0, y: 4.7 },
  { 细节族: '暖通', dx: -6, dz: 5, y: 32 },
  { 细节族: '棚架', dx: 4, dz: -8, y: 3.6 },
  { 细节族: '水塔桶身', dx: 0, dz: 4, y: 34.2 },
  { 细节族: '水塔顶盖', dx: 0, dz: 4, y: 36.7 }
];

function 造实例数据() {
  const 楼体表: 远景楼体实例[] = [];
  const 细节表: 远景细节实例[] = [];
  for (let ix = 0; ix < 20; ix++) {
    for (let iz = 0; iz < 20; iz++) {
      const 中心 = { x: -2280 + ix * 240, z: -2280 + iz * 240 };
      楼体表.push({ 中心, 剔除米, 半径米: 分块半径米 });
      for (const 族 of 细节族偏移表) {
        细节表.push({ 中心: { x: 中心.x + 族.dx, z: 中心.z + 族.dz }, 细节族: 族.细节族 });
      }
    }
  }
  return { 楼体表, 细节表 };
}

function 修前统计(相机位置: { x: number; y: number; z: number }, 楼体表: readonly 远景楼体实例[], 细节表: readonly 远景细节实例[]) {
  const 分块楼体数 = new Map<string, number>();
  let 楼体可见 = 0;
  for (const 楼体 of 楼体表) {
    const dx = 楼体.中心.x - 相机位置.x;
    const dy = 相机位置.y;
    const dz = 楼体.中心.z - 相机位置.z;
    const 阈 = 楼体.剔除米 + (楼体.半径米 ?? 0);
    const 可见 = dx * dx + dy * dy + dz * dz < 阈 * 阈;
    if (可见) 楼体可见 += 1;
    const 键 = 取楼体分块键(楼体.中心, 楼体分块米);
    分块楼体数.set(键, (分块楼体数.get(键) ?? 0) + (可见 ? 1 : 0));
  }
  const 分块细节数 = new Map<string, number>();
  for (const 细节 of 细节表) {
    const 键 = 取楼体分块键(细节.中心, 楼体分块米);
    分块细节数.set(键, (分块细节数.get(键) ?? 0) + 1);
  }
  let 悬空细节 = 0;
  for (const [键, 数量] of 分块细节数) {
    if ((分块楼体数.get(键) ?? 0) > 0) continue;
    悬空细节 += 数量;
  }
  return { 楼体可见, 细节可见: 细节表.length, 悬空细节 };
}

const 帧表 = [
  { 名: '地面近景', 相机: { x: 0, y: 2, z: 0 } },
  { 名: '地面远处', 相机: { x: 0, y: 2, z: 1900 } },
  { 名: '低空俯视', 相机: { x: 600, y: 260, z: 600 } },
  { 名: '高空俯视900米', 相机: { x: 0, y: 900, z: 0 } },
  { 名: '高空远景', 相机: { x: 0, y: 900, z: 5000 } }
];

test('细节剔除跟随_修前存在楼体数0而细节数大于0的帧', () => {
  const { 楼体表, 细节表 } = 造实例数据();
  const 悬空帧 = 帧表
    .map((帧) => ({ 名: 帧.名, 修前: 修前统计(帧.相机, 楼体表, 细节表) }))
    .filter((项) => 项.修前.楼体可见 === 0 && 项.修前.细节可见 > 0);
  assert.ok(悬空帧.length >= 1, '修前必须能复现「楼体剔除后细节留在空中」的帧');
  for (const 项 of 悬空帧) assert.ok(项.修前.悬空细节 > 0, `${项.名} 修前悬空细节应大于 0`);
});

test('细节剔除跟随_修后不再出现楼体数0而细节数大于0的帧', () => {
  const { 楼体表, 细节表 } = 造实例数据();
  for (const 帧 of 帧表) {
    const 统计 = 统计远景剔除(帧.相机, 楼体表, 细节表);
    assert.equal(统计.悬空细节, 0, `${帧.名} 有 ${统计.悬空细节} 个细节留在了无楼体的分块里`);
    assert.deepEqual(统计.悬空分块, [], `${帧.名} 悬空分块应为空`);
    assert.ok(!(统计.楼体可见 === 0 && 统计.细节可见 > 0), `${帧.名} 楼体已全部剔除却仍有 ${统计.细节可见} 个细节`);
  }
});

test('细节剔除跟随_修后近景细节照常显示而远景整体消失', () => {
  const { 楼体表, 细节表 } = 造实例数据();
  const 近景 = 统计远景剔除({ x: 0, y: 2, z: 0 }, 楼体表, 细节表);
  assert.equal(近景.楼体数, 楼体表.length);
  assert.equal(近景.细节数, 细节表.length);
  assert.ok(近景.楼体可见 > 0, '近景必须有楼体');
  assert.ok(近景.细节可见 > 0, '近景必须有细节，剔除不得把近景一起关掉');

  const 远景 = 统计远景剔除({ x: 0, y: 900, z: 5000 }, 楼体表, 细节表);
  assert.equal(远景.楼体可见, 0);
  assert.equal(远景.细节可见, 0, '楼体全剔除时细节必须一起关掉');

  const 高空 = 统计远景剔除({ x: 0, y: 900, z: 0 }, 楼体表, 细节表);
  const 高空修前 = 修前统计({ x: 0, y: 900, z: 0 }, 楼体表, 细节表);
  assert.ok(高空.细节可见 < 高空修前.细节可见, '高空俯视时应有细节被跟随剔除');
  assert.ok(高空.细节可见 > 0, '高空俯视近处细节仍应保留');
});

test('细节剔除跟随_建筑.js 的细节填充接入同一套剔除参数', () => {
  assert.ok(建筑源.includes('是否剔除细节'), '细节填充必须调用纯函数 是否剔除细节');
  assert.ok(建筑源.includes('取楼体剔除米('), '细节族剔除半径必须取楼体分块同一套参数');
  assert.ok(建筑源.includes("o.name !== 'SurveyedBuildingChunk'"), '楼体剔除半径来自 SurveyedBuildingChunk');
  assert.ok(/if \(剔除米 > 0 && 是否剔除细节\(/.test(建筑源), '填充循环里按楼体整栋跳过');
  assert.ok(建筑源.includes('更新细节剔除(camera)'), '每帧相机变化要触发细节重填');
  assert.ok(建筑源.includes('部件.userData.cullDistance = 值'), '细节族要挂上楼体同一套剔除距离');
  assert.ok(/取细节剔除米\(取楼体剔除米\(\), 剔除统计\(\)\.剔除距离\?\.远景米\)/.test(建筑源), '细节剔除半径要卡在当前视距之内');
  const 部件行 = 建筑源.split('\n').find((行) => 行.includes('const 细节部件 = ['));
  assert.ok(部件行, '必须集中列出细节族部件');
  for (const 部件 of ['corniceInst', 'barrelInst', 'coneInst', 'legsInst', 'hvacInst', 'awningInst', 'shedInst', '...signInsts']) {
    assert.ok(部件行.includes(部件), `${部件} 必须挂上同一套剔除参数`);
  }
});

const 街道细节源 = 读(new URL('../../client/world/js/街道细节.js', import.meta.url));

test('细节剔除跟随_街道设施每族都挂实例剔除半径且进实例裁剪', () => {
  const 行 = 街道细节源.split('\n').find((项) => 项.includes('const 剔除米表'));
  assert.ok(行, '必须集中声明街道设施的实例剔除半径');
  assert.ok(/行人灯: 240/.test(行), '行人灯球/灯杆 240m');
  assert.ok(/路灯: 280/.test(行), '路灯杆/灯头 280m');
  assert.ok(/信号灯: 320/.test(行), '信号灯壳/透镜/行人灯箱 320m');
  for (const 调用 of [
    "pedLampPostGeo, poleMetalMat, pedPostMatrices, true, '行人灯'",
    "pedGlobeGeo, pedGlobeGlow, pedPostMatrices, false, '行人灯'",
    "unitCyl, poleMetalMat, poleMatrices, true, '路灯'",
    "lampHousingGeo, poleMetalMat, lampHeadMatrices, true, '路灯'",
    "signalHousingGeo, signalHousingMat, yellowBoxMatrices, true, '信号灯'",
    "walkPanelGeo, walkSignalGlow, walkBoxMatrices, false, '信号灯'"
  ]) {
    assert.ok(街道细节源.includes(调用), `灯族 ${调用} 必须挂上实例剔除半径`);
  }
  assert.ok(/inst\.userData\.cullDistance = 剔除米/.test(街道细节源), '实例剔除半径必须落到 cullDistance');
  assert.ok(/inst\.userData\.实例裁剪 = true/.test(街道细节源), '灯族必须同时声明走实例级距离裁剪');
  assert.ok(/标记实例剔除\(pit, 130\)/.test(街道细节源), '树坑从 950m 收到 130m');
  assert.ok(!/userData\.cullDistance = 950/.test(街道细节源), '树坑不得再挂 950m');
});
