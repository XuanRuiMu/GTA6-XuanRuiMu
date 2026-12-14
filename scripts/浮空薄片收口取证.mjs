import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 建记录, 读参数 } from './实机环境.mjs';

const 世界端口 = 读参数('世界端口', 8846);
const 页面端口 = 读参数('页面端口', 5346);
const 阶段 = (process.argv.find(参数 => 参数.startsWith('--阶段=')) || '--阶段=修后').split('=')[1];
const 证据目录 = resolve('临时文件/XHGC-GTA6还原/浮空薄片收口');
const 基线立面 = 读参数('基线立面', 0);
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

const 机位表 = [
  { 名称: '出生点平视', x: 0, z: 62, 朝向: 0, 俯仰: 0.05 },
  { 名称: '出生点抬视', x: 0, z: 62, 朝向: 0, 俯仰: 0.85 },
  { 名称: '街口甲抬视', x: 4, z: 480, 朝向: Math.PI, 俯仰: 0.85 },
  { 名称: '街口乙抬视', x: -132, z: 512, 朝向: Math.PI * 0.5, 俯仰: 0.85 },
  { 名称: '街口丙抬视', x: -58, z: 366, 朝向: 0, 俯仰: 0.85 },
  { 名称: '街口丁抬视', x: -238, z: 604, 朝向: Math.PI * 1.5, 俯仰: 0.85 },
  { 名称: '时代广场抬视', x: 0, z: -60, 朝向: 0, 俯仰: 0.85 }
];

await mkdir(证据目录, { recursive: true });
const 环境 = await 启动实机环境({ 世界端口, 页面端口, 数据目录: resolve(证据目录, '数据'), 用途: '浮空薄片收口取证' });
const { 页 } = 环境;
await 页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
const 记录 = 建记录();
await 等待世界就绪(页);
await 唤醒帧循环(页);
await 页.setViewportSize({ width: 1280, height: 720 });

const 放置 = (x, z, 朝向, 俯仰) => 页.evaluate(({ x, z, 朝向, 俯仰 }) => {
  const 管理 = window.__game?.controllerManager;
  const 地图 = window.__game?.mapSystem;
  if (地图?.onTeleport) 地图.onTeleport(x, z);
  else 管理?.teleportActiveTo?.(x, z, 朝向);
  const 实体 = 管理?.getActiveEntity?.();
  if (实体) 实体.heading = 朝向;
  if (window.__game?.cameraSystem) {
    window.__game.cameraSystem.orbitPitchOffset = 俯仰;
    window.__game.cameraSystem.相机偏航 = 朝向;
  }
}, { x, z, 朝向, 俯仰 });

const 审计 = () => 页.evaluate(() => {
  const 场景 = window.__game?.scene;
  const 分块可见 = new Map();
  let 分块数 = 0;
  let 分块不可见 = 0;
  场景.traverse((o) => {
    if (o.name !== 'SurveyedBuildingChunk' || !o.geometry) return;
    分块数 += 1;
    if (!o.visible) 分块不可见 += 1;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const 盒 = o.geometry.boundingBox;
    if (!盒) return;
    for (let gx = Math.floor(盒.min.x / 1000); gx <= Math.floor(盒.max.x / 1000); gx++) {
      for (let gz = Math.floor(盒.min.z / 1000); gz <= Math.floor(盒.max.z / 1000); gz++) {
        const 键 = gx + ',' + gz;
        分块可见.set(键, (分块可见.get(键) ?? false) || o.visible);
      }
    }
  });
  let 分块可见数 = 0;
  for (const 值 of 分块可见.values()) if (值) 分块可见数 += 1;
  const 读数可信 = 分块可见.size > 0 && 分块可见数 > 0;
  const 城市组 = 场景.getObjectByName('ManhattanCityBlocks');
  let 细节实例 = 0;
  let 细节可见三角形 = 0;
  let 悬空实例 = 0;
  let 细节网格数 = 0;
  const 族表 = {};
  const 悬空块 = new Map();
  (城市组 || 场景).traverse((o) => {
    if (!o.isInstancedMesh || o.count === 0 || !o.visible) return;
    if (o.userData?.免切块) return;
    const 名 = o.name || '';
    细节网格数 += 1;
    const 标签 = 名.startsWith('FireEscapes') ? '消防梯' : (o.material?.name || '无名族');
    族表[标签] = (族表[标签] ?? 0) + o.count;
    const 几何三角 = (o.geometry?.index ? o.geometry.index.count : (o.geometry?.attributes?.position?.count || 0)) / 3;
    细节可见三角形 += Math.round(几何三角 * o.count);
    const 阵 = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i++) {
      细节实例 += 1;
      const 键 = Math.floor(阵[i * 16 + 12] / 1000) + ',' + Math.floor(阵[i * 16 + 14] / 1000);
      if (!读数可信 || 分块可见.get(键) !== false) continue;
      悬空实例 += 1;
      悬空块.set(键, (悬空块.get(键) ?? 0) + 1);
    }
  });
  const 立面团 = 场景.getObjectByName('立面近景');
  let 立面批数 = 0;
  let 立面可见三角形 = 0;
  let 悬空立面块数 = 0;
  let 悬空立面三角形 = 0;
  if (立面团) {
    立面团.traverse((o) => {
      if (!o.isInstancedMesh || !o.count) return;
      立面批数 += 1;
      const 三角 = (o.geometry?.index ? o.geometry.index.count : (o.geometry?.attributes?.position?.count || 0)) / 3;
      const 三角形 = Math.round(三角 * o.count);
      if (!o.visible) return;
      立面可见三角形 += 三角形;
      if (!读数可信) return;
      o.computeBoundingSphere?.();
      const 球 = o.boundingSphere;
      if (!球) return;
      const cx = 球.center.x, cz = 球.center.z, r = 球.radius;
      const 键表 = [];
      for (let gx = Math.floor((cx - r) / 1000); gx <= Math.floor((cx + r) / 1000); gx++) {
        for (let gz = Math.floor((cz - r) / 1000); gz <= Math.floor((cz + r) / 1000); gz++) 键表.push(gx + ',' + gz);
      }
      if (!键表.length) return;
      if (键表.some((键) => 分块可见.get(键) !== false)) return;
      悬空立面块数 += 1;
      悬空立面三角形 += 三角形;
    });
  }
  let 悬空广告 = 0;
  let 广告总数 = 0;
  场景.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const 键 = o.userData?.跟随分块键;
    if (!键) return;
    广告总数 += 1;
    if (读数可信 && o.visible && 分块可见.get(键) === false) 悬空广告 += 1;
  });
  return {
    分块数,
    分块不可见,
    分块可见数,
    读数可信,
    细节实例,
    细节可见三角形,
    细节网格数,
    族表,
    悬空实例,
    悬空细节块数: 悬空块.size,
    悬空块: [...悬空块.entries()].slice(0, 20),
    广告总数,
    悬空广告,
    立面批数,
    立面可见三角形,
    悬空立面块数,
    悬空立面三角形
  };
});

const 结果 = [];
for (let i = 0; i < 机位表.length; i++) {
  const 机位 = 机位表[i];
  await 放置(机位.x, 机位.z, 机位.朝向, 机位.俯仰);
  await 等(900);
  const 审计值 = await 审计();
  const 文件 = resolve(证据目录, `${阶段}-${String(i + 1).padStart(2, '0')}-${机位.名称}.png`);
  await 页.screenshot({ path: 文件, timeout: 60000, animations: 'disabled' });
  const 立面够数 = 审计值.立面可见三角形 > 0 && (基线立面 <= 0 || 审计值.立面可见三角形 >= 基线立面 * 0.95);
  const 细节够数 = 审计值.细节实例 > 0 && 审计值.细节可见三角形 > 0;
  const 通过 = 审计值.悬空细节块数 === 0 && 审计值.悬空广告 === 0 && 审计值.悬空立面块数 === 0 && 立面够数 && 细节够数;
  记录.记(`${机位.名称} 细节`, 通过, { ...审计值, 悬空块: 审计值.悬空块.length }, 通过 ? '' : '细节被关掉或仍有悬空（判据：悬空 0 + 立面/细节三角形回基线 95% 且非零）');
  结果.push({ 机位: 机位.名称, 截图: 文件, ...审计值 });
}
await writeFile(resolve(证据目录, `审计-${阶段}.json`), JSON.stringify({ 阶段, 结果, 汇总: 记录.汇总() }, null, 2), 'utf8');
console.log(`[浮空薄片] 汇总 ${JSON.stringify(记录.汇总())}`);
await 环境.关闭();
process.exit(记录.汇总().通过 ? 0 : 1);
