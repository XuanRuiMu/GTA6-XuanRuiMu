import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 建记录, 读参数 } from './实机环境.mjs';

const 世界端口 = 读参数('世界端口', 8846);
const 页面端口 = 读参数('页面端口', 5346);
const 阶段 = (process.argv.find(参数 => 参数.startsWith('--阶段=')) || '--阶段=修前').split('=')[1];
const 只探位 = process.argv.includes('--探位');
const 采样毫秒 = 读参数('采样毫秒', 60000);
const 证据目录 = resolve('临时文件/XHGC-GTA6还原/远景剔除');
const 结果文件 = resolve(证据目录, `取证-${阶段}.json`);

const 固定机位 = (() => {
  const 取 = (名) => {
    const 命中 = process.argv.find(参数 => 参数.startsWith(`--${名}=`));
    return 命中 ? Number(命中.split('=')[1]) : null;
  };
  const x = 取('机位x');
  const z = 取('机位z');
  const 朝向 = 取('机位朝向');
  return Number.isFinite(x) && Number.isFinite(z) && Number.isFinite(朝向) ? { 名称: '街口甲', x, z, 朝向, 俯仰: 0.05 } : null;
})();
const 机位表 = 固定机位 ? [固定机位] : [
  { 名称: '街口甲', x: 4, z: 480, 朝向: Math.PI, 俯仰: 0.05 },
  { 名称: '街口乙', x: -132, z: 512, 朝向: Math.PI * 0.5, 俯仰: 0.05 },
  { 名称: '街口丙', x: -58, z: 366, 朝向: 0, 俯仰: 0.05 },
  { 名称: '街口丁', x: -238, z: 604, 朝向: Math.PI * 1.5, 俯仰: 0.05 }
];
const 抬视角 = 0.42;

const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

await mkdir(证据目录, { recursive: true });
const 起环境 = async () => {
  for (let 次 = 0; 次 < 90; 次++) {
    try {
      return await 启动实机环境({ 世界端口, 页面端口, 数据目录: resolve(证据目录, '数据'), 用途: '远景剔除取证' });
    } catch (错误) {
      if (!String(错误?.message ?? '').includes('浏览器锁')) throw 错误;
      console.log('[远景剔除] 浏览器锁被占用，20 s 后重试');
      await 等(20000);
    }
  }
  throw new Error('浏览器锁长期被占用');
};
const 环境 = await 起环境();
const { 页, 浏览器错误 } = 环境;
const 记录 = 建记录();
const 截图表 = [];
let 截图序 = 0;

const 截图 = async (名称) => {
  截图序 += 1;
  await 清净画面();
  const 文件 = resolve(证据目录, `${阶段}-${String(截图序).padStart(2, '0')}-${名称}.png`);
  for (let 次 = 0; 次 < 3; 次++) {
    try {
      await 页.screenshot({ path: 文件, timeout: 60000, animations: 'disabled' });
      截图表.push(文件);
      return 文件;
    } catch (错误) {
      console.warn(`[远景剔除] 截图重试 ${名称} ${错误.message}`);
      await 等(1200);
    }
  }
  return null;
};

const 放置 = (x, z, 朝向 = 0, 俯仰 = 0.05) => 页.evaluate(({ x, z, 朝向, 俯仰 }) => {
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

const 取相机 = () => 页.evaluate(() => {
  const 相机 = window.__game?.camera;
  return 相机 ? { x: 相机.position.x, y: 相机.position.y, z: 相机.position.z } : null;
});

const 实体位置 = () => 页.evaluate(() => {
  const 实 = window.__game?.controllerManager?.getActiveEntity?.();
  return 实?.position ? { x: 实.position.x, z: 实.position.z } : null;
});

const 清净画面 = () => 页.evaluate(() => {
  document.body.classList.add('hud-minimized');
  for (const 选择 of ['#hud-status', '.interaction-hints', '#interaction-hint', '.hud-bottom-center']) {
    for (const 节点 of document.querySelectorAll(选择)) 节点.style.display = 'none';
  }
});

const 视野统计 = () => 页.evaluate(() => {
  const 场景 = window.__game?.scene;
  const 相机 = window.__game?.camera;
  if (!场景 || !相机) return null;
  相机.updateMatrixWorld();
  const 视 = { x: 相机.position.x, y: 相机.position.y, z: 相机.position.z };
  const e = 相机.matrixWorldInverse.elements;
  const p = 相机.projectionMatrix.elements;
  const 命中 = (x, y, z) => {
    const vx = e[0] * x + e[4] * y + e[8] * z + e[12];
    const vy = e[1] * x + e[5] * y + e[9] * z + e[13];
    const vz = e[2] * x + e[6] * y + e[10] * z + e[14];
    const cx = p[0] * vx + p[4] * vy + p[8] * vz + p[12];
    const cy = p[1] * vx + p[5] * vy + p[9] * vz + p[13];
    const cw = p[3] * vx + p[7] * vy + p[11] * vz + p[15];
    if (cw <= 0) return false;
    return Math.abs(cx / cw) <= 0.95 && Math.abs(cy / cw) <= 0.95;
  };
  const 段 = [0, 40, 70, 100, 150, 250, 1e9];
  const 结果 = { 消防: 段.map(() => 0), 水塔: 段.map(() => 0) };
  场景.traverse((对象) => {
    if (!对象.isInstancedMesh || !对象.visible || 对象.count === 0) return;
    const 名 = 对象.name || '';
    const 材质名 = Array.isArray(对象.material) ? '' : (对象.material?.name || '');
    const 目标 = 名.startsWith('FireEscapes') ? 结果.消防 : (/水塔/.test(材质名) ? 结果.水塔 : null);
    if (!目标) return;
    const 阵 = 对象.instanceMatrix.array;
    for (let i = 0; i < 对象.count; i++) {
      const x = 阵[i * 16 + 12], y = 阵[i * 16 + 13], z = 阵[i * 16 + 14];
      const 距 = Math.hypot(x - 视.x, y - 视.y, z - 视.z);
      let 落 = 段.length - 1;
      for (let k = 0; k < 段.length; k++) if (距 < 段[k]) { 落 = k; break; }
      if (命中(x, y, z)) 目标[落] += 1;
    }
  });
  return { 段, ...结果 };
});

const 分组统计 = () => 页.evaluate(() => {
  const 场景 = window.__game?.scene;
  const 相机 = window.__game?.camera;
  if (!场景 || !相机) return null;
  const 视 = 相机.position;
  const 边 = [20, 40, 60, 90, 150, 250, 400];
  const 新桶 = () => ({ 实例: 0, 距离分桶: 边.map(() => 0), 超远: 0, 组数: 0, 提交数: 0 });
  const 消防 = 新桶();
  const 水塔 = 新桶();
  const 记入 = (桶, x, y, z) => {
    const 距 = Math.hypot(x - 视.x, y - 视.y, z - 视.z);
    桶.实例 += 1;
    let 落 = 边.length;
    for (let i = 0; i < 边.length; i++) if (距 < 边[i]) { 落 = i; break; }
    if (落 < 边.length) 桶.距离分桶[落] += 1; else 桶.超远 += 1;
  };
  场景.traverse((对象) => {
    if (!对象.isInstancedMesh || !对象.visible || 对象.count === 0) return;
    const 名 = 对象.name || '';
    const 材质名 = Array.isArray(对象.material) ? '' : (对象.material?.name || '');
    let 目标 = null;
    if (名.startsWith('FireEscapes')) 目标 = 消防;
    else if (/水塔/.test(材质名)) 目标 = 水塔;
    if (!目标) return;
    目标.组数 += 1;
    目标.提交数 += 对象.count;
    const 阵 = 对象.instanceMatrix.array;
    for (let i = 0; i < 对象.count; i++) 记入(目标, 阵[i * 16 + 12], 阵[i * 16 + 13], 阵[i * 16 + 14]);
  });
  return { 边, 消防, 水塔 };
});

async function 采样(毫秒) {
  await 页.evaluate(时长 => {
    window.__采样 = { 帧: [], 结束: false };
    const 起点 = performance.now();
    const 步 = 时间 => {
      window.__采样.帧.push(时间);
      if (时间 - 起点 < 时长) requestAnimationFrame(步); else window.__采样.结束 = true;
    };
    requestAnimationFrame(步);
  }, 毫秒);
  await 页.waitForFunction(() => window.__采样 && window.__采样.结束 === true, null, { timeout: 毫秒 + 120000 });
  return 页.evaluate(() => window.__采样.帧);
}

function 统计帧(帧) {
  if (!Array.isArray(帧) || 帧.length < 3) return null;
  const 间隔 = [];
  for (let 序 = 1; 序 < 帧.length; 序++) 间隔.push(帧[序] - 帧[序 - 1]);
  const 时长 = (帧[帧.length - 1] - 帧[0]) / 1000;
  const 平均 = (帧.length - 1) / 时长;
  const 排序 = [...间隔].sort((甲, 乙) => 甲 - 乙);
  const 分位 = 比例 => 排序[Math.min(排序.length - 1, Math.max(0, Math.ceil(比例 * 排序.length) - 1))];
  const 最慢个数 = Math.max(1, Math.floor(排序.length * 0.01));
  const 最慢组 = 排序.slice(排序.length - 最慢个数);
  const 一分低 = 1000 / (最慢组.reduce((和, 值) => 和 + 值, 0) / 最慢组.length);
  return {
    帧数: 帧.length,
    采样秒: Number(时长.toFixed(2)),
    平均FPS: Number(平均.toFixed(2)),
    一分低FPS: Number(一分低.toFixed(2)),
    p50帧时间: Number(分位(0.5).toFixed(2)),
    p95帧时间: Number(分位(0.95).toFixed(2)),
    最长帧: Number(排序[排序.length - 1].toFixed(2))
  };
}

await 页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
await 等待世界就绪(页);
await 环境.启动强制出帧();
try { await 唤醒帧循环(页); } catch (错误) { console.warn('[远景剔除] 帧循环唤醒异常', 错误.message); }
await 等(1200);

await 页.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:time-set', { detail: 'midnight' })));
await 等(4000);
const 时段 = await 页.evaluate(() => window.__game?.环境状态 ?? null);
记录.记('夜景时钟已生效', Boolean(时段?.夜间), { 环境状态: 时段 });

const 扫视 = process.argv.includes('--扫视');
if (扫视) {
  const 目的地 = (process.argv.find(参数 => 参数.startsWith('--去=')) || '').split('=')[1];
  if (目的地) {
    await 页.evaluate((编号) => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 目的地);
    await 等(6000);
    console.log('[扫视] 传送后', JSON.stringify(await 页.evaluate(() => ({
      模式: window.__game?.controllerManager?.activeMode ?? null,
      实体: window.__game?.controllerManager?.getActiveEntity?.()?.position ?? null,
      服务端: window.__leonidaWorld?.快照?.self?.position ?? null
    }))));
  }
  const 机位 = await 实体位置();
  console.log('[扫视] 机位', JSON.stringify(机位));
  const 表 = [];
  for (let 角 = 0; 角 < 360; 角 += 30) {
    await 放置(机位.x, 机位.z, (角 * Math.PI) / 180, 0.16);
    await 等(1800);
    const 视野 = await 视野统计();
    const 分 = 视野 ? 视野.消防[1] * 2 + 视野.消防[2] * 4 + 视野.消防[3] * 3 + 视野.水塔[3] : -1;
    表.push({ 角, 视野, 分 });
    await 截图(`扫视-${角}`);
  }
  表.sort((甲, 乙) => 乙.分 - 甲.分);
  console.log('[扫视] 排名', JSON.stringify(表.slice(0, 5), null, 2));
  await writeFile(resolve(证据目录, '扫视.json'), JSON.stringify({ 机位, 表 }, null, 2), 'utf8');
  await 环境.关闭();
  process.exit(0);
}

const 浮空诊断 = process.argv.includes('--浮空诊断');
if (浮空诊断) {
  const 分组表 = {
    细节族: (对象, 材质名, 名) => ['檐口-洞石', '水塔桶身-木材', '水塔顶盖-金属', '水塔支架-金属'].includes(材质名) || 名.startsWith('FireEscapes') || 名.startsWith('WaterTower'),
    全部实例: () => true
  };
  await 截图('诊断-全开');
  for (const [标签, 判据] of Object.entries(分组表)) {
    const 命中 = await 页.evaluate((源) => {
      const 判 = new Function('对象', '材质名', '名', `return (${源})(对象, 材质名, 名);`);
      const 场景 = window.__game?.scene;
      let 数 = 0;
      const 名表 = [];
      场景.traverse((对象) => {
        if (!对象.material || (!对象.isMesh && !对象.isInstancedMesh)) return;
        const 材质名 = Array.isArray(对象.material) ? 对象.material.map((m) => m?.name || '').join(',') : (对象.material.name || '');
        const 名 = 对象.name || '';
        if (!判(对象, 材质名, 名)) return;
        if (对象.visible && (对象.count === undefined || 对象.count > 0)) { 数 += 1; 名表.push(`${名 || '无名'}|${材质名}`); }
        对象.visible = false;
      });
      return { 数, 名表: 名表.slice(0, 40) };
    }, 判据.toString());
    await 等(1500);
    await 截图(`诊断-隐藏-${标签}`);
    console.log(`[浮空诊断] 隐藏 ${标签} ${JSON.stringify(命中)}`);
  }
  await 环境.关闭();
  process.exit(0);
}

const 走位 = process.argv.includes('--走位');
if (走位) {
  const 选点 = () => 页.evaluate(() => {
    const 场景 = window.__game?.scene;
    const 实 = window.__game?.controllerManager?.getActiveEntity?.();
    if (!场景 || !实?.position) return null;
    const 视 = { x: 实.position.x, z: 实.position.z };
    const 点 = [];
    场景.traverse((对象) => {
      if (!对象.isInstancedMesh || !对象.visible || 对象.count === 0) return;
      if (!(对象.name || '').startsWith('FireEscapes')) return;
      const 阵 = 对象.instanceMatrix.array;
      for (let i = 0; i < 对象.count; i++) {
        const x = 阵[i * 16 + 12], z = 阵[i * 16 + 14];
        if (Math.hypot(x - 视.x, z - 视.z) > 400) continue;
        点.push(x, z);
      }
    });
    let 最佳 = null;
    for (let i = 0; i < 点.length; i += 2) {
      let 邻居 = 0;
      for (let k = 0; k < 点.length; k += 2) {
        const dx = 点[i] - 点[k], dz = 点[i + 1] - 点[k + 1];
        if (dx * dx + dz * dz < 80 * 80) 邻居 += 1;
      }
      if (!最佳 || 邻居 > 最佳.邻居) 最佳 = { x: 点[i], z: 点[i + 1], 邻居 };
    }
    return { 视, 最佳, 总数: 点.length / 2 };
  });

  const 读位置 = () => 页.evaluate(() => {
    const 实 = window.__game?.controllerManager?.getActiveEntity?.();
    return 实?.position ? { x: 实.position.x, z: 实.position.z } : null;
  });

  await 页.evaluate(() => {
    const 管理 = window.__game?.controllerManager;
    if (!管理) return;
    管理.setMode?.('person');
    管理.设置服务器载具?.(null);
    管理.设置服务器游泳?.(false);
    管理.设置服务器潜水?.(false);
  });
  await 等(2500);
  const 模式 = await 页.evaluate(() => window.__game?.controllerManager?.activeMode ?? null);
  console.log('[走位] 模式', 模式);
  const 目标信息 = await 选点();
  console.log('[走位] 目标', JSON.stringify(目标信息));
  const 目标 = 目标信息?.最佳;
  if (目标) {
    for (let 步 = 0; 步 < 240; 步++) {
      const 当前 = await 读位置();
      if (!当前) break;
      const dx = 目标.x - 当前.x;
      const dz = 目标.z - 当前.z;
      const 距 = Math.hypot(dx, dz);
      if (距 <= 24) break;
      await 页.evaluate(({ 朝向 }) => {
        const 管理 = window.__game?.controllerManager;
        const 实 = 管理?.getActiveEntity?.();
        if (实) 实.heading = 朝向;
        管理.keys.forward = 1;
        管理.keys.sprint = 1;
      }, { 朝向: Math.atan2(dx, dz) });
      if (步 % 20 === 0) console.log('[走位] 模式巡检', await 页.evaluate(() => window.__game?.controllerManager?.activeMode ?? null));
      await 等(600);
      if (步 % 10 === 0) console.log(`[走位] 第 ${步} 步 距目标 ${距.toFixed(1)} m 当前 ${JSON.stringify({ x: Math.round(当前.x), z: Math.round(当前.z) })}`);
    }
    await 页.evaluate(() => { const 管理 = window.__game?.controllerManager; 管理.keys.forward = 0; 管理.keys.sprint = 0; });
    await 等(1200);
  }
  const 机位 = await 读位置();
  console.log('[走位] 到位', JSON.stringify(机位));
  const 表 = [];
  for (const 朝向 of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    for (const 俯仰 of [0.06, 0.28]) {
      await 放置(机位.x, 机位.z, 朝向, 俯仰);
      await 等(2000);
      const 视野 = await 视野统计();
      const 分 = 视野 ? 视野.消防[1] * 3 + 视野.消防[2] * 4 + 视野.消防[3] * 3 + 视野.水塔[3] * 2 : -1;
      表.push({ 朝向, 俯仰, 视野, 分 });
      await 截图(`走位-${Math.round(朝向 * 180 / Math.PI)}-${俯仰}`);
    }
  }
  表.sort((甲, 乙) => 乙.分 - 甲.分);
  console.log('[走位] 排名', JSON.stringify(表.slice(0, 4), null, 2));

  const 清单 = await 页.evaluate(() => {
    const 场景 = window.__game?.scene;
    const 相机 = window.__game?.camera;
    if (!场景 || !相机) return null;
    const 视 = 相机.position;
    const 表 = [];
    场景.traverse((对象) => {
      const 材质 = Array.isArray(对象.material) ? 对象.material[0] : 对象.material;
      if (!对象.isInstancedMesh && !对象.isMesh) return;
      if (对象.isInstancedMesh) {
        if (对象.count === 0) return;
        const 阵 = 对象.instanceMatrix.array;
        let 最近 = Infinity, 最远 = 0;
        for (let i = 0; i < 对象.count; i++) {
          const 距 = Math.hypot(阵[i * 16 + 12] - 视.x, 阵[i * 16 + 13] - 视.y, 阵[i * 16 + 14] - 视.z);
          if (距 < 最近) 最近 = 距;
          if (距 > 最远) 最远 = 距;
        }
        表.push({ 名: 对象.name || '', 材质: 材质?.name || '', 实例: 对象.count, 容量: 对象.instanceMatrix.count, 视锥剔除: 对象.frustumCulled, 投影: 对象.castShadow, 可见: 对象.visible, 最近: Math.round(最近), 最远: Math.round(最远), 自定剔除: 对象.userData?.cullDistance ?? null });
        return;
      }
      if (!对象.geometry) return;
      const 球 = 对象.geometry.boundingSphere;
      const 心 = 球 ? 球.center : null;
      const 距 = 心 ? Math.round(Math.hypot(心.x + 对象.matrixWorld.elements[12] - 视.x, 心.z + 对象.matrixWorld.elements[14] - 视.z)) : null;
      表.push({ 名: 对象.name || '', 材质: 材质?.name || '', 实例: 0, 半径: 球 ? Math.round(球.radius) : null, 距: 距, 可见: 对象.visible, 自定剔除: 对象.userData?.cullDistance ?? null, 碎片: Boolean(对象.userData?.shadowProxy) });
    });
    表.sort((甲, 乙) => (乙.实例 || 0) - (甲.实例 || 0));
    return 表.slice(0, 60);
  });
  await writeFile(resolve(证据目录, '走位.json'), JSON.stringify({ 机位, 表, 清单 }, null, 2), 'utf8');
  await 环境.关闭();
  process.exit(0);
}

const 落点 = (process.argv.find(参数 => 参数.startsWith('--落点=')) || '').split('=')[1];
if (落点) {
  await 页.evaluate((编号) => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 落点);
  await 等(5000);
  const 实体 = await 页.evaluate(() => { const 实 = window.__game?.controllerManager?.getActiveEntity?.(); return 实?.position ? { x: 实.position.x, y: 实.position.y, z: 实.position.z } : null; });
  console.log('[远景剔除] 落点实体', JSON.stringify(实体));
  const 表 = [];
  for (const 朝向 of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    for (const 俯仰 of [0.08, 0.3]) {
      await 放置(实体.x, 实体.z, 朝向, 俯仰);
      await 等(2200);
      const 视野 = await 视野统计();
      const 分 = 视野 ? 视野.消防[1] * 3 + 视野.消防[2] * 4 + 视野.消防[3] * 3 + 视野.水塔[3] * 2 : -1;
      表.push({ 朝向, 俯仰, 视野, 分 });
      await 截图(`落点-${落点}-${Math.round(朝向 * 180 / Math.PI)}-${俯仰}`);
    }
  }
  表.sort((甲, 乙) => 乙.分 - 甲.分);
  console.log('[远景剔除] 落点排名', JSON.stringify(表.slice(0, 4), null, 2));
  await writeFile(resolve(证据目录, `落点-${落点}.json`), JSON.stringify(表, null, 2), 'utf8');
  await 环境.关闭();
  process.exit(0);
}

const 探路 = process.argv.includes('--探路');
if (探路) {
  const 点表 = JSON.parse(process.argv.find(参数 => 参数.startsWith('--点=')).split('=')[1]);
  const 读 = () => 页.evaluate(() => {
    const 实 = window.__game?.controllerManager?.getActiveEntity?.();
    const 快 = window.__leonidaWorld?.快照?.self;
    return {
      实体: 实?.position ? [Math.round(实.position.x), Math.round(实.position.y), Math.round(实.position.z)] : null,
      相机: window.__game?.camera ? [Math.round(window.__game.camera.position.x), Math.round(window.__game.camera.position.y), Math.round(window.__game.camera.position.z)] : null,
      快照: 快?.position ? [Math.round(快.position.x), Math.round(快.position.z)] : null,
      模式: window.__game?.controllerManager?.activeMode ?? null,
      本地模式: 快?.本地模式 ?? null,
      状态: document.getElementById('hud-status')?.textContent ?? ''
    };
  });
  console.log('[探路] 初始', JSON.stringify(await 读()));
  for (const 点 of 点表) {
    await 页.evaluate(({ x, z }) => { window.__game?.mapSystem?.onTeleport?.(x, z); }, 点);
    for (const 秒 of [0.6, 1.5, 3, 6]) {
      await 等(秒 * 1000);
      console.log(`[探路] 请求 ${JSON.stringify(点)} +${秒}s`, JSON.stringify(await 读()));
    }
  }
  await 环境.关闭();
  process.exit(0);
}

const 寻机位 = process.argv.includes('--寻机位');
if (寻机位) {
  const 点表 = JSON.parse(process.argv.find(参数 => 参数.startsWith('--点=')).split('=')[1]);
  const 结果表 = [];
  for (const 点 of 点表) {
    let 最佳 = null;
    for (const 朝向 of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      await 放置(点.x, 点.z, 朝向, 0.18);
      await 等(2400);
      const 视野 = await 视野统计();
      const 实体 = await 页.evaluate(() => { const 实 = window.__game?.controllerManager?.getActiveEntity?.(); return 实?.position ? { x: 实.position.x, z: 实.position.z } : null; });
      const 分 = 视野 ? 视野.消防[1] * 4 + 视野.消防[2] * 3 + 视野.消防[3] * 2 + 视野.水塔[3] : -1;
      const 项 = { ...点, 朝向, 视野, 实体, 分 };
      结果表.push(项);
      if (!最佳 || 项.分 > 最佳.分) 最佳 = 项;
    }
    if (最佳) {
      await 放置(最佳.x, 最佳.z, 最佳.朝向, 0.18);
      await 等(2400);
      await 截图(`寻机位-${最佳.x}-${最佳.z}-${Math.round(最佳.朝向 * 180 / Math.PI)}`);
    }
    console.log(`[远景剔除] 寻机位 ${JSON.stringify(点)} 最佳 ${JSON.stringify(最佳)}`);
  }
  结果表.sort((甲, 乙) => 乙.分 - 甲.分);
  await writeFile(resolve(证据目录, '寻机位.json'), JSON.stringify(结果表, null, 2), 'utf8');
  console.log('[远景剔除] 寻机位排名', JSON.stringify(结果表.slice(0, 6), null, 2));
  await 环境.关闭();
  process.exit(0);
}

const 扫描 = process.argv.includes('--扫描');
if (扫描) {
  const 候选 = [];
  for (let x = -900; x <= 500; x += 200) for (let z = 4300; z <= 5300; z += 200) 候选.push({ x, z });
  const 排名 = [];
  for (const 点 of 候选) {
    await 放置(点.x, 点.z, Math.PI, 0.05);
    await 等(3400);
    const 实体 = await 页.evaluate(() => { const 实 = window.__game?.controllerManager?.getActiveEntity?.(); return 实?.position ? { x: 实.position.x, z: 实.position.z } : null; });
    const 分组 = await 分组统计();
    const 消防 = 分组?.消防;
    const 水塔 = 分组?.水塔;
    const 近 = 消防 ? 消防.距离分桶[0] + 消防.距离分桶[1] : 0;
    const 中 = 消防 ? 消防.距离分桶[2] + 消防.距离分桶[3] : 0;
    排名.push({ ...点, 实体, 近, 中, 水塔近: 水塔 ? 水塔.距离分桶[0] + 水塔.距离分桶[1] + 水塔.距离分桶[2] : 0, 相机: await 取相机() });
  }
  排名.sort((甲, 乙) => (乙.近 * 3 + 乙.中) - (甲.近 * 3 + 甲.中));
  console.log('[远景剔除] 扫描排名', JSON.stringify(排名.slice(0, 12), null, 2));
  await writeFile(resolve(证据目录, '扫描.json'), JSON.stringify(排名, null, 2), 'utf8');
  for (const 点 of 排名.slice(0, 3)) {
    await 放置(点.x, 点.z, Math.PI, 0.05);
    await 等(2600);
    await 截图(`扫描-${点.x}-${点.z}-平视`);
    await 放置(点.x, 点.z, Math.PI, 抬视角);
    await 等(1600);
    await 截图(`扫描-${点.x}-${点.z}-抬视角`);
  }
  await 环境.关闭();
  process.exit(0);
}

const 探位结果 = [];
for (const 位 of 机位表) {
  await 放置(位.x, 位.z, 位.朝向, 位.俯仰);
  await 等(3600);
  const 相机 = await 取相机();
  const 分组 = await 分组统计();
  const 文件 = await 截图(`探位-${位.名称}-平视`);
  if (只探位) {
    await 放置(位.x, 位.z, 位.朝向, 抬视角);
    await 等(2000);
    await 截图(`探位-${位.名称}-抬视角`);
  }
  探位结果.push({ ...位, 相机, 分组, 截图: 文件 });
  console.log(`[远景剔除] 探位 ${位.名称} 相机 ${JSON.stringify(相机)} 消防 ${JSON.stringify(分组?.消防)} 水塔 ${JSON.stringify(分组?.水塔)}`);
}

let 帧率 = null;
let 视野 = null;
if (!只探位) {
  const 主位 = 机位表[0];
  await 放置(主位.x, 主位.z, 主位.朝向, 主位.俯仰);
  await 等(6000);
  视野 = await 视野统计();
  await 截图('机位-平视');
  await 放置(主位.x, 主位.z, 主位.朝向, 抬视角);
  await 等(3000);
  await 截图('机位-抬视角');
  await 放置(主位.x, 主位.z, 主位.朝向, 主位.俯仰);
  await 等(2500);
  帧率 = 统计帧(await 采样(采样毫秒));
  console.log(`[远景剔除] 视野 ${JSON.stringify(视野)} 帧率 ${JSON.stringify(帧率)}`);
}

const 汇总 = { 阶段, 只探位, 探位结果, 视野, 帧率, 截图: 截图表, 浏览器错误: 浏览器错误.slice(0, 10), 记录: 记录.汇总() };
await writeFile(结果文件, JSON.stringify(汇总, null, 2), 'utf8');
console.log(JSON.stringify({ 阶段, 帧率, 结果: 结果文件 }, null, 2));
await 环境.关闭();
process.exit(0);
