import { writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 建记录, 读参数 } from './实机环境.mjs';

const 世界端口 = 读参数('世界端口', 8813);
const 页面端口 = 读参数('页面端口', 5313);
const 站桩秒 = 读参数('站桩秒', 180);
const 证据目录 = resolve('临时文件/XHGC-GTA6还原/证据');
const 截图前缀 = resolve(证据目录, 'u3-实机');
const 结果文件 = resolve(证据目录, 'u3-实机.json');
const 文本文件 = resolve(证据目录, 'u3-实机.txt');
const 点位 = 'shizhongxin';
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 解析目的地 } = await tsImport(pathToFileURL(resolve('shared/domain/罪恶都市世界.ts')).href, import.meta.url);
const 落点 = 解析目的地(点位);
await mkdir(证据目录, { recursive: true });

const 环境 = await 启动实机环境({
  世界端口,
  页面端口,
  数据目录: resolve('临时文件/实机复现/u3数据'),
  用途: 'U3街道交互',
  页面配置: resolve('scripts/u3.vite配置.mjs'),
  节点密码: process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum'
});
const { 页, 浏览器错误 } = 环境;
const 行 = [];
const 记 = (文本) => { 行.push(文本); console.log(`[U3] ${文本}`); };
let 截图序 = 0;
const 截图 = async 名称 => {
  截图序 += 1;
  const 文件 = `${截图前缀}-${String(截图序).padStart(2, '0')}-${名称}.png`;
  await 页.screenshot({ path: 文件 });
  记(`截图 ${文件}`);
  return 文件;
};

const 读 = () => 页.evaluate(() => {
  const 自身 = window.__leonidaWorld?.快照?.self;
  const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
  const 车流 = window.__game?.trafficSystem?.cars ?? [];
  const 位 = 实体?.position;
  let 最近车 = null;
  if (位) {
    for (const 车 of 车流) {
      if (!Number.isFinite(车.x) || !Number.isFinite(车.z) || !车.edge) continue;
      const 距离 = Math.hypot(车.x - 位.x, 车.z - 位.z);
      if (!最近车 || 距离 < 最近车.距离) 最近车 = { 距离: Number(距离.toFixed(2)), 速度: Number((车.speed ?? 0).toFixed(2)), 司机已下车: 车.已下车 === true };
    }
  }
  return {
    服务端位置: 自身?.position ? { x: Number(自身.position.x.toFixed(2)), z: Number(自身.position.z.toFixed(2)) } : null,
    本地位置: 位 ? { x: Number(位.x.toFixed(2)), z: Number(位.z.toFixed(2)) } : null,
    血: typeof 自身?.health === 'number' ? 自身.health : null,
    撞击状态: 自身?.撞击?.状态 ?? null,
    载具: 自身?.vehicleId ?? null,
    最近车,
    可接管: window.__game?.trafficSystem?.取可接管车辆?.(位 ?? { x: 0, z: 0 }) ?? []
  };
});

const 装钩子 = () => 页.evaluate(() => {
  if (!window.__u3) {
    window.__u3 = { 事件: [], 鸣笛: 0, 司机下车: 0 };
    window.addEventListener('leonida:world-event', 事件 => {
      const 消息 = 事件?.detail;
      if (消息?.type === 'random:scene') window.__u3.事件.push({ 时刻: Date.now(), 类别: 消息.payload?.类别, x: Math.round(Number(消息.payload?.x)), z: Math.round(Number(消息.payload?.z)) });
    });
    const 原日志 = console.log.bind(console);
    console.log = (...参数) => {
      const 文本 = 参数.map(项 => String(项)).join(' ');
      if (文本.includes('[交通]') && 文本.includes('司机下车')) { window.__u3.司机下车 += 1; window.__u3.最后司机 = 文本; }
      原日志(...参数);
    };
    const 音频 = window.__game?.audioSystem;
    if (音频 && typeof 音频.honk === 'function' && !音频.__u3接管) {
      const 原 = 音频.honk.bind(音频);
      音频.honk = (...参数) => { window.__u3.鸣笛 += 1; return 原(...参数); };
      音频.__u3接管 = true;
    }
  }
  return { 音频: Boolean(window.__game?.audioSystem?.honk), 钩子: true };
});

const 取记录 = () => 页.evaluate(() => ({ 事件: window.__u3?.事件 ?? [], 鸣笛: window.__u3?.鸣笛 ?? 0, 司机下车: window.__u3?.司机下车 ?? 0, 最后司机: window.__u3?.最后司机 ?? '' }));

const 传送 = async () => {
  await 页.evaluate(编号 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 点位);
  for (let 次 = 0; 次 < 120; 次++) {
    const 当前 = await 读();
    if (当前.服务端位置 && Math.hypot(当前.服务端位置.x - 落点.x, 当前.服务端位置.z - 落点.z) < 3) return true;
    await 等(150);
  }
  return false;
};

const 走 = async (角, 毫秒) => {
  await 页.evaluate(偏航 => {
    window.__game.cameraSystem.相机偏航 = 偏航;
  }, 角);
  await 页.keyboard.down('KeyW');
  await 等(毫秒);
  await 页.keyboard.up('KeyW');
  await 等(120);
};

const 走到点 = async (目标, 容差 = 1.2, 最多次 = 24) => {
  for (let 次 = 0; 次 < 最多次; 次++) {
    const 当前 = await 读();
    if (!当前.本地位置) return false;
    const dx = 目标.x - 当前.本地位置.x, dz = 目标.z - 当前.本地位置.z;
    const 距离 = Math.hypot(dx, dz);
    if (距离 <= 容差) return true;
    await 走(Math.atan2(dx, dz), Math.min(1000, Math.max(160, (距离 / 4.2) * 1000)));
  }
  return false;
};

let 退出码 = 1;
try {
  await 页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
  await 等待世界就绪(页);
  await 等(800);
  await 环境.启动强制出帧();
  await 唤醒帧循环(页);
  let 钩子 = await 装钩子();
  for (let 次 = 0; 次 < 20 && !钩子.音频; 次++) { await 等(300); 钩子 = await 装钩子(); }
  记(`钩子安装 ${JSON.stringify(钩子)}`);

  const 到达 = await 传送();
  记(`传送到 ${点位} ${到达 ? '成功' : '失败'} 落点=(${落点.x},${落点.z})`);
  await 等(600);
  await 截图('站桩起点');

  const 站桩起 = Date.now();
  let 首事件 = null;
  while (Date.now() - 站桩起 < 站桩秒 * 1000) {
    const 记录 = await 取记录();
    if (!首事件 && 记录.事件.length > 0) {
      首事件 = 记录.事件[0];
      记(`站立第 ${((Date.now() - 站桩起) / 1000).toFixed(1)} 秒出现首个随机事件 ${首事件.类别} @(${首事件.x},${首事件.z}) 时刻=${new Date(首事件.时刻).toISOString()}`);
      await 截图('首事件');
    }
    await 等(1000);
  }
  const 站桩末 = await 取记录();
  const 站桩结束读 = await 读();
  记(`站立结束时 血=${站桩结束读.血} 撞击=${站桩结束读.撞击状态}`);
  记(`站立 ${站桩秒} 秒结束：事件数=${站桩末.事件.length} 鸣笛=${站桩末.鸣笛} 司机下车=${站桩末.司机下车}`);
  await 截图('站桩结束');

  const 车道候选 = await 页.evaluate(() => {
    const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
    const 位 = 实体?.position;
    if (!位) return null;
    const 车流 = window.__game?.trafficSystem?.cars ?? [];
    let 最近 = null;
    for (const 车 of 车流) {
      if (!车.edge || !Number.isFinite(车.x) || !Number.isFinite(车.z)) continue;
      const 距离 = Math.hypot(车.x - 位.x, 车.z - 位.z);
      if (距离 > 90) continue;
      const 前 = { x: 车.tx ?? 0, z: 车.tz ?? 0 };
      if (!Number.isFinite(前.x) || !Number.isFinite(前.z)) continue;
      const 纵向 = 前.x * (位.x - 车.x) + 前.z * (位.z - 车.z);
      if (纵向 < 12 || 纵向 > 60) continue;
      if (!最近 || 纵向 < 最近.纵向) 最近 = { 车: { x: 车.x, z: 车.z }, 前, 纵向 };
    }
    return 最近;
  });
  let 拦路 = null;
  if (车道候选) {
    const 目标 = { x: 车道候选.车.x + 车道候选.前.x * Math.max(16, Math.min(32, 车道候选.纵向)), z: 车道候选.车.z + 车道候选.前.z * Math.max(16, Math.min(32, 车道候选.纵向)) };
    拦路 = await 走到点(目标, 1.6);
    记(`走到车道中央 ${拦路 ? '成功' : '失败'} 目标=(${目标.x.toFixed(1)},${目标.z.toFixed(1)})`);
  } else {
    记('没有找到可拦的车道');
  }
  const 拦路起 = Date.now();
  let 司机出现 = null;
  while (Date.now() - 拦路起 < 45_000) {
    const 记录 = await 取记录();
    if (记录.司机下车 > 0 && !司机出现) {
      司机出现 = 记录.最后司机;
      记(`司机下车出现在第 ${((Date.now() - 拦路起) / 1000).toFixed(1)} 秒：${司机出现}`);
      await 截图('司机下车');
    }
    await 等(500);
  }
  const 拦路末 = await 取记录();

  let 接管前 = await 读();
  if (接管前.可接管.length === 0) {
    const 目标车 = await 页.evaluate(() => {
      const 位 = window.__game?.controllerManager?.getActiveEntity?.()?.position;
      if (!位) return null;
      let 最近 = null;
      for (const 车 of window.__game?.trafficSystem?.cars ?? []) {
        if (!车.edge || (车.speed ?? 0) > 1.2) continue;
        const 距离 = Math.hypot(车.x - 位.x, 车.z - 位.z);
        if (距离 > 40) continue;
        if (!最近 || 距离 < 最近.距离) 最近 = { x: 车.x, z: 车.z, yaw: 车.yaw, 距离 };
      }
      return 最近 ? { x: 最近.x + Math.cos(最近.yaw) * 1.1, z: 最近.z - Math.sin(最近.yaw) * 1.1 } : null;
    });
    if (目标车) {
      const 到 = await 走到点(目标车, 1.0, 30);
      记(`走到停住的街车旁 ${到 ? '成功' : '失败'} 目标=(${目标车.x.toFixed(1)},${目标车.z.toFixed(1)})`);
      await 等(600);
      接管前 = await 读();
    }
  }
  let 接管 = null;
  记(`接管前可接管列表=${JSON.stringify(接管前.可接管)}`);
  if (接管前.可接管.length > 0) {
    await 页.keyboard.press('KeyE');
    for (let 次 = 0; 次 < 20; 次++) {
      await 等(200);
      const 当前 = await 读();
      if (typeof 当前.载具 === 'string' && 当前.载具.startsWith('街面-')) { 接管 = 当前.载具; break; }
    }
    if (!接管) {
      await 页.evaluate(() => window.dispatchEvent(new Event('leonida:vehicle')));
      for (let 次 = 0; 次 < 20; 次++) {
        await 等(200);
        const 当前 = await 读();
        if (typeof 当前.载具 === 'string' && 当前.载具.startsWith('街面-')) { 接管 = 当前.载具; break; }
      }
    }
  }
  记(`上车接管 ${接管 ? `成功 ${接管}` : '失败'}`);
  if (接管) await 截图('接管成功');
  const 接管后 = await 读();

  const 收尾 = 建记录();
  收尾.记('随机事件至少一次且带时间戳', 站桩末.事件.length >= 1 && typeof 首事件?.时刻 === 'number', { 事件数: 站桩末.事件.length, 首事件时刻: 首事件 ? new Date(首事件.时刻).toISOString() : null });
  收尾.记('交通鸣笛有响应', 站桩末.鸣笛 > 0 || 拦路末.鸣笛 > 0, { 鸣笛: 拦路末.鸣笛 });
  收尾.记('司机下车叙事出现', 拦路末.司机下车 > 0, { 司机下车: 拦路末.司机下车, 样本: 司机出现 });
  收尾.记('街面车可接管并坐进驾驶位', Boolean(接管), { 载具: 接管, 模式: 接管后.载具 });
  收尾.记('接管后未新增控制台 error', 浏览器错误.length === 0, { 错误数: 浏览器错误.length, 样本: 浏览器错误.slice(0, 3) });

  const 汇总 = 收尾.汇总();
  const 结论 = { 时间: new Date().toISOString(), 点位, 站桩秒, 汇总, 首事件, 事件列表: 站桩末.事件, 鸣笛: 拦路末.鸣笛, 司机下车: 拦路末.司机下车, 司机样本: 司机出现, 接管, 浏览器错误 };
  await writeFile(结果文件, JSON.stringify(结论, null, 2), 'utf8');
  const 文本 = [
    'U3 街道交互实机验收',
    `时间：${结论.时间}`,
    `点位：${点位} (${落点.x},${落点.z})`,
    `站立：${站桩秒}s`,
    `首个随机事件：${首事件 ? `${首事件.类别} @${new Date(首事件.时刻).toISOString()}` : '无'}`,
    `站立期间事件数：${站桩末.事件.length}`,
    ...站桩末.事件.map(项 => `  事件 ${项.类别} @${new Date(项.时刻).toISOString()} (${项.x},${项.z})`),
    `鸣笛次数：${拦路末.鸣笛}`,
    `司机下车次数：${拦路末.司机下车}`,
    `司机日志样本：${司机出现 || '无'}`,
    `接管车辆：${接管 || '失败'}`,
    `浏览器错误：${浏览器错误.length}`,
    ...浏览器错误.slice(0, 10).map(项 => `  ${项}`),
    `判定：${汇总.通过 ? 'PASS' : `FAIL ${汇总.失败项.join('/')}`}`
  ].join('\n');
  await writeFile(文本文件, `${文本}\n`, 'utf8');
  记(`判定 ${汇总.通过 ? 'PASS' : `FAIL ${汇总.失败项.join('/')}`}`);
  退出码 = 汇总.通过 ? 0 : 1;
} finally {
  await 环境.关闭();
}
process.exit(退出码);
