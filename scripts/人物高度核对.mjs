import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 读参数 } from './实机环境.mjs';

const 宽 = 读参数('宽', 1280);
const 高 = 读参数('高', 720);
const 备注 = process.argv.find((项) => 项.startsWith('--备注='))?.split('=')[1] ?? '人物高度';
const 距离 = 读参数('距离', 4.4);
const 默认镜头 = process.argv.includes('--默认镜头');
const 世界端口 = 读参数('世界端口', 8790);
const 页面端口 = 读参数('页面端口', 5178);
const 输出目录 = resolve('临时文件/帧率根因');
await mkdir(输出目录, { recursive: true });

const 环境 = await 启动实机环境({
  世界端口,
  页面端口,
  数据目录: resolve(输出目录, '数据', `人物-${备注}`),
  用途: `人物高度-${备注}`,
  页面配置: 'scripts/性能测量.vite配置.mjs'
});
const 页 = 环境.页;
let 结果 = { 备注, 距离, 生成时间: new Date().toISOString(), 错误: 环境.浏览器错误 };
try {
  await 页.setViewportSize({ width: 宽, height: 高 });
  await 页.goto(环境.地址, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await 等待世界就绪(页);
  await 唤醒帧循环(页, { 宽, 高 });
  await 页.waitForTimeout(2500);
  const 测量 = await 页.evaluate(({ 距离, 默认镜头 }) => {
    const 游戏 = window.__game;
    const 实体 = 游戏?.controllerManager?.getActiveEntity?.();
    const 玩家 = 实体?.mesh ?? 实体?.容器 ?? null;
    const 相机系统 = 游戏?.cameraSystem;
    if (!玩家 || !相机系统) return { 失败: '无玩家模型或相机' };
    const 相机 = 相机系统.camera;
    const 中心 = 玩家.getWorldPosition(相机.position.clone());
    if (!默认镜头) {
      相机系统.update = () => {};
      const 偏航 = Number(实体.heading) || 0;
      相机.position.set(中心.x + Math.sin(偏航) * 距离, 中心.y + 1.55, 中心.z + Math.cos(偏航) * 距离);
      相机.lookAt(中心.x, 中心.y + 1.0, 中心.z);
      相机.updateMatrixWorld(true);
    }
    const 相机世界 = 相机.getWorldPosition(相机.position.clone());

    const 采样 = 相机.position.clone();
    const 最小 = { x: Infinity, y: Infinity, z: Infinity };
    const 最大 = { x: -Infinity, y: -Infinity, z: -Infinity };
    const 几何最小 = { x: Infinity, y: Infinity, z: Infinity };
    const 几何最大 = { x: -Infinity, y: -Infinity, z: -Infinity };
    let 蒙皮数 = 0;
    let 网格数 = 0;
    let 贴图数 = 0;
    const 贴图集 = new Set();
    玩家.updateMatrixWorld(true);
    玩家.traverse((节点) => {
      if (节点.isSkinnedMesh) {
        蒙皮数++;
        const 数 = 节点.geometry?.attributes?.position?.count ?? 0;
        const 步 = Math.max(1, Math.floor(数 / 2000));
        for (let i = 0; i < 数; i += 步) {
          节点.getVertexPosition(i, 采样).applyMatrix4(节点.matrixWorld);
          最小.x = Math.min(最小.x, 采样.x); 最小.y = Math.min(最小.y, 采样.y); 最小.z = Math.min(最小.z, 采样.z);
          最大.x = Math.max(最大.x, 采样.x); 最大.y = Math.max(最大.y, 采样.y); 最大.z = Math.max(最大.z, 采样.z);
        }
      }
      if (节点.isMesh) {
        网格数++;
        for (const 材质 of (Array.isArray(节点.material) ? 节点.material : [节点.material])) if (材质?.map) 贴图集.add(材质.map.uuid);
        const 几何 = 节点.geometry;
        if (几何) {
          if (!几何.boundingBox) 几何.computeBoundingBox();
          const 角 = 几何.boundingBox;
          for (const x of [角.min.x, 角.max.x]) for (const y of [角.min.y, 角.max.y]) for (const z of [角.min.z, 角.max.z]) {
            采样.set(x, y, z).applyMatrix4(节点.matrixWorld);
            几何最小.x = Math.min(几何最小.x, 采样.x); 几何最小.y = Math.min(几何最小.y, 采样.y); 几何最小.z = Math.min(几何最小.z, 采样.z);
            几何最大.x = Math.max(几何最大.x, 采样.x); 几何最大.y = Math.max(几何最大.y, 采样.y); 几何最大.z = Math.max(几何最大.z, 采样.z);
          }
        }
      }
    });
    贴图数 = 贴图集.size;

    const 投影 = (x, y, z) => {
      const v = 采样.set(x, y, z).clone().project(相机);
      return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
    };
    const 顶尖 = 投影(中心.x, 最大.y, 中心.z);
    const 脚点 = 投影(中心.x, 最小.y, 中心.z);
    return {
      蒙皮高度米: Number((最大.y - 最小.y).toFixed(3)),
      几何盒高度米: Number((几何最大.y - 几何最小.y).toFixed(3)),
      蒙皮脚高米: Number(最小.y.toFixed(3)),
      距离米: Number(Math.hypot(相机世界.x - 中心.x, 相机世界.z - 中心.z).toFixed(2)),
      屏幕像素高: Number(Math.abs(脚点.y - 顶尖.y).toFixed(1)),
      屏幕顶尖: { x: Number(顶尖.x.toFixed(0)), y: Number(顶尖.y.toFixed(0)) },
      屏幕脚点: { x: Number(脚点.x.toFixed(0)), y: Number(脚点.y.toFixed(0)) },
      蒙皮网格数: 蒙皮数,
      网格数,
      贴图数,
      模型缩放: Number((玩家.scale?.x ?? 1).toFixed(4)),
      fov: 相机.fov,
      视口高: innerHeight
    };
  }, { 距离, 默认镜头 });
  结果 = { ...结果, ...测量 };
  await 页.waitForTimeout(500);
  await 页.screenshot({ path: resolve(输出目录, `截图-${备注}-${宽}x${高}.png`) });
  console.log(JSON.stringify(结果, null, 2));
} catch (错) {
  结果.异常 = String(错?.message ?? 错);
  console.error('人物高度异常', 结果.异常);
} finally {
  try { await 环境.关闭(); } catch {}
}
await writeFile(resolve(输出目录, `人物高度-${备注}.json`), JSON.stringify(结果, null, 2), 'utf8');
process.exit(结果.异常 ? 1 : 0);
