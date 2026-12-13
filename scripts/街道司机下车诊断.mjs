import { writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环 } from './实机环境.mjs';

const 世界端口 = 8814;
const 页面端口 = 5314;
const 证据目录 = resolve('临时文件/XHGC-GTA6还原/证据');
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 解析目的地 } = await tsImport(pathToFileURL(resolve('shared/domain/罪恶都市世界.ts')).href, import.meta.url);
const 落点 = 解析目的地('shizhongxin');
await mkdir(证据目录, { recursive: true });

const 环境 = await 启动实机环境({ 世界端口, 页面端口, 数据目录: resolve('临时文件/实机复现/u3司机数据'), 用途: 'U3司机下车', 页面配置: resolve('scripts/u3.vite配置.mjs') });
const { 页 } = 环境;
const 行 = [];
const 记 = 文本 => { 行.push(文本); console.log(`[U3司机] ${文本}`); };
const 截图 = async 名称 => { const 文件 = resolve(证据目录, `u3-司机-${名称}.png`); await 页.screenshot({ path: 文件 }); 记(`截图 ${文件}`); };
const 读 = () => 页.evaluate(() => {
  const 位 = window.__game?.controllerManager?.getActiveEntity?.()?.position;
  return { 位: 位 ? { x: Number(位.x.toFixed(2)), z: Number(位.z.toFixed(2)) } : null, 载具: window.__leonidaWorld?.快照?.self?.vehicleId ?? null, 司机: window.__u3司机 ?? 0 };
});
const 走 = async (角, 毫秒) => {
  await 页.evaluate(偏航 => { window.__game.cameraSystem.相机偏航 = 偏航; }, 角);
  await 页.keyboard.down('KeyW'); await 等(毫秒); await 页.keyboard.up('KeyW'); await 等(100);
};
const 走到点 = async (目标, 容差 = 0.8, 最多次 = 14) => {
  for (let 次 = 0; 次 < 最多次; 次++) {
    const 当前 = await 读();
    if (!当前.位) return false;
    const dx = 目标.x - 当前.位.x, dz = 目标.z - 当前.位.z;
    const 距离 = Math.hypot(dx, dz);
    if (距离 <= 容差) return true;
    await 走(Math.atan2(dx, dz), Math.min(700, Math.max(140, (距离 / 4.2) * 1000)));
  }
  return false;
};

let 退出码 = 1;
try {
  await 页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
  await 等待世界就绪(页);
  await 等(600);
  await 环境.启动强制出帧();
  await 唤醒帧循环(页);
  await 页.evaluate(() => {
    window.__u3司机 = 0;
    if (!window.__u3日志接管) {
      const 原 = console.log.bind(console);
      console.log = (...参数) => { const 文本 = 参数.map(项 => String(项)).join(' '); if (文本.includes('[交通]') && 文本.includes('司机下车')) window.__u3司机 += 1; 原(...参数); };
      window.__u3日志接管 = true;
    }
    window.__u3采样 = [];
    const 采样 = () => {
      requestAnimationFrame(采样);
      const 位 = window.__game?.controllerManager?.getActiveEntity?.()?.position;
      if (!位) return;
      let 最近 = null;
      for (const 车 of window.__game?.trafficSystem?.cars ?? []) {
        if (!车.edge || !Number.isFinite(车.x) || !Number.isFinite(车.z)) continue;
        const 距离 = Math.hypot(车.x - 位.x, 车.z - 位.z);
        if (距离 > 22) continue;
        if (!最近 || 距离 < 最近.距离) 最近 = { 距离: Number(距离.toFixed(2)), pAhead: Number((车.pAhead ?? 0).toFixed(2)), pRight: Number((车.pRight ?? 0).toFixed(2)), speed: Number((车.speed ?? 0).toFixed(2)), 拦路秒: Number((车.拦路秒 ?? 0).toFixed(2)), 已下车: 车.已下车 === true, 槽: 车.slot };
      }
      if (最近) window.__u3采样.push({ t: Date.now(), ...最近 });
    };
    requestAnimationFrame(采样);
  });
  await 页.evaluate(编号 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 'shizhongxin');
  for (let 次 = 0; 次 < 120; 次++) { const 当前 = await 读(); if (当前.位 && Math.hypot(当前.位.x - 落点.x, 当前.位.z - 落点.z) < 3) break; await 等(150); }
  记(`传送完成 ${JSON.stringify(await 读())}`);

  let 车 = null;
  for (let 次 = 0; 次 < 60 && !车; 次++) {
    车 = await 页.evaluate(() => {
      const 位 = window.__game?.controllerManager?.getActiveEntity?.()?.position;
      if (!位) return null;
      for (const 车 of window.__game?.trafficSystem?.cars ?? []) {
        if (!车.edge || (车.speed ?? 0) > 1.5) continue;
        if (!Number.isFinite(车.tx) || !Number.isFinite(车.tz)) continue;
        const 距离 = Math.hypot(车.x - 位.x, 车.z - 位.z);
        if (距离 > 16) continue;
        return { x: 车.x, z: 车.z, tx: 车.tx, tz: 车.tz, half: 车.half ?? 2.2, 距离: Number(距离.toFixed(2)), 槽: 车.slot };
      }
      return null;
    });
    if (!车) await 等(400);
  }
  if (!车) { 记('附近没有停住的车'); throw new Error('NO_CAR'); }
  记(`选中停住的街车 ${JSON.stringify(车)}`);
  const 车头前 = { x: 车.x + 车.tx * (车.half + 3), z: 车.z + 车.tz * (车.half + 3) };
  const 到达 = await 走到点(车头前);
  记(`走到车头前 ${到达} 目标=(${车头前.x.toFixed(1)},${车头前.z.toFixed(1)}) 实际=${JSON.stringify(await 读())}`);
  await 截图('车头前');

  const 起 = Date.now();
  while (Date.now() - 起 < 75_000) {
    const 当前 = await 读();
    if (当前.司机 > 0) break;
    await 等(400);
  }
  let 采样 = await 页.evaluate(() => window.__u3采样.slice(-200));
  let 末 = await 读();
  if (末.司机 === 0) {
    const 精确 = await 页.evaluate(() => {
      const 位 = window.__game?.controllerManager?.getActiveEntity?.()?.position;
      if (!位) return null;
      let 最佳 = null;
      for (const 车 of window.__game?.trafficSystem?.cars ?? []) {
        if (!车.edge || (车.speed ?? 0) > 1.5) continue;
        const 距离 = Math.hypot(车.x - 位.x, 车.z - 位.z);
        if (距离 > 26) continue;
        if (!最佳 || 距离 < 最佳.距离) 最佳 = { 车, 距离 };
      }
      if (!最佳) return null;
      const 车 = 最佳.车;
      const 点 = { x: 车.x + 车.tx * (车.half + 4), z: 车.z + 车.tz * (车.half + 4) };
      window.__game.controllerManager.teleportActiveTo(点.x, 点.z, Math.atan2(车.x - 点.x, 车.z - 点.z));
      return { 点, 槽: 车.slot, 距离: Number(最佳.距离.toFixed(2)), tx: 车.tx, tz: 车.tz };
    });
    记(`精确定位 ${JSON.stringify(精确)}`);
    if (精确) {
      await 等(9000);
      采样 = await 页.evaluate(() => window.__u3采样.slice(-200));
      末 = await 读();
    }
  }
  await 截图('下车后');
  const 有拦路 = 采样.filter(项 => 项.拦路秒 > 0.5);
  const 有刹停 = 采样.filter(项 => 项.speed < 0.6 && Math.abs(项.pRight) < 1.6 && 项.pAhead > 0 && 项.pAhead < 9);
  记(`司机下车计数=${末.司机} 采样=${采样.length} 拦路秒>0.5 样本=${有拦路.length} 刹停几何样本=${有刹停.length}`);
  const 文本 = [
    'U3 司机下车诊断（车头前站位）',
    `传送落点：${落点.x},${落点.z}`,
    `选中街车：${JSON.stringify(车)}`,
    `走到车头前：${到达} 目标=(${车头前.x.toFixed(1)},${车头前.z.toFixed(1)}) 实际=${JSON.stringify(末)}`,
    `司机下车计数：${末.司机}`,
    `采样数：${采样.length}；拦路秒>0.5：${有拦路.length}；刹停几何：${有刹停.length}`,
    '最后 50 条采样：',
    ...采样.slice(-50).map(项 => `  t=${new Date(项.t).toISOString()} 距离=${项.距离} pAhead=${项.pAhead} pRight=${项.pRight} speed=${项.speed} 拦路秒=${项.拦路秒} 已下车=${项.已下车}`),
    `判定：${末.司机 > 0 ? 'PASS' : 'FAIL'}`
  ].join('\n');
  await writeFile(resolve(证据目录, 'u3-司机下车诊断.txt'), `${文本}\n`, 'utf8');
  记(末.司机 > 0 ? 'PASS' : 'FAIL');
  退出码 = 末.司机 > 0 ? 0 : 1;
} finally {
  await 环境.关闭();
}
process.exit(退出码);
