import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 建记录, 读参数 } from './实机环境.mjs';

const 世界端口 = 读参数('世界端口', 8834);
const 页面端口 = 读参数('页面端口', 5334);
const 证据目录 = resolve('临时文件/天气区域');
const 结果文件 = resolve(证据目录, '验收结果.json');
const 边界南 = { x: -1200, z: 2392 };
const 边界北 = { x: -1200, z: 2408 };
const 市区雨点 = { x: -1160, z: 4890 };
const 港口海面 = { x: -1710, z: 3300 };

process.env.GTA6_天气调度 = '1';
process.env.GTA6_天气覆盖 = '草河=大雨;盖尔霍恩港=大雨';
process.env.GTA6_季节日程 = '标准';
process.env.GTA6_VITE_ARGS = process.env.GTA6_VITE_ARGS || '--bypass-lock';

const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

await mkdir(证据目录, { recursive: true });
const 起环境 = async () => {
  for (let 次 = 0; 次 < 90; 次++) {
    try {
      return await 启动实机环境({ 世界端口, 页面端口, 数据目录: resolve(证据目录, '数据'), 用途: '天气区域取证', 页面配置: '临时文件/天气区域/静态.vite配置.mjs' });
    } catch (错误) {
      if (!String(错误?.message ?? '').includes('浏览器锁')) throw 错误;
      console.log('[天气区域] 浏览器锁被占用，20 s 后重试');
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
  const 文件 = resolve(证据目录, `${String(截图序).padStart(2, '0')}-${名称}.png`);
  for (let 次 = 0; 次 < 3; 次++) {
    try {
      await 页.screenshot({ path: 文件, timeout: 60000, animations: 'disabled' });
      截图表.push(文件);
      return 文件;
    } catch (错误) {
      console.warn(`[天气区域] 截图重试 ${名称} ${错误.message}`);
      await 等(1200);
    }
  }
  return null;
};

const 天气 = () => 页.evaluate(() => window.__game?.区域天气 ?? null);

const 位置 = () => 页.evaluate(() => {
  const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
  return 实体?.position ? { x: 实体.position.x, y: 实体.position.y, z: 实体.position.z } : null;
});

const 模式 = () => 页.evaluate(() => window.__leonidaWorld?.快照?.self?.本地模式 ?? null);

const 放置 = (x, z, 朝向 = 0, 俯仰 = 0.06) => 页.evaluate(({ x, z, 朝向, 俯仰 }) => {
  const 管理 = window.__game?.controllerManager;
  管理?.teleportActiveTo?.(x, z, 朝向);
  const 实体 = 管理?.getActiveEntity?.();
  if (实体) 实体.heading = 朝向;
  if (window.__game?.cameraSystem) {
    window.__game.cameraSystem.orbitPitchOffset = 俯仰;
    window.__game.cameraSystem.相机偏航 = 朝向;
  }
}, { x, z, 朝向, 俯仰 });

const 传送 = async (目的地, 目标, 容差 = 30) => {
  await 页.evaluate((编号) => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 目的地);
  for (let 次数 = 0; 次数 < 80; 次数++) {
    const 当前 = await 位置();
    if (当前 && Math.hypot(当前.x - 目标.x, 当前.z - 目标.z) < 容差) return 当前;
    await 等(150);
  }
  return null;
};

const 调试 = async (体) => {
  const 响应 = await fetch(`http://127.0.0.1:${世界端口}/debug/weather`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(体)
  });
  return 响应.json();
};

await 页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
await 等待世界就绪(页);
await 环境.启动强制出帧();
const 帧活着 = async () => {
  const 结果 = await 页.evaluate(async () => {
    let 帧 = 0;
    await new Promise(完成 => {
      const 起点 = performance.now();
      const 循环 = () => { 帧 += 1; if (performance.now() - 起点 > 2000) 完成(); else requestAnimationFrame(循环); };
      requestAnimationFrame(循环);
      setTimeout(完成, 2400);
    });
    return 帧;
  });
  return 结果 >= 5;
};
let 帧就绪 = false;
for (let 次 = 0; 次 < 6; 次++) {
  try { await 唤醒帧循环(页); } catch (错误) {
    console.warn(`[天气区域] 帧循环唤醒第 ${次 + 1} 次失败：${错误.message}`);
  }
  if (await 帧活着()) { 帧就绪 = true; break; }
  console.warn('[天气区域] 帧计数不足，重新聚焦重试');
  try { await 页.bringToFront(); await 页.mouse.click(640, 360); } catch {}
  await 等(3000);
}
记录.记('渲染帧循环就绪', 帧就绪, {})
await 等(1200);

const 初始模式 = await 模式();
if (初始模式 && 初始模式 !== 'person') {
  await 页.keyboard.press('e');
  await 等(2500);
}
const 落地 = await 传送('haibin-slice', { x: -1160, z: 4890 });
记录.记('落地到海滩切片（步行）', Boolean(落地) && (await 模式()) === 'person', { 初始模式, 模式: await 模式(), 位置: 落地 });

const 初始 = await 天气();
记录.记('客户端已消费服务端区域天气快照', Boolean(初始?.权威), {
  权威: 初始?.权威,
  区域: 初始?.区域?.map(项 => `${项.区域id}:${项.天气}`)
});

await 放置(边界南.x, 边界南.z, 0, 0.05);
await 等(2600);
const 边界样本 = await 天气();
const 边界位置 = await 位置();
await 截图('边界-草河大雨-向北看市区晴');
await 放置(边界南.x, 边界南.z, Math.PI, 0.05);
await 等(1800);
await 截图('边界-草河大雨-向南看雨幕');
await 放置(边界北.x, 边界北.z, Math.PI, 0.05);
await 等(1800);
await 截图('边界-市区晴-向南看草河雨幕');

const 草河 = 边界样本?.区域?.find(项 => 项.区域id === '草河');
const 市区 = 边界样本?.区域?.find(项 => 项.区域id === '罪恶都市');
const 港口 = 边界样本?.区域?.find(项 => 项.区域id === '盖尔霍恩港');
const 双区域 = (边界样本?.权重 ?? []).filter(项 => 项.权重 > 0.05);
记录.记('同屏两区域权重并存且天气不同', 双区域.length >= 2 && 草河?.天气 === '大雨' && 市区?.天气 === '晴', {
  位置: 边界位置, 权重: 双区域, 草河: 草河 && { 天气: 草河.天气, 雨量: 草河.雨量 }, 市区: 市区 && { 天气: 市区.天气, 雨量: 市区.雨量 },
  港区雨量: 港口?.雨量, 相机雨量: 边界样本?.相机雨量, 玩家雨滴: 边界样本?.玩家雨滴
});
记录.记('晴天侧雨量为零', (市区?.雨量 ?? -1) === 0, { 市区雨量: 市区?.雨量 });
记录.记('盖尔霍恩港天气独立于市区', 港口?.天气 === '大雨' && 市区?.天气 === '晴', { 港区: 港口 && { 天气: 港口.天气, 水洼: 港口.水洼 }, 市区: 市区 && { 天气: 市区.天气, 雨量: 市区.雨量 } });

await 调试({ 区域: '罪恶都市', 天气: '大雨', 飓风: null });
await 放置(市区雨点.x, 市区雨点.z, Math.PI, 0.08);
let 市区雨中 = await 天气();
for (let 轮 = 0; 轮 < 60; 轮++) {
  await 等(1000);
  市区雨中 = await 天气();
  const 项 = 市区雨中?.区域?.find(区域 => 区域.区域id === '罪恶都市');
  if ((项?.水洼 ?? 0) > 0.6 && (市区雨中?.玩家雨滴 ?? 0) > 0) break;
}
const 市区状态 = 市区雨中?.区域?.find(项 => 项.区域id === '罪恶都市');
await 截图('市区大雨-路面积水');
await 放置(市区雨点.x, 市区雨点.z, Math.PI, 0.52);
await 等(1500);
await 截图('市区大雨-水洼近景');
await 放置(市区雨点.x, 市区雨点.z, Math.PI, 0.08);
await 等(800);
记录.记('市区降雨累积水洼且雨滴可见', (市区状态?.水洼 ?? 0) > 0.5 && (市区雨中?.玩家雨滴 ?? 0) > 0 && (市区雨中?.水洼网格 ?? 0) > 0, {
  水洼: 市区状态?.水洼, 雨滴: 市区雨中?.玩家雨滴, 水洼网格: 市区雨中?.水洼网格, 相机雨量: 市区雨中?.相机雨量
});

const 停雨 = await 调试({ 区域: '罪恶都市', 天气: '晴' });
记录.记('服务端切晴成功', 停雨?.status === 'ok', { 状态: 停雨?.status });
let 雨停用时 = null;
for (let 轮 = 0; 轮 < 60; 轮++) {
  await 等(500);
  const 当前 = await 天气();
  if ((当前?.相机雨量 ?? 1) < 0.03) { 雨停用时 = (轮 + 1) * 0.5; break; }
}
const 停雨后 = [];
for (let 秒 = 0; 秒 <= 40; 秒++) {
  await 等(1000);
  if (秒 === 10 || 秒 === 30 || 秒 === 40) {
    const 当前 = await 天气();
    const 状态 = 当前?.区域?.find(项 => 项.区域id === '罪恶都市');
    停雨后.push({ 秒, 水洼: 状态?.水洼, 相机雨量: 当前?.相机雨量, 水洼网格: 当前?.水洼网格, 云量: 当前?.云量, 光照压暗: 当前?.光照压暗 });
    if (秒 === 10) await 截图('雨后10秒');
    if (秒 === 30) await 截图('雨后30秒-仍有水洼');
  }
}
const 雨后30 = 停雨后.find(项 => 项.秒 === 30);
记录.记('雨后 30 s 仍有水洼', Boolean(雨后30 && 雨后30.水洼 > 0.35 && 雨后30.水洼网格 > 0), { ...(雨后30 ?? {}), 雨停用时 });
记录.记('停雨后 30 s 雨滴归零且云量回落', (停雨后.find(项 => 项.秒 === 30)?.相机雨量 ?? 1) < 0.03 && (停雨后.find(项 => 项.秒 === 30)?.云量 ?? 1) < 0.4, 停雨后.find(项 => 项.秒 === 30) ?? {});

await 调试({ 飓风: '罪恶都市', 强度: 1 });
await 放置(市区雨点.x, 市区雨点.z, Math.PI, 0.08);
for (let 轮 = 0; 轮 < 14; 轮++) await 等(1000);
const 飓风态 = await 天气();
const 飓风市区 = 飓风态?.区域?.find(项 => 项.区域id === '罪恶都市');
await 截图('飓风-罪恶都市');
记录.记('飓风生效（风力/雨量/天空）', 飓风态?.飓风?.活跃 === true && (飓风市区?.风速 ?? 0) >= 30 && (飓风态?.相机雨量 ?? 0) > 0.6 && (飓风态?.光照压暗 ?? 0) > 0.45, {
  飓风: 飓风态?.飓风, 市区: 飓风市区, 云量: 飓风态?.云量, 光照压暗: 飓风态?.光照压暗, 玩家雨滴: 飓风态?.玩家雨滴
});

const 季节 = (await 天气())?.季节;
记录.记('四季日程下发到客户端', Boolean(季节?.季节) && typeof 季节?.日照小时 === 'number', 季节 ?? {});

await 调试({ 飓风: null });
await 调试({ 区域: '罪恶都市', 天气: '晴' });
await 调试({ 区域: '草河', 天气: '晴' });
await 调试({ 区域: '盖尔霍恩港', 天气: '晴' });
void 港口海面;

const 汇总 = 记录.汇总();
const 结果 = {
  时间: new Date().toISOString(),
  通过: 汇总.通过,
  步骤: 记录.步骤,
  截图: 截图表,
  浏览器错误: 浏览器错误.slice(0, 10),
  边界样本,
  停雨后,
  飓风样本: 飓风态,
  季节样本: 季节
};
await writeFile(结果文件, JSON.stringify(结果, null, 2), 'utf8');
console.log('[天气区域] 汇总', JSON.stringify(汇总));
console.log('[天气区域] 浏览器错误', JSON.stringify(浏览器错误.slice(0, 5)));

await 环境.关闭();
process.exit(汇总.通过 ? 0 : 1);
