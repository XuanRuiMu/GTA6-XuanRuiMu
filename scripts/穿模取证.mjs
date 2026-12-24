import { mkdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环 } from './实机环境.mjs';

const 截图目录 = resolve('C:/Users/xuanr/.capy/artifacts/captain-gta6-kdvnfs/renders/U31');
const 证据目录 = resolve('开发文档/第四次进一步开发/XHGC-四轮重构/artifacts/U31');
const 记录 = [];
const 截图清单 = [];
let 图序 = 0;

function 端口空闲(端口) {
  return new Promise(完成 => {
    const 服务 = createServer();
    服务.once('error', () => 完成(false));
    服务.once('listening', () => 服务.close(() => 完成(true)));
    服务.listen(端口, '127.0.0.1');
  });
}

async function 选端口(基础) {
  for (let 偏 = 0; 偏 < 20; 偏++) {
    if (await 端口空闲(基础 + 偏)) return 基础 + 偏;
  }
  throw new Error(`找不到空闲端口，起点 ${基础}`);
}

const 世界端口 = process.env.GTA6_WORLD_PORT ? Number(process.env.GTA6_WORLD_PORT) : await 选端口(8787);
const 页面端口 = process.env.GTA6_DEV_PORT ? Number(process.env.GTA6_DEV_PORT) : await 选端口(5175);

function 记(名称, 细节 = {}) {
  const 行 = `[U31-L3] ${名称} ${JSON.stringify(细节)}`;
  console.log(行);
  记录.push({ 名称, ...细节 });
}

async function 清界面(页) {
  const 状态 = await 页.evaluate(() => {
    const 暂停 = document.getElementById('pause-panel');
    const 手机 = document.getElementById('phone-system');
    return {
      暂停: Boolean(暂停 && !暂停.classList.contains('hidden') && !暂停.hidden),
      手机: Boolean(手机 && !手机.classList.contains('hidden') && !手机.hidden)
    };
  });
  if (状态.暂停) { await 页.keyboard.press('Escape'); await 页.waitForTimeout(280); }
  if (状态.手机) { await 页.evaluate(() => window.dispatchEvent(new Event('leonida:phone'))); await 页.waitForTimeout(280); }
}

async function 截图(页, 名称) {
  const 文件 = resolve(截图目录, `${String(++图序).padStart(2, '0')}-${名称}.png`);
  try { await 页.bringToFront(); } catch {}
  await 清界面(页);
  await 页.waitForTimeout(120);
  let 末错 = null;
  for (let 次 = 0; 次 < 2; 次++) {
    try {
      await 页.screenshot({ path: 文件, timeout: 60000 });
      末错 = null;
      break;
    } catch (错) {
      末错 = 错;
      await 页.waitForTimeout(600);
    }
  }
  if (末错) throw 末错;
  const 相对 = 文件.replaceAll('\\', '/');
  截图清单.push(相对);
  return 相对;
}

async function 连续帧(页, 名称, 张数 = 3, 间隔 = 220) {
  const 图们 = [];
  for (let 序 = 0; 序 < 张数; 序++) {
    图们.push(await 截图(页, `${名称}-${序 + 1}`));
    await 页.waitForTimeout(间隔);
  }
  return 图们;
}

function 页面测穿模() {
  return (async () => {
    const 应用 = globalThis.__game;
    const 场景 = 应用?.scene;
    const 主控 = 应用?.controllerManager;
    const 自身 = globalThis.__leonidaWorld?.快照?.self;
    const 车id = 自身?.vehicleId || 'car-2';
    const 实体 = 主控?.getActiveEntity?.();
    let 车根 = 实体?.type === 'car' ? 实体.真实车辆?.容器 : null;
    if (!车根) 车根 = globalThis.__服务器载具网格?.(车id) || globalThis.__服务器载具网格?.('car-2');
    const 人根 = 主控?.entities?.person?.真实人物?.容器;
    if (!场景 || !车根 || !人根) return { 不可用: true, 有场景: Boolean(场景), 有车: Boolean(车根), 有人: Boolean(人根) };
    let 三 = null;
    try { 三 = await import('three/webgpu'); } catch {}
    if (!三?.Raycaster) return { 不可用: true, 原因: '无法加载 THREE' };
    场景.updateMatrixWorld(true);
    const 车网格 = [];
    车根.traverse(节 => {
      if (!节.isMesh || !节.visible) return;
      if (!节.geometry?.attributes?.position) return;
      if (/shadow/i.test(节.name || '')) return;
      车网格.push(节);
    });
    const 采样 = [];
    const 骨名 = ['Head', 'Neck', 'Chest', 'Spine', 'Hips', 'Hand_L', 'Hand_R', 'Foot_L', 'Foot_R', 'LowerLeg_L', 'LowerLeg_R', 'UpperLeg_L', 'UpperLeg_R'];
    const 骨表 = new Map();
    人根.traverse(节 => { if (节.isBone && 骨名.includes(节.name) && !骨表.has(节.name)) 骨表.set(节.name, 节); });
    for (const [名, 节] of 骨表) {
      const 位 = 节.getWorldPosition(new 三.Vector3());
      采样.push({ 名:`骨:${名}`, 点: 位 });
    }
    const 顶点 = [];
    const 顶点向量 = new 三.Vector3();
    人根.traverse(节 => {
      if (!节.isSkinnedMesh || !节.visible) return;
      const 位置 = 节.geometry?.attributes?.position;
      if (!位置 || 顶点.length >= 60) return;
      const 步 = Math.max(1, Math.floor(位置.count / 16));
      for (let i = 0; i < 位置.count && 顶点.length < 60; i += 步) {
        顶点向量.fromBufferAttribute(位置, i);
        节.applyBoneTransform(i, 顶点向量);
        顶点向量.applyMatrix4(节.matrixWorld);
        if (Number.isFinite(顶点向量.x) && Number.isFinite(顶点向量.y) && Number.isFinite(顶点向量.z)) 顶点.push({ 名:`顶点:${节.name}:${i}`, 点: 顶点向量.clone() });
      }
    });
    采样.push(...顶点);
    if (!采样.length || !车网格.length) return { 不可用: true, 采样点: 采样.length, 车网格: 车网格.length };
    const 方向们 = [new 三.Vector3(1, 0, 0), new 三.Vector3(-1, 0, 0), new 三.Vector3(0, 1, 0), new 三.Vector3(0, -1, 0), new 三.Vector3(0, 0, 1), new 三.Vector3(0, 0, -1)];
    const 射线 = new 三.Raycaster();
    射线.near = 0;
    射线.far = 0.25;
    const 法线 = new 三.Vector3();
    const 嵌入 = [];
    let 最近 = Infinity;
    let 最近名 = '';
    for (const 项 of 采样) {
      let 近向数 = 0;
      let 背向数 = 0;
      let 本点最近 = Infinity;
      for (const 方向 of 方向们) {
        射线.set(项.点, 方向);
        const 命中 = 射线.intersectObjects(车网格, false);
        if (!命中.length) continue;
        const 首 = 命中[0];
        if (首.distance < 本点最近) 本点最近 = 首.distance;
        if (首.distance <= 0.03) {
          近向数 += 1;
          if (首.face) {
            法线.copy(首.face.normal).transformDirection(首.object.matrixWorld);
            if (法线.dot(方向) > 0) 背向数 += 1;
          }
        }
      }
      if (本点最近 < 最近) { 最近 = 本点最近; 最近名 = 项.名; }
      if (背向数 >= 4) 嵌入.push({ 名: 项.名, x: Number(项.点.x.toFixed(3)), y: Number(项.点.y.toFixed(3)), z: Number(项.点.z.toFixed(3)), 近向数, 背向数, 最近: Number((Number.isFinite(本点最近) ? 本点最近 : 9.999).toFixed(3)) });
    }
    return {
      不可用: false,
      座位: 自身?.vehicleSeat ?? null,
      载具: 自身?.vehicleId ?? null,
      采样点: 采样.length,
      车网格: 车网格.length,
      最近距离: Number.isFinite(最近) ? Number(最近.toFixed(3)) : null,
      最近点: 最近名,
      嵌入点数: 嵌入.length,
      嵌入: 嵌入.slice(0, 8)
    };
  })();
}

async function 测状态(页, 名称) {
  const 值 = await 页.evaluate(页面测穿模);
  记(`Raycaster ${名称}`, {
    座位: 值.不可用 ? null : 值.座位,
    采样点: 值.采样点,
    车网格: 值.车网格,
    最近距离: 值.最近距离,
    最近点: 值.最近点,
    嵌入点数: 值.嵌入点数,
    嵌入: 值.嵌入
  });
  return { 状态: 名称, ...值 };
}

async function 发送(页, 报文) {
  return 页.evaluate(值 => {
    const 套接 = globalThis.__leonidaWorld?.socket;
    if (!套接 || 套接.readyState !== WebSocket.OPEN) return false;
    套接.send(JSON.stringify(值));
    return true;
  }, 报文);
}

function 自快照(页) {
  return 页.evaluate(() => {
    const 快 = globalThis.__leonidaWorld?.快照;
    const 自 = 快?.self || {};
    return {
      id: 自.id ?? null,
      vehicleId: 自.vehicleId ?? null,
      vehicleSeat: 自.vehicleSeat ?? null,
      模式: 自.本地模式 ?? null,
      position: 自.position ? { x: Number(自.position.x), y: Number(自.position.y), z: Number(自.position.z) } : null,
      玩家: (快?.players || []).map(人 => ({ id: 人.id, vehicleId: 人.vehicleId ?? null, vehicleSeat: 人.vehicleSeat ?? null })),
      实体: (快?.entities || []).filter(体 => 体.kind === 'vehicle').map(体 => ({ id: 体.id, seats: 体.seats ?? null, variant: 体.variant ?? null }))
    };
  });
}

async function 等条件(页, 判断, 毫秒 = 25000) {
  const 起 = Date.now();
  let 末 = await 自快照(页);
  while (Date.now() - 起 < 毫秒) {
    if (判断(末)) return 末;
    await 页.waitForTimeout(150);
    末 = await 自快照(页);
  }
  return 末;
}

async function 建页(浏览器, 地址, 票, 角色) {
  const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文.addInitScript(({ 票值, 角色值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 角色值);
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
    localStorage.setItem('leonida.profile', JSON.stringify({ character: 角色值 }));
  }, { 票值: 票, 角色值: 角色 });
  const 页 = await 上下文.newPage();
  const 错误 = [];
  页.on('pageerror', 错 => 错误.push(`pageerror:${错.message} @ ${String(错.stack ?? '').split('\n').slice(0, 3).join(' | ')}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 错误.push(`console:${消息.text()}`); });
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 等待世界就绪(页, 180000);
  await 唤醒帧循环(页);
  await 清界面(页);
  return { 上下文, 页, 错误 };
}

async function 传送(页, 目的地, 目标) {
  await 发送(页, { type: 'world:teleport', destination: 目的地 });
  return 等条件(页, 值 => 值.position && Math.hypot(值.position.x - 目标.x, 值.position.z - 目标.z) < 10, 40000);
}

async function 主流程() {
  await rm(截图目录, { recursive: true, force: true });
  await mkdir(截图目录, { recursive: true });
  await mkdir(证据目录, { recursive: true });
  await rm(resolve('临时文件/U31-取证'), { recursive: true, force: true });
  记('端口', { 世界端口, 页面端口 });
  const 环境 = await 启动实机环境({ 世界端口, 页面端口, 数据目录: resolve('临时文件/U31-取证'), 用途: 'U31 穿模 L3 取证' });
  const 测果 = [];
  try {
    const { tsImport } = await import('tsx/esm/api');
    const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
    const 票乙 = 本地账号桥().sign('22222222-2222-4222-8222-222222222222', 'JASON_E2E');
    const 点 = { x: 3000, z: 3800 };
    await 环境.页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
    await 等待世界就绪(环境.页, 240000);
    const 甲初 = await 传送(环境.页, 'shizhongxin', 点);
    记('甲传送后', { id: 甲初.id, 位置: 甲初.position });
    if (!甲初.position) throw new Error('甲传送后没有快照');
    const 乙 = await 建页(环境.浏览器, 环境.地址, 票乙, 'jason');
    const 乙初 = await 传送(乙.页, 'shizhongxin', 点);
    记('乙传送后', { id: 乙初.id, 位置: 乙初.position });
    const 甲id = 甲初.id, 乙id = 乙初.id;
    if (!乙初.position || 甲id === 乙id) throw new Error(`乙传送异常或同号 甲=${甲id} 乙=${乙id}`);
    const 车 = (await 自快照(环境.页)).实体.find(体 => 体.id === 'car-2');
    记('car-2', 车 ?? null);

    await 连续帧(环境.页, '门外站立', 2);
    测果.push(await 测状态(环境.页, '门外站立'));

    await 发送(环境.页, { type: 'vehicle:enter', vehicleId: 'car-2' });
    await 连续帧(环境.页, '甲上车', 3, 260);
    测果.push(await 测状态(环境.页, '甲上车途中'));
    const 甲驾 = await 等条件(环境.页, 值 => 值.vehicleId === 'car-2' && 值.vehicleSeat === 'driver');
    if (甲驾.vehicleSeat !== 'driver') throw new Error(`甲未落座驾驶座：${甲驾.vehicleSeat}`);
    记('甲落座', { 座位: 甲驾.vehicleSeat, 载具: 甲驾.vehicleId });
    await 环境.页.waitForTimeout(400);
    await 连续帧(环境.页, '甲驾驶坐姿', 2);
    测果.push(await 测状态(环境.页, '甲驾驶坐姿'));

    await 发送(乙.页, { type: 'vehicle:enter', vehicleId: 'car-2' });
    const 乙落 = await 等条件(乙.页, 值 => 值.vehicleId === 'car-2' && 值.vehicleSeat === 'passenger');
    if (乙落.vehicleSeat !== 'passenger') throw new Error(`乙未落座副驾：${乙落.vehicleSeat}`);
    记('乙落座', { 座位: 乙落.vehicleSeat, 载具: 乙落.vehicleId });
    await 乙.页.waitForTimeout(400);
    await 连续帧(乙.页, '乙副驾坐姿', 2);
    测果.push(await 测状态(乙.页, '乙副驾坐姿'));

    await 发送(乙.页, { type: 'vehicle:seat', seat: 'left' });
    const 乙左 = await 等条件(乙.页, 值 => 值.vehicleSeat === 'left');
    if (乙左.vehicleSeat !== 'left') throw new Error(`乙未落座左座：${乙左.vehicleSeat}`);
    记('乙左座', { 座位: 乙左.vehicleSeat });
    await 乙.页.waitForTimeout(400);
    await 连续帧(乙.页, '乙左座坐姿', 2);
    测果.push(await 测状态(乙.页, '乙左座坐姿'));

    await 发送(乙.页, { type: 'vehicle:seat', seat: 'rear' });
    const 乙后 = await 等条件(乙.页, 值 => 值.vehicleSeat === 'rear');
    if (乙后.vehicleSeat !== 'rear') throw new Error(`乙未落座后排：${乙后.vehicleSeat}`);
    记('乙后排', { 座位: 乙后.vehicleSeat });
    await 乙.页.waitForTimeout(400);
    await 连续帧(乙.页, '乙后排坐姿', 2);
    测果.push(await 测状态(乙.页, '乙后排坐姿'));

    await 发送(乙.页, { type: 'vehicle:exit' });
    const 乙下车图 = await 连续帧(乙.页, '乙下车', 3, 260);
    测果.push(await 测状态(乙.页, '乙下车途中'));
    await 等条件(乙.页, 值 => 值.vehicleId === null, 15000);
    记('乙下车', { 截图: 乙下车图.length });

    await 发送(环境.页, { type: 'vehicle:exit' });
    const 甲下车图 = await 连续帧(环境.页, '甲下车', 3, 260);
    测果.push(await 测状态(环境.页, '甲下车途中'));
    const 甲离 = await 等条件(环境.页, 值 => 值.vehicleId === null, 15000);
    记('甲下车', { 座位: 甲离.vehicleSeat, 截图: 甲下车图.length });

    await 发送(乙.页, { type: 'vehicle:enter', vehicleId: 'car-2' });
    const 乙驾 = await 等条件(乙.页, 值 => 值.vehicleId === 'car-2' && 值.vehicleSeat === 'driver');
    if (乙驾.vehicleSeat !== 'driver') throw new Error(`乙未落座驾驶座：${乙驾.vehicleSeat}`);
    记('乙抢车前驾驶座', { 座位: 乙驾.vehicleSeat });

    await 发送(环境.页, { type: 'vehicle:carjack', vehicleId: 'car-2' });
    const 抢车图 = await 连续帧(环境.页, '甲抢车拽司机', 3, 260);
    测果.push(await 测状态(环境.页, '甲抢车途中'));
    const 甲抢 = await 等条件(环境.页, 值 => 值.vehicleId === 'car-2' && 值.vehicleSeat === 'driver', 20000);
    记('甲抢车结果', { 座位: 甲抢.vehicleSeat, 载具: 甲抢.vehicleId, 截图: 抢车图.length });
    await 环境.页.waitForTimeout(300);
    测果.push(await 测状态(环境.页, '甲抢车后驾驶坐姿'));

    let 街面 = { 可用: false };
    for (let 等 = 0; 等 < 12; 等++) {
      街面 = await 环境.页.evaluate(() => {
        const 交通 = globalThis.__game?.trafficSystem;
        if (!交通) return { 可用: false };
        const 自 = globalThis.__leonidaWorld?.快照?.self?.position;
        const 状态 = 交通.街面状态?.() ?? {};
        const 可接管 = 自 ? (交通.取可接管车辆?.({ x: Number(自.x), z: Number(自.z) }) ?? []) : [];
        const 活跃 = (交通.cars || []).filter(车 => 车.edge).map(车 => ({ x: 车.x, z: 车.z, 速度: 车.speed, 有司机: 车.已下车 !== true, 槽: 车.slot }));
        if (自) 活跃.sort((甲, 乙) => Math.hypot(甲.x - 自.x, 甲.z - 自.z) - Math.hypot(乙.x - 自.x, 乙.z - 自.z));
        return { 可用: true, 状态, 可接管, 活跃数: 活跃.length, 最近活跃: 活跃.slice(0, 3) };
      });
      if ((街面.可接管 ?? []).length || (街面.最近活跃 ?? []).length) break;
      await 环境.页.waitForTimeout(800);
    }
    const 最近车 = (街面.可接管 ?? [])[0] ?? (街面.最近活跃 ?? [])[0] ?? null;
    记('街面 NPC 司机', { 司机数: 街面.状态?.司机数 ?? null, 可接管数: (街面.可接管 ?? []).length, 活跃数: 街面.活跃数 ?? 0, 最近车 });
    if (街面.可用) {
      await 环境.页.evaluate(() => { globalThis.__game?.cameraSystem?.setCameraPreset?.('chase'); });
      for (let 张 = 0; 张 < 2; 张++) {
        let 投影 = null;
        for (let 试 = 0; 试 < 3 && !投影; 试++) {
          const 瞄 = await 环境.页.evaluate(() => {
            const 交通 = globalThis.__game?.trafficSystem;
            const 自 = globalThis.__leonidaWorld?.快照?.self?.position;
            const c = globalThis.__game?.cameraSystem;
            const 相机 = globalThis.__game?.camera;
            if (!交通 || !自 || !c || !相机) return null;
            const 向量类 = 相机.position.constructor;
            const 车们 = (交通.cars || []).filter(车 => 车.edge && 车.已下车 !== true).map(车 => ({ x: 车.x, z: 车.z, 速度: 车.speed, 槽: 车.slot }));
            const 投影们 = 车们.map(车 => {
              const 向量 = new 向量类(车.x, 0.8, 车.z);
              向量.project(相机);
              return { ...车, 距离: Math.hypot(车.x - 自.x, 车.z - 自.z), ndc: [Number(向量.x.toFixed(2)), Number(向量.y.toFixed(2)), Number(向量.z.toFixed(3))] };
            });
            const 可见 = 投影们.filter(项 => Math.abs(项.ndc[0]) > 0.2 && Math.abs(项.ndc[0]) < 0.85 && Math.abs(项.ndc[1]) < 0.85 && 项.ndc[2] < 1 && 项.距离 < 60).sort((甲, 乙) => 甲.距离 - 乙.距离)[0] ?? null;
            if (可见) return { 已入画: true, 车: 可见, 瞄准: null };
            const 最近 = 投影们.sort((甲, 乙) => 甲.距离 - 乙.距离)[0];
            if (!最近) return null;
            const dx = Number(最近.x) - Number(自.x);
            const dz = Number(最近.z) - Number(自.z);
            c.userOrbitTimer = 5.0;
            c.相机偏航 = Math.atan2(dx, dz) + 0.55;
            c.orbitPitchOffset = -0.04;
            return { 已入画: false, 车: null, 瞄准: 最近 };
          });
          if (!瞄) break;
          if (瞄.已入画) { 投影 = 瞄.车; break; }
          await 环境.页.waitForTimeout(160);
        }
        if (投影) 记(`街面 NPC 司机入画-${张 + 1}`, 投影);
        await 截图(环境.页, `街面 NPC 司机-${张 + 1}`);
      }
      测果.push(await 测状态(环境.页, '街面 NPC 司机视角'));
      await 环境.页.evaluate(() => { const c = globalThis.__game?.cameraSystem; if (c) { c.userOrbitTimer = 0; c.orbitPitchOffset = 0; } });
    }

    const 错误 = { 甲: 环境.浏览器错误.filter(Boolean), 乙: 乙.错误.filter(Boolean) };
    const 嵌入总 = 测果.reduce((和, 项) => 和 + (项.嵌入点数 ?? 0), 0);
    const 结果 = { 端口: { 世界端口, 页面端口 }, 截图: 截图清单, 穿模检测: 测果, 街面, 错误, 记录 };
    await writeFile(resolve(证据目录, 'L3-穿模取证.json'), JSON.stringify(结果, null, 2), 'utf8');
    const 摘要 = [
      `L3 穿模取证（粗筛，全蒙皮精度以 L2 穿模门禁为准）：截图 ${截图清单.length} 张（C:/Users/xuanr/.capy/artifacts/captain-gta6-kdvnfs/renders/U31），Raycaster 状态 ${测果.length} 个`,
      ...测果.map(项 => `${项.状态}: 座位 ${项.座位 ?? '无'}，采样点 ${项.采样点 ?? 0}，车网格 ${项.车网格 ?? 0}，最近距离 ${项.最近距离 ?? '—'}m（${项.最近点 ?? '—'}），嵌入点数 ${项.嵌入点数 ?? 0}`),
      `街面 NPC 司机数 ${街面.状态?.司机数 ?? '—'}；页面错误 甲 ${错误.甲.length} / 乙 ${错误.乙.length}`,
      `嵌入总计 ${嵌入总}`
    ];
    await writeFile(resolve(证据目录, 'L3-穿模取证.txt'), 摘要.join('\n'), 'utf8');
    console.log(摘要.join('\n'));
    if (嵌入总 > 0) { console.error('穿模 L3 失败：Raycaster 检出嵌入车体点'); process.exitCode = 1; }
    if (错误.甲.length || 错误.乙.length) console.error(`穿模 L3 披露：页面错误 甲 ${错误.甲.length} 乙 ${错误.乙.length}（已记录在证据 JSON，不影响穿模判定；产品侧 error 另报）`);
  } finally {
    await 环境.关闭();
  }
}

await 主流程();
