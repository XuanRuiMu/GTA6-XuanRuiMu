import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 读参数 } from './实机环境.mjs';

const 宽 = 读参数('宽', 1280);
const 高 = 读参数('高', 720);
const 备注 = process.argv.find((项) => 项.startsWith('--备注='))?.split('=')[1] ?? '普查';
const 固定镜头 = process.argv.find((项) => 项.startsWith('--固定镜头='))?.split('=')[1] ?? '';
const 世界端口 = 读参数('世界端口', 8790);
const 页面端口 = 读参数('页面端口', 5178);
const 输出目录 = resolve('临时文件/帧率根因');
mkdir(输出目录, { recursive: true });

const 环境 = await 启动实机环境({
  世界端口,
  页面端口,
  数据目录: resolve(输出目录, '数据', `普查-${备注}`),
  用途: `帧率普查-${备注}`,
  页面配置: 'scripts/性能测量.vite配置.mjs'
});
const 页 = 环境.页;
let 结果 = { 备注, 生成时间: new Date().toISOString(), 错误: 环境.浏览器错误 };
try {
  await 页.setViewportSize({ width: 宽, height: 高 });
  await 页.goto(环境.地址, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await 等待世界就绪(页);
  await 唤醒帧循环(页, { 宽, 高 });
  await 页.evaluate(() => {
    const 世 = window.__leonidaWorld;
    const 管理 = window.__game?.controllerManager;
    管理?.setMode?.('person');
    if (世) { 世.同步服务器位置 = () => {}; 世.同步出生位置 = () => {}; }
    if (管理) {
      管理.同步服务器位置 = () => {};
      管理.teleportActiveTo?.(-1160, 4900, Math.PI);
    }
    const 相机 = window.__game?.cameraSystem;
    if (相机) { 相机.相机偏航 = Math.PI; 相机._偏航参照 = Math.PI; 相机.orbitPitchOffset = 0.05; }
  });
  await 页.waitForTimeout(3000);
  if (固定镜头) {
    const [x, y, z, 偏航, 俯仰] = 固定镜头.split(',').map(Number);
    await 页.evaluate(({ x, y, z, 偏航, 俯仰 }) => {
      const 相机系统 = window.__game?.cameraSystem;
      const 相机 = 相机系统?.camera;
      if (!相机系统 || !相机) return;
      相机系统.update = () => {};
      相机.position.set(x, y, z);
      const 目标 = { x: x + Math.sin(偏航) * 10, y: y + Math.tan(俯仰) * 10, z: z + Math.cos(偏航) * 10 };
      相机.lookAt(目标.x, 目标.y, 目标.z);
      相机.updateMatrixWorld(true);
    }, { x, y, z, 偏航, 俯仰 });
  }
  await 页.waitForTimeout(读参数('等待', 3000));
  结果 = { ...结果, ...(await 页.evaluate(() => {
    const 场景 = window.__game.scene;
    const 渲染 = window.__game.renderer;
    const 顶名 = (对象) => {
      let 当前 = 对象;
      while (当前.parent && 当前.parent !== 场景) 当前 = 当前.parent;
      return 当前.name || 当前.type || '匿名';
    };
    const 计 = new Map();
    let 网格 = 0;
    let 实例网格 = 0;
    const 材质全 = new Set();
    const 几何全 = new Set();
    场景.traverseVisible((对象) => {
      if (!(对象.isMesh || 对象.isPoints || 对象.isLine || 对象.isSprite)) return;
      网格++;
      if (对象.isInstancedMesh) 实例网格++;
      const 材质组 = Array.isArray(对象.material) ? 对象.material : [对象.material];
      for (const 材质 of 材质组) if (材质) 材质全.add(材质.uuid);
      if (对象.geometry) 几何全.add(对象.geometry.uuid);
      const 键 = 顶名(对象);
      const 项 = 计.get(键) ?? { 名: 键, 网格: 0, 实例: 0, 材质: new Set(), 几何: new Set(), 三角: 0, 绘制: 0 };
      项.网格++;
      if (对象.isInstancedMesh) 项.实例 += 1;
      for (const 材质 of 材质组) if (材质) 项.材质.add(材质.uuid);
      if (对象.geometry) 项.几何.add(对象.geometry.uuid);
      const 三角 = 对象.geometry?.index ? 对象.geometry.index.count / 3 : (对象.geometry?.attributes?.position?.count ?? 0) / 3;
      项.三角 += 三角 * (对象.isInstancedMesh ? (对象.count || 1) : 1);
      项.绘制 += Array.isArray(对象.material) ? 对象.material.length : 1;
      计.set(键, 项);
    });
    const 排 = [...计.values()].map((项) => ({
      名: 项.名,
      网格: 项.网格,
      实例网格: 项.实例,
      绘制: 项.绘制,
      材质: 项.材质.size,
      几何: 项.几何.size,
      三角: Math.round(项.三角)
    })).sort((甲, 乙) => 乙.绘制 - 甲.绘制);
    const 信息 = 渲染?.info?.render ?? {};
    return {
      画面: { 位置: window.__leonidaWorld?.快照?.self?.position, 相机偏航: window.__game?.cameraSystem?.相机偏航, dpr: globalThis.devicePixelRatio },
      渲染信息: { drawCall: 信息.calls ?? null, 三角: 信息.triangles ?? null, 帧: 信息.frame ?? null },
      合计: { 可见可绘制: 网格, 实例网格, 材质数: 材质全.size, 几何数: 几何全.size, 顶层组: 计.size },
      顶层: 排.slice(0, 30),
      顶层尾: 排.slice(30)
    };
  })) };
  结果.逐帧绘制 = await 页.evaluate(() => new Promise((完成) => {
    const 渲染 = window.__game.renderer;
    渲染.info.autoReset = true;
    const 表 = [];
    let 余 = 24;
    const 步 = () => {
      表.push({ t: Math.round(performance.now()), 绘制: 渲染.info.render.calls, 三角: 渲染.info.render.triangles });
      if (--余 > 0) requestAnimationFrame(步); else 完成(表);
    };
    requestAnimationFrame(步);
  }));
  await 页.screenshot({ path: resolve(输出目录, `截图-${备注}-${宽}x${高}.png`) });
  console.log(JSON.stringify({ 合计: 结果.合计, 渲染信息: 结果.渲染信息, 逐帧绘制: 结果.逐帧绘制, 错误: 结果.错误.slice(0, 3) }, null, 2));
} catch (错) {
  结果.异常 = String(错?.message ?? 错);
  console.error('普查异常', 结果.异常);
} finally {
  try { await 环境.关闭(); } catch {}
}
await writeFile(resolve(输出目录, `普查-${备注}.json`), JSON.stringify(结果, null, 2), 'utf8');
process.exit(结果.异常 ? 1 : 0);
